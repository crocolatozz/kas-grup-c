import {
  collection,
  doc,
  documentId,
  getAggregateFromServer,
  getDocs,
  getDocsFromServer,
  limit,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  startAfter,
  sum,
  updateDoc,
  where,
  writeBatch,
  type DocumentData,
  type DocumentReference,
  type QueryConstraint,
  type QueryDocumentSnapshot,
  type Unsubscribe,
} from 'firebase/firestore';
import {
  ADMIN_HASH,
  COLLECTIONS,
  getFirestoreDb,
  isFirebaseConfigured,
} from '../config/firebase';
import {
  buildSeedTransactions,
  DEFAULT_CATEGORIES,
  SEED_VERSION,
  verifySeedIntegrity,
} from '../data/seedData';
import type {
  AccountSource,
  CategoryColorKey,
  CategoryIconKey,
  CategoryItem,
  TransactionItem,
  TransactionType,
} from '../types/kas';
import { buildWIBTimestamp } from '../utils/formatters';

const LOCAL_TX_CACHE_KEY = 'kas_grup_c_tx_cache_v1';
const LOCAL_CAT_CACHE_KEY = 'kas_grup_c_cat_cache_v1';

export type FirestoreCursor = QueryDocumentSnapshot<DocumentData> | number | null;

export interface WindowSnapshotMeta {
  hasPendingWrites: boolean;
}

export interface HistoricalPageResult {
  items: TransactionItem[];
  nextCursor: FirestoreCursor;
  hasMore: boolean;
}

function resolveWriteAdminHash(provided?: string): string {
  return provided === ADMIN_HASH ? provided : ADMIN_HASH;
}

function readLocalCache<T>(key: string): T[] | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : null;
  } catch {
    return null;
  }
}

function writeLocalCache<T>(key: string, items: T[]): void {
  try {
    localStorage.setItem(key, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors
  }
}

function isMissingIndexError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const code = (err as { code?: string }).code;
  const message = (err as { message?: string }).message ?? '';
  return (
    code === 'failed-precondition' ||
    message.toLowerCase().includes('requires an index')
  );
}

function normalizeTransaction(id: string, data: Record<string, unknown>): TransactionItem {
  const dateISO =
    typeof data.dateISO === 'string' && data.dateISO
      ? data.dateISO
      : typeof data.date === 'string'
        ? data.date
        : new Date().toISOString();

  const parsedMs =
    typeof data.timestampMs === 'number' && Number.isFinite(data.timestampMs)
      ? data.timestampMs
      : Date.parse(dateISO) || Date.now();

  const type: TransactionType = data.type === 'income' ? 'income' : 'expense';
  const account: AccountSource = data.account === 'Bank' ? 'Bank' : 'Tunai';

  return {
    id,
    type,
    amount: typeof data.amount === 'number' && Number.isFinite(data.amount) ? data.amount : 0,
    category: typeof data.category === 'string' && data.category ? data.category : 'Lainnya',
    account,
    note: typeof data.note === 'string' ? data.note : '',
    description: typeof data.description === 'string' ? data.description : '',
    dateISO,
    timestampMs: parsedMs,
    isDeleted: data.isDeleted === true,
    deletedAt: typeof data.deletedAt === 'string' ? data.deletedAt : null,
    createdAt: typeof data.createdAt === 'string' ? data.createdAt : dateISO,
    updatedAt: typeof data.updatedAt === 'string' ? data.updatedAt : dateISO,
    adminHash: typeof data.adminHash === 'string' ? data.adminHash : undefined,
    source: typeof data.source === 'string' ? data.source : undefined,
    seedVersion: typeof data.seedVersion === 'string' ? data.seedVersion : undefined,
    manuallyEdited: data.manuallyEdited === true,
    excludeFromReport: data.excludeFromReport === true,
    isDraft: data.isDraft === true,
  };
}

function normalizeCategory(id: string, data: Record<string, unknown>): CategoryItem {
  const canonical = DEFAULT_CATEGORIES.find((c) => c.id === id);
  return {
    id,
    name: canonical?.name ?? (typeof data.name === 'string' && data.name ? data.name : 'Lainnya'),
    icon: canonical?.icon ?? ((typeof data.icon === 'string' ? data.icon : 'lainnya') as CategoryIconKey),
    color: canonical?.color ?? ((typeof data.color === 'string' ? data.color : 'slate') as CategoryColorKey),
    isDefault: canonical ? true : data.isDefault === true,
    isDeleted: canonical ? false : data.isDeleted === true,
    order: canonical?.order ?? (typeof data.order === 'number' ? data.order : 99),
    createdAt: typeof data.createdAt === 'string' ? data.createdAt : undefined,
  };
}

export interface SeedExecutionResult {
  seededCount: number;
  skippedDeletedCount: number;
  alreadySeeded: boolean;
  usingLocalFallback: boolean;
  errorMessage?: string;
}

