import React, { useMemo } from 'react';
import type { CategoryItem, TransactionItem } from '../types/kas';
import {
  formatDayHeaderID,
  formatRupiah,
  getWIBComponents,
} from '../utils/formatters';
import { AccountIcon, PlusIcon } from './icons/AppIcons';
import { CategoryIcon, inferCategoryAppearance } from './icons/CategoryIcon';

interface TransactionListProps {
  transactions: TransactionItem[];
  categories: CategoryItem[];
  isLoading: boolean;
  isAdmin: boolean;
  hasActiveFilter: boolean;
  onSelectTransaction: (tx: TransactionItem) => void;
  onQuickAdd?: () => void;
  onResetFilter?: () => void;
}

interface DayGroup {
  dateStr: string;
  headerLabel: string;
  dayIncome: number;
  dayExpense: number;
  items: Array<{
    tx: TransactionItem;
    timeStr: string;
  }>;
}

export const TransactionList: React.FC<TransactionListProps> = ({
  transactions,
  categories,
  isLoading,
  isAdmin,
  hasActiveFilter,
  onSelectTransaction,
  onQuickAdd,
  onResetFilter,
}) => {
  const categoryMap = useMemo(() => {
    const map = new Map<string, CategoryItem>();
    for (const cat of categories) {
      map.set(cat.name.toLowerCase(), cat);
    }
    return map;
  }, [categories]);

  const groupedDays = useMemo<DayGroup[]>(() => {
    const map = new Map<string, DayGroup>();

    for (const tx of transactions) {
      const { dateStr, timeStr } = getWIBComponents(tx.timestampMs);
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

      if (tx.type === 'income') {
        group.dayIncome += tx.amount;
      } else {
        group.dayExpense += tx.amount;
      }

      group.items.push({ tx, timeStr });
    }

    const groups = Array.from(map.values()).sort((a, b) =>
      b.dateStr.localeCompare(a.dateStr)
    );
    for (const g of groups) {
      g.items.sort((a, b) => b.tx.timestampMs - a.tx.timestampMs);
    }
    return groups;
  }, [transactions]);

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
              <div className="flex-1 space-y-2">
                <div className="h-3.5 w-28 rounded bg-white/10" />
                <div className="h-3 w-44 rounded bg-white/5" />
              </div>
              <div className="h-4 w-24 rounded bg-white/10 shrink-0" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (groupedDays.length === 0) {
    return (
      <div className="rounded-2xl border border-[#1e2329] bg-[#111316] px-5 py-12 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-[#1e2329] bg-[#16191d] text-[#9ca3af]">
          <svg
            className="w-6 h-6"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <rect x="4" y="4" width="16" height="16" rx="3" />
            <path d="M8 9h8M8 13h5" />
          </svg>
        </div>
        <h3 className="mt-4 text-sm font-semibold text-[#f4f6f8]">
          {hasActiveFilter
            ? 'Tidak ada transaksi yang cocok'
            : 'Belum ada transaksi di bulan ini'}
        </h3>
        <p className="mt-1.5 text-xs text-[#9ca3af] max-w-xs mx-auto leading-relaxed">
          {hasActiveFilter
            ? 'Coba ubah kata kunci pencarian atau reset filter tipe dan kategori.'
            : 'Gunakan tombol bulan di atas untuk menelusuri riwayat kas periode sebelumnya.'}
        </p>
        {hasActiveFilter && onResetFilter && (
          <button
            type="button"
            onClick={onResetFilter}
            className="mt-5 inline-flex h-10 items-center justify-center rounded-xl border border-sky-400/40 bg-sky-400/10 px-4 text-xs font-medium text-sky-300 hover:bg-sky-400/15 transition-colors"
          >
            Reset Filter & Pencarian
          </button>
        )}
        {!hasActiveFilter && isAdmin && onQuickAdd && (
          <button
            type="button"
            onClick={onQuickAdd}
            className="mt-5 inline-flex h-10 items-center gap-1.5 justify-center rounded-xl border border-sky-400/40 bg-sky-400/10 px-4 text-xs font-medium text-sky-300 hover:bg-sky-400/15 transition-colors"
          >
            <PlusIcon className="w-4 h-4" />
            <span>Tambah Transaksi</span>
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {groupedDays.map((group) => (
        <section
          key={group.dateStr}
          className="rounded-2xl border border-[#1e2329] bg-[#111316] overflow-hidden"
        >
          {/* Daily Group Header */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-[#15181c] border-b border-[#1e2329]">
            <h2 className="text-xs font-semibold text-[#d1d5db]">{group.headerLabel}</h2>
            <div className="flex items-center gap-3 text-[11px] font-medium tabular-nums">
              {group.dayIncome > 0 && (
                <span className="text-emerald-400">
                  +{formatRupiah(group.dayIncome).replace('Rp ', '')}
                </span>
              )}
              {group.dayExpense > 0 && (
                <span className="text-rose-400">
                  -{formatRupiah(group.dayExpense).replace('Rp ', '')}
                </span>
              )}
            </div>
          </div>

          {/* Daily Items */}
          <div className="divide-y divide-[#1e2329]">
            {group.items.map(({ tx, timeStr }) => {
              const catMeta = categoryMap.get(tx.category.toLowerCase());
              const appearance = catMeta
                ? { icon: catMeta.icon, color: catMeta.color }
                : inferCategoryAppearance(tx.category);

              return (
                <button
                  key={tx.id}
                  type="button"
                  onClick={() => onSelectTransaction(tx)}
                  className="w-full text-left px-4 py-3.5 flex items-center gap-3 hover:bg-white/[0.025] active:bg-white/[0.04] transition-colors focus-visible:outline-none focus-visible:bg-white/[0.04]"
                >
                  <CategoryIcon icon={appearance.icon} color={appearance.color} />

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-[#f4f6f8] truncate">
                        {tx.category}
                      </span>
                    </div>

                    {tx.note && (
                      <p className="mt-0.5 text-xs text-[#9ca3af] truncate">{tx.note}</p>
                    )}

                    {tx.description && (
                      <p className="mt-0.5 text-[11px] text-[#6b7280] truncate">
                        {tx.description}
                      </p>
                    )}

                    <div className="mt-1 flex items-center gap-1.5 text-[11px] text-[#6b7280]">
                      <AccountIcon account={tx.account} className="w-3 h-3 shrink-0" />
                      <span>{tx.account}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{timeStr}</span>
                    </div>
                  </div>

                  <div className="shrink-0 text-right">
                    <span
                      className={`text-sm font-semibold tabular-nums ${
                        tx.type === 'income' ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {formatRupiah(tx.amount, tx.type)}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
};
