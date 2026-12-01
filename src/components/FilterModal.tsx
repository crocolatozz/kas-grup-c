import React, { useEffect, useState } from 'react';
import type {
  CategoryItem,
  DateFilterMode,
  DateFilterState,
  TransactionType,
} from '../types/kas';
import { CalendarIcon, CloseIcon } from './icons/AppIcons';
import { CATEGORY_COLOR_MAP, CategoryGlyph } from './icons/CategoryIcon';

interface FilterModalProps {
  isOpen: boolean;
  typeFilter: 'all' | TransactionType;
  categoryFilter: string;
  dateFilter: DateFilterState;
  categories: CategoryItem[];
  onApply: (next: {
    typeFilter: 'all' | TransactionType;
    categoryFilter: string;
    dateFilter: DateFilterState;
  }) => void;
  onReset: () => void;
  onClose: () => void;
}

export const FilterModal: React.FC<FilterModalProps> = ({
  isOpen,
  typeFilter,
  categoryFilter,
  dateFilter,
  categories,
  onApply,
  onReset,
  onClose,
}) => {
  const [draftType, setDraftType] = useState<'all' | TransactionType>(typeFilter);
  const [draftCategory, setDraftCategory] = useState<string>(categoryFilter);
  const [draftDateMode, setDraftDateMode] = useState<DateFilterMode>(dateFilter.mode);
  const [draftSingleDate, setDraftSingleDate] = useState(dateFilter.singleDate);
  const [draftStartDate, setDraftStartDate] = useState(dateFilter.startDate);
  const [draftEndDate, setDraftEndDate] = useState(dateFilter.endDate);

  useEffect(() => {
    if (!isOpen) return;
    setDraftType(typeFilter);
    setDraftCategory(categoryFilter);
    setDraftDateMode(dateFilter.mode);
    setDraftSingleDate(dateFilter.singleDate);
    setDraftStartDate(dateFilter.startDate);
    setDraftEndDate(dateFilter.endDate);
  }, [isOpen, typeFilter, categoryFilter, dateFilter]);

  if (!isOpen) return null;

  const handleApply = () => {
    let normalizedStart = draftStartDate;
    let normalizedEnd = draftEndDate;
    if (
      draftDateMode === 'range' &&
      normalizedStart &&
      normalizedEnd &&
      normalizedStart > normalizedEnd
    ) {
      normalizedStart = draftEndDate;
      normalizedEnd = draftStartDate;
    }

    onApply({
      typeFilter: draftType,
      categoryFilter: draftCategory,
      dateFilter: {
        mode: draftDateMode,
        singleDate: draftSingleDate,
        startDate: normalizedStart,
        endDate: normalizedEnd,
      },
    });
    onClose();
  };

  const handleReset = () => {
    onReset();
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="filter-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md max-h-[86dvh] flex flex-col rounded-2xl border border-[#1e2329] bg-[#111316] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 pt-4 pb-3.5 border-b border-[#1e2329] shrink-0">
          <h2 id="filter-modal-title" className="text-base font-semibold text-[#f4f6f8]">
            Filter Transaksi
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup filter"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-[#9ca3af] hover:text-[#f4f6f8] hover:bg-white/5 transition-colors"
          >
            <CloseIcon className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
          {/* Tipe Transaksi */}
          <div className="space-y-2">
            <label className="block text-xs font-medium text-[#d1d5db]">Tipe</label>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { key: 'all', label: 'Semua' },
                  { key: 'income', label: 'Masuk' },
                  { key: 'expense', label: 'Keluar' },
                ] as const
              ).map((item) => {
                const active = draftType === item.key;
                const activeStyle =
                  item.key === 'income'
                    ? 'border-emerald-400/60 bg-emerald-400/15 text-emerald-300'
                    : item.key === 'expense'
                      ? 'border-rose-400/60 bg-rose-400/15 text-rose-300'
                      : 'border-sky-400/60 bg-sky-400/15 text-sky-300';

                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setDraftType(item.key)}
                    className={`h-10 rounded-xl border text-xs font-medium transition-colors ${
                      active
                        ? activeStyle
                        : 'border-[#1e2329] bg-[#090a0b] text-[#9ca3af] hover:text-[#f4f6f8]'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Kategori dengan warna pil sesuai kategori */}
          <div className="space-y-2">
            <label className="block text-xs font-medium text-[#d1d5db]">Kategori</label>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setDraftCategory('all')}
                className={`h-9 px-3.5 rounded-xl border text-xs font-medium transition-colors ${
                  draftCategory === 'all'
                    ? 'border-sky-400/60 bg-sky-400/15 text-sky-300'
                    : 'border-[#1e2329] bg-[#090a0b] text-[#9ca3af] hover:text-[#f4f6f8]'
                }`}
              >
                Semua
              </button>

              {categories.map((cat) => {
                const active = draftCategory.toLowerCase() === cat.name.toLowerCase();
                const palette = CATEGORY_COLOR_MAP[cat.color] ?? CATEGORY_COLOR_MAP.slate;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setDraftCategory(cat.name)}
                    className={`inline-flex items-center gap-1.5 h-9 px-3 rounded-xl border text-xs font-medium transition-colors ${
                      active ? palette.pillActive : palette.pillIdle
                    }`}
                  >
                    <CategoryGlyph icon={cat.icon} className="w-3.5 h-3.5" />
                    <span>{cat.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Filter Tanggal */}
          <div className="space-y-2.5">
            <label className="flex items-center gap-1.5 text-xs font-medium text-[#d1d5db]">
              <CalendarIcon className="w-3.5 h-3.5 text-sky-300" />
              <span>Filter Tanggal</span>
            </label>

            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { key: 'all', label: 'Per Bulan' },
                  { key: 'single', label: 'Tanggal' },
                  { key: 'range', label: 'Rentang' },
                ] as const
              ).map((opt) => {
                const active = draftDateMode === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setDraftDateMode(opt.key)}
                    className={`h-9 rounded-xl border text-xs font-medium transition-colors ${
                      active
                        ? 'border-sky-400/60 bg-sky-400/15 text-sky-300'
                        : 'border-[#1e2329] bg-[#090a0b] text-[#9ca3af] hover:text-[#f4f6f8]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            {draftDateMode === 'single' && (
              <div className="space-y-1.5 pt-1 animate-fade-in">
                <label
                  htmlFor="filter-single-date"
                  className="block text-xs font-medium text-[#9ca3af]"
                >
                  Pilih Tanggal Tertentu
                </label>
                <input
                  id="filter-single-date"
                  type="date"
                  value={draftSingleDate}
                  onChange={(e) => setDraftSingleDate(e.target.value)}
                  className="w-full h-11 rounded-xl border border-[#1e2329] bg-[#090a0b] px-3 text-sm text-[#f4f6f8] tabular-nums focus:border-sky-400/60 focus:outline-none focus:ring-1 focus:ring-sky-400/40"
                />
              </div>
            )}

            {draftDateMode === 'range' && (
              <div className="grid grid-cols-2 gap-2.5 pt-1 animate-fade-in">
                <div className="space-y-1.5">
                  <label
                    htmlFor="filter-start-date"
                    className="block text-xs font-medium text-[#9ca3af]"
                  >
                    Dari Tanggal
                  </label>
                  <input
                    id="filter-start-date"
                    type="date"
                    value={draftStartDate}
                    onChange={(e) => setDraftStartDate(e.target.value)}
                    className="w-full h-11 rounded-xl border border-[#1e2329] bg-[#090a0b] px-3 text-xs sm:text-sm text-[#f4f6f8] tabular-nums focus:border-sky-400/60 focus:outline-none focus:ring-1 focus:ring-sky-400/40"
                  />
                </div>
                <div className="space-y-1.5">
                  <label
                    htmlFor="filter-end-date"
                    className="block text-xs font-medium text-[#9ca3af]"
                  >
                    Sampai Tanggal
                  </label>
                  <input
                    id="filter-end-date"
                    type="date"
                    value={draftEndDate}
                    onChange={(e) => setDraftEndDate(e.target.value)}
                    className="w-full h-11 rounded-xl border border-[#1e2329] bg-[#090a0b] px-3 text-xs sm:text-sm text-[#f4f6f8] tabular-nums focus:border-sky-400/60 focus:outline-none focus:ring-1 focus:ring-sky-400/40"
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5 px-5 py-4 border-t border-[#1e2329] bg-[#0e1013] shrink-0">
          <button
            type="button"
            onClick={handleReset}
            className="h-11 rounded-xl border border-[#1e2329] bg-[#16191d] text-sm font-medium text-[#d1d5db] hover:bg-white/5 transition-colors"
          >
            Reset
          </button>
          <button
            type="button"
            onClick={handleApply}
            className="h-11 rounded-xl border border-sky-400/55 bg-sky-400/15 text-sm font-semibold text-sky-300 hover:bg-sky-400/20 transition-colors"
          >
            Terapkan
          </button>
        </div>
      </div>
    </div>
  );
};