function mergeSeedIntoLocalCache(): number {
  const existing = readLocalCache<TransactionItem>(LOCAL_TX_CACHE_KEY) ?? [];
  const existingMap = new Map(existing.map((item) => [item.id, item]));
  const seedTransactions = buildSeedTransactions(ADMIN_HASH);
  let changed = 0;

  for (const tx of seedTransactions) {
    const prev = existingMap.get(tx.id);
    if (prev?.isDeleted === true) continue;
    if (!prev || (!prev.manuallyEdited && prev.seedVersion !== SEED_VERSION)) {
      existingMap.set(tx.id, tx);
      changed += 1;
    }
  }

  writeLocalCache(LOCAL_TX_CACHE_KEY, Array.from(existingMap.values()));

  const existingCats = readLocalCache<CategoryItem>(LOCAL_CAT_CACHE_KEY) ?? [];
  const catMap = new Map(existingCats.map((c) => [c.id, c]));
  for (const cat of DEFAULT_CATEGORIES) {
    catMap.set(cat.id, { ...cat, adminHash: ADMIN_HASH });
  }
  writeLocalCache(LOCAL_CAT_CACHE_KEY, Array.from(catMap.values()));
  return changed;
}

function mergeWindowIntoLocalCache(
  windowStartMs: number,
  activeWindowItems: TransactionItem[]
): void {
  const existing = readLocalCache<TransactionItem>(LOCAL_TX_CACHE_KEY) ?? [];
  const preservedBeforeWindow = existing.filter(
    (item) => item.timestampMs < windowStartMs
  );
  const merged = new Map<string, TransactionItem>();

  for (const item of preservedBeforeWindow) {
    merged.set(item.id, item);
  }
  for (const item of activeWindowItems) {
    merged.set(item.id, item);
  }

  writeLocalCache(LOCAL_TX_CACHE_KEY, Array.from(merged.values()));
}

function mergeRangeIntoLocalCache(
  startMs: number,
  endMs: number | null,
  activeItems: TransactionItem[]
): void {
  const existing = readLocalCache<TransactionItem>(LOCAL_TX_CACHE_KEY) ?? [];
  const merged = new Map<string, TransactionItem>();

  for (const item of existing) {
    const insideRange =
      item.timestampMs >= startMs && (endMs === null || item.timestampMs < endMs);
    if (!insideRange) {
      merged.set(item.id, item);
    }
  }
  for (const item of activeItems) {
    merged.set(item.id, item);
  }

  writeLocalCache(LOCAL_TX_CACHE_KEY, Array.from(merged.values()));
}

function upsertItemsIntoLocalCache(items: TransactionItem[]): void {
  if (items.length === 0) return;
  const existing = readLocalCache<TransactionItem>(LOCAL_TX_CACHE_KEY) ?? [];
  const merged = new Map(existing.map((item) => [item.id, item]));
  for (const item of items) {
    merged.set(item.id, item);
  }
  writeLocalCache(LOCAL_TX_CACHE_KEY, Array.from(merged.values()));
}

/**
 * Auto-seed & upsert idempoten untuk 132 transaksi asli (mm-001 s/d mm-132)
 * dan 5 kategori bawaan. Mengecek dokumen mentah (termasuk isDeleted === true)
 * agar tidak menduplikasi maupun mengembalikan transaksi yang sudah di-soft-delete.
 */
export async function ensureSeededData(): Promise<SeedExecutionResult> {
  const integrity = verifySeedIntegrity();
  if (!integrity.ok) {
    return {
      seededCount: 0,
      skippedDeletedCount: 0,
      alreadySeeded: false,
      usingLocalFallback: false,
      errorMessage: integrity.errors[0] || 'Verifikasi seed gagal.',
    };
  }

  if (!isFirebaseConfigured()) {
    const changed = mergeSeedIntoLocalCache();
    return {
      seededCount: changed,
      skippedDeletedCount: 0,
      alreadySeeded: changed === 0,
      usingLocalFallback: true,
    };
  }

  try {
    const db = getFirestoreDb();
    const txCol = collection(db, COLLECTIONS.TRANSACTIONS);
    const catCol = collection(db, COLLECTIONS.CATEGORIES);

    const txSeedQuery = query(
      txCol,
      where(documentId(), '>=', 'mm-001'),
      where(documentId(), '<=', 'mm-132')
    );
    const [txSnap, catSnap] = await Promise.all([getDocs(txSeedQuery), getDocs(catCol)]);

    const existingTxMap = new Map<string, Record<string, unknown>>();
    txSnap.docs.forEach((d) => {
      existingTxMap.set(d.id, d.data() as Record<string, unknown>);
    });
    const existingCatMap = new Map<string, Record<string, unknown>>();
    catSnap.docs.forEach((d) => {
      existingCatMap.set(d.id, d.data() as Record<string, unknown>);
    });

    const seedTransactions = buildSeedTransactions(ADMIN_HASH);
    let skippedDeletedCount = 0;

    const txToUpsert = seedTransactions.filter((item) => {
      const existing = existingTxMap.get(item.id);
      if (!existing) return true;
      if (existing.isDeleted === true) {
        skippedDeletedCount += 1;
        return false;
      }
      if (existing.manuallyEdited === true) return false;
      return existing.seedVersion !== SEED_VERSION;
    });

    const catsToUpsert = DEFAULT_CATEGORIES.filter((cat) => {
      const existing = existingCatMap.get(cat.id);
      if (!existing) return true;
      return existing.color !== cat.color || existing.icon !== cat.icon;
    });

    if (txToUpsert.length === 0 && catsToUpsert.length === 0) {
      mergeSeedIntoLocalCache();
      return {
        seededCount: 0,
        skippedDeletedCount,
        alreadySeeded: true,
        usingLocalFallback: false,
      };
    }

    const batch = writeBatch(db);
    const nowISO = new Date().toISOString();

    for (const cat of catsToUpsert) {
      batch.set(
        doc(catCol, cat.id),
        {
          ...cat,
          createdAt: (existingCatMap.get(cat.id)?.createdAt as string) || nowISO,
          adminHash: ADMIN_HASH,
        },
        { merge: true }
      );
    }

    for (const tx of txToUpsert) {
      batch.set(
        doc(txCol, tx.id),
        {
          ...tx,
          adminHash: ADMIN_HASH,
        },
        { merge: true }
      );
    }

    await batch.commit();
    mergeSeedIntoLocalCache();

    return {
      seededCount: txToUpsert.length,
      skippedDeletedCount,
      alreadySeeded: false,
      usingLocalFallback: false,
    };
  } catch (err) {
    mergeSeedIntoLocalCache();
    return {
      seededCount: 0,
      skippedDeletedCount: 0,
      alreadySeeded: false,
      usingLocalFallback: true,
      errorMessage: err instanceof Error ? err.message : 'Gagal terhubung ke Firestore.',
    };
  }
}

