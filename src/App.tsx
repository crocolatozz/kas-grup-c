import { useCallback, useEffect, useMemo, useState } from 'react';
import { AdminPinModal } from './components/AdminPinModal';
import { ChangelogModal } from './components/ChangelogModal';
import { FilterPage } from './components/FilterPage';
import { Header } from './components/Header';
import {
  CloseIcon,
  LockIcon,
  PlusIcon,
  RefreshIcon,
  UnlockIcon,
} from './components/icons/AppIcons';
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
  resyncSeedToFirestore,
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

export default function App() {
  const { toasts, showToast, dismissToast } = useToast();
  const { updateState, dismissOptionalUpdate, applyUpdate } =
    useAppUpdate(showToast);

  // Data state
  const [transactions, setTransactions] = useState<TransactionItem[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>(DEFAULT_CATEGORIES);
  const [isLoading, setIsLoading] = useState(true);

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

  // Admin state
  const [isAdmin, setIsAdmin] = useState(false);
  const [verifiedAdminHash, setVerifiedAdminHash] = useState<string>('');
  const [isPinModalOpen, setIsPinModalOpen] = useState(false);
  const [isResyncModalOpen, setIsResyncModalOpen] = useState(false);
  const [isResyncing, setIsResyncing] = useState(false);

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

  const handleJumpToCurrentMonth = () => {
    const now = getCurrentWIBMonthYear();
    setSelectedYear(now.year);
    setSelectedMonth(now.monthIndex);
  };

  // Cumulative carry-over & monthly summary
  const { monthTransactions, monthlySummary } = useMemo(() => {
    const { startMs, endMs } = getMonthRangeWIB(selectedYear, selectedMonth);

    let carryOver = 0;
    let income = 0;
    let expense = 0;
    const inMonth: TransactionItem[] = [];

    for (const tx of transactions) {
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
  }, [transactions, selectedYear, selectedMonth]);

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
      ? transactions.filter((tx) => tx.isDeleted !== true)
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
  }, [transactions, monthTransactions, typeFilter, categoryFilter, dateFilter, hasDateFilter]);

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

  // Admin PIN verification
  const handleSecretAdminTrigger = () => {
    if (isAdmin) {
      setIsAdmin(false);
      setVerifiedAdminHash('');
      showToast('info', 'Mode Admin dinonaktifkan', 'Aplikasi kembali ke mode baca.');
      return;
    }
    setIsPinModalOpen(true);
  };

  const handleVerifyPin = async (pin: string): Promise<boolean> => {
    const digest = await sha256Hex(pin);
    if (digest === ADMIN_HASH) {
      setIsAdmin(true);
      setVerifiedAdminHash(digest);
      setIsPinModalOpen(false);
      showToast(
        'success',
        'Mode Admin aktif',
        'Anda kini dapat menambah, mengubah, dan menghapus transaksi.'
      );
      return true;
    }
    showToast('error', 'PIN Admin salah', 'Silakan periksa kembali kode akses Anda.');
    return false;
  };

  const handleLockAdmin = () => {
    setIsAdmin(false);
    setVerifiedAdminHash('');
    showToast('info', 'Mode Admin dikunci');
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
    try {
      if (txModalMode === 'edit' && activeTransaction) {
        await updateTransaction(activeTransaction.id, payload, hash);
        showToast('success', 'Transaksi diperbarui');
      } else {
        await createTransaction(payload, hash);
        showToast('success', 'Transaksi tersimpan');
      }
      setTxModalOpen(false);
      setActiveTransaction(null);
    } catch (err) {
      showToast(
        'error',
        'Gagal menyimpan transaksi',
        err instanceof Error ? err.message : 'Terjadi gangguan pada Firestore.'
      );
    }
  };

  const handleSoftDelete = async (id: string) => {
    const hash = verifiedAdminHash || ADMIN_HASH;
    try {
      await softDeleteTransaction(id, hash);
      setTxModalOpen(false);
      setActiveTransaction(null);
      showToast('success', 'Transaksi dihapus', 'Data disaring dari daftar dan saldo.');
    } catch (err) {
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

  const handleConfirmResyncSeed = async () => {
    if (!isAdmin || isResyncing) return;
    setIsResyncing(true);
    try {
      const hash = verifiedAdminHash || ADMIN_HASH;
      const result = await resyncSeedToFirestore(hash);
      setIsResyncModalOpen(false);
      if (result.errorMessage) {
        showToast('error', 'Sinkronisasi seed gagal', result.errorMessage);
      } else {
        const infoExtra =
          result.skippedDeletedCount > 0
            ? ` (${result.skippedDeletedCount} dokumen soft-delete tetap dipertahankan)`
            : '';
        showToast(
          'success',
          `Sinkronisasi ${result.seededCount} transaksi seed selesai`,
          `Data deterministik mm-001 s/d mm-132 diperbarui ke Firestore${infoExtra}.`
        );
      }
    } catch (err) {
      showToast(
        'error',
        'Sinkronisasi seed gagal',
        err instanceof Error ? err.message : 'Terjadi gangguan pada Firestore.'
      );
    } finally {
      setIsResyncing(false);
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
        onSecretAdminTrigger={handleSecretAdminTrigger}
      />

      <main className="flex-1 mx-auto w-full max-w-5xl px-4 pt-4 pb-24">
        {/* Saat halaman pencarian atau filter aktif, sembunyikan kartu saldo & switcher bulan */}
        {!isSearchOpen && !isFilterOpen && (
          <>
            {/* Admin Mode Active Control Strip */}
            {isAdmin && (
              <div className="mb-4 animate-fade-in flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-sky-400/35 bg-sky-400/8 px-4 py-2.5">
                <div className="flex items-center gap-2 text-xs font-medium text-sky-300">
                  <UnlockIcon className="w-4 h-4 shrink-0" />
                  <span>Mode Admin Aktif</span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsResyncModalOpen(true)}
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#1e2329] bg-[#111316] px-3 text-xs font-medium text-[#d1d5db] hover:text-sky-300 hover:border-sky-400/40 transition-colors"
                  >
                    <RefreshIcon className="w-3.5 h-3.5" />
                    <span>Sinkronkan Seed</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleLockAdmin}
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#1e2329] bg-[#111316] px-3 text-xs font-medium text-[#d1d5db] hover:text-[#f4f6f8] transition-colors"
                  >
                    <LockIcon className="w-3.5 h-3.5" />
                    <span>Kunci</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleOpenCreateModal}
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-sky-400/50 bg-sky-400/15 px-3 text-xs font-semibold text-sky-300 hover:bg-sky-400/20 transition-colors"
                  >
                    <PlusIcon className="w-3.5 h-3.5" />
                    <span>Tambah</span>
                  </button>
                </div>
              </div>
            )}

            {/* Responsive 2-column Desktop / 1-column Mobile Workspace */}
            <div className="grid grid-cols-1 lg:grid-cols-[360px_1fr] lg:items-start gap-4 lg:gap-6">
              <div className="lg:sticky lg:top-20">
                <MonthSummaryCard
                  year={selectedYear}
                  monthIndex={selectedMonth}
                  currentYear={currentWIB.year}
                  currentMonth={currentWIB.monthIndex}
                  onPrevMonth={handlePrevMonth}
                  onNextMonth={handleNextMonth}
                  onOpenMonthPicker={() => setIsMonthPickerOpen(true)}
                  onJumpToCurrentMonth={handleJumpToCurrentMonth}
                  summary={monthlySummary}
                  hasActiveFilter={hasActiveFilter}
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
            className="inline-flex items-center justify-center rounded-full border border-[#1e2329] bg-[#14171b] px-3 py-1 text-[11px] font-medium text-[#9ca3af] hover:text-[#f4f6f8] hover:border-[#2a313a] tabular-nums transition-colors"
          >
            v{APP_VERSION}
          </button>
        </div>
      </footer>

      {/* Floating Admin Add Button in Mobile Thumb Zone */}
      {isAdmin && !isSearchOpen && !isFilterOpen && (
        <button
          type="button"
          onClick={handleOpenCreateModal}
          aria-label="Tambah transaksi baru"
          style={{ bottom: 'calc(1.25rem + env(safe-area-inset-bottom, 0px))' }}
          className="fixed right-4 sm:right-6 z-30 inline-flex h-14 w-14 items-center justify-center rounded-2xl border border-sky-400/55 bg-[#111316]/95 backdrop-blur-md text-sky-300 shadow-2xl shadow-black/70 hover:bg-sky-400/15 active:scale-95 transition-all"
        >
          <PlusIcon className="w-6 h-6" />
        </button>
      )}

      {/* Full Page Views */}
      <SearchPage
        isOpen={isSearchOpen}
        query={searchQuery}
        onQueryChange={setSearchQuery}
        transactions={transactions}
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

      {/* Custom Modal Konfirmasi Sinkronisasi Seed Admin (Centered) */}
      {isResyncModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-fade-in"
          role="dialog"
          aria-modal="true"
          aria-labelledby="resync-seed-title"
        >
          <div className="w-full max-w-sm rounded-2xl border border-[#1e2329] bg-[#111316] p-5 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-[#1e2329]">
              <h2 id="resync-seed-title" className="text-base font-semibold text-[#f4f6f8]">
                Sinkronkan Seed ke Firestore
              </h2>
              <button
                type="button"
                onClick={() => setIsResyncModalOpen(false)}
                disabled={isResyncing}
                aria-label="Tutup modal konfirmasi"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-[#9ca3af] hover:text-[#f4f6f8] hover:bg-white/5"
              >
                <CloseIcon className="w-4 h-4" />
              </button>
            </div>
            <p className="mt-3.5 text-sm text-[#d1d5db] leading-relaxed">
              Aksi ini akan melakukan <span className="text-sky-300 font-medium">upsert</span> 132 transaksi asli (<span className="tabular-nums">mm-001</span> s/d <span className="tabular-nums">mm-132</span>) ke koleksi <code className="text-xs text-[#f4f6f8]">kas_grup_c_transactions</code>.
            </p>
            <p className="mt-2 text-xs text-[#9ca3af] leading-relaxed">
              Dokumen yang sudah di-soft-delete (<code className="text-[#d1d5db]">isDeleted === true</code>) tetap disaring dan tidak akan dikembalikan, serta transaksi tambahan di luar seed tidak akan terhapus.
            </p>
            <div className="mt-5 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setIsResyncModalOpen(false)}
                disabled={isResyncing}
                className="h-11 rounded-xl border border-[#1e2329] bg-[#16191d] text-sm font-medium text-[#d1d5db] hover:bg-white/5"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmResyncSeed()}
                disabled={isResyncing}
                className="h-11 rounded-xl border border-sky-400/55 bg-sky-400/15 text-sm font-semibold text-sky-300 hover:bg-sky-400/20 disabled:opacity-50"
              >
                {isResyncing ? 'Menyinkronkan...' : 'Ya, Sinkronkan'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
