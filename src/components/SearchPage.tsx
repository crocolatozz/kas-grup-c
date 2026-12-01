import React, { useEffect, useMemo, useRef } from 'react';
import type { CategoryItem, TransactionItem } from '../types/kas';
import {
  formatDayHeaderID,
  formatRupiah,
  getWIBComponents,
} from '../utils/formatters';
import {
  AccountIcon,
  ArrowLeftIcon,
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
  onSelectTransaction: (tx: TransactionItem) => void;
  onClose: () => void;
}

export const SearchPage: React.FC<SearchPageProps> = ({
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
      className="fixed inset-0 z-40 flex flex-col bg-[#090a0b]/90 backdrop-blur-xl pt-safe animate-fade-in"
      role="region"
      aria-label="Halaman pencarian lintas riwayat"
    >
      {/* Top Bar dengan Navigasi Kembali */}
      <header className="border-b border-[#1e2329] bg-[#090a0b]/95 backdrop-blur-md shrink-0">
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

        {/* Input Pencarian Penuh (type="text" mencegah dobel tombol clear native) */}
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
              className="w-full h-12 rounded-xl border border-[#1e2329] bg-[#111316] pl-10 pr-11 text-sm text-[#f4f6f8] placeholder-[#6b7280] focus:border-sky-400/60 focus:outline-none focus:ring-1 focus:ring-sky-400/40 transition-colors"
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
        className="flex-1 overflow-y-auto"
        style={{ paddingBottom: 'calc(1.5rem + env(safe-area-inset-bottom, 0px))' }}
      >
        <div className="mx-auto max-w-3xl px-4 py-4">
          {!trimmedQuery ? (
            <div className="flex flex-col items-center justify-center text-center py-16 px-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-sky-400/25 bg-sky-400/10 text-sky-300">
                <SearchIcon className="w-7 h-7" />
              </div>
              <p className="mt-4 text-base font-semibold text-[#f4f6f8]">
                Telusuri seluruh riwayat kas
              </p>
              <p className="mt-1.5 text-xs sm:text-sm text-[#9ca3af] max-w-sm leading-relaxed">
                Ketik kata kunci catatan, keterangan, kategori, sumber dana (Tunai/Bank), atau nominal Rupiah lintas semua bulan.
              </p>
            </div>
          ) : results.length === 0 ? (
            <div className="rounded-2xl border border-[#1e2329] bg-[#111316]/90 px-6 py-12 text-center">
              <p className="text-sm font-medium text-[#f4f6f8]">
                Tidak ada hasil untuk &ldquo;{trimmedQuery}&rdquo;
              </p>
              <p className="mt-1 text-xs text-[#9ca3af]">
                Coba gunakan kata kunci atau nominal yang berbeda.
              </p>
            </div>
          ) : (
            <div className="rounded-2xl border border-[#1e2329] bg-[#111316]/95 overflow-hidden divide-y divide-[#1e2329]">
              <div className="px-4 py-2.5 bg-[#15181c] text-xs font-medium text-sky-300 tabular-nums">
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