/**
 * Windowed real-time subscription: mendengarkan transaksi dari `windowStartMs` ke depan
 * beserta `snapshot.metadata.hasPendingWrites` untuk indikator sinkronisasi non-intrusif.
 */
export function subscribeTransactionsWindow(
  windowStartMs: number,
  onData: (items: TransactionItem[], meta: WindowSnapshotMeta) => void,
  onError: (err: Error) => void
): Unsubscribe {
  if (!isFirebaseConfigured()) {
    const cached =
      readLocalCache<TransactionItem>(LOCAL_TX_CACHE_KEY) ?? buildSeedTransactions(ADMIN_HASH);
    writeLocalCache(LOCAL_TX_CACHE_KEY, cached);
    onData(
      cached
        .filter((t) => t.isDeleted !== true && t.timestampMs >= windowStartMs)
        .sort((a, b) => b.timestampMs - a.timestampMs),
      { hasPendingWrites: false }
    );
    return () => undefined;
  }

  const db = getFirestoreDb();
  const txCol = collection(db, COLLECTIONS.TRANSACTIONS);
  let disposed = false;
  let activeUnsub: Unsubscribe | null = null;

  const attachListener = (useCompositeQuery: boolean) => {
    if (disposed) return;

    const constraints: QueryConstraint[] = useCompositeQuery
      ? [
          where('isDeleted', '==', false),
          where('timestampMs', '>=', windowStartMs),
          orderBy('timestampMs', 'desc'),
        ]
      : [where('timestampMs', '>=', windowStartMs), orderBy('timestampMs', 'desc')];

    const windowedQuery = query(txCol, ...constraints);

    activeUnsub = onSnapshot(
      windowedQuery,
      { includeMetadataChanges: true },
      (snapshot) => {
        if (disposed) return;
        const active = snapshot.docs
          .map((d) => normalizeTransaction(d.id, d.data() as Record<string, unknown>))
          .filter((t) => t.isDeleted !== true)
          .sort((a, b) => b.timestampMs - a.timestampMs);

        mergeWindowIntoLocalCache(windowStartMs, active);
        onData(active, { hasPendingWrites: snapshot.metadata.hasPendingWrites });
      },
      (error) => {
        if (disposed) return;
        if (useCompositeQuery && isMissingIndexError(error)) {
          if (activeUnsub) activeUnsub();
          attachListener(false);
          return;
        }

        const cached = readLocalCache<TransactionItem>(LOCAL_TX_CACHE_KEY);
        if (cached && cached.length > 0) {
          onData(
            cached
              .filter((t) => t.isDeleted !== true && t.timestampMs >= windowStartMs)
              .sort((a, b) => b.timestampMs - a.timestampMs),
            { hasPendingWrites: false }
          );
        }
        onError(error);
      }
    );
  };

  attachListener(true);

  return () => {
    disposed = true;
    if (activeUnsub) activeUnsub();
  };
}

/**
 * Listener real-time khusus transaksi berstatus draft (`isDraft == true`)
 * agar selalu tampil & ikut terbawa lintas bulan tanpa terikat batas window tanggal.
 */
export function subscribeDraftTransactions(
  onData: (items: TransactionItem[], meta: WindowSnapshotMeta) => void,
  onError: (err: Error) => void
): Unsubscribe {
  if (!isFirebaseConfigured()) {
    const cached = readLocalCache<TransactionItem>(LOCAL_TX_CACHE_KEY) ?? [];
    onData(
      cached
        .filter((t) => t.isDeleted !== true && t.isDraft === true)
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
      { hasPendingWrites: false }
    );
    return () => undefined;
  }

  const db = getFirestoreDb();
  const txCol = collection(db, COLLECTIONS.TRANSACTIONS);
  const draftQuery = query(txCol, where('isDraft', '==', true));

  return onSnapshot(
    draftQuery,
    { includeMetadataChanges: true },
    (snapshot) => {
      const drafts = snapshot.docs
        .map((d) => normalizeTransaction(d.id, d.data() as Record<string, unknown>))
        .filter((t) => t.isDeleted !== true && t.isDraft === true)
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

      upsertItemsIntoLocalCache(drafts);
      onData(drafts, { hasPendingWrites: snapshot.metadata.hasPendingWrites });
    },
    (error) => {
      const cached = readLocalCache<TransactionItem>(LOCAL_TX_CACHE_KEY);
      if (cached && cached.length > 0) {
        onData(
          cached
            .filter((t) => t.isDeleted !== true && t.isDraft === true)
            .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
          { hasPendingWrites: false }
        );
      }
      onError(error);
    }
  );
}

