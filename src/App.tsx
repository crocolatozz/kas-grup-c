import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AdminPinModal } from './components/AdminPinModal';
import { ChangelogModal } from './components/ChangelogModal';
import { FilterPage } from './components/FilterPage';
import { Header } from './components/Header';
import { PlusIcon } from './components/icons/AppIcons';
import { MonthPickerModal } from './components/MonthPickerModal';
import { MonthSummaryCard } from './components/MonthSummaryCard';
import { PWAInstallControl } from './components/PWAInstallControl';
import { SearchPage } from './components/SearchPage';
import { ToastContainer } from './components/ToastContainer';
import {
  TransactionModal,
  type TransactionModalMode,
} from './components/TransactionModal';
import { TransactionList } from './components/TransactionList';
import { UpdateModal } from './components/UpdateModal';
import { ADMIN_HASH } from './config/firebase';
import { APP_VERSION } from './config/version';
import { DEFAULT_CATEGORIES } from './data/seedData';
import { useAppUpdate } from './hooks/useAppUpdate';
import { useToast } from './hooks/useToast';
import {
  createCategory,
  createTransaction,
  ensureSeededData,
  generateTransactionId,
  softDeleteTransaction,
  subscribeCategories,
  subscribeTransactions,
  updateTransaction,
} from './services/firestoreService';
import type {
  AccountSource,
  CategoryColorKey,
  CategoryIconKey,
  CategoryItem,
  DateFilterState,
  FilteredSummary,
  MonthlySummary,
  TransactionItem,
  TransactionType,
} from './types/kas';
import { sha256Hex } from './utils/crypto';
import {
  buildWIBTimestamp,
  getCurrentWIBMonthYear,
  getMonthRangeWIB,
  getWIBComponents,
} from './utils/formatters';

const DEFAULT_DATE_FILTER: DateFilterState = {
  mode: 'all',
  singleDate: '',
  startDate: '',
  endDate: '',
};

const ADMIN_UNLOCK_STORAGE_KEY = 'kas_grup_c_admin_unlocked_v1';

function readPersistedAdminState(): boolean {
  try {
    const stored = localStorage.getItem(ADMIN_UNLOCK_STORAGE_KEY);
    if (stored === ADMIN_HASH) return true;
    if (stored !== null) {
      localStorage.removeItem(ADMIN_UNLOCK_STORAGE_KEY);
    }
    return false;
  } catch {
    return false;
  }
}

