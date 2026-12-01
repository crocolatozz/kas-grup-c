import React, { useEffect, useMemo, useRef } from 'react';
import type { CategoryItem, TransactionItem } from '../types/kas';
import {
  formatDayHeaderID,
  formatRupiah,
  getWIBComponents,
} from '../utils/formatters';
import { AccountIcon, CloseIcon, SearchIcon } from './icons/AppIcons';
import { CategoryIcon, inferCategoryAppearance } from './icons/CategoryIcon';

interface SearchModalProps {
  isOpen: boolean;
  query: string;
  onQueryChange: (q: string) => void;
  transactions: TransactionItem[];
  categories: CategoryItem[];
  onSelectTransaction: (tx: TransactionItem) => void;
  onClose: () => void;
}

export const SearchModal: React.FC<SearchModalProps> = ({
  isOpen,
  query,
  onQueryChange,
  transactions,
  categories,
  onSelectTransaction,
  onClose,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);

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
      .sort((a, b) => b.timestampMs - a.timestampMs);
  }, [transactions, trimmedQuery]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4 animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="search-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg max-h-[85dvh] flex flex-col rounded-2xl border border-sky-400/25 bg-[#111316] shadow-2xl shadow-black/80 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Modal */}
        <div className="flex items-center justify-between px-4 pt-4 pb-3 border-b border-[#1e2329] shrink-0">
          <h2 id="search-modal-title" className="text-base font-semibold text-[#f4f6f8]">
            Cari Lintas Riwayat
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pencarian"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-[#9ca3af] hover:text-[#f4f6f8] hover:bg-white/5 transition-colors"
          >
            <CloseIcon className="w-4 h-4" />
          </button>
        </div>

        {/* Input Pencarian (type="text" untuk menghindari dobel tombol clear native) */}
        <div className="px-4 py-3 border-b border-[#1e2329] bg-[#0e1013] shrink-0">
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
              className="w-full h-11 rounded-xl border border-[#1e2329] bg-[#090a0b] pl-10 pr-10 text-sm text-[#f4f6f8] placeholder-[#6b7280] focus:border-sky-400/60 focus:outline-none focus:ring-1 focus:ring-sky-400/40 transition-colors"
            />
            {query.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  onQueryChange('');
                  inputRef.current?.focus();
                }}
                aria-label="Bersihkan kata kunci"
                className="absolute right-1.5 inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#9ca3af] hover:text-[#f4f6f8] hover:bg-white/5 transition-colors"
              >
                <CloseIcon className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Area Konten / Hasil Pencarian */}
        <div className="flex-1 overflow-y-auto">
          {!trimmedQuery ? (
            <div className="px-6 py-12 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-sky-400/25 bg-sky-400/10 text-sky-300">
                <SearchIcon className="w-6 h-6" />
              </div>
              <p className="mt-4 text-sm font-medium text-[#f4f6f8]">
                Telusuri seluruh riwayat kas
              </p>
              <p className="mt-1.5 text-xs text-[#9ca3af] max-w-xs mx-auto leading-relaxed">
                Ketik kata kunci catatan, keterangan, kategori, sumber dana (Tunai/Bank), atau nominal Rupiah.
              </p>
            </div>
          ) : results.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <p className="text-sm font-medium text-[#f4f6f8]">
                Tidak ada hasil untuk &ldquo;{trimmedQuery}&rdquo;
              </p>
              <p className="mt-1 text-xs text-[#9ca3af]">
                Coba gunakan kata kunci atau nominal yang berbeda.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#1e2329]">
              <div className="px-4 py-2 bg-[#14171b] text-[11px] font-medium text-sky-300">
                Ditemukan {results.length} transaksi di seluruh riwayat
              </div>
              {results.map((tx) => {
                const { dateStr, timeStr } = getWIBComponents(tx.timestampMs);
                const catMeta = categoryMap.get(tx.category.toLowerCase());
                const appearance = catMeta
                  ? { icon: catMeta.icon, color: catMeta.color }
                  : inferCategoryAppearance(tx.category);

                return (
                  <button
                    key={tx.id}
                    type="button"
                    onClick={() => onSelectTransaction(tx)}
                    className="w-full text-left px-4 py-3.5 flex items-center gap-3 hover:bg-white/[0.03] active:bg-white/[0.05] transition-colors"
                  >
                    <CategoryIcon icon={appearance.icon} color={appearance.color} />

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-[#f4f6f8] truncate">
                          {tx.category}
                        </span>
                      </div>

                      {tx.note && (
                        <p className="mt-0.5 text-xs text-[#d1d5db] truncate">{tx.note}</p>
                      )}

                      {tx.description && (
                        <p className="mt-0.5 text-[11px] text-[#6b7280] truncate">
                          {tx.description}
                        </p>
                      )}

                      <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-[#6b7280]">
                        <span>{formatDayHeaderID(dateStr)}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{timeStr}</span>
                        <span aria-hidden="true">·</span>
                        <AccountIcon account={tx.account} className="w-3 h-3 shrink-0" />
                        <span>{tx.account}</span>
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
          )}
        </div>
      </div>
    </div>
  );
};