/**
 * Memuat transaksi untuk rentang waktu tertentu secara on-demand (mis. bulan lawas atau filter tanggal).
 */
export async function fetchTransactionsInRange(
  startMs: number,
  endMs: number | null,
  strictServer = false
): Promise<TransactionItem[]> {
  if (strictServer && typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new Error('Tidak ada koneksi internet.');
  }

  if (!isFirebaseConfigured()) {
    if (strictServer) {
      throw new Error('Koneksi server belum tersedia.');
    }
    const cached =
      readLocalCache<TransactionItem>(LOCAL_TX_CACHE_KEY) ?? buildSeedTransactions(ADMIN_HASH);
    return cached
      .filter(
        (t) =>
          t.isDeleted !== true &&
          t.timestampMs >= startMs &&
          (endMs === null || t.timestampMs < endMs)
      )
      .sort((a, b) => b.timestampMs - a.timestampMs);
  }

  const db = getFirestoreDb();
  const txCol = collection(db, COLLECTIONS.TRANSACTIONS);

  const runQuery = async (useCompositeQuery: boolean) => {
    const constraints: QueryConstraint[] = [];
    if (useCompositeQuery) {
      constraints.push(where('isDeleted', '==', false));
    }
    constraints.push(where('timestampMs', '>=', startMs));
    if (endMs !== null) {
      constraints.push(where('timestampMs', '<', endMs));
    }
    constraints.push(orderBy('timestampMs', 'desc'));
    const q = query(txCol, ...constraints);
    return strictServer ? getDocsFromServer(q) : getDocs(q);
  };

  try {
    let snapshot;
    try {
      snapshot = await runQuery(true);
    } catch (err) {
      if (!isMissingIndexError(err)) throw err;
      snapshot = await runQuery(false);
    }

    const active = snapshot.docs
      .map((d) => normalizeTransaction(d.id, d.data() as Record<string, unknown>))
      .filter((t) => t.isDeleted !== true)
      .sort((a, b) => b.timestampMs - a.timestampMs);

    mergeRangeIntoLocalCache(startMs, endMs, active);
    return active;
  } catch (err) {
    if (strictServer) {
      throw err;
    }
    const cached = readLocalCache<TransactionItem>(LOCAL_TX_CACHE_KEY);
    if (cached && cached.length > 0) {
      return cached
        .filter(
          (t) =>
            t.isDeleted !== true &&
            t.timestampMs >= startMs &&
            (endMs === null || t.timestampMs < endMs)
        )
        .sort((a, b) => b.timestampMs - a.timestampMs);
    }
    throw err;
  }
}

/**
 * Memuat histori transaksi di luar window 3 bulan secara bertahap berbasis kursor (`limit` + `startAfter`).
 */
export async function fetchHistoricalTransactionsPage(
  beforeMs: number,
  pageSize = 60,
  cursor: FirestoreCursor = null
): Promise<HistoricalPageResult> {
  if (!isFirebaseConfigured()) {
    const cached =
      readLocalCache<TransactionItem>(LOCAL_TX_CACHE_KEY) ?? buildSeedTransactions(ADMIN_HASH);
    const sorted = cached
      .filter((t) => t.isDeleted !== true && t.timestampMs < beforeMs)
      .sort((a, b) => b.timestampMs - a.timestampMs);

    const offset = typeof cursor === 'number' ? cursor : 0;
    const slice = sorted.slice(offset, offset + pageSize);
    const nextOffset = offset + slice.length;
    return {
      items: slice,
      nextCursor: nextOffset < sorted.length ? nextOffset : null,
      hasMore: nextOffset < sorted.length,
    };
  }

  const db = getFirestoreDb();
  const txCol = collection(db, COLLECTIONS.TRANSACTIONS);
  const snapshotCursor =
    cursor && typeof cursor !== 'number' ? cursor : null;

  const runPagedQuery = async (useCompositeQuery: boolean) => {
    const constraints: QueryConstraint[] = [];
    if (useCompositeQuery) {
      constraints.push(where('isDeleted', '==', false));
    }
    constraints.push(where('timestampMs', '<', beforeMs));
    constraints.push(orderBy('timestampMs', 'desc'));
    if (snapshotCursor) {
      constraints.push(startAfter(snapshotCursor));
    }
    constraints.push(limit(pageSize));
    return getDocs(query(txCol, ...constraints));
  };

  let snapshot;
  try {
    snapshot = await runPagedQuery(true);
  } catch (err) {
    if (!isMissingIndexError(err)) throw err;
    snapshot = await runPagedQuery(false);
  }

  const active = snapshot.docs
    .map((d) => normalizeTransaction(d.id, d.data() as Record<string, unknown>))
    .filter((t) => t.isDeleted !== true)
    .sort((a, b) => b.timestampMs - a.timestampMs);

  upsertItemsIntoLocalCache(active);

  const lastDoc = snapshot.docs[snapshot.docs.length - 1] ?? null;
  const hasMore = snapshot.docs.length === pageSize && lastDoc !== null;

  return {
    items: active,
    nextCursor: hasMore ? lastDoc : null,
    hasMore,
  };
}