export default function App() {
  const { toasts, showToast, dismissToast } = useToast();
  const { updateState, dismissOptionalUpdate, applyUpdate } =
    useAppUpdate(showToast);

  // Data state + optimistic overlay keyed by transaction ID
  const [transactions, setTransactions] = useState<TransactionItem[]>([]);
  const [optimisticTxMap, setOptimisticTxMap] = useState<
    Record<string, TransactionItem>
  >({});
  const [categories, setCategories] = useState<CategoryItem[]>(DEFAULT_CATEGORIES);
  const [isLoading, setIsLoading] = useState(true);

  // Smooth auto-scroll target set strictly on user add/edit action
  const pendingScrollTxIdRef = useRef<string | null>(null);

  // Month navigation (anchored to +07:00)
  const currentWIB = useMemo(() => getCurrentWIBMonthYear(), []);
  const [selectedYear, setSelectedYear] = useState(currentWIB.year);
  const [selectedMonth, setSelectedMonth] = useState(currentWIB.monthIndex);
  const [isMonthPickerOpen, setIsMonthPickerOpen] = useState(false);

  // Full-page Search & Filter views
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | TransactionType>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [dateFilter, setDateFilter] = useState<DateFilterState>(DEFAULT_DATE_FILTER);

  // Changelog accordion modal
  const [isChangelogOpen, setIsChangelogOpen] = useState(false);

  // Admin state (permanent localStorage unlock ala Developer Mode Android)
  const [isAdmin, setIsAdmin] = useState<boolean>(() => readPersistedAdminState());
  const [verifiedAdminHash, setVerifiedAdminHash] = useState<string>(() =>
    readPersistedAdminState() ? ADMIN_HASH : ''
  );
  const [isPinModalOpen, setIsPinModalOpen] = useState(false);

  // Transaction modal state
  const [txModalOpen, setTxModalOpen] = useState(false);
  const [txModalMode, setTxModalMode] = useState<TransactionModalMode>('detail');
  const [activeTransaction, setActiveTransaction] = useState<TransactionItem | null>(
    null
  );

  // Firestore auto-seed + real-time listeners
  useEffect(() => {
    let active = true;
    let unsubTx: (() => void) | null = null;
    let unsubCat: (() => void) | null = null;

    async function init() {
      const seedResult = await ensureSeededData();
      if (!active) return;

      if (seedResult.seededCount > 0 && !seedResult.usingLocalFallback) {
        showToast(
          'success',
          `Auto-seed ${seedResult.seededCount} transaksi selesai`,
          'Data awal kas berhasil disinkronkan ke Firestore.'
        );
      } else if (seedResult.errorMessage) {
        showToast(
          'warning',
          'Menggunakan mode cache lokal',
          'Koneksi Firestore belum tersedia atau perlu konfigurasi API Key.'
        );
      }

      unsubTx = subscribeTransactions(
        (items) => {
          if (!active) return;
          setTransactions(items);
          setOptimisticTxMap((prev) => {
            const entries = Object.entries(prev);
            if (entries.length === 0) return prev;
            const snapshotById = new Map(items.map((item) => [item.id, item]));
            const next: Record<string, TransactionItem> = {};
            let changed = false;
            for (const [id, optTx] of entries) {
              const snap = snapshotById.get(id);
              if (optTx.isDeleted) {
                if (snap) {
                  next[id] = optTx;
                } else {
                  changed = true;
                }
              } else if (!snap || (snap.updatedAt || '') < (optTx.updatedAt || '')) {
                next[id] = optTx;
              } else {
                changed = true;
              }
            }
            return changed ? next : prev;
          });
          setIsLoading(false);
        },
        () => {
          if (!active) return;
          setIsLoading(false);
          showToast(
            'error',
            'Gangguan koneksi Firestore',
            'Menampilkan data cache terakhir.'
          );
        }
      );

      unsubCat = subscribeCategories(
        (cats) => {
          if (!active) return;
          setCategories(cats);
        },
        () => {
          // Keep default/cached categories silently if category listener fails
        }
      );
    }

    void init();

    return () => {
      active = false;
      if (unsubTx) unsubTx();
      if (unsubCat) unsubCat();
    };
  }, [showToast]);

  // Deduplicated transactions merged with optimistic local writes (prevents double-counting)
  const mergedTransactions = useMemo(() => {
    const map = new Map<string, TransactionItem>();
    for (const tx of transactions) {
      map.set(tx.id, tx);
    }
    for (const [id, optTx] of Object.entries(optimisticTxMap)) {
      if (optTx.isDeleted) {
        map.delete(id);
      } else {
        map.set(id, optTx);
      }
    }
    return Array.from(map.values()).sort((a, b) => b.timestampMs - a.timestampMs);
  }, [transactions, optimisticTxMap]);

  // Month switcher handlers
  const handlePrevMonth = () => {
    if (selectedMonth === 0) {
      setSelectedYear((y) => y - 1);
      setSelectedMonth(11);
    } else {
      setSelectedMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (selectedMonth === 11) {
      setSelectedYear((y) => y + 1);
      setSelectedMonth(0);
    } else {
      setSelectedMonth((m) => m + 1);
    }
  };

  // Cumulative carry-over & monthly summary
  const { monthTransactions, monthlySummary } = useMemo(() => {
    const { startMs, endMs } = getMonthRangeWIB(selectedYear, selectedMonth);

    let carryOver = 0;
    let income = 0;
    let expense = 0;
    const inMonth: TransactionItem[] = [];

    for (const tx of mergedTransactions) {
      if (tx.isDeleted === true) continue;

      if (tx.timestampMs < startMs) {
        carryOver += tx.type === 'income' ? tx.amount : -tx.amount;
      } else if (tx.timestampMs >= startMs && tx.timestampMs < endMs) {
        inMonth.push(tx);
        if (tx.type === 'income') {
          income += tx.amount;
        } else {
          expense += tx.amount;
        }
      }
    }

    const summary: MonthlySummary = {
      carryOver,
      income,
      expense,
      endingBalance: carryOver + income - expense,
    };

    return {
      monthTransactions: inMonth,
      monthlySummary: summary,
    };
  }, [mergedTransactions, selectedYear, selectedMonth]);

  const hasDateFilter =
    (dateFilter.mode === 'single' && Boolean(dateFilter.singleDate)) ||
    (dateFilter.mode === 'range' &&
      Boolean(dateFilter.startDate || dateFilter.endDate));

  const hasActiveFilter =
    typeFilter !== 'all' || categoryFilter !== 'all' || hasDateFilter;

  // Apply Type, Category, and Date filters
  // When a custom date/range filter is active, evaluate across all active transactions
  const filteredTransactions = useMemo(() => {
    const base = hasDateFilter
      ? mergedTransactions.filter((tx) => tx.isDeleted !== true)
      : monthTransactions;

    return base.filter((tx) => {
      if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
      if (
        categoryFilter !== 'all' &&
        tx.category.toLowerCase() !== categoryFilter.toLowerCase()
      ) {
        return false;
      }

      if (hasDateFilter) {
        const { dateStr } = getWIBComponents(tx.timestampMs);
        if (dateFilter.mode === 'single' && dateFilter.singleDate) {
          if (dateStr !== dateFilter.singleDate) return false;
        } else if (dateFilter.mode === 'range') {
          if (dateFilter.startDate && dateStr < dateFilter.startDate) return false;
          if (dateFilter.endDate && dateStr > dateFilter.endDate) return false;
        }
      }

      return true;
    });
  }, [
    mergedTransactions,
    monthTransactions,
    typeFilter,
    categoryFilter,
    dateFilter,
    hasDateFilter,
  ]);

  // Smooth scroll ONLY after explicit user add/edit action finishes & modal closes
  useEffect(() => {
    const targetId = pendingScrollTxIdRef.current;
    if (!targetId || txModalOpen || isSearchOpen || isFilterOpen) return;

    const exists = filteredTransactions.some((tx) => tx.id === targetId);
    pendingScrollTxIdRef.current = null;
    if (!exists) return;

    const frame = requestAnimationFrame(() => {
      const el = document.querySelector<HTMLElement>(`[data-tx-id="${targetId}"]`);
      el?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });

    return () => cancelAnimationFrame(frame);
  }, [filteredTransactions, txModalOpen, isSearchOpen, isFilterOpen]);

  const filteredSummary = useMemo<FilteredSummary>(() => {
    let income = 0;
    let expense = 0;
    for (const tx of filteredTransactions) {
      if (tx.type === 'income') income += tx.amount;
      else expense += tx.amount;
    }
    return {
      count: filteredTransactions.length,
      income,
      expense,
      net: income - expense,
    };
  }, [filteredTransactions]);

  const handleResetFilters = useCallback(() => {
    setTypeFilter('all');
    setCategoryFilter('all');
    setDateFilter(DEFAULT_DATE_FILTER);
  }, []);

  // Admin PIN verification (5x header tap only runs before permanent unlock)
  const handleSecretAdminTrigger = () => {
    if (isAdmin) return;
    setIsPinModalOpen(true);
  };

  const handleVerifyPin = async (pin: string): Promise<boolean> => {
    const digest = await sha256Hex(pin);
    if (digest === ADMIN_HASH) {
      try {
        localStorage.setItem(ADMIN_UNLOCK_STORAGE_KEY, digest);
      } catch {
        // Ignore storage quota / privacy mode errors
      }
      setIsAdmin(true);
      setVerifiedAdminHash(digest);
      setIsPinModalOpen(false);
      showToast(
        'success',
        'Mode Admin aktif permanen',
        'Perangkat ini kini dapat menambah, mengubah, dan menghapus transaksi.'
      );
      return true;
    }
    showToast('error', 'PIN Admin salah', 'Silakan periksa kembali kode akses Anda.');
    return false;
  };

  // Transaction CRUD handlers
  const handleOpenCreateModal = () => {
    if (!isAdmin) return;
    setActiveTransaction(null);
    setTxModalMode('create');
    setTxModalOpen(true);
  };

  const handleSelectTransaction = (tx: TransactionItem) => {
    setActiveTransaction(tx);
    setTxModalMode('detail');
    setTxModalOpen(true);
  };

  const handleSaveTransaction = async (payload: {
    type: TransactionType;
    amount: number;
    category: string;
    account: AccountSource;
    note: string;
    description?: string;
    dateStr: string;
    timeStr: string;
  }) => {
    const hash = verifiedAdminHash || ADMIN_HASH;
    const isEdit = txModalMode === 'edit' && Boolean(activeTransaction);
    const targetId =
      isEdit && activeTransaction ? activeTransaction.id : generateTransactionId();
    const { dateISO, timestampMs } = buildWIBTimestamp(
      payload.dateStr,
      payload.timeStr
    );
    const nowISO = new Date().toISOString();

    const optimisticTx: TransactionItem = {
      id: targetId,
      type: payload.type,
      amount: Math.round(payload.amount),
      category: payload.category,
      account: payload.account,
      note: payload.note.trim(),
      description: (payload.description ?? '').trim(),
      dateISO,
      timestampMs,
      isDeleted: false,
      deletedAt: null,
      createdAt:
        isEdit && activeTransaction?.createdAt ? activeTransaction.createdAt : nowISO,
      updatedAt: nowISO,
      adminHash: hash,
      manuallyEdited: isEdit ? true : undefined,
    };

    setOptimisticTxMap((prev) => ({ ...prev, [targetId]: optimisticTx }));

    try {
      if (isEdit && activeTransaction) {
        await updateTransaction(activeTransaction.id, payload, hash);
        showToast('success', 'Transaksi diperbarui');
      } else {
        await createTransaction({ ...payload, clientId: targetId }, hash);
        showToast('success', 'Transaksi tersimpan');
      }

      // Align month view to saved transaction date when date filter is inactive
      if (!hasDateFilter) {
        const savedParts = getWIBComponents(timestampMs);
        setSelectedYear(savedParts.year);
        setSelectedMonth(savedParts.monthIndex);
      }

      pendingScrollTxIdRef.current = targetId;
      setTxModalOpen(false);
      setActiveTransaction(null);
    } catch (err) {
      // Rollback optimistic insert/edit if write fails
      setOptimisticTxMap((prev) => {
        if (!(targetId in prev)) return prev;
        const next = { ...prev };
        delete next[targetId];
        return next;
      });
      pendingScrollTxIdRef.current = null;
      showToast(
        'error',
        'Gagal menyimpan transaksi',
        err instanceof Error ? err.message : 'Terjadi gangguan pada Firestore.'
      );
    }
  };

  const handleSoftDelete = async (id: string) => {
    const hash = verifiedAdminHash || ADMIN_HASH;
    const target = mergedTransactions.find((tx) => tx.id === id);
    const nowISO = new Date().toISOString();

    if (target) {
      setOptimisticTxMap((prev) => ({
        ...prev,
        [id]: { ...target, isDeleted: true, deletedAt: nowISO, updatedAt: nowISO },
      }));
    }

    try {
      await softDeleteTransaction(id, hash);
      setTxModalOpen(false);
      setActiveTransaction(null);
      showToast('success', 'Transaksi dihapus', 'Data disaring dari daftar dan saldo.');
    } catch (err) {
      setOptimisticTxMap((prev) => {
        if (!(id in prev)) return prev;
        const next = { ...prev };
        delete next[id];
        return next;
      });
      showToast(
        'error',
        'Gagal menghapus transaksi',
        err instanceof Error ? err.message : 'Terjadi gangguan pada Firestore.'
      );
    }
  };

  const handleCreateCategory = async (payload: {
    name: string;
    icon: CategoryIconKey;
    color: CategoryColorKey;
  }): Promise<CategoryItem | null> => {
    const existing = categories.find(
      (c) => c.name.toLowerCase() === payload.name.trim().toLowerCase()
    );
    if (existing) {
      showToast('warning', 'Kategori sudah ada', `Menggunakan kategori "${existing.name}".`);
      return existing;
    }

    const hash = verifiedAdminHash || ADMIN_HASH;
    try {
      const created = await createCategory(payload, hash, categories.length + 1);
      showToast('success', `Kategori "${created.name}" ditambahkan`);
      return created;
    } catch (err) {
      showToast(
        'error',
        'Gagal menambah kategori',
        err instanceof Error ? err.message : 'Terjadi gangguan pada Firestore.'
      );
      return null;
    }
  };

  return (
    <div className="min-h-dvh flex flex-col bg-[#090a0b] text-[#f4f6f8]">
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />

      <Header
        isFilterOpen={isFilterOpen}
        hasActiveFilter={hasActiveFilter}
        onToggleFilter={() => {
          setIsSearchOpen(false);
          setIsFilterOpen((v) => !v);
        }}
        isSearchOpen={isSearchOpen}
        hasActiveSearch={searchQuery.trim().length > 0}
        onToggleSearch={() => {
          setIsFilterOpen(false);
          setIsSearchOpen((v) => !v);
        }}
        isAdmin={isAdmin}
        onSecretAdminTrigger={handleSecretAdminTrigger}
      />

      <main className="flex-1 mx-auto w-full max-w-5xl px-4 pt-4 pb-5">
        {/* Saat halaman pencarian atau filter aktif, sembunyikan kartu saldo & switcher bulan */}
        {!isSearchOpen && !isFilterOpen && (
          <>
            {/* Responsive 2-column Desktop / 1-column Mobile Workspace */}
            <div className="grid grid-cols-1 lg:grid-cols-[360px_1fr] lg:items-start gap-4 lg:gap-6">
              <div className="lg:sticky lg:top-20">
                <MonthSummaryCard
                  year={selectedYear}
                  monthIndex={selectedMonth}
                  onPrevMonth={handlePrevMonth}
                  onNextMonth={handleNextMonth}
                  onOpenMonthPicker={() => setIsMonthPickerOpen(true)}
                  summary={monthlySummary}
                  hasActiveFilter={hasActiveFilter}
                  typeFilter={typeFilter}
                  categoryFilter={categoryFilter}
                  dateFilter={dateFilter}
                  filteredSummary={filteredSummary}
                  onResetFilters={handleResetFilters}
                />
              </div>

              <div className="min-w-0">
                <TransactionList
                  transactions={filteredTransactions}
                  categories={categories}
                  isLoading={isLoading}
                  isAdmin={isAdmin}
                  hasActiveFilter={hasActiveFilter}
                  onSelectTransaction={handleSelectTransaction}
                  onQuickAdd={handleOpenCreateModal}
                  onResetFilter={handleResetFilters}
                />
              </div>
            </div>

            {/* Sticky Floating Admin Add Button positioned strictly above Footer border */}
            {isAdmin && (
              <div
                className="sticky z-30 mt-5 flex justify-end pointer-events-none"
                style={{ bottom: 'calc(1rem + env(safe-area-inset-bottom, 0px))' }}
              >
                <button
                  type="button"
                  onClick={handleOpenCreateModal}
                  aria-label="Tambah transaksi baru"
                  className="pointer-events-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl border border-sky-300/75 bg-sky-500 text-[#090a0b] shadow-2xl shadow-sky-500/30 hover:bg-sky-400 active:scale-95 transition-all"
                >
                  <PlusIcon className="w-6 h-6" />
                </button>
              </div>
            )}
          </>
        )}
      </main>

      {/* Low-key Footer (credit + pil abu-abu versi tanpa kata tambahan) */}
      <footer
        className="border-t border-[#1e2329] bg-[#090a0b] px-4 pt-5"
        style={{ paddingBottom: 'calc(1.5rem + env(safe-area-inset-bottom, 0px))' }}
      >
        <div className="mx-auto max-w-5xl flex flex-col items-center gap-2.5 text-center">
          <PWAInstallControl />
          <p className="text-xs text-[#6b7280] tracking-tight">
            © 2026 — Developed by FIKRI
          </p>
          <button
            type="button"
            onClick={() => setIsChangelogOpen(true)}
            aria-label={`Riwayat pembaruan versi ${APP_VERSION}`}
            className="inline-flex items-center justify-center rounded-full border border-[#1e2329] bg-[#14171b] px-3 py-1 text-xs font-medium text-[#9ca3af] hover:text-[#f4f6f8] hover:border-[#2a313a] tabular-nums transition-colors"
          >
            v{APP_VERSION}
          </button>
        </div>
      </footer>

      {/* Full Page Views */}
      <SearchPage
        isOpen={isSearchOpen}
        query={searchQuery}
        onQueryChange={setSearchQuery}
        transactions={mergedTransactions}
        categories={categories}
        onSelectTransaction={(tx) => {
          handleSelectTransaction(tx);
        }}
        onClose={() => setIsSearchOpen(false)}
      />

      <FilterPage
        isOpen={isFilterOpen}
        typeFilter={typeFilter}
        categoryFilter={categoryFilter}
        dateFilter={dateFilter}
        categories={categories}
        onApply={(next) => {
          setTypeFilter(next.typeFilter);
          setCategoryFilter(next.categoryFilter);
          setDateFilter(next.dateFilter);
        }}
        onReset={handleResetFilters}
        onClose={() => setIsFilterOpen(false)}
      />

      {/* Centered Modals */}
      <MonthPickerModal
        isOpen={isMonthPickerOpen}
        selectedYear={selectedYear}
        selectedMonth={selectedMonth}
        currentYear={currentWIB.year}
        currentMonth={currentWIB.monthIndex}
        onSelect={(y, m) => {
          setSelectedYear(y);
          setSelectedMonth(m);
        }}
        onClose={() => setIsMonthPickerOpen(false)}
      />

      <ChangelogModal
        isOpen={isChangelogOpen}
        onClose={() => setIsChangelogOpen(false)}
      />

      <AdminPinModal
        isOpen={isPinModalOpen}
        onClose={() => setIsPinModalOpen(false)}
        onVerifyPin={handleVerifyPin}
      />

      <TransactionModal
        isOpen={txModalOpen}
        mode={txModalMode}
        transaction={activeTransaction}
        categories={categories}
        isAdmin={isAdmin}
        onClose={() => {
          setTxModalOpen(false);
          setActiveTransaction(null);
        }}
        onSwitchToEdit={() => setTxModalMode('edit')}
        onSave={handleSaveTransaction}
        onSoftDelete={handleSoftDelete}
        onCreateCategory={handleCreateCategory}
      />

      <UpdateModal
        state={updateState}
        onConfirmUpdate={() => void applyUpdate()}
        onLater={dismissOptionalUpdate}
      />
    </div>
  );
}
