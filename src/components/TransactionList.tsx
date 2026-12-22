import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { CategoryItem, TransactionItem } from '../types/kas';
import {
  formatDayHeaderID,
  formatRupiah,
  getWIBComponents,
} from '../utils/formatters';
import {
  AccountIcon,
  BanIcon,
  ChevronRightIcon,
  PlusIcon,
} from './icons/AppIcons';
import { CategoryIcon, inferCategoryAppearance } from './icons/CategoryIcon';

interface TransactionListProps {
  transactions: TransactionItem[];
  categories: CategoryItem[];
  isLoading: boolean;
  isAdmin: boolean;
  hasActiveFilter: boolean;
  ensureVisibleTxId?: string | null;
  isDraftExpanded: boolean;
  expandedDayMap: Record<string, boolean>;
  onToggleDraftCard: () => void;
  onToggleDayCard: (dateStr: string) => void;
  onSelectTransaction: (tx: TransactionItem) => void;
  onQuickAdd?: () => void;
  onResetFilter?: () => void;
}

interface DayGroup {
  dateStr: string;
  headerLabel: string;
  dayIncome: number;
  dayExpense: number;
  items: TransactionItem[];
}

const TX_PAGE_SIZE = 60;

export const TransactionList: React.FC<TransactionListProps> = ({
  transactions,
  categories,
  isLoading,
  isAdmin,
  hasActiveFilter,
  ensureVisibleTxId,
  isDraftExpanded,
  expandedDayMap,
  onToggleDraftCard,
  onToggleDayCard,
  onSelectTransaction,
  onQuickAdd,
  onResetFilter,
}) => {
  const [visibleLimit, setVisibleLimit] = useState(TX_PAGE_SIZE);
  const loadMoreRef = useRef<HTMLDivElement>(null);

  const { draftItems, regularItems, draftIncome, draftExpense } = useMemo(() => {
    const drafts: TransactionItem[] = [];
    const regular: TransactionItem[] = [];
    let dIncome = 0;
    let dExpense = 0;
    for (const tx of transactions) {
      if (tx.isDraft === true) {
        drafts.push(tx);
        if (tx.excludeFromReport !== true) {
          if (tx.type === 'income') {
            dIncome += tx.amount;
          } else {
            dExpense += tx.amount;
          }
        }
      } else {
        regular.push(tx);
      }
    }
    drafts.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt) || b.timestampMs - a.timestampMs);
    return {
      draftItems: drafts,
      regularItems: regular,
      draftIncome: dIncome,
      draftExpense: dExpense,
    };
  }, [transactions]);

  useEffect(() => {
    if (!ensureVisibleTxId) {
      setVisibleLimit(TX_PAGE_SIZE);
      return;
    }
    const idx = regularItems.findIndex((t) => t.id === ensureVisibleTxId);
    if (idx >= 0) {
      setVisibleLimit((prev) => Math.max(prev, idx + 10, TX_PAGE_SIZE));
    } else {
      setVisibleLimit(TX_PAGE_SIZE);
    }
  }, [regularItems, ensureVisibleTxId]);

  const visibleRegularTransactions = useMemo(
    () => regularItems.slice(0, visibleLimit),
    [regularItems, visibleLimit]
  );
  const hasMore = visibleRegularTransactions.length < regularItems.length;

  useEffect(() => {
    if (!hasMore) return;
    const target = loadMoreRef.current;
    if (!target || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisibleLimit((prev) => prev + TX_PAGE_SIZE);
        }
      },
      { rootMargin: '240px 0px' }
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [hasMore]);

  const categoryMap = useMemo(() => {
    const map = new Map<string, CategoryItem>();
    for (const cat of categories) {
      map.set(cat.name.toLowerCase(), cat);
    }
    return map;
  }, [categories]);

  const groupedDays = useMemo<DayGroup[]>(() => {
    const map = new Map<string, DayGroup>();

    for (const tx of visibleRegularTransactions) {
      const { dateStr } = getWIBComponents(tx.timestampMs);
      let group = map.get(dateStr);
      if (!group) {
        group = {
          dateStr,
          headerLabel: formatDayHeaderID(dateStr),
          dayIncome: 0,
          dayExpense: 0,
          items: [],
        };
        map.set(dateStr, group);
      }

      if (tx.excludeFromReport !== true && tx.isDraft !== true) {
        if (tx.type === 'income') {
          group.dayIncome += tx.amount;
        } else {
          group.dayExpense += tx.amount;
        }
      }

      group.items.push(tx);
    }

    const groups = Array.from(map.values()).sort((a, b) =>
      b.dateStr.localeCompare(a.dateStr)
    );
    for (const g of groups) {
      g.items.sort((a, b) => b.timestampMs - a.timestampMs);
    }
    return groups;
  }, [visibleRegularTransactions]);

  if (isLoading) {
    return (
      <div className="space-y-3" aria-busy="true" aria-label="Memuat transaksi">
        {[1, 2, 3].map((idx) => (
          <div
            key={idx}
            className="rounded-2xl border border-[#1e2329] bg-[#111316] p-4 animate-pulse"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#1e2329]">
              <div className="h-3.5 w-36 rounded bg-white/10" />
              <div className="h-3.5 w-24 rounded bg-white/10" />
            </div>
            <div className="mt-3 flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-white/10 shrink-0" />
              <div className="min-w-0 flex-1 space-y-2">
                <div className="h-3.5 w-full max-w-28 rounded bg-white/10" />
                <div className="h-3 w-full max-w-44 rounded bg-white/5" />
              </div>
              <div className="h-4 w-24 rounded bg-white/10 shrink-0" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (draftItems.length === 0 && groupedDays.length === 0) {
    return (
      <div className="rounded-2xl border border-[#1e2329] bg-[#111316] px-5 py-10 text-center">
        <svg
          className="mx-auto w-10 h-10 text-[#9ca3af]"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <rect x="4" y="4" width="16" height="16" rx="3" />
          <path d="M8 9h8M8 13h5" />
        </svg>
        <h3 className="mt-4 text-base font-semibold text-[#f4f6f8]">
          {hasActiveFilter
            ? 'Tidak ada transaksi yang cocok'
            : 'Belum ada transaksi di bulan ini'}
        </h3>
        <p className="mt-1.5 text-[13px] sm:text-sm text-[#9ca3af] max-w-xs mx-auto leading-relaxed">
          {hasActiveFilter
            ? 'Coba ubah kriteria atau reset filter yang sedang aktif.'
            : 'Gunakan tombol bulan di atas untuk menelusuri riwayat kas periode sebelumnya.'}
        </p>
        {hasActiveFilter && onResetFilter && (
          <button
            type="button"
            onClick={onResetFilter}
            className="mt-5 inline-flex h-10 items-center justify-center rounded-xl border border-rose-400/45 bg-rose-500/12 px-4 text-[13px] font-semibold text-rose-300 hover:bg-rose-500/20 transition-colors"
          >
            Reset Filter
          </button>
        )}
        {!hasActiveFilter && isAdmin && onQuickAdd && (
          <button
            type="button"
            onClick={onQuickAdd}
            className="mt-5 inline-flex h-10 items-center gap-1.5 justify-center rounded-xl border border-sky-400/40 bg-sky-400/10 px-4 text-[13px] font-medium text-sky-300 hover:bg-sky-400/15 transition-colors"
          >
            <PlusIcon className="w-4 h-4" />
            <span>Tambah Transaksi</span>
          </button>
        )}
      </div>
    );
  }

  const renderTransactionRow = (tx: TransactionItem) => {
    const catMeta = categoryMap.get(tx.category.toLowerCase());
    const appearance = catMeta
      ? { icon: catMeta.icon, color: catMeta.color }
      : inferCategoryAppearance(tx.category);

    const isDraft = tx.isDraft === true;
    const isExcluded = !isDraft && tx.excludeFromReport === true;

    return (
      <button
        key={tx.id}
        data-tx-id={tx.id}
        type="button"
        onClick={() => onSelectTransaction(tx)}
        className="w-full text-left px-4 py-3.5 flex items-center gap-3.5 hover:bg-white/[0.025] active:bg-white/[0.04] transition-colors focus-visible:outline-none focus-visible:bg-white/[0.04]"
      >
        <CategoryIcon icon={appearance.icon} color={appearance.color} />

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="text-[15px] font-semibold text-[#f4f6f8] truncate">
              {tx.category}
            </span>
          </div>

          {tx.note && (
            <p className="mt-0.5 text-[13px] sm:text-sm text-[#9ca3af] truncate">
              {tx.note}
            </p>
          )}

          {tx.description && (
            <p className="mt-0.5 text-xs sm:text-[13px] text-[#8a92a0] truncate">
              {tx.description}
            </p>
          )}

          <div className="mt-1 flex items-center gap-1.5 text-xs sm:text-[13px] text-[#8a92a0]">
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
  };

  return (
    <div className="space-y-3">
      {/* Draft Section — Stay on Top di bawah Saldo Akhir */}
      {draftItems.length > 0 && (
        <section
          aria-label="Daftar transaksi draft"
          className="rounded-2xl border border-[#1e2329] bg-[#111316] overflow-hidden"
        >
          <button
            type="button"
            onClick={onToggleDraftCard}
            aria-expanded={isDraftExpanded}
            aria-controls="draft-transactions-panel"
            className="w-full text-left flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-[#15181c] hover:bg-[#191d22] active:bg-[#1d2228] transition-colors focus-visible:outline-none focus-visible:bg-[#191d22]"
          >
            <span className="inline-flex items-center gap-2 min-w-0 shrink-0">
              <ChevronRightIcon
                className={`w-4 h-4 shrink-0 transition-transform duration-[360ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                  isDraftExpanded ? 'rotate-90 text-[#cbd5e1]' : 'rotate-0 text-[#9ca3af]'
                }`}
              />
              <span className="inline-flex items-center rounded-full border border-[#64748b]/45 bg-[#334155]/40 px-2.5 py-0.5 text-xs font-semibold text-[#cbd5e1]">
                Draft
              </span>
            </span>
            {(draftIncome > 0 || draftExpense > 0) && (
              <span className="flex flex-wrap items-center justify-end gap-x-3 gap-y-0.5 text-[13px] font-medium tabular-nums min-w-0">
                {draftIncome > 0 && (
                  <span className="text-emerald-400 whitespace-nowrap">
                    +{formatRupiah(draftIncome).replace('Rp ', '')}
                  </span>
                )}
                {draftExpense > 0 && (
                  <span className="text-rose-400 whitespace-nowrap">
                    -{formatRupiah(draftExpense).replace('Rp ', '')}
                  </span>
                )}
              </span>
            )}
          </button>

          <div
            id="draft-transactions-panel"
            aria-hidden={!isDraftExpanded}
            className={`grid grid-cols-[minmax(0,1fr)] transition-[grid-template-rows] duration-[360ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
              isDraftExpanded ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
            }`}
          >
            <div
              inert={!isDraftExpanded}
              className={`min-w-0 min-h-0 overflow-hidden ${
                isDraftExpanded ? '' : 'pointer-events-none'
              }`}
            >
              <div className="border-t border-[#1e2329] divide-y divide-[#1e2329]">
                {draftItems.map((tx) => renderTransactionRow(tx))}
              </div>
            </div>
          </div>
        </section>
      )}

      {groupedDays.map((group) => {
        const isDayExpanded = expandedDayMap[group.dateStr] ?? true;
        const dayPanelId = `day-transactions-panel-${group.dateStr}`;

        return (
          <section
            key={group.dateStr}
            className="rounded-2xl border border-[#1e2329] bg-[#111316] overflow-hidden"
          >
            {/* Daily Group Header (tap seluruh baris header untuk buka/tutup ala blinder) */}
            <button
              type="button"
              onClick={() => onToggleDayCard(group.dateStr)}
              aria-expanded={isDayExpanded}
              aria-controls={dayPanelId}
              className="w-full text-left flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-[#15181c] hover:bg-[#191d22] active:bg-[#1d2228] transition-colors focus-visible:outline-none focus-visible:bg-[#191d22]"
            >
              <span className="text-[13px] sm:text-sm font-semibold text-[#d1d5db] tabular-nums">
                {group.headerLabel}
              </span>
              {(group.dayIncome > 0 || group.dayExpense > 0) && (
                <span className="flex flex-wrap items-center justify-end gap-x-3 gap-y-0.5 text-[13px] font-medium tabular-nums min-w-0">
                  {group.dayIncome > 0 && (
                    <span className="text-emerald-400 whitespace-nowrap">
                      +{formatRupiah(group.dayIncome).replace('Rp ', '')}
                    </span>
                  )}
                  {group.dayExpense > 0 && (
                    <span className="text-rose-400 whitespace-nowrap">
                      -{formatRupiah(group.dayExpense).replace('Rp ', '')}
                    </span>
                  )}
                </span>
              )}
            </button>

            {/* Daily Items (Blinder Jendela 0fr <-> 1fr) */}
            <div
              id={dayPanelId}
              aria-hidden={!isDayExpanded}
              className={`grid grid-cols-[minmax(0,1fr)] transition-[grid-template-rows] duration-[360ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                isDayExpanded ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
              }`}
            >
              <div
                inert={!isDayExpanded}
                className={`min-w-0 min-h-0 overflow-hidden ${
                  isDayExpanded ? '' : 'pointer-events-none'
                }`}
              >
                <div className="border-t border-[#1e2329] divide-y divide-[#1e2329]">
                  {group.items.map((tx) => renderTransactionRow(tx))}
                </div>
              </div>
            </div>
          </section>
        );
      })}

      {hasMore && (
        <div ref={loadMoreRef} className="flex justify-center pt-1 pb-2">
          <button
            type="button"
            onClick={() => setVisibleLimit((prev) => prev + TX_PAGE_SIZE)}
            className="h-10 rounded-xl border border-[#1e2329] bg-[#111316] px-4 text-[13px] font-medium text-[#d1d5db] hover:text-sky-300 hover:border-sky-400/40 tabular-nums transition-colors"
          >
            Muat lebih banyak ({regularItems.length - visibleRegularTransactions.length} lagi)
          </button>
        </div>
      )}
    </div>
  );
};