/**
 * Memuat seluruh transaksi aktif sebelum `beforeMs` secara on-demand (mis. filter rentang terbuka).
 */
export async function fetchTransactionsBefore(
  beforeMs: number
): Promise<TransactionItem[]> {
  if (!isFirebaseConfigured()) {
    const cached =
      readLocalCache<TransactionItem>(LOCAL_TX_CACHE_KEY) ?? buildSeedTransactions(ADMIN_HASH);
    return cached
      .filter((t) => t.isDeleted !== true && t.timestampMs < beforeMs)
      .sort((a, b) => b.timestampMs - a.timestampMs);
  }

  const db = getFirestoreDb();
  const txCol = collection(db, COLLECTIONS.TRANSACTIONS);

  const runQuery = async (useCompositeQuery: boolean) => {
    const constraints: QueryConstraint[] = useCompositeQuery
      ? [
          where('isDeleted', '==', false),
          where('timestampMs', '<', beforeMs),
          orderBy('timestampMs', 'desc'),
        ]
      : [where('timestampMs', '<', beforeMs), orderBy('timestampMs', 'desc')];
    return getDocs(query(txCol, ...constraints));
  };

  let snapshot;
  try {
    snapshot = await runQuery(true);
  } catch (err) {
    if (!isMissingIndexError(err)) throw err;
    snapshot = await runQuery(false);
  }

  const active = snapshot.docs
    .map((d) => normalizeTransaction(d.id, d.data() as Record<string, unknown>))
    .filter((t) => t.isDeleted !== true)
    .sort((a, b) => b.timestampMs - a.timestampMs);

  mergeRangeIntoLocalCache(0, beforeMs, active);
  return active;
}

export interface CarryOverResult {
  carryOver: number;
  fallbackItemsBefore?: TransactionItem[];
}

/**
 * Menghitung kumulatif Saldo Lalu (`timestampMs < targetMs`) langsung di server Firestore
 * memakai `getAggregateFromServer`. Fallback aman ke query range tunggal bila index komposit belum dideploy.
 */
export async function fetchCarryOverBefore(
  targetMs: number,
  strictServer = false
): Promise<CarryOverResult> {
  if (strictServer && typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new Error('Tidak ada koneksi internet.');
  }

  if (!isFirebaseConfigured()) {
    if (strictServer) {
      throw new Error('Koneksi server belum tersedia.');
    }
    const cached =
      readLocalCache<TransactionItem>(LOCAL_TX_CACHE_KEY) ?? buildSeedTransactions(ADMIN_HASH);
    let carryOver = 0;
    for (const tx of cached) {
      if (
        tx.isDeleted !== true &&
        tx.isDraft !== true &&
        tx.excludeFromReport !== true &&
        tx.timestampMs < targetMs
      ) {
        carryOver += tx.type === 'income' ? tx.amount : -tx.amount;
      }
    }
    return { carryOver };
  }

  const db = getFirestoreDb();
  const txCol = collection(db, COLLECTIONS.TRANSACTIONS);

  try {
    const incomeQuery = query(
      txCol,
      where('isDeleted', '==', false),
      where('type', '==', 'income'),
      where('timestampMs', '<', targetMs)
    );
    const expenseQuery = query(
      txCol,
      where('isDeleted', '==', false),
      where('type', '==', 'expense'),
      where('timestampMs', '<', targetMs)
    );
    const excludedQuery = query(txCol, where('excludeFromReport', '==', true));
    const draftQuery = query(txCol, where('isDraft', '==', true));

    const [incomeSnap, expenseSnap, excludedSnap, draftSnap] = await Promise.all([
      getAggregateFromServer(incomeQuery, { total: sum('amount') }),
      getAggregateFromServer(expenseQuery, { total: sum('amount') }),
      strictServer ? getDocsFromServer(excludedQuery) : getDocs(excludedQuery),
      strictServer ? getDocsFromServer(draftQuery) : getDocs(draftQuery),
    ]);

    const nonReportDocs = new Map<string, TransactionItem>();
    for (const d of excludedSnap.docs) {
      nonReportDocs.set(d.id, normalizeTransaction(d.id, d.data() as Record<string, unknown>));
    }
    for (const d of draftSnap.docs) {
      nonReportDocs.set(d.id, normalizeTransaction(d.id, d.data() as Record<string, unknown>));
    }

    let adjustment = 0;
    for (const tx of nonReportDocs.values()) {
      if (tx.isDeleted !== true && tx.timestampMs < targetMs) {
        adjustment += tx.type === 'income' ? -tx.amount : tx.amount;
      }
    }

    const totalIncome = Number(incomeSnap.data().total ?? 0);
    const totalExpense = Number(expenseSnap.data().total ?? 0);
    return { carryOver: Math.round(totalIncome - totalExpense + adjustment) };
  } catch (err) {
    if (!isMissingIndexError(err)) {
      if (strictServer) {
        throw err;
      }
      const cached = readLocalCache<TransactionItem>(LOCAL_TX_CACHE_KEY);
      if (cached && cached.length > 0) {
        let carryOver = 0;
        for (const tx of cached) {
          if (
            tx.isDeleted !== true &&
            tx.isDraft !== true &&
            tx.excludeFromReport !== true &&
            tx.timestampMs < targetMs
          ) {
            carryOver += tx.type === 'income' ? tx.amount : -tx.amount;
          }
        }
        return { carryOver };
      }
      throw err;
    }

    // Composite index belum tersedia: fallback single-field query sekali saja
    const itemsBefore = await fetchTransactionsBefore(targetMs);
    let carryOver = 0;
    for (const tx of itemsBefore) {
      if (tx.isDraft === true || tx.excludeFromReport === true) continue;
      carryOver += tx.type === 'income' ? tx.amount : -tx.amount;
    }
    return { carryOver, fallbackItemsBefore: itemsBefore };
  }
}

