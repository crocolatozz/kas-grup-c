import {
  collection,
  doc,
  documentId,
  getDocs,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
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
    isDeleted: data.isDeleted === true,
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

function mergeSeedIntoLocalCache(forceOverwriteNonDeleted: boolean): number {
  const existing = readLocalCache<TransactionItem>(LOCAL_TX_CACHE_KEY) ?? [];
  const existingMap = new Map(existing.map((item) => [item.id, item]));
  const seedTransactions = buildSeedTransactions(ADMIN_HASH);
  let changed = 0;

  for (const tx of seedTransactions) {
    const prev = existingMap.get(tx.id);
    if (prev?.isDeleted === true) continue;
    if (!prev || forceOverwriteNonDeleted || (!prev.manuallyEdited && prev.seedVersion !== SEED_VERSION)) {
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
    const changed = mergeSeedIntoLocalCache(false);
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
      mergeSeedIntoLocalCache(false);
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
    mergeSeedIntoLocalCache(false);

    return {
      seededCount: txToUpsert.length,
      skippedDeletedCount,
      alreadySeeded: false,
      usingLocalFallback: false,
    };
  } catch (err) {
    mergeSeedIntoLocalCache(false);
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
 * Aksi eksplisit Admin untuk melakukan upsert deterministik 132 dokumen seed
 * ke Firestore sambil tetap menghormati dokumen yang sudah di-soft-delete (`isDeleted === true`).
 */
export async function resyncSeedToFirestore(
  adminHash: string
): Promise<SeedExecutionResult> {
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
    const changed = mergeSeedIntoLocalCache(true);
    return {
      seededCount: changed,
      skippedDeletedCount: 0,
      alreadySeeded: false,
      usingLocalFallback: true,
    };
  }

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
  const existingCatIds = new Set<string>(catSnap.docs.map((d) => d.id));

  const seedTransactions = buildSeedTransactions(adminHash);
  let skippedDeletedCount = 0;

  const txToUpsert = seedTransactions.filter((item) => {
    const existing = existingTxMap.get(item.id);
    if (existing?.isDeleted === true) {
      skippedDeletedCount += 1;
      return false;
    }
    return true;
  });

  const missingCats = DEFAULT_CATEGORIES.filter((cat) => !existingCatIds.has(cat.id));
  const batch = writeBatch(db);
  const nowISO = new Date().toISOString();

  for (const cat of missingCats) {
    batch.set(
      doc(catCol, cat.id),
      {
        ...cat,
        createdAt: nowISO,
        adminHash,
      },
      { merge: true }
    );
  }

  for (const tx of txToUpsert) {
    batch.set(
      doc(txCol, tx.id),
      {
        ...tx,
        manuallyEdited: false,
        adminHash,
      },
      { merge: true }
    );
  }

  await batch.commit();
  mergeSeedIntoLocalCache(true);

  return {
    seededCount: txToUpsert.length,
    skippedDeletedCount,
    alreadySeeded: false,
    usingLocalFallback: false,
  };
}

export function subscribeTransactions(
  onData: (items: TransactionItem[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  if (!isFirebaseConfigured()) {
    const cached =
      readLocalCache<TransactionItem>(LOCAL_TX_CACHE_KEY) ?? buildSeedTransactions(ADMIN_HASH);
    writeLocalCache(LOCAL_TX_CACHE_KEY, cached);
    onData(cached.filter((t) => !t.isDeleted).sort((a, b) => b.timestampMs - a.timestampMs));
    return () => undefined;
  }

  const db = getFirestoreDb();
  const txCol = collection(db, COLLECTIONS.TRANSACTIONS);

  return onSnapshot(
    txCol,
    (snapshot) => {
      const all: TransactionItem[] = snapshot.docs.map((d) =>
        normalizeTransaction(d.id, d.data() as Record<string, unknown>)
      );
      writeLocalCache(LOCAL_TX_CACHE_KEY, all);
      const active = all
        .filter((t) => t.isDeleted !== true)
        .sort((a, b) => b.timestampMs - a.timestampMs);
      onData(active);
    },
    (error) => {
      const cached = readLocalCache<TransactionItem>(LOCAL_TX_CACHE_KEY);
      if (cached && cached.length > 0) {
        onData(
          cached
            .filter((t) => t.isDeleted !== true)
            .sort((a, b) => b.timestampMs - a.timestampMs)
        );
      }
      onError(error);
    }
  );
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
}

export async function createTransaction(
  input: TransactionInput,
  adminHash: string
): Promise<TransactionItem> {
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
    adminHash,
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
    adminHash,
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
  const nowISO = new Date().toISOString();
  const patch = {
    isDeleted: true,
    deletedAt: nowISO,
    updatedAt: nowISO,
    adminHash,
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
  const slug = input.name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  const id = `cat-${slug || Date.now()}`;
  const nowISO = new Date().toISOString();

  const item: CategoryItem = {
    id,
    name: input.name.trim(),
    icon: input.icon,
    color: input.color,
    isDefault: false,
    isDeleted: false,
    order,
    createdAt: nowISO,
    adminHash,
  };

  if (!isFirebaseConfigured()) {
    const cached = readLocalCache<CategoryItem>(LOCAL_CAT_CACHE_KEY) ?? DEFAULT_CATEGORIES;
    writeLocalCache(LOCAL_CAT_CACHE_KEY, [...cached, item]);
    return item;
  }

  const db = getFirestoreDb();
  await setDoc(doc(db, COLLECTIONS.CATEGORIES, id), item);
  return item;
}
