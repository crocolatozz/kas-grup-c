import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AdminPinModal } from './components/AdminPinModal';
import { ChangelogModal } from './components/ChangelogModal';
import { FilterPage } from './components/FilterPage';
import { Header } from './components/Header';
import { ArrowDownIcon, PlusIcon, RefreshIcon } from './components/icons/AppIcons';
import { MonthPickerModal } from './components/MonthPickerModal';
import { MonthSummaryCard } from './components/MonthSummaryCard';
import { SearchPage } from './components/SearchPage';
import { ToastContainer } from './components/ToastContainer';
import {
  TransactionModal,
  type TransactionModalMode,
} from './components/TransactionModal';
import { TransactionList } from './components/TransactionList';
import { APP_VERSION } from './config/version';
import { DEFAULT_CATEGORIES } from './data/defaultCategories';
import { useAppUpdate } from './hooks/useAppUpdate';
import { useToast } from './hooks/useToast';
import { signInAdmin, subscribeAdminSession } from './services/authService';
import {
  createCategory,
  createTransaction,
  deleteCategoryAndMigrate,
  fetchCarryOverBefore,
  fetchHistoricalTransactionsPage,
  fetchTransactionsBefore,
  fetchTransactionsInRange,
  generateTransactionId,
  softDeleteTransaction,
  subscribeCategories,
  subscribeDraftTransactions,
  subscribeTransactionsWindow,
  updateCategory,
  updateTransaction,
  type FirestoreCursor,
  type WriteOutcome,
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
import {
  buildWIBTimestamp,
  getCurrentWIBMonthYear,
  getMonthRangeWIB,
  getWIBComponents,
  shiftWIBDateStr,
} from './utils/formatters';

const DEFAULT_DATE_FILTER: DateFilterState = {
  mode: 'all',
  singleDate: '',
  startDate: '',
  endDate: '',
};

// Penanda unlock lokal versi lama (sebelum Firebase Auth); hanya untuk dibersihkan
const LEGACY_ADMIN_UNLOCK_KEY = 'kas_grup_c_admin_unlocked_v1';
// Listener realtime aktif hanya berlangganan 3 bulan terakhir (hemat kuota baca Firestore)
const REALTIME_PAST_MONTHS = 2;

interface OptimisticEntry {
  item: TransactionItem;
  settled: boolean;
}

function isSnapshotSynced(snap: TransactionItem, opt: TransactionItem): boolean {
  return (
    snap.type === opt.type &&
    snap.amount === opt.amount &&
    snap.category === opt.category &&
    snap.account === opt.account &&
    snap.note === opt.note &&
    snap.timestampMs === opt.timestampMs &&
    snap.isDeleted === opt.isDeleted &&
    Boolean(snap.isDraft) === Boolean(opt.isDraft) &&
    Boolean(snap.excludeFromReport) === Boolean(opt.excludeFromReport)
  );
}

function describeWriteError(err: unknown): string {
  if ((err as { code?: string } | null)?.code === 'permission-denied') {
    return 'Akses ditolak server. Periksa akun Admin dan Firestore Rules.';
  }
  return err instanceof Error ? err.message : 'Terjadi gangguan koneksi ke server.';
}

function getWindowStartYearMonth(currentYear: number, currentMonthIndex: number) {
  let y = currentYear;
  let m = currentMonthIndex - REALTIME_PAST_MONTHS;
  while (m < 0) {
    m += 12;
    y -= 1;
  }
  return { year: y, monthIndex: m };
}

function monthKey(year: number, monthIndex: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, '0')}`;
}

const PULL_THRESHOLD_PX = 64;
const PULL_MAX_PX = 100;

export default function App() {
  const { toasts, showToast, dismissToast } = useToast();

  // Transaction & Admin PIN modal state (declared early for update prompt suppression)
  const [isPinModalOpen, setIsPinModalOpen] = useState(false);
  const [txModalOpen, setTxModalOpen] = useState(false);
  const [txModalMode, setTxModalMode] = useState<TransactionModalMode>('detail');
  const [activeTransaction, setActiveTransaction] = useState<TransactionItem | null>(
    null
  );

  // Tahan Odometer Saldo Akhir saat modal transaksi terbuka & selama 220ms transisi tutup modal
  const [isModalSettling, setIsModalSettling] = useState(false);
  const modalSettleTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (modalSettleTimerRef.current !== null) {
      window.clearTimeout(modalSettleTimerRef.current);
      modalSettleTimerRef.current = null;
    }

    if (txModalOpen) {
      setIsModalSettling(true);
      return;
    }

    if (isModalSettling) {
      modalSettleTimerRef.current = window.setTimeout(() => {
        modalSettleTimerRef.current = null;
        setIsModalSettling(false);
      }, 220);
    }

    return () => {
      if (modalSettleTimerRef.current !== null) {
        window.clearTimeout(modalSettleTimerRef.current);
        modalSettleTimerRef.current = null;
      }
    };
  }, [txModalOpen, isModalSettling]);

  const deferOdometer = txModalOpen || isModalSettling;

  useAppUpdate(txModalOpen || isPinModalOpen);

  // Month navigation (anchored to +07:00 WIB & refreshed on visibility/pull-to-refresh)
  const [currentWIB, setCurrentWIB] = useState(() => getCurrentWIBMonthYear());
  const [selectedYear, setSelectedYear] = useState(currentWIB.year);
  const [selectedMonth, setSelectedMonth] = useState(currentWIB.monthIndex);
  const [isMonthPickerOpen, setIsMonthPickerOpen] = useState(false);

  const refreshCurrentWIB = useCallback(() => {
    const latest = getCurrentWIBMonthYear();
    setCurrentWIB((prev) =>
      prev.year === latest.year && prev.monthIndex === latest.monthIndex ? prev : latest
    );
    return latest;
  }, []);

  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        refreshCurrentWIB();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, [refreshCurrentWIB]);

  // Batas bawah realtime windowed subscription (awal 2 bulan sebelum bulan berjalan)
  const windowStartMs = useMemo(() => {
    const startYM = getWindowStartYearMonth(currentWIB.year, currentWIB.monthIndex);
    return getMonthRangeWIB(startYM.year, startYM.monthIndex).startMs;
  }, [currentWIB.year, currentWIB.monthIndex]);

  // Realtime window data + realtime drafts + on-demand archive cache + server carry-over cache
  const [windowTransactions, setWindowTransactions] = useState<TransactionItem[]>([]);
  const [draftTransactions, setDraftTransactions] = useState<TransactionItem[]>([]);
  const [archiveTxById, setArchiveTxById] = useState<Record<string, TransactionItem>>({});
  const [windowBaseCarryOver, setWindowBaseCarryOver] = useState<number>(0);
  const [carryOverByStartMs, setCarryOverByStartMs] = useState<Record<number, number>>({});
  const [fullHistoryLoaded, setFullHistoryLoaded] = useState(false);

  const loadedMonthsRef = useRef<Set<string>>(new Set());
  const fullHistoryLoadingRef = useRef<Promise<void> | null>(null);

  const [optimisticTxMap, setOptimisticTxMap] = useState<
    Record<string, OptimisticEntry>
  >({});
  const [categories, setCategories] = useState<CategoryItem[]>(DEFAULT_CATEGORIES);
  const [isLoading, setIsLoading] = useState(true);
  const [hasWindowSnapshot, setHasWindowSnapshot] = useState(false);
  const [hasWindowCarryOver, setHasWindowCarryOver] = useState(false);
  const [hasWindowPendingWrites, setHasWindowPendingWrites] = useState(false);
  const [hasDraftPendingWrites, setHasDraftPendingWrites] = useState(false);
  const hasPendingWrites = hasWindowPendingWrites || hasDraftPendingWrites;
  const [settledOlderMonthKeys, setSettledOlderMonthKeys] = useState<
    Record<string, boolean>
  >({});
  const [isArchiveLoading, setIsArchiveLoading] = useState(false);

  // Cursor pagination state for SearchPage (limit + startAfter before windowStartMs)
  const historyCursorRef = useRef<FirestoreCursor>(null);
  const historyEpochRef = useRef(0);
  const historyInFlightRef = useRef(false);
  const [hasMoreHistory, setHasMoreHistory] = useState(true);
  const [historyError, setHistoryError] = useState<string | null>(null);

  // Scroll preservation across modal/subpage transitions & post-save smooth scroll target
  const savedMainScrollYRef = useRef<number | null>(null);
  const wasOverlayOpenRef = useRef(false);
  const pendingScrollTxIdRef = useRef<string | null>(null);
  const [ensureVisibleTxId, setEnsureVisibleTxId] = useState<string | null>(null);

  // Memori sesi aktif status buka-tutup kartu Draft (default tertutup) & grup tanggal (default terbuka)
  const [isDraftExpanded, setIsDraftExpanded] = useState(false);
  const [expandedDayMap, setExpandedDayMap] = useState<Record<string, boolean>>({});

  const handleToggleDraftCard = useCallback(() => {
    setIsDraftExpanded((prev) => !prev);
  }, []);

  const handleToggleDayCard = useCallback((dateStr: string) => {
    setExpandedDayMap((prev) => ({
      ...prev,
      [dateStr]: !(prev[dateStr] ?? true),
    }));
  }, []);

  // Pull-to-refresh state (exclusive to main dashboard when scrollY === 0)
  const [pullDistance, setPullDistance] = useState(0);
  const [isPullRefreshing, setIsPullRefreshing] = useState(false);
  const [isPullReleasing, setIsPullReleasing] = useState(false);
  const pullStartXRef = useRef(0);
  const pullStartYRef = useRef(0);
  const pullActiveRef = useRef(false);
  const pullAxisRef = useRef<'none' | 'vertical' | 'horizontal'>('none');
  const pullDistanceRef = useRef(0);
  const isPullRefreshingRef = useRef(false);

  // Full-page Search & Filter views
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | TransactionType>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [dateFilter, setDateFilter] = useState<DateFilterState>(DEFAULT_DATE_FILTER);

  // Changelog accordion modal
  const [isChangelogOpen, setIsChangelogOpen] = useState(false);

  // Status Admin mengikuti sesi Firebase Auth yang tersimpan permanen di perangkat
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    try {
      localStorage.removeItem(LEGACY_ADMIN_UNLOCK_KEY);
    } catch {
      // Ignore privacy mode errors
    }
    return subscribeAdminSession(setIsAdmin);
  }, []);

  // Helper: refresh server-side carry-over before windowStartMs
  const refreshWindowCarryOver = useCallback(async () => {
    try {
      const res = await fetchCarryOverBefore(windowStartMs);
      setWindowBaseCarryOver(res.carryOver);
      if (res.fallbackItemsBefore) {
        const mapped: Record<string, TransactionItem> = {};
        for (const tx of res.fallbackItemsBefore) {
          if (tx.isDeleted !== true) mapped[tx.id] = tx;
        }
        setArchiveTxById((prev) => ({ ...mapped, ...prev }));
        setFullHistoryLoaded(true);
        setHasMoreHistory(false);
      }
    } catch {
      // Tetap gunakan carry-over terakhir atau hitung dari data lokal bila offline
    }
  }, [windowStartMs]);

  // Helper: muat seluruh histori sebelum windowStartMs sekali saja (hanya untuk filter rentang terbuka)
  const ensureFullHistoryLoaded = useCallback(async () => {
    if (fullHistoryLoaded) return;
    if (fullHistoryLoadingRef.current) {
      await fullHistoryLoadingRef.current;
      return;
    }

    const task = (async () => {
      setIsArchiveLoading(true);
      try {
        const itemsBefore = await fetchTransactionsBefore(windowStartMs);
        setArchiveTxById((prev) => {
          const next = { ...prev };
          for (const tx of itemsBefore) {
            if (tx.isDeleted !== true) {
              next[tx.id] = tx;
            }
          }
          return next;
        });
        setFullHistoryLoaded(true);
        setHasMoreHistory(false);
      } catch {
        // Ignore; partial cache tetap aman dipakai
      } finally {
        setIsArchiveLoading(false);
        fullHistoryLoadingRef.current = null;
      }
    })();

    fullHistoryLoadingRef.current = task;
    await task;
  }, [fullHistoryLoaded, windowStartMs]);

  // Cursor pagination loader untuk SearchPage (`limit` + `startAfter`)
  const handleLoadMoreHistory = useCallback(async () => {
    if (fullHistoryLoaded || !hasMoreHistory || historyInFlightRef.current) return;

    const epochAtStart = historyEpochRef.current;
    historyInFlightRef.current = true;
    setIsArchiveLoading(true);
    setHistoryError(null);

    try {
      const page = await fetchHistoricalTransactionsPage(
        windowStartMs,
        60,
        historyCursorRef.current
      );
      if (page.items.length > 0) {
        setArchiveTxById((prev) => {
          const next = { ...prev };
          for (const tx of page.items) {
            if (tx.isDeleted !== true) {
              next[tx.id] = tx;
            }
          }
          return next;
        });
      }
      historyCursorRef.current = page.nextCursor;
      setHasMoreHistory(page.hasMore);
      if (!page.hasMore) {
        setFullHistoryLoaded(true);
      }
    } catch (err) {
      if (historyEpochRef.current === epochAtStart) {
        setHistoryError(
          err instanceof Error
            ? 'Gagal memuat riwayat lama. Periksa koneksi lalu coba lagi.'
            : 'Gagal memuat riwayat transaksi.'
        );
      }
    } finally {
      historyInFlightRef.current = false;
      setIsArchiveLoading(false);
    }
  }, [fullHistoryLoaded, hasMoreHistory, windowStartMs]);

  const handleResetHistoryPagination = useCallback(() => {
    historyEpochRef.current += 1;
    setHistoryError(null);
  }, []);

  // Windowed Firestore real-time listener + Draft listener + initial carry-over
  useEffect(() => {
    let active = true;
    let unsubTx: (() => void) | null = null;
    let unsubDraft: (() => void) | null = null;
    let unsubCat: (() => void) | null = null;

    let isCarryFresh = false;
    let isCarryLoading = false;
    let hasServerSnapshot = false;
    let hasWarnedOffline = false;

    const warnOffline = () => {
      if (hasWarnedOffline) return;
      hasWarnedOffline = true;
      showToast(
        'warning',
        'Koneksi ke server belum tersedia',
        'Data terbaru akan tampil otomatis setelah tersambung.'
      );
    };

    // Bila gagal, saldo tetap berstatus memuat (bukan Rp 0) dan dicoba lagi saat server terjangkau
    const loadCarryOver = async () => {
      if (isCarryFresh || isCarryLoading) return;
      isCarryLoading = true;
      try {
        const carryRes = await fetchCarryOverBefore(windowStartMs);
        if (!active) return;
        isCarryFresh = carryRes.isStale !== true;
        setWindowBaseCarryOver(carryRes.carryOver);
        if (carryRes.fallbackItemsBefore) {
          const mapped: Record<string, TransactionItem> = {};
          for (const tx of carryRes.fallbackItemsBefore) {
            if (tx.isDeleted !== true) mapped[tx.id] = tx;
          }
          setArchiveTxById((prev) => ({ ...mapped, ...prev }));
          setFullHistoryLoaded(true);
          setHasMoreHistory(false);
        }
        setHasWindowCarryOver(true);
      } catch {
        if (active) warnOffline();
      } finally {
        isCarryLoading = false;
      }
    };

    function init() {
      void loadCarryOver();

      unsubTx = subscribeTransactionsWindow(
        windowStartMs,
        (items, meta) => {
          if (!active) return;
          if (!meta.fromCache) {
            hasServerSnapshot = true;
            void loadCarryOver();
          } else if (!hasServerSnapshot && items.length === 0) {
            // Cache kosong bukan berarti tidak ada transaksi: tunggu jawaban server
            warnOffline();
            return;
          }
          setWindowTransactions(items);
          setHasWindowPendingWrites(meta.hasPendingWrites);
          setHasWindowSnapshot(true);
          setOptimisticTxMap((prev) => {
            const entries = Object.entries(prev);
            if (entries.length === 0) return prev;
            const snapshotById = new Map(items.map((item) => [item.id, item]));
            const next: Record<string, OptimisticEntry> = {};
            let changed = false;

            for (const [id, entry] of entries) {
              // Item di luar window realtime atau draft di bawah window ditangani listener masing-masing
              if (entry.item.timestampMs < windowStartMs) {
                next[id] = entry;
                continue;
              }
              const snap = snapshotById.get(id);
              if (entry.item.isDeleted) {
                if (snap) {
                  next[id] = entry;
                } else {
                  changed = true;
                }
              } else if (snap && (entry.settled || isSnapshotSynced(snap, entry.item))) {
                changed = true;
              } else {
                next[id] = entry;
              }
            }
            return changed ? next : prev;
          });
          setIsLoading(false);
        },
        () => {
          if (!active) return;
          setHasWindowPendingWrites(false);
          setHasWindowSnapshot(true);
          setIsLoading(false);
          showToast(
            'error',
            'Koneksi ke server terganggu',
            'Menampilkan data yang sudah tersimpan.'
          );
        }
      );

      unsubDraft = subscribeDraftTransactions(
        (items, meta) => {
          if (!active) return;
          setDraftTransactions(items);
          setHasDraftPendingWrites(meta.hasPendingWrites);
          setOptimisticTxMap((prev) => {
            const entries = Object.entries(prev);
            if (entries.length === 0) return prev;
            const draftById = new Map(items.map((item) => [item.id, item]));
            const next: Record<string, OptimisticEntry> = {};
            let changed = false;

            for (const [id, entry] of entries) {
              const snap = draftById.get(id);
              if (entry.item.isDeleted && entry.item.isDraft) {
                if (snap) {
                  next[id] = entry;
                } else {
                  changed = true;
                }
              } else if (
                entry.item.isDraft &&
                snap &&
                (entry.settled || isSnapshotSynced(snap, entry.item))
              ) {
                changed = true;
              } else {
                next[id] = entry;
              }
            }
            return changed ? next : prev;
          });
        },
        () => {
          if (!active) return;
          setHasDraftPendingWrites(false);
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

    init();

    return () => {
      active = false;
      if (unsubTx) unsubTx();
      if (unsubDraft) unsubDraft();
      if (unsubCat) unsubCat();
    };
  }, [showToast, windowStartMs]);

  // On-demand loader ketika pengguna membuka bulan lawas (`monthStartMs < windowStartMs`)
  useEffect(() => {
    const { startMs, endMs } = getMonthRangeWIB(selectedYear, selectedMonth);
    if (startMs >= windowStartMs) return;

    const key = monthKey(selectedYear, selectedMonth);
    const needMonthDocs = !fullHistoryLoaded && !loadedMonthsRef.current.has(key);
    const needCarryOver = !fullHistoryLoaded && carryOverByStartMs[startMs] === undefined;

    if (!needMonthDocs && !needCarryOver) return;

    let cancelled = false;

    async function loadOlderMonth() {
      setIsArchiveLoading(true);
      try {
        const [monthDocs, carryRes] = await Promise.all([
          needMonthDocs ? fetchTransactionsInRange(startMs, endMs) : Promise.resolve(null),
          needCarryOver ? fetchCarryOverBefore(startMs) : Promise.resolve(null),
        ]);
        if (cancelled) return;

        if (monthDocs) {
          loadedMonthsRef.current.add(key);
          setArchiveTxById((prev) => {
            const next = { ...prev };
            // Bersihkan snapshot lama di rentang bulan ini sebelum merge hasil server terbaru
            for (const [id, existing] of Object.entries(next)) {
              if (existing.timestampMs >= startMs && existing.timestampMs < endMs) {
                delete next[id];
              }
            }
            for (const tx of monthDocs) {
              if (tx.isDeleted !== true) {
                next[tx.id] = tx;
              }
            }
            return next;
          });
        }

        if (carryRes) {
          setCarryOverByStartMs((prev) => ({
            ...prev,
            [startMs]: carryRes.carryOver,
          }));
          if (carryRes.fallbackItemsBefore) {
            setArchiveTxById((prev) => {
              const next = { ...prev };
              for (const tx of carryRes.fallbackItemsBefore ?? []) {
                if (tx.isDeleted !== true) next[tx.id] = tx;
              }
              return next;
            });
            setFullHistoryLoaded(true);
          }
        }
      } catch {
        if (!cancelled) {
          showToast(
            'warning',
            'Data bulan ini belum lengkap',
            'Saldo mungkin belum akurat. Periksa koneksi internet Anda.'
          );
        }
      } finally {
        if (!cancelled) {
          setSettledOlderMonthKeys((prev) =>
            prev[key] ? prev : { ...prev, [key]: true }
          );
          setIsArchiveLoading(false);
        }
      }
    }

    void loadOlderMonth();
    return () => {
      cancelled = true;
    };
  }, [selectedYear, selectedMonth, windowStartMs, fullHistoryLoaded, carryOverByStartMs, showToast]);

  // Saat Pencarian dibuka pertama kali, muat hanya 1 batch kursor (60 dokumen) terlebih dahulu
  useEffect(() => {
    if (
      isSearchOpen &&
      !fullHistoryLoaded &&
      hasMoreHistory &&
      historyCursorRef.current === null
    ) {
      void handleLoadMoreHistory();
    }
  }, [isSearchOpen, fullHistoryLoaded, hasMoreHistory, handleLoadMoreHistory]);

  // On-demand loader saat Filter Tanggal mencakup periode sebelum window realtime
  useEffect(() => {
    if (dateFilter.mode === 'all' || fullHistoryLoaded) return;

    if (dateFilter.mode === 'single' && dateFilter.singleDate) {
      const startMs = buildWIBTimestamp(dateFilter.singleDate, '00:00:00').timestampMs;
      const nextDay = shiftWIBDateStr(dateFilter.singleDate, 1);
      const endMs = buildWIBTimestamp(nextDay, '00:00:00').timestampMs;
      if (startMs >= windowStartMs) return;

      let cancelled = false;
      setIsArchiveLoading(true);
      fetchTransactionsInRange(startMs, endMs)
        .then((docs) => {
          if (cancelled) return;
          setArchiveTxById((prev) => {
            const next = { ...prev };
            for (const tx of docs) {
              if (tx.isDeleted !== true) next[tx.id] = tx;
            }
            return next;
          });
        })
        .catch(() => undefined)
        .finally(() => {
          if (!cancelled) setIsArchiveLoading(false);
        });
      return () => {
        cancelled = true;
      };
    }

    if (dateFilter.mode === 'range' && (dateFilter.startDate || dateFilter.endDate)) {
      if (!dateFilter.startDate) {
        void ensureFullHistoryLoaded();
        return;
      }
      const startMs = buildWIBTimestamp(dateFilter.startDate, '00:00:00').timestampMs;
      if (startMs >= windowStartMs) return;

      const endMs = dateFilter.endDate
        ? buildWIBTimestamp(shiftWIBDateStr(dateFilter.endDate, 1), '00:00:00').timestampMs
        : windowStartMs;
      const cappedEndMs = Math.min(endMs, windowStartMs);

      let cancelled = false;
      setIsArchiveLoading(true);
      fetchTransactionsInRange(startMs, cappedEndMs)
        .then((docs) => {
          if (cancelled) return;
          setArchiveTxById((prev) => {
            const next = { ...prev };
            for (const tx of docs) {
              if (tx.isDeleted !== true) next[tx.id] = tx;
            }
            return next;
          });
        })
        .catch(() => undefined)
        .finally(() => {
          if (!cancelled) setIsArchiveLoading(false);
        });
      return () => {
        cancelled = true;
      };
    }
  }, [dateFilter, fullHistoryLoaded, windowStartMs, ensureFullHistoryLoaded]);

  // Deduplicated transactions: gabungkan window realtime + draft aktif + arsip on-demand + overlay optimistik
  const mergedTransactions = useMemo(() => {
    const map = new Map<string, TransactionItem>();
    for (const tx of Object.values(archiveTxById)) {
      if (tx.isDeleted !== true && tx.timestampMs < windowStartMs) {
        map.set(tx.id, tx);
      }
    }
    for (const tx of windowTransactions) {
      map.set(tx.id, tx);
    }
    for (const tx of draftTransactions) {
      if (tx.isDeleted === true || tx.isDraft !== true) continue;
      const existing = map.get(tx.id);
      if (!existing || existing.updatedAt <= tx.updatedAt) {
        map.set(tx.id, tx);
      }
    }
    for (const [id, entry] of Object.entries(optimisticTxMap)) {
      if (entry.item.isDeleted) {
        map.delete(id);
      } else {
        map.set(id, entry.item);
      }
    }
    return Array.from(map.values()).sort((a, b) => b.timestampMs - a.timestampMs);
  }, [archiveTxById, windowTransactions, draftTransactions, optimisticTxMap, windowStartMs]);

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

  // Cumulative carry-over & monthly summary (mendukung windowed mode + on-demand older months, mengabaikan draft & item dikecualikan)
  const { monthTransactions, monthlySummary } = useMemo(() => {
    const { startMs, endMs } = getMonthRangeWIB(selectedYear, selectedMonth);

    let carryOver = 0;
    let income = 0;
    let expense = 0;
    const inMonth: TransactionItem[] = [];

    const countsForReport = (tx: TransactionItem) =>
      tx.isDraft !== true && tx.excludeFromReport !== true;

    if (fullHistoryLoaded) {
      for (const tx of mergedTransactions) {
        if (tx.isDeleted === true || tx.isDraft === true) continue;
        if (tx.timestampMs < startMs) {
          if (countsForReport(tx)) {
            carryOver += tx.type === 'income' ? tx.amount : -tx.amount;
          }
        } else if (tx.timestampMs >= startMs && tx.timestampMs < endMs) {
          inMonth.push(tx);
          if (countsForReport(tx)) {
            if (tx.type === 'income') income += tx.amount;
            else expense += tx.amount;
          }
        }
      }
    } else if (startMs >= windowStartMs) {
      // Bulan di dalam window aktif: carry-over = hasil agregasi server < windowStartMs + net transaksi window sebelum bulan ini
      carryOver = windowBaseCarryOver;
      for (const tx of mergedTransactions) {
        if (tx.isDeleted === true || tx.isDraft === true) continue;
        if (tx.timestampMs >= windowStartMs && tx.timestampMs < startMs) {
          if (countsForReport(tx)) {
            carryOver += tx.type === 'income' ? tx.amount : -tx.amount;
          }
        } else if (tx.timestampMs >= startMs && tx.timestampMs < endMs) {
          inMonth.push(tx);
          if (countsForReport(tx)) {
            if (tx.type === 'income') income += tx.amount;
            else expense += tx.amount;
          }
        }
      }
    } else {
      // Bulan lawas on-demand: pakai agregasi server `< startMs` (fallback ke jumlah arsip lokal jika belum tiba)
      const cachedServerCarry = carryOverByStartMs[startMs];
      if (cachedServerCarry !== undefined) {
        carryOver = cachedServerCarry;
      } else {
        for (const tx of mergedTransactions) {
          if (tx.isDeleted === true || tx.isDraft === true) continue;
          if (tx.timestampMs < startMs && countsForReport(tx)) {
            carryOver += tx.type === 'income' ? tx.amount : -tx.amount;
          }
        }
      }

      for (const tx of mergedTransactions) {
        if (tx.isDeleted === true || tx.isDraft === true) continue;
        if (tx.timestampMs >= startMs && tx.timestampMs < endMs) {
          inMonth.push(tx);
          if (countsForReport(tx)) {
            if (tx.type === 'income') income += tx.amount;
            else expense += tx.amount;
          }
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
  }, [
    mergedTransactions,
    selectedYear,
    selectedMonth,
    fullHistoryLoaded,
    windowStartMs,
    windowBaseCarryOver,
    carryOverByStartMs,
  ]);

  const hasDateFilter =
    (dateFilter.mode === 'single' && Boolean(dateFilter.singleDate)) ||
    (dateFilter.mode === 'range' &&
      Boolean(dateFilter.startDate || dateFilter.endDate));

  const hasActiveFilter =
    typeFilter !== 'all' || categoryFilter !== 'all' || hasDateFilter;

  // Apply Type, Category, and Date filters (draft aktif tetap stay on top selama tidak terfilter tanggal)
  const filteredTransactions = useMemo(() => {
    const activeDrafts = hasDateFilter
      ? []
      : mergedTransactions.filter((tx) => {
          if (tx.isDeleted === true || tx.isDraft !== true) return false;
          if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
          if (
            categoryFilter !== 'all' &&
            tx.category.toLowerCase() !== categoryFilter.toLowerCase()
          ) {
            return false;
          }
          return true;
        });

    const base = hasDateFilter
      ? mergedTransactions.filter((tx) => tx.isDeleted !== true && tx.isDraft !== true)
      : monthTransactions;

    const filteredRegular = base.filter((tx) => {
      if (tx.isDraft === true) return false;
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

    return [...activeDrafts, ...filteredRegular];
  }, [
    mergedTransactions,
    monthTransactions,
    typeFilter,
    categoryFilter,
    dateFilter,
    hasDateFilter,
  ]);

  const selectedMonthRange = useMemo(
    () => getMonthRangeWIB(selectedYear, selectedMonth),
    [selectedYear, selectedMonth]
  );

  const isSummaryReady = useMemo(() => {
    if (fullHistoryLoaded) return true;
    if (selectedMonthRange.startMs >= windowStartMs) {
      return hasWindowSnapshot && hasWindowCarryOver;
    }
    const key = monthKey(selectedYear, selectedMonth);
    const hasDocsAndCarry =
      loadedMonthsRef.current.has(key) &&
      carryOverByStartMs[selectedMonthRange.startMs] !== undefined;
    return hasDocsAndCarry || settledOlderMonthKeys[key] === true;
  }, [
    fullHistoryLoaded,
    selectedMonthRange.startMs,
    windowStartMs,
    hasWindowSnapshot,
    hasWindowCarryOver,
    selectedYear,
    selectedMonth,
    carryOverByStartMs,
    settledOlderMonthKeys,
  ]);

  // Preserve & restore main dashboard scrollY when opening/closing modal or full-page views
  const captureMainScroll = useCallback(() => {
    if (!txModalOpen && !isSearchOpen && !isFilterOpen) {
      savedMainScrollYRef.current = window.scrollY;
    }
  }, [txModalOpen, isSearchOpen, isFilterOpen]);

  useEffect(() => {
    const anyOverlayOpen = txModalOpen || isSearchOpen || isFilterOpen;
    if (anyOverlayOpen) {
      wasOverlayOpenRef.current = true;
      return;
    }
    if (!wasOverlayOpenRef.current) return;
    wasOverlayOpenRef.current = false;

    const activeEl = document.activeElement;
    if (
      activeEl instanceof HTMLInputElement ||
      activeEl instanceof HTMLTextAreaElement ||
      activeEl instanceof HTMLSelectElement
    ) {
      activeEl.blur();
    }

    const hasPendingTarget = Boolean(pendingScrollTxIdRef.current);
    const restoreY = savedMainScrollYRef.current;
    savedMainScrollYRef.current = null;

    if (hasPendingTarget && restoreY === null) return;

    let frame1 = 0;
    let frame2 = 0;
    let settleTimer = 0;
    let userInteracted = false;

    const markUserInteracted = () => {
      userInteracted = true;
    };

    const syncScroll = () => {
      if (userInteracted) return;
      if (hasPendingTarget) {
        // Clear any phantom iOS keyboard scroll drift when page fits in viewport
        if (document.documentElement.scrollHeight <= window.innerHeight + 2) {
          window.scrollTo({ top: 0, behavior: 'auto' });
        } else if (restoreY !== null) {
          window.scrollTo({ top: restoreY, behavior: 'auto' });
        }
        return;
      }
      if (restoreY !== null) {
        window.scrollTo({ top: restoreY, behavior: 'auto' });
      }
    };

    const onViewportResize = () => {
      if (!userInteracted) {
        requestAnimationFrame(syncScroll);
      }
    };

    window.addEventListener('touchstart', markUserInteracted, { passive: true, once: true });
    window.addEventListener('wheel', markUserInteracted, { passive: true, once: true });
    window.visualViewport?.addEventListener('resize', onViewportResize);

    frame1 = requestAnimationFrame(() => {
      frame2 = requestAnimationFrame(syncScroll);
    });

    // Re-sync once iOS keyboard dismissal animation settles (~360ms)
    settleTimer = window.setTimeout(() => {
      syncScroll();
      window.removeEventListener('touchstart', markUserInteracted);
      window.removeEventListener('wheel', markUserInteracted);
      window.visualViewport?.removeEventListener('resize', onViewportResize);
    }, 360);

    return () => {
      cancelAnimationFrame(frame1);
      cancelAnimationFrame(frame2);
      window.clearTimeout(settleTimer);
      window.removeEventListener('touchstart', markUserInteracted);
      window.removeEventListener('wheel', markUserInteracted);
      window.visualViewport?.removeEventListener('resize', onViewportResize);
    };
  }, [txModalOpen, isSearchOpen, isFilterOpen]);

  // Smooth scroll ONLY after explicit user add/edit action finishes & visibleLimit mounts target element
  useEffect(() => {
    const targetId = pendingScrollTxIdRef.current;
    if (!targetId || txModalOpen || isSearchOpen || isFilterOpen) return;

    const exists = filteredTransactions.some((tx) => tx.id === targetId);
    if (!exists) {
      pendingScrollTxIdRef.current = null;
      return;
    }

    let cancelled = false;
    let attempts = 0;
    let frameId = 0;

    const tryScroll = () => {
      if (cancelled) return;
      const el = document.querySelector<HTMLElement>(`[data-tx-id="${targetId}"]`);
      if (el) {
        pendingScrollTxIdRef.current = null;
        if (document.documentElement.scrollHeight <= window.innerHeight + 2) {
          window.scrollTo({ top: 0, behavior: 'auto' });
          return;
        }
        const rect = el.getBoundingClientRect();
        const isAlreadyVisible =
          rect.top >= 64 && rect.bottom <= window.innerHeight - 72;
        if (!isAlreadyVisible) {
          el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
        return;
      }
      attempts += 1;
      if (attempts < 8) {
        frameId = requestAnimationFrame(tryScroll);
      } else {
        pendingScrollTxIdRef.current = null;
      }
    };

    frameId = requestAnimationFrame(tryScroll);

    return () => {
      cancelled = true;
      cancelAnimationFrame(frameId);
    };
  }, [filteredTransactions, txModalOpen, isSearchOpen, isFilterOpen]);

  const filteredSummary = useMemo<FilteredSummary>(() => {
    let count = 0;
    let income = 0;
    let expense = 0;
    for (const tx of filteredTransactions) {
      if (tx.isDraft === true) continue;
      count += 1;
      if (tx.excludeFromReport === true) continue;
      if (tx.type === 'income') income += tx.amount;
      else expense += tx.amount;
    }
    return {
      count,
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

  // Pull-to-refresh handler (memperbarui tanggal WIB, transaksi aktif, dan Saldo Lalu tanpa mereset saldo ke 0)
  const handlePullRefresh = useCallback(async () => {
    if (isPullRefreshingRef.current) return;
    isPullRefreshingRef.current = true;
    setIsPullRefreshing(true);
    setIsPullReleasing(true);
    pullDistanceRef.current = 52;
    setPullDistance(52);

    try {
      const latestWIB = refreshCurrentWIB();
      const latestStartYM = getWindowStartYearMonth(latestWIB.year, latestWIB.monthIndex);
      const activeWindowStartMs = getMonthRangeWIB(
        latestStartYM.year,
        latestStartYM.monthIndex
      ).startMs;
      const monthRange = getMonthRangeWIB(selectedYear, selectedMonth);

      const tasks: Promise<void>[] = [
        fetchCarryOverBefore(activeWindowStartMs, true).then((res) => {
          setWindowBaseCarryOver(res.carryOver);
          if (res.fallbackItemsBefore) {
            const mapped: Record<string, TransactionItem> = {};
            for (const tx of res.fallbackItemsBefore) {
              if (tx.isDeleted !== true) mapped[tx.id] = tx;
            }
            setArchiveTxById((prev) => ({ ...mapped, ...prev }));
            setFullHistoryLoaded(true);
            setHasMoreHistory(false);
          }
        }),
        fetchTransactionsInRange(
          activeWindowStartMs,
          Date.now() + 365 * 86_400_000,
          true
        ).then((docs) => {
          setWindowTransactions(docs);
        }),
      ];

      if (monthRange.startMs < activeWindowStartMs) {
        const olderKey = monthKey(selectedYear, selectedMonth);
        tasks.push(
          Promise.all([
            fetchTransactionsInRange(monthRange.startMs, monthRange.endMs, true),
            fetchCarryOverBefore(monthRange.startMs, true),
          ]).then(([docs, carryRes]) => {
            loadedMonthsRef.current.add(olderKey);
            setArchiveTxById((prev) => {
              const next = { ...prev };
              for (const [id, existing] of Object.entries(next)) {
                if (
                  existing.timestampMs >= monthRange.startMs &&
                  existing.timestampMs < monthRange.endMs
                ) {
                  delete next[id];
                }
              }
              for (const tx of docs) {
                if (tx.isDeleted !== true) next[tx.id] = tx;
              }
              return next;
            });
            setCarryOverByStartMs((prev) => ({
              ...prev,
              [monthRange.startMs]: carryRes.carryOver,
            }));
          })
        );
      }

      const results = await Promise.allSettled(tasks);
      if (results.length > 0 && results.every((r) => r.status === 'rejected')) {
        showToast(
          'warning',
          'Gagal memperbarui data',
          'Periksa koneksi internet Anda. Data sebelumnya tetap dipertahankan.'
        );
      }
    } finally {
      isPullRefreshingRef.current = false;
      setIsPullRefreshing(false);
      setIsPullReleasing(true);
      pullDistanceRef.current = 0;
      setPullDistance(0);
    }
  }, [refreshCurrentWIB, selectedMonth, selectedYear, showToast]);

  const canPullToRefresh =
    !isSearchOpen &&
    !isFilterOpen &&
    !txModalOpen &&
    !isMonthPickerOpen &&
    !isChangelogOpen &&
    !isPinModalOpen;

  useEffect(() => {
    if (!canPullToRefresh) {
      pullActiveRef.current = false;
      pullAxisRef.current = 'none';
      if (!isPullRefreshingRef.current) {
        pullDistanceRef.current = 0;
        setPullDistance(0);
        setIsPullReleasing(false);
      }
      return;
    }

    const isInteractiveTarget = (target: EventTarget | null): boolean => {
      if (!(target instanceof Element)) return false;
      return Boolean(
        target.closest('button, a, input, select, textarea, [role="button"]')
      );
    };

    const resetGesture = () => {
      pullActiveRef.current = false;
      pullAxisRef.current = 'none';
      if (!isPullRefreshingRef.current) {
        setIsPullReleasing(true);
        pullDistanceRef.current = 0;
        setPullDistance(0);
      }
    };

    const onTouchStart = (e: TouchEvent) => {
      if (
        isPullRefreshingRef.current ||
        e.touches.length !== 1 ||
        window.scrollY > 0 ||
        isInteractiveTarget(e.target)
      ) {
        pullActiveRef.current = false;
        pullAxisRef.current = 'none';
        return;
      }
      const touch = e.touches[0];
      pullStartXRef.current = touch.clientX;
      pullStartYRef.current = touch.clientY;
      pullActiveRef.current = true;
      pullAxisRef.current = 'none';
      setIsPullReleasing(false);
    };

    const onTouchMove = (e: TouchEvent) => {
      if (!pullActiveRef.current || isPullRefreshingRef.current || e.touches.length !== 1) {
        return;
      }
      if (window.scrollY > 0) {
        resetGesture();
        return;
      }

      const touch = e.touches[0];
      const dx = touch.clientX - pullStartXRef.current;
      const dy = touch.clientY - pullStartYRef.current;

      if (pullAxisRef.current === 'none') {
        const absX = Math.abs(dx);
        const absY = Math.abs(dy);
        if (absX < 8 && absY < 8) return;
        if (dy > 0 && absY > absX) {
          pullAxisRef.current = 'vertical';
        } else {
          pullAxisRef.current = 'horizontal';
          resetGesture();
          return;
        }
      }

      if (pullAxisRef.current !== 'vertical') return;
      if (dy <= 0) {
        pullDistanceRef.current = 0;
        setPullDistance(0);
        return;
      }

      const damped = Math.min(PULL_MAX_PX, Math.round(dy * 0.48));
      pullDistanceRef.current = damped;
      setPullDistance(damped);
    };

    const onTouchEnd = () => {
      if (!pullActiveRef.current) return;
      const finalDist = pullDistanceRef.current;
      pullActiveRef.current = false;
      pullAxisRef.current = 'none';

      if (finalDist >= PULL_THRESHOLD_PX && !isPullRefreshingRef.current) {
        void handlePullRefresh();
      } else {
        setIsPullReleasing(true);
        pullDistanceRef.current = 0;
        setPullDistance(0);
      }
    };

    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('touchend', onTouchEnd, { passive: true });
    window.addEventListener('touchcancel', resetGesture, { passive: true });

    return () => {
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('touchcancel', resetGesture);
    };
  }, [canPullToRefresh, handlePullRefresh]);

  // Admin PIN verification (5x header tap only runs before permanent unlock)
  const handleSecretAdminTrigger = () => {
    if (isAdmin) return;
    setIsPinModalOpen(true);
  };

  const handleVerifyPin = async (pin: string): Promise<string | null> => {
    const error = await signInAdmin(pin);
    if (error) return error;
    setIsPinModalOpen(false);
    showToast(
      'success',
      'Mode Admin aktif permanen',
      'Perangkat ini kini dapat menambah, mengubah, dan menghapus transaksi.'
    );
    return null;
  };

  // Transaction CRUD handlers
  const handleOpenCreateModal = () => {
    if (!isAdmin) return;
    captureMainScroll();
    setActiveTransaction(null);
    setTxModalMode('create');
    setTxModalOpen(true);
  };

  const handleSelectTransaction = (tx: TransactionItem) => {
    captureMainScroll();
    setActiveTransaction(tx);
    setTxModalMode('detail');
    setTxModalOpen(true);
  };

  // Tulisan yang masih di antrean perangkat: segarkan Saldo Lalu saat diterima, batalkan bila ditolak server
  const trackQueuedWrite = (
    outcome: WriteOutcome,
    id: string,
    previous: TransactionItem | undefined,
    touchesArchive: boolean
  ) => {
    outcome.confirmed
      .then(() => {
        if (!touchesArchive) return;
        setCarryOverByStartMs({});
        void refreshWindowCarryOver();
      })
      .catch((err: unknown) => {
        setOptimisticTxMap((prev) => {
          if (!(id in prev)) return prev;
          const next = { ...prev };
          delete next[id];
          return next;
        });
        setArchiveTxById((prev) => {
          const next = { ...prev };
          delete next[id];
          if (previous && previous.timestampMs < windowStartMs) next[id] = previous;
          return next;
        });
        showToast('error', 'Perubahan dibatalkan', describeWriteError(err));
      });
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
    excludeFromReport: boolean;
    isDraft: boolean;
  }) => {
    const isEdit = txModalMode === 'edit' && Boolean(activeTransaction);
    const wasDraft = isEdit && activeTransaction?.isDraft === true;
    const targetId =
      isEdit && activeTransaction ? activeTransaction.id : generateTransactionId();
    const { dateISO, timestampMs } = buildWIBTimestamp(
      payload.dateStr,
      payload.timeStr
    );
    const nowISO = new Date().toISOString();
    const prevTimestampMs = activeTransaction?.timestampMs;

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
      manuallyEdited: isEdit ? true : undefined,
      excludeFromReport: payload.excludeFromReport,
      isDraft: payload.isDraft,
    };

    setOptimisticTxMap((prev) => ({
      ...prev,
      [targetId]: { item: optimisticTx, settled: false },
    }));

    try {
      const outcome =
        isEdit && activeTransaction
          ? await updateTransaction(activeTransaction.id, payload)
          : await createTransaction({ ...payload, clientId: targetId });

      if (outcome.queued) {
        showToast(
          'info',
          'Tersimpan di perangkat',
          'Dikirim otomatis saat app terbuka dan tersambung internet.'
        );
      } else if (payload.isDraft) {
        showToast('success', isEdit ? 'Draft diperbarui' : 'Draft tersimpan');
      } else if (wasDraft) {
        showToast('success', 'Draft difinalkan', 'Transaksi berhasil masuk ke laporan kas.');
      } else if (isEdit) {
        showToast('success', 'Transaksi diperbarui');
      } else {
        showToast('success', 'Transaksi tersimpan');
      }

      const touchesArchive =
        timestampMs < windowStartMs ||
        (prevTimestampMs !== undefined && prevTimestampMs < windowStartMs);

      if (!payload.isDraft && timestampMs < windowStartMs) {
        // Item di luar window realtime langsung dipindah ke state arsip & bersihkan overlay optimistik
        setArchiveTxById((prev) => ({ ...prev, [targetId]: optimisticTx }));
        setOptimisticTxMap((prev) => {
          if (!(targetId in prev)) return prev;
          const next = { ...prev };
          delete next[targetId];
          return next;
        });
      } else {
        // Pastikan sisa salinan lama di arsip terhapus jika transaksi dipindahkan ke window realtime atau dijadikan draft
        setArchiveTxById((prev) => {
          if (!(targetId in prev)) return prev;
          const next = { ...prev };
          delete next[targetId];
          return next;
        });
        setOptimisticTxMap((prev) => {
          const current = prev[targetId];
          if (!current) return prev;
          return { ...prev, [targetId]: { ...current, settled: true } };
        });
      }

      if (outcome.queued) {
        trackQueuedWrite(
          outcome,
          targetId,
          isEdit && activeTransaction ? activeTransaction : undefined,
          touchesArchive
        );
      } else if (touchesArchive) {
        setCarryOverByStartMs({});
        void refreshWindowCarryOver();
      }

      if (!payload.isDraft && !hasDateFilter) {
        const savedParts = getWIBComponents(timestampMs);
        setSelectedYear(savedParts.year);
        setSelectedMonth(savedParts.monthIndex);
      }

      pendingScrollTxIdRef.current = targetId;
      setEnsureVisibleTxId(targetId);
      setTxModalOpen(false);
      setActiveTransaction(null);
    } catch (err) {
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
        describeWriteError(err)
      );
    }
  };

  const handleSoftDelete = async (id: string) => {
    const target = mergedTransactions.find((tx) => tx.id === id);
    const nowISO = new Date().toISOString();

    if (target) {
      setOptimisticTxMap((prev) => ({
        ...prev,
        [id]: {
          item: { ...target, isDeleted: true, deletedAt: nowISO, updatedAt: nowISO },
          settled: false,
        },
      }));
    }

    try {
      const outcome = await softDeleteTransaction(id);
      const touchesArchive = Boolean(target && target.timestampMs < windowStartMs);
      if (outcome.queued) trackQueuedWrite(outcome, id, target, touchesArchive);
      if (touchesArchive) {
        setArchiveTxById((prev) => {
          if (!(id in prev)) return prev;
          const next = { ...prev };
          delete next[id];
          return next;
        });
        setOptimisticTxMap((prev) => {
          if (!(id in prev)) return prev;
          const next = { ...prev };
          delete next[id];
          return next;
        });
        if (!outcome.queued) {
          setCarryOverByStartMs({});
          void refreshWindowCarryOver();
        }
      } else {
        setOptimisticTxMap((prev) => {
          const current = prev[id];
          if (!current) return prev;
          return { ...prev, [id]: { ...current, settled: true } };
        });
      }
      setTxModalOpen(false);
      setActiveTransaction(null);
      if (outcome.queued) {
        showToast(
          'info',
          'Dihapus di perangkat',
          'Dikirim otomatis saat app terbuka dan tersambung internet.'
        );
      } else {
        showToast('success', 'Transaksi dihapus', 'Daftar transaksi dan saldo telah diperbarui.');
      }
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
        describeWriteError(err)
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

    try {
      const created = await createCategory(payload, categories.length + 1);
      setCategories((prev) =>
        prev.some((c) => c.id === created.id) ? prev : [...prev, created]
      );
      showToast('success', `Kategori "${created.name}" ditambahkan`);
      return created;
    } catch (err) {
      showToast(
        'error',
        'Gagal menambah kategori',
        describeWriteError(err)
      );
      return null;
    }
  };

  const handleUpdateCategory = async (
    existing: CategoryItem,
    payload: {
      name: string;
      icon: CategoryIconKey;
      color: CategoryColorKey;
    }
  ): Promise<CategoryItem | null> => {
    const trimmed = payload.name.trim().slice(0, 15);
    const conflict = categories.find(
      (c) => c.id !== existing.id && c.name.toLowerCase() === trimmed.toLowerCase()
    );
    if (conflict) {
      showToast('warning', 'Nama kategori sudah dipakai', `Sudah ada kategori "${conflict.name}".`);
      return null;
    }

    try {
      const updated = await updateCategory(existing, payload);
      setCategories((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
      if (existing.name !== updated.name) {
        setWindowTransactions((prev) =>
          prev.map((tx) =>
            tx.category === existing.name ? { ...tx, category: updated.name } : tx
          )
        );
        setArchiveTxById((prev) => {
          const next = { ...prev };
          for (const [id, tx] of Object.entries(next)) {
            if (tx.category === existing.name) {
              next[id] = { ...tx, category: updated.name };
            }
          }
          return next;
        });
        setActiveTransaction((prev) =>
          prev && prev.category === existing.name
            ? { ...prev, category: updated.name }
            : prev
        );
        if (categoryFilter.toLowerCase() === existing.name.toLowerCase()) {
          setCategoryFilter(updated.name);
        }
      }
      showToast('success', `Kategori "${updated.name}" diperbarui`);
      return updated;
    } catch (err) {
      showToast(
        'error',
        'Gagal mengubah kategori',
        describeWriteError(err)
      );
      return null;
    }
  };

  const handleDeleteCategory = async (existing: CategoryItem): Promise<boolean> => {
    try {
      const { migratedCount } = await deleteCategoryAndMigrate(existing);

      setCategories((prev) => prev.filter((c) => c.id !== existing.id));
      setWindowTransactions((prev) =>
        prev.map((tx) =>
          tx.category === existing.name ? { ...tx, category: 'Lainnya' } : tx
        )
      );
      setArchiveTxById((prev) => {
        const next = { ...prev };
        for (const [id, tx] of Object.entries(next)) {
          if (tx.category === existing.name) {
            next[id] = { ...tx, category: 'Lainnya' };
          }
        }
        return next;
      });
      setOptimisticTxMap((prev) => {
        const entries = Object.entries(prev);
        if (entries.length === 0) return prev;
        let changed = false;
        const next = { ...prev };
        for (const [id, entry] of entries) {
          if (entry.item.category === existing.name) {
            next[id] = { ...entry, item: { ...entry.item, category: 'Lainnya' } };
            changed = true;
          }
        }
        return changed ? next : prev;
      });
      setActiveTransaction((prev) =>
        prev && prev.category === existing.name ? { ...prev, category: 'Lainnya' } : prev
      );
      if (categoryFilter.toLowerCase() === existing.name.toLowerCase()) {
        setCategoryFilter('all');
      }

      showToast(
        'success',
        `Kategori "${existing.name}" dihapus`,
        migratedCount > 0
          ? `${migratedCount} transaksi dipindahkan otomatis ke Lainnya.`
          : 'Kategori kustom berhasil dibersihkan.'
      );
      return true;
    } catch (err) {
      showToast(
        'error',
        'Gagal menghapus kategori',
        describeWriteError(err)
      );
      return false;
    }
  };

  return (
    <div className="min-h-[100dvh] flex-1 flex flex-col bg-[#090a0b] text-[#f4f6f8]">
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />

      <Header
        isFilterOpen={isFilterOpen}
        hasActiveFilter={hasActiveFilter}
        onToggleFilter={() => {
          captureMainScroll();
          setIsSearchOpen(false);
          setIsFilterOpen((v) => !v);
        }}
        isSearchOpen={isSearchOpen}
        hasActiveSearch={searchQuery.trim().length > 0}
        onToggleSearch={() => {
          captureMainScroll();
          setIsFilterOpen(false);
          setIsSearchOpen((v) => !v);
        }}
        isAdmin={isAdmin}
        onSecretAdminTrigger={handleSecretAdminTrigger}
      />

      <main
        aria-hidden={isSearchOpen || isFilterOpen}
        className={`flex-1 mx-auto w-full max-w-5xl px-4 pt-4 pb-[4.25rem] animate-app-enter ${
          isSearchOpen || isFilterOpen ? 'hidden' : ''
        }`}
      >
        {(pullDistance > 0 || isPullRefreshing) && (
          <div
            aria-live="polite"
            style={{
              height: `${isPullRefreshing ? 48 : Math.min(56, Math.round(pullDistance * 0.6))}px`,
              opacity: isPullRefreshing ? 1 : Math.min(1, pullDistance / 36),
            }}
            className={`mb-2 flex items-center justify-center gap-2 overflow-hidden text-[13px] font-medium text-sky-300 ${
              isPullReleasing ? 'transition-all duration-200 ease-out' : ''
            }`}
          >
            {isPullRefreshing ? (
              <>
                <RefreshIcon className="w-4 h-4 animate-spin text-sky-300 shrink-0" />
                <span>Mengupdate...</span>
              </>
            ) : pullDistance >= PULL_THRESHOLD_PX ? (
              <>
                <ArrowDownIcon className="w-4 h-4 rotate-180 text-sky-300 transition-transform duration-150 shrink-0" />
                <span>Lepas untuk update</span>
              </>
            ) : (
              <>
                <ArrowDownIcon className="w-4 h-4 text-[#9ca3af] transition-transform duration-150 shrink-0" />
                <span className="text-[#9ca3af]">Tarik untuk update</span>
              </>
            )}
          </div>
        )}

        {hasPendingWrites && (
          <div
            role="status"
            aria-live="polite"
            className="mb-3 flex items-center justify-center gap-2 rounded-xl border border-amber-400/25 bg-amber-400/10 px-3 py-2 text-[13px] font-medium text-amber-200 animate-fade-in"
          >
            <svg
              className="h-4 w-4 shrink-0 text-amber-300 animate-spin"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M21 12a9 9 0 1 1-2.64-6.36" />
              <path d="M21 3v6h-6" />
            </svg>
            <span>Menunggu sinkron ke server...</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-[450px_minmax(0,1fr)] xl:grid-cols-[460px_minmax(0,1fr)] lg:items-start gap-4 lg:gap-6">
          <div className="min-w-0 lg:self-start lg:sticky lg:top-[4.5625rem]">
            <MonthSummaryCard
              year={selectedYear}
              monthIndex={selectedMonth}
              onPrevMonth={handlePrevMonth}
              onNextMonth={handleNextMonth}
              onOpenMonthPicker={() => setIsMonthPickerOpen(true)}
              summary={monthlySummary}
              isSummaryReady={isSummaryReady}
              deferOdometer={deferOdometer}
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
              isLoading={isLoading || isArchiveLoading}
              isAdmin={isAdmin}
              hasActiveFilter={hasActiveFilter}
              ensureVisibleTxId={ensureVisibleTxId}
              isDraftExpanded={isDraftExpanded}
              expandedDayMap={expandedDayMap}
              onToggleDraftCard={handleToggleDraftCard}
              onToggleDayCard={handleToggleDayCard}
              onSelectTransaction={handleSelectTransaction}
              onQuickAdd={handleOpenCreateModal}
              onResetFilter={handleResetFilters}
            />
          </div>
        </div>
      </main>

      {/* Low-Key Footer di dasar aliran dokumen (pas di dasar layar iOS tanpa ruang kosong berlebih) */}
      {!isSearchOpen && !isFilterOpen && (
        <footer
          className="mt-auto shrink-0 border-t border-[#1e2329] bg-[#090a0b] px-4 pt-2.5"
          style={{ paddingBottom: 'calc(0.5rem + env(safe-area-inset-bottom, 0px) * 0.55)' }}
        >
          <div className="mx-auto max-w-5xl flex flex-col items-center gap-1 text-center">
            <p className="text-xs text-[#8a92a0] tracking-tight">
              © 2026 — Developed by FIKRI
            </p>
            <button
              type="button"
              onClick={() => setIsChangelogOpen(true)}
              aria-label={`Riwayat pembaruan versi ${APP_VERSION}`}
              className="inline-flex items-center justify-center rounded-full border border-[#1e2329] bg-[#14171b] px-3 py-0.5 text-xs font-medium text-[#9ca3af] hover:text-[#f4f6f8] hover:border-[#2a313a] tabular-nums transition-colors"
            >
              v{APP_VERSION}
            </button>
          </div>
        </footer>
      )}

      {/* Fixed Floating Admin Add Button: Bulat sempurna, kaca gelap transparan, sejajar proporsional di atas footer iOS */}
      {isAdmin && !isSearchOpen && !isFilterOpen && (
        <button
          type="button"
          onClick={handleOpenCreateModal}
          aria-label="Tambah transaksi baru"
          style={{ bottom: 'calc(env(safe-area-inset-bottom, 0px) * 0.55 + 4.35rem)' }}
          className="fixed right-5 z-30 inline-flex h-14 w-14 items-center justify-center rounded-full border border-white/20 bg-zinc-900/55 backdrop-blur-md text-white shadow-xl shadow-black/40 hover:bg-zinc-800/70 active:scale-95 transition-all"
        >
          <PlusIcon className="w-6 h-6" />
        </button>
      )}

      {/* Full Page Views */}
      <SearchPage
        isOpen={isSearchOpen}
        query={searchQuery}
        onQueryChange={setSearchQuery}
        transactions={mergedTransactions}
        categories={categories}
        isLoadingHistory={isArchiveLoading && !fullHistoryLoaded}
        hasMoreHistory={!fullHistoryLoaded && hasMoreHistory}
        historyError={historyError}
        onLoadMoreHistory={handleLoadMoreHistory}
        onResetHistoryPagination={handleResetHistoryPagination}
        onSelectTransaction={(tx) => {
          handleSelectTransaction(tx);
        }}
        onClose={() => setIsSearchOpen(false)}
      />

      <FilterPage
        isOpen={isFilterOpen}
        selectedYear={selectedYear}
        selectedMonth={selectedMonth}
        currentYear={currentWIB.year}
        currentMonth={currentWIB.monthIndex}
        typeFilter={typeFilter}
        categoryFilter={categoryFilter}
        dateFilter={dateFilter}
        categories={categories}
        onApply={(next) => {
          setTypeFilter(next.typeFilter);
          setCategoryFilter(next.categoryFilter);
          setDateFilter(next.dateFilter);
          setSelectedYear(next.monthYear.year);
          setSelectedMonth(next.monthYear.monthIndex);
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
        onUpdateCategory={handleUpdateCategory}
        onDeleteCategory={handleDeleteCategory}
      />
    </div>
  );
}