export function subscribeCategories(
  onData: (items: CategoryItem[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  if (!isFirebaseConfigured()) {
    const cached = readLocalCache<CategoryItem>(LOCAL_CAT_CACHE_KEY) ?? DEFAULT_CATEGORIES;
    writeLocalCache(LOCAL_CAT_CACHE_KEY, cached);
    onData(
      cached
        .filter((c) => c.isDeleted !== true)
        .sort((a, b) => (a.order ?? 99) - (b.order ?? 99))
    );
    return () => undefined;
  }

  const db = getFirestoreDb();
  const catCol = collection(db, COLLECTIONS.CATEGORIES);

  return onSnapshot(
    catCol,
    (snapshot) => {
      const list = snapshot.docs.map((d) =>
        normalizeCategory(d.id, d.data() as Record<string, unknown>)
      );
      const merged = list.length > 0 ? list : DEFAULT_CATEGORIES;
      writeLocalCache(LOCAL_CAT_CACHE_KEY, merged);
      onData(
        merged
          .filter((c) => c.isDeleted !== true)
          .sort((a, b) => (a.order ?? 99) - (b.order ?? 99))
      );
    },
    (error) => {
      const cached = readLocalCache<CategoryItem>(LOCAL_CAT_CACHE_KEY) ?? DEFAULT_CATEGORIES;
      onData(cached.filter((c) => c.isDeleted !== true));
      onError(error);
    }
  );
}

export function generateTransactionId(): string {
  return `tx-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export interface TransactionInput {
  clientId?: string;
  type: TransactionType;
  amount: number;
  category: string;
  account: AccountSource;
  note: string;
  description?: string;
  dateStr: string; // YYYY-MM-DD
  timeStr: string; // HH:mm or HH:mm:ss
  excludeFromReport?: boolean;
  isDraft?: boolean;
}

export async function createTransaction(
  input: TransactionInput,
  adminHash: string
): Promise<TransactionItem> {
  const writeHash = resolveWriteAdminHash(adminHash);
  const { dateISO, timestampMs } = buildWIBTimestamp(input.dateStr, input.timeStr);
  const nowISO = new Date().toISOString();
  const id = input.clientId || generateTransactionId();

  const payload: TransactionItem = {
    id,
    type: input.type,
    amount: Math.round(input.amount),
    category: input.category,
    account: input.account,
    note: input.note.trim(),
    description: (input.description ?? '').trim(),
    dateISO,
    timestampMs,
    isDeleted: false,
    deletedAt: null,
    createdAt: nowISO,
    updatedAt: nowISO,
    adminHash: writeHash,
    excludeFromReport: input.excludeFromReport === true,
    isDraft: input.isDraft === true,
  };

  if (!isFirebaseConfigured()) {
    const cached = readLocalCache<TransactionItem>(LOCAL_TX_CACHE_KEY) ?? [];
    writeLocalCache(LOCAL_TX_CACHE_KEY, [payload, ...cached]);
    return payload;
  }

  const db = getFirestoreDb();
  await setDoc(doc(db, COLLECTIONS.TRANSACTIONS, id), payload);
  return payload;
}

export async function updateTransaction(
  id: string,
  input: TransactionInput,
  adminHash: string
): Promise<void> {
  const writeHash = resolveWriteAdminHash(adminHash);
  const { dateISO, timestampMs } = buildWIBTimestamp(input.dateStr, input.timeStr);
  const nowISO = new Date().toISOString();

  const patch = {
    type: input.type,
    amount: Math.round(input.amount),
    category: input.category,
    account: input.account,
    note: input.note.trim(),
    description: (input.description ?? '').trim(),
    dateISO,
    timestampMs,
    updatedAt: nowISO,
    manuallyEdited: true,
    adminHash: writeHash,
    excludeFromReport: input.excludeFromReport === true,
    isDraft: input.isDraft === true,
  };

  if (!isFirebaseConfigured()) {
    const cached = readLocalCache<TransactionItem>(LOCAL_TX_CACHE_KEY) ?? [];
    const next = cached.map((item) => (item.id === id ? { ...item, ...patch } : item));
    writeLocalCache(LOCAL_TX_CACHE_KEY, next);
    return;
  }

  const db = getFirestoreDb();
  await updateDoc(doc(db, COLLECTIONS.TRANSACTIONS, id), patch);
}

export async function softDeleteTransaction(id: string, adminHash: string): Promise<void> {
  const writeHash = resolveWriteAdminHash(adminHash);
  const nowISO = new Date().toISOString();
  const patch = {
    isDeleted: true,
    deletedAt: nowISO,
    updatedAt: nowISO,
    adminHash: writeHash,
  };

  if (!isFirebaseConfigured()) {
    const cached = readLocalCache<TransactionItem>(LOCAL_TX_CACHE_KEY) ?? [];
    const next = cached.map((item) => (item.id === id ? { ...item, ...patch } : item));
    writeLocalCache(LOCAL_TX_CACHE_KEY, next);
    return;
  }

  const db = getFirestoreDb();
  await updateDoc(doc(db, COLLECTIONS.TRANSACTIONS, id), patch);
}

export async function createCategory(
  input: { name: string; icon: CategoryIconKey; color: CategoryColorKey },
  adminHash: string,
  order: number
): Promise<CategoryItem> {
  const writeHash = resolveWriteAdminHash(adminHash);
  const safeName = input.name.trim().slice(0, 15);
  const slug = safeName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  const id = `cat-${slug || Date.now()}`;
  const nowISO = new Date().toISOString();

  const item: CategoryItem = {
    id,
    name: safeName,
    icon: input.icon,
    color: input.color,
    isDefault: false,
    isDeleted: false,
    order,
    createdAt: nowISO,
    adminHash: writeHash,
  };

  if (!isFirebaseConfigured()) {
    const cached = readLocalCache<CategoryItem>(LOCAL_CAT_CACHE_KEY) ?? DEFAULT_CATEGORIES;
    const exists = cached.some((c) => c.id === id);
    writeLocalCache(
      LOCAL_CAT_CACHE_KEY,
      exists ? cached.map((c) => (c.id === id ? item : c)) : [...cached, item]
    );
    return item;
  }

  const db = getFirestoreDb();
  await setDoc(doc(db, COLLECTIONS.CATEGORIES, id), item);
  return item;
}

/**
 * Edit cepat kategori kustom (bukan kategori bawaan default) dengan rollback aman
 * apabila sinkronisasi batch ke dokumen transaksi gagal.
 */
export async function updateCategory(
  existing: CategoryItem,
  input: { name: string; icon: CategoryIconKey; color: CategoryColorKey },
  adminHash: string
): Promise<CategoryItem> {
  const writeHash = resolveWriteAdminHash(adminHash);
  const isProtectedDefault =
    existing.isDefault ||
    DEFAULT_CATEGORIES.some(
      (d) =>
        d.id === existing.id ||
        d.name.toLowerCase() === existing.name.trim().toLowerCase()
    );
  if (isProtectedDefault) {
    throw new Error('Kategori bawaan tidak dapat diubah.');
  }

  const nextName = input.name.trim().slice(0, 15);
  const updated: CategoryItem = {
    ...existing,
    name: nextName,
    icon: input.icon,
    color: input.color,
    adminHash: writeHash,
  };
  const nameChanged = existing.name !== nextName;

  if (!isFirebaseConfigured()) {
    const cachedCats =
      readLocalCache<CategoryItem>(LOCAL_CAT_CACHE_KEY) ?? DEFAULT_CATEGORIES;
    writeLocalCache(
      LOCAL_CAT_CACHE_KEY,
      cachedCats.map((c) => (c.id === existing.id ? updated : c))
    );

    if (nameChanged) {
      const cachedTx = readLocalCache<TransactionItem>(LOCAL_TX_CACHE_KEY) ?? [];
      const nowISO = new Date().toISOString();
      writeLocalCache(
        LOCAL_TX_CACHE_KEY,
        cachedTx.map((tx) =>
          tx.category === existing.name
            ? { ...tx, category: nextName, updatedAt: nowISO, adminHash: writeHash }
            : tx
        )
      );
    }
    return updated;
  }

  const db = getFirestoreDb();
  const catRef = doc(db, COLLECTIONS.CATEGORIES, existing.id);
  await updateDoc(catRef, {
    name: nextName,
    icon: input.icon,
    color: input.color,
    adminHash: writeHash,
  });

  if (nameChanged) {
    const committedRefs: DocumentReference[] = [];
    try {
      const txCol = collection(db, COLLECTIONS.TRANSACTIONS);
      const matchingQuery = query(txCol, where('category', '==', existing.name));
      const snap = await getDocs(matchingQuery);
      if (!snap.empty) {
        const nowISO = new Date().toISOString();
        const CHUNK_SIZE = 450;
        for (let i = 0; i < snap.docs.length; i += CHUNK_SIZE) {
          const batch = writeBatch(db);
          const slice = snap.docs.slice(i, i + CHUNK_SIZE);
          for (const d of slice) {
            batch.update(d.ref, {
              category: nextName,
              updatedAt: nowISO,
              adminHash: writeHash,
            });
          }
          await batch.commit();
          for (const d of slice) {
            committedRefs.push(d.ref);
          }
        }
      }
    } catch (err) {
      // Best-effort rollback kategori & batch yang sempat terkirim
      try {
        await updateDoc(catRef, {
          name: existing.name,
          icon: existing.icon,
          color: existing.color,
          adminHash: writeHash,
        });
        if (committedRefs.length > 0) {
          const rollbackISO = new Date().toISOString();
          for (let i = 0; i < committedRefs.length; i += 450) {
            const rb = writeBatch(db);
            for (const ref of committedRefs.slice(i, i + 450)) {
              rb.update(ref, {
                category: existing.name,
                updatedAt: rollbackISO,
                adminHash: writeHash,
              });
            }
            await rb.commit();
          }
        }
      } catch {
        // Ignore rollback failure and rethrow original error
      }
      throw err;
    }
  }

  return updated;
}

/**
 * Hapus (soft-delete sesuai aturan Firestore) kategori kustom milik Admin dan
 * migrasikan otomatis seluruh transaksi yang memakainya ke kategori `Lainnya`
 * dengan `adminHash` wajib dan rollback aman jika ada tahap yang gagal.
 */
export async function deleteCategoryAndMigrate(
  existing: CategoryItem,
  adminHash: string
): Promise<{ migratedCount: number }> {
  const writeHash = resolveWriteAdminHash(adminHash);
  const isProtectedDefault =
    existing.isDefault ||
    DEFAULT_CATEGORIES.some(
      (d) =>
        d.id === existing.id ||
        d.name.toLowerCase() === existing.name.trim().toLowerCase()
    );

  if (isProtectedDefault) {
    throw new Error('Kategori bawaan tidak dapat dihapus.');
  }

  const nowISO = new Date().toISOString();

  if (!isFirebaseConfigured()) {
    const cachedCats =
      readLocalCache<CategoryItem>(LOCAL_CAT_CACHE_KEY) ?? DEFAULT_CATEGORIES;
    writeLocalCache(
      LOCAL_CAT_CACHE_KEY,
      cachedCats.map((c) =>
        c.id === existing.id ? { ...c, isDeleted: true, adminHash: writeHash } : c
      )
    );

    const cachedTx = readLocalCache<TransactionItem>(LOCAL_TX_CACHE_KEY) ?? [];
    let migratedCount = 0;
    const nextTx = cachedTx.map((tx) => {
      if (tx.category === existing.name) {
        migratedCount += 1;
        return { ...tx, category: 'Lainnya', updatedAt: nowISO, adminHash: writeHash };
      }
      return tx;
    });
    writeLocalCache(LOCAL_TX_CACHE_KEY, nextTx);
    return { migratedCount };
  }

  const db = getFirestoreDb();
  const txCol = collection(db, COLLECTIONS.TRANSACTIONS);
  const matchingQuery = query(txCol, where('category', '==', existing.name));
  const snap = await getDocs(matchingQuery);

  let migratedCount = 0;
  const committedRefs: DocumentReference[] = [];

  try {
    if (!snap.empty) {
      const CHUNK_SIZE = 450;
      for (let i = 0; i < snap.docs.length; i += CHUNK_SIZE) {
        const batch = writeBatch(db);
        const slice = snap.docs.slice(i, i + CHUNK_SIZE);
        for (const d of slice) {
          const data = d.data() as Record<string, unknown>;
          if (data.isDeleted !== true) {
            migratedCount += 1;
          }
          batch.update(d.ref, {
            category: 'Lainnya',
            updatedAt: nowISO,
            adminHash: writeHash,
          });
        }
        await batch.commit();
        for (const d of slice) {
          committedRefs.push(d.ref);
        }
      }
    }

    await updateDoc(doc(db, COLLECTIONS.CATEGORIES, existing.id), {
      isDeleted: true,
      deletedAt: nowISO,
      adminHash: writeHash,
    });
  } catch (err) {
    // Best-effort rollback jika migrasi batch / soft-delete kategori gagal di tengah
    if (committedRefs.length > 0) {
      try {
        const rollbackISO = new Date().toISOString();
        for (let i = 0; i < committedRefs.length; i += 450) {
          const rb = writeBatch(db);
          for (const ref of committedRefs.slice(i, i + 450)) {
            rb.update(ref, {
              category: existing.name,
              updatedAt: rollbackISO,
              adminHash: writeHash,
            });
          }
          await rb.commit();
        }
      } catch {
        // Ignore rollback failure and surface original error
      }
    }
    throw err;
  }

  // Sinkronkan juga cache lokal agar tetap konsisten saat offline
  const cachedCats = readLocalCache<CategoryItem>(LOCAL_CAT_CACHE_KEY);
  if (cachedCats) {
    writeLocalCache(
      LOCAL_CAT_CACHE_KEY,
      cachedCats.map((c) =>
        c.id === existing.id ? { ...c, isDeleted: true, adminHash: writeHash } : c
      )
    );
  }
  const cachedTx = readLocalCache<TransactionItem>(LOCAL_TX_CACHE_KEY);
  if (cachedTx) {
    writeLocalCache(
      LOCAL_TX_CACHE_KEY,
      cachedTx.map((tx) =>
        tx.category === existing.name
          ? { ...tx, category: 'Lainnya', updatedAt: nowISO, adminHash: writeHash }
          : tx
      )
    );
  }

  return { migratedCount };
}
