import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { CategoryItem, TransactionItem } from '../types/kas';
import {
  formatRupiah,
  formatShortDateID,
  getWIBComponents,
} from '../utils/formatters';
import {
  AccountIcon,
  ArrowLeftIcon,
  BanIcon,
  CloseIcon,
  SearchIcon,
} from './icons/AppIcons';
import { CategoryIcon, inferCategoryAppearance } from './icons/CategoryIcon';

interface SearchPageProps {
  isOpen: boolean;
  query: string;
  onQueryChange: (q: string) => void;
  transactions: TransactionItem[];
  categories: CategoryItem[];
  isLoadingHistory?: boolean;
  hasMoreHistory?: boolean;
  historyError?: string | null;
  onLoadMoreHistory?: () => Promise<void> | void;
  onResetHistoryPagination?: () => void;
  onSelectTransaction: (tx: TransactionItem) => void;
  onClose: () => void;
}

const SEARCH_PAGE_SIZE = 60;

export const SearchPage: React.FC<SearchPageProps> = ({
  isOpen,
  query,
  onQueryChange,
  transactions,
  categories,
  isLoadingHistory = false,
  hasMoreHistory = false,
  historyError = null,
  onLoadMoreHistory,
  onResetHistoryPagination,
  onSelectTransaction,
  onClose,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const loadMoreRef = useRef<HTMLDivElement>(null);
  const [visibleLimit, setVisibleLimit] = useState(SEARCH_PAGE_SIZE);
  const autoFetchCountRef = useRef(0);

  useEffect(() => {
    if (!isOpen) return;
    const timer = window.setTimeout(() => inputRef.current?.focus(), 60);
    return () => window.clearTimeout(timer);
  }, [isOpen]);

  const categoryMap = useMemo(() => {
    const map = new Map<string, CategoryItem>();
    for (const cat of categories) {
      map.set(cat.name.toLowerCase(), cat);
    }
    return map;
  }, [categories]);

  const trimmedQuery = query.trim();

  // Reset paginasi tampilan & epoch pencarian setiap kata kunci berubah atau halaman dibuka ulang
  useEffect(() => {
    setVisibleLimit(SEARCH_PAGE_SIZE);
    autoFetchCountRef.current = 0;
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = 0;
    }
    onResetHistoryPagination?.();
  }, [trimmedQuery, isOpen, onResetHistoryPagination]);

  const results = useMemo(() => {
    if (!trimmedQuery) return [];
    const q = trimmedQuery.toLowerCase();
    const qDigits = q.replace(/\D/g, '');

    return transactions
      .filter((tx) => {
        if (tx.isDeleted === true) return false;
        const noteMatch = tx.note.toLowerCase().includes(q);
        const descMatch = (tx.description ?? '').toLowerCase().includes(q);
        const catMatch = tx.category.toLowerCase().includes(q);
        const accMatch = tx.account.toLowerCase().includes(q);
        const formattedAmt = formatRupiah(tx.amount).toLowerCase();
        const rawAmt = String(tx.amount);
        const amountMatch =
          formattedAmt.includes(q) || (qDigits.length > 0 && rawAmt.includes(qDigits));

        return noteMatch || descMatch || catMatch || accMatch || amountMatch;
      })
      .sort((a, b) => {
        const aDraft = a.isDraft === true ? 1 : 0;
        const bDraft = b.isDraft === true ? 1 : 0;
        if (aDraft !== bDraft) return bDraft - aDraft;
        return b.timestampMs - a.timestampMs;
      });
  }, [transactions, trimmedQuery]);

  const visibleResults = useMemo(
    () => results.slice(0, visibleLimit),
    [results, visibleLimit]
  );
  const hasMoreLocal = visibleResults.length < results.length;
  const canLoadMore = hasMoreLocal || hasMoreHistory;

  // Jika kata kunci aktif belum menemukan hasil di batch termuat, muat batch kursor berikutnya secara aman
  useEffect(() => {
    if (
      !isOpen ||
      !trimmedQuery ||
      results.length > 0 ||
      !hasMoreHistory ||
      isLoadingHistory ||
      Boolean(historyError) ||
      !onLoadMoreHistory
    ) {
      return;
    }
    if (autoFetchCountRef.current >= 25) return;
    autoFetchCountRef.current += 1;
    void onLoadMoreHistory();
  }, [
    isOpen,
    trimmedQuery,
    results.length,
    hasMoreHistory,
    isLoadingHistory,
    historyError,
    onLoadMoreHistory,
  ]);

  useEffect(() => {
    if (!isOpen || !canLoadMore) return;
    const target = loadMoreRef.current;
    if (!target || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        if (hasMoreLocal) {
          setVisibleLimit((prev) => prev + SEARCH_PAGE_SIZE);
        } else if (hasMoreHistory && !isLoadingHistory && !historyError && onLoadMoreHistory) {
          void onLoadMoreHistory();
        }
      },
      { rootMargin: '200px 0px' }
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [
    isOpen,
    canLoadMore,
    hasMoreLocal,
    hasMoreHistory,
    isLoadingHistory,
    historyError,
    onLoadMoreHistory,
  ]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-40 flex flex-col bg-[#090a0b] pt-safe animate-fade-in"
      role="region"
      aria-label="Halaman pencarian lintas riwayat"
    >
      {/* Top Bar Solid Gelap dengan Navigasi Kembali */}
      <header className="border-b border-[#1e2329] bg-[#090a0b] shrink-0">
        <div className="mx-auto max-w-3xl px-4 h-14 flex items-center gap-3">
          <button
            type="button"
            onClick={onClose}
            aria-label="Kembali ke beranda"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-[#d1d5db] hover:text-[#f4f6f8] hover:bg-white/5 active:scale-95 transition-all"
          >
            <ArrowLeftIcon className="w-5 h-5" />
          </button>
          <h1 className="text-base font-semibold text-[#f4f6f8] truncate">
            Cari Lintas Riwayat
          </h1>
        </div>

        {/* Input Pencarian Penuh (minimal 16px text-base cegah auto-zoom Safari) */}
        <div className="mx-auto max-w-3xl px-4 pb-3.5">
          <div className="relative flex items-center">
            <span className="pointer-events-none absolute left-3.5 text-sky-300">
              <SearchIcon className="w-4 h-4" />
            </span>
            <input
              ref={inputRef}
              type="text"
              inputMode="search"
              enterKeyHint="search"
              autoComplete="off"
              value={query}
              onChange={(e) => onQueryChange(e.target.value)}
              placeholder="Cari catatan, keterangan, kategori, atau nominal..."
              aria-label="Kata kunci pencarian transaksi"
              className="w-full h-12 rounded-xl border border-[#1e2329] bg-[#111316] pl-10 pr-11 text-base text-[#f4f6f8] placeholder-[#8a92a0] focus:border-sky-400/60 focus:outline-none focus:ring-1 focus:ring-sky-400/40 transition-colors"
            />
            {query.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  onQueryChange('');
                  inputRef.current?.focus();
                }}
                aria-label="Bersihkan kata kunci"
                className="absolute right-1.5 inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#9ca3af] hover:text-[#f4f6f8] hover:bg-white/5 transition-colors"
              >
                <CloseIcon className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Konten Pencarian Full Page */}
      <div
        ref={scrollContainerRef}
        className="flex-1 overflow-y-auto"
        style={{ paddingBottom: 'calc(1.5rem + env(safe-area-inset-bottom, 0px))' }}
      >
        <div className="mx-auto max-w-3xl px-4 py-4">
          {!trimmedQuery ? (
            <div className="flex flex-col items-center justify-center text-center py-16 px-4">
              <SearchIcon className="w-10 h-10 text-sky-300" />
              <p className="mt-4 text-base font-semibold text-[#f4f6f8]">
                Telusuri seluruh riwayat kas
              </p>
              <p className="mt-1.5 text-[13px] sm:text-sm text-[#9ca3af] max-w-sm leading-relaxed">
                Ketik kata kunci catatan, kategori, sumber dana (Tunai/Bank), atau nominal Rupiah lintas semua bulan.
              </p>
              {isLoadingHistory && (
                <p className="mt-3 text-xs text-sky-300/80">
                  Menyiapkan riwayat periode sebelumnya...
                </p>
              )}
            </div>
          ) : results.length === 0 ? (
            <div className="rounded-2xl border border-[#1e2329] bg-[#111316] px-6 py-12 text-center">
              <p className="text-sm font-medium text-[#f4f6f8]">
                {isLoadingHistory || (hasMoreHistory && !historyError)
                  ? 'Menelusuri riwayat transaksi...'
                  : `Tidak ada hasil untuk "${trimmedQuery}"`}
              </p>
              <p className="mt-1.5 text-[13px] text-[#9ca3af]">
                {isLoadingHistory || (hasMoreHistory && !historyError)
                  ? 'Memuat riwayat transaksi sebelumnya secara bertahap.'
                  : historyError
                    ? historyError
                    : 'Coba gunakan kata kunci atau nominal yang berbeda.'}
              </p>
              {historyError && hasMoreHistory && onLoadMoreHistory && (
                <button
                  type="button"
                  onClick={() => void onLoadMoreHistory()}
                  className="mt-4 inline-flex h-10 items-center justify-center rounded-xl border border-sky-400/45 bg-sky-400/12 px-4 text-[13px] font-medium text-sky-300 hover:bg-sky-400/20 transition-colors"
                >
                  Coba muat ulang
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              <div className="rounded-2xl border border-[#1e2329] bg-[#111316] overflow-hidden divide-y divide-[#1e2329]">
                <div className="px-4 py-2.5 bg-[#15181c] flex items-center justify-between gap-2 text-[13px] sm:text-sm font-medium text-sky-300 tabular-nums">
                  <span>Ditemukan {results.length} transaksi di riwayat</span>
                  {isLoadingHistory ? (
                    <span className="text-xs font-normal text-[#9ca3af]">Memuat...</span>
                  ) : hasMoreHistory ? (
                    <span className="text-xs font-normal text-[#9ca3af]">Riwayat bertahap</span>
                  ) : null}
                </div>
                {visibleResults.map((tx) => {
                  const { dateStr } = getWIBComponents(tx.timestampMs);
                  const catMeta = categoryMap.get(tx.category.toLowerCase());
                  const appearance = catMeta
                    ? { icon: catMeta.icon, color: catMeta.color }
                    : inferCategoryAppearance(tx.category);
                  const isDraft = tx.isDraft === true;
                  const isExcluded = !isDraft && tx.excludeFromReport === true;

                  return (
                    <button
                      key={tx.id}
                      type="button"
                      onClick={() => onSelectTransaction(tx)}
                      className="w-full text-left px-4 py-3.5 flex items-center gap-3.5 hover:bg-white/[0.03] active:bg-white/[0.05] transition-colors"
                    >
                      <CategoryIcon icon={appearance.icon} color={appearance.color} />

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-[15px] font-semibold text-[#f4f6f8] truncate">
                            {tx.category}
                          </span>
                        </div>

                        {tx.note && (
                          <p className="mt-0.5 text-[13px] sm:text-sm text-[#d1d5db] truncate">
                            {tx.note}
                          </p>
                        )}

                        {tx.description && (
                          <p className="mt-0.5 text-xs sm:text-[13px] text-[#8a92a0] truncate">
                            {tx.description}
                          </p>
                        )}

                        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs sm:text-[13px] text-[#8a92a0]">
                          {isDraft ? (
                            <span className="inline-flex items-center rounded-full border border-[#64748b]/45 bg-[#334155]/40 px-2 py-0.5 text-[11px] font-semibold text-[#cbd5e1]">
                              Draft
                            </span>
                          ) : (
                            <span className="tabular-nums">{formatShortDateID(dateStr)}</span>
                          )}
                          <span aria-hidden="true">·</span>
                          <AccountIcon account={tx.account} className="w-3.5 h-3.5 shrink-0" />
                          <span>{tx.account}</span>
                        </div>
                      </div>

                      <div className="shrink-0 text-right">
                        <span
                          className={`block text-[15px] font-semibold tabular-nums ${
                            isDraft || isExcluded
                              ? 'text-[#94a3b8]'
                              : tx.type === 'income'
                                ? 'text-emerald-400'
                                : 'text-rose-400'
                          }`}
                        >
                          {formatRupiah(tx.amount, tx.type)}
                        </span>
                        {isExcluded && (
                          <div className="mt-0.5 flex items-center justify-end gap-1 text-[11px] font-medium text-[#9ca3af]">
                            <BanIcon className="w-3 h-3 text-[#9ca3af] shrink-0" />
                            <span>Dikecualikan</span>
                          </div>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              {canLoadMore && (
                <div ref={loadMoreRef} className="flex justify-center py-2">
                  <button
                    type="button"
                    disabled={isLoadingHistory}
                    onClick={() => {
                      if (hasMoreLocal) {
                        setVisibleLimit((prev) => prev + SEARCH_PAGE_SIZE);
                      } else if (hasMoreHistory && onLoadMoreHistory) {
                        void onLoadMoreHistory();
                      }
                    }}
                    className="h-10 rounded-xl border border-[#1e2329] bg-[#111316] px-4 text-[13px] font-medium text-[#d1d5db] hover:text-sky-300 hover:border-sky-400/40 disabled:opacity-50 tabular-nums transition-colors"
                  >
                    {hasMoreLocal
                      ? `Tampilkan lebih banyak (${results.length - visibleResults.length} lagi)`
                      : isLoadingHistory
                        ? 'Memuat riwayat lebih lama...'
                        : 'Muat riwayat lebih lama'}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

