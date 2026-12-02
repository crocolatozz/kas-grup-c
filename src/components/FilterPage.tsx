import React, { useEffect, useState } from 'react';
import type {
  CategoryItem,
  DateFilterMode,
  DateFilterState,
  TransactionType,
} from '../types/kas';
import { formatMonthYearID, formatShortDateID } from '../utils/formatters';
import {
  ArrowDownLeftIcon,
  ArrowLeftIcon,
  ArrowUpRightIcon,
  CalendarDayIcon,
  CalendarIcon,
  CalendarRangeIcon,
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  GridIcon,
  SwapArrowsIcon,
  TagIcon,
} from './icons/AppIcons';
import { CATEGORY_COLOR_MAP, CategoryGlyph } from './icons/CategoryIcon';
import { MonthPickerModal } from './MonthPickerModal';

interface FilterPageProps {
  isOpen: boolean;
  selectedYear: number;
  selectedMonth: number;
  currentYear: number;
  currentMonth: number;
  typeFilter: 'all' | TransactionType;
  categoryFilter: string;
  dateFilter: DateFilterState;
  categories: CategoryItem[];
  onApply: (next: {
    typeFilter: 'all' | TransactionType;
    categoryFilter: string;
    dateFilter: DateFilterState;
    monthYear: { year: number; monthIndex: number };
  }) => void;
  onReset: () => void;
  onClose: () => void;
}

export const FilterPage: React.FC<FilterPageProps> = ({
  isOpen,
  selectedYear,
  selectedMonth,
  currentYear,
  currentMonth,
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
  const [draftYear, setDraftYear] = useState(selectedYear);
  const [draftMonth, setDraftMonth] = useState(selectedMonth);
  const [isDraftMonthPickerOpen, setIsDraftMonthPickerOpen] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setIsDraftMonthPickerOpen(false);
      return;
    }
    setDraftType(typeFilter);
    setDraftCategory(categoryFilter);
    setDraftDateMode(dateFilter.mode);
    setDraftSingleDate(dateFilter.singleDate);
    setDraftStartDate(dateFilter.startDate);
    setDraftEndDate(dateFilter.endDate);
    setDraftYear(selectedYear);
    setDraftMonth(selectedMonth);
    setIsDraftMonthPickerOpen(false);
  }, [isOpen, typeFilter, categoryFilter, dateFilter, selectedYear, selectedMonth]);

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
      monthYear: {
        year: draftYear,
        monthIndex: draftMonth,
      },
    });
    onClose();
  };

  const handleReset = () => {
    setDraftType('all');
    setDraftCategory('all');
    setDraftDateMode('all');
    setDraftSingleDate('');
    setDraftStartDate('');
    setDraftEndDate('');
    setDraftYear(currentYear);
    setDraftMonth(currentMonth);
    setIsDraftMonthPickerOpen(false);
    onReset();
    onClose();
  };

  const handleDraftPrevMonth = () => {
    if (draftMonth === 0) {
      setDraftYear((y) => y - 1);
      setDraftMonth(11);
    } else {
      setDraftMonth((m) => m - 1);
    }
  };

  const handleDraftNextMonth = () => {
    if (draftMonth === 11) {
      setDraftYear((y) => y + 1);
      setDraftMonth(0);
    } else {
      setDraftMonth((m) => m + 1);
    }
  };

  const draftMonthLabel = formatMonthYearID(draftYear, draftMonth);

  return (
    <div
      className="fixed inset-0 z-40 flex flex-col bg-[#090a0b] pt-safe animate-fade-in"
      role="region"
      aria-label="Halaman filter transaksi"
    >
      {/* Top Navigation Bar */}
      <header className="border-b border-[#1e2329] bg-[#090a0b] shrink-0">
        <div className="mx-auto max-w-2xl px-4 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onClose}
              aria-label="Kembali ke beranda"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-[#d1d5db] hover:text-[#f4f6f8] hover:bg-white/5 active:scale-95 transition-all"
            >
              <ArrowLeftIcon className="w-5 h-5" />
            </button>
            <h1 className="text-base font-semibold text-[#f4f6f8] truncate">
              Filter Transaksi
            </h1>
          </div>
        </div>
      </header>

      {/* Scrollable Filter Form */}
      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-2xl px-4 py-5 space-y-6">
          {/* Tipe Transaksi */}
          <section className="rounded-2xl border border-[#1e2329] bg-[#111316] p-4 space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#d1d5db]">
              <SwapArrowsIcon className="w-4 h-4 text-sky-300 shrink-0" />
              <span>Tipe Transaksi</span>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { key: 'all', label: 'Semua', Icon: GridIcon },
                  { key: 'income', label: 'Masuk', Icon: ArrowDownLeftIcon },
                  { key: 'expense', label: 'Keluar', Icon: ArrowUpRightIcon },
                ] as const
              ).map(({ key, label, Icon }) => {
                const active = draftType === key;
                const activeStyle =
                  key === 'income'
                    ? 'border-emerald-400/60 bg-emerald-400/15 text-emerald-300'
                    : key === 'expense'
                      ? 'border-rose-400/60 bg-rose-400/15 text-rose-300'
                      : 'border-sky-400/60 bg-sky-400/15 text-sky-300';

                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setDraftType(key)}
                    className={`inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border px-2 text-[13px] sm:text-sm font-medium transition-colors whitespace-nowrap ${
                      active
                        ? activeStyle
                        : 'border-[#1e2329] bg-[#090a0b] text-[#9ca3af] hover:text-[#f4f6f8]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Kategori dengan ikon & warna pil sesuai kategori */}
          <section className="rounded-2xl border border-[#1e2329] bg-[#111316] p-4 space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#d1d5db]">
              <TagIcon className="w-4 h-4 text-sky-300 shrink-0" />
              <span>Kategori</span>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setDraftCategory('all')}
                className={`inline-flex items-center gap-1.5 h-10 px-3.5 rounded-xl border text-[13px] sm:text-sm font-medium transition-colors whitespace-nowrap ${
                  draftCategory === 'all'
                    ? 'border-sky-400/60 bg-sky-400/15 text-sky-300'
                    : 'border-[#1e2329] bg-[#090a0b] text-[#9ca3af] hover:text-[#f4f6f8]'
                }`}
              >
                <GridIcon className="w-4 h-4 shrink-0" />
                <span>Semua</span>
              </button>

              {categories.map((cat) => {
                const active = draftCategory.toLowerCase() === cat.name.toLowerCase();
                const palette = CATEGORY_COLOR_MAP[cat.color] ?? CATEGORY_COLOR_MAP.slate;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setDraftCategory(cat.name)}
                    className={`inline-flex items-center gap-1.5 h-10 px-3.5 rounded-xl border text-[13px] sm:text-sm font-medium transition-colors whitespace-nowrap ${
                      active ? palette.pillActive : palette.pillIdle
                    }`}
                  >
                    <CategoryGlyph icon={cat.icon} className="w-5 h-5 shrink-0" />
                    <span>{cat.name}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Filter Tanggal */}
          <section className="rounded-2xl border border-[#1e2329] bg-[#111316] p-4 space-y-3.5">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#d1d5db]">
              <CalendarIcon className="w-4 h-4 text-sky-300 shrink-0" />
              <span>Filter Tanggal</span>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { key: 'all', label: 'Per Bulan', Icon: CalendarIcon },
                  { key: 'single', label: 'Tanggal', Icon: CalendarDayIcon },
                  { key: 'range', label: 'Rentang', Icon: CalendarRangeIcon },
                ] as const
              ).map(({ key, label, Icon }) => {
                const active = draftDateMode === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setDraftDateMode(key)}
                    className={`inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border px-2 text-[13px] sm:text-sm font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'border-sky-400/60 bg-sky-400/15 text-sky-300'
                        : 'border-[#1e2329] bg-[#090a0b] text-[#9ca3af] hover:text-[#f4f6f8]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>

            {draftDateMode === 'all' && (
              <div className="space-y-1.5 pt-1 animate-fade-in">
                <span className="block text-[13px] font-medium text-[#9ca3af]">
                  Pilih Bulan & Tahun
                </span>
                <div className="flex items-center h-11 rounded-xl border border-[#1e2329] bg-[#090a0b] px-1">
                  <button
                    type="button"
                    onClick={handleDraftPrevMonth}
                    aria-label="Bulan sebelumnya"
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#9ca3af] hover:text-[#f4f6f8] hover:bg-white/5 active:scale-95 transition-all"
                  >
                    <ChevronLeftIcon className="w-5 h-5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsDraftMonthPickerOpen(true)}
                    aria-label="Pilih bulan dan tahun filter"
                    className="flex-1 h-full flex items-center justify-center px-2 text-sm font-medium text-[#f4f6f8] hover:bg-white/5 rounded-lg transition-colors truncate"
                  >
                    <span>{draftMonthLabel}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleDraftNextMonth}
                    aria-label="Bulan berikutnya"
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#9ca3af] hover:text-[#f4f6f8] hover:bg-white/5 active:scale-95 transition-all"
                  >
                    <ChevronRightIcon className="w-5 h-5" />
                  </button>
                </div>
              </div>
            )}

            {draftDateMode === 'single' && (
              <div className="space-y-1.5 pt-1 animate-fade-in">
                <label
                  htmlFor="filter-single-date"
                  className="block text-[13px] font-medium text-[#9ca3af]"
                >
                  Pilih Tanggal Tertentu
                </label>
                <div className="relative flex items-center justify-between h-11 rounded-xl border border-[#1e2329] bg-[#090a0b] pl-3.5 pr-3 focus-within:border-sky-400/60 focus-within:ring-1 focus-within:ring-sky-400/40">
                  <span
                    className={`text-sm tabular-nums ${
                      draftSingleDate ? 'text-[#f4f6f8]' : 'text-[#6b7280]'
                    }`}
                  >
                    {draftSingleDate ? formatShortDateID(draftSingleDate) : 'DD/MM/YYYY'}
                  </span>
                  <ChevronDownIcon className="w-4 h-4 text-sky-300 shrink-0" />
                  <input
                    id="filter-single-date"
                    type="date"
                    value={draftSingleDate}
                    onChange={(e) => setDraftSingleDate(e.target.value)}
                    onClick={(e) => {
                      try {
                        e.currentTarget.showPicker?.();
                      } catch {
                        // Ignore unsupported showPicker
                      }
                    }}
                    className="date-input-overlay absolute inset-0 h-full w-full opacity-0 cursor-pointer text-base"
                  />
                </div>
              </div>
            )}

            {draftDateMode === 'range' && (
              <div className="grid grid-cols-2 gap-3 pt-1 animate-fade-in">
                <div className="min-w-0 space-y-1.5">
                  <label
                    htmlFor="filter-start-date"
                    className="block text-[13px] font-medium text-[#9ca3af]"
                  >
                    Dari Tanggal
                  </label>
                  <div className="relative flex items-center justify-between h-11 rounded-xl border border-[#1e2329] bg-[#090a0b] pl-3 pr-3 focus-within:border-sky-400/60 focus-within:ring-1 focus-within:ring-sky-400/40">
                    <span
                      className={`text-[13px] sm:text-sm tabular-nums truncate ${
                        draftStartDate ? 'text-[#f4f6f8]' : 'text-[#6b7280]'
                      }`}
                    >
                      {draftStartDate ? formatShortDateID(draftStartDate) : 'DD/MM/YYYY'}
                    </span>
                    <ChevronDownIcon className="w-4 h-4 text-sky-300 shrink-0" />
                    <input
                      id="filter-start-date"
                      type="date"
                      value={draftStartDate}
                      onChange={(e) => setDraftStartDate(e.target.value)}
                      onClick={(e) => {
                        try {
                          e.currentTarget.showPicker?.();
                        } catch {
                          // Ignore unsupported showPicker
                        }
                      }}
                      className="date-input-overlay absolute inset-0 h-full w-full opacity-0 cursor-pointer text-base"
                    />
                  </div>
                </div>
                <div className="min-w-0 space-y-1.5">
                  <label
                    htmlFor="filter-end-date"
                    className="block text-[13px] font-medium text-[#9ca3af]"
                  >
                    Sampai Tanggal
                  </label>
                  <div className="relative flex items-center justify-between h-11 rounded-xl border border-[#1e2329] bg-[#090a0b] pl-3 pr-3 focus-within:border-sky-400/60 focus-within:ring-1 focus-within:ring-sky-400/40">
                    <span
                      className={`text-[13px] sm:text-sm tabular-nums truncate ${
                        draftEndDate ? 'text-[#f4f6f8]' : 'text-[#6b7280]'
                      }`}
                    >
                      {draftEndDate ? formatShortDateID(draftEndDate) : 'DD/MM/YYYY'}
                    </span>
                    <ChevronDownIcon className="w-4 h-4 text-sky-300 shrink-0" />
                    <input
                      id="filter-end-date"
                      type="date"
                      value={draftEndDate}
                      onChange={(e) => setDraftEndDate(e.target.value)}
                      onClick={(e) => {
                        try {
                          e.currentTarget.showPicker?.();
                        } catch {
                          // Ignore unsupported showPicker
                        }
                      }}
                      className="date-input-overlay absolute inset-0 h-full w-full opacity-0 cursor-pointer text-base"
                    />
                  </div>
                </div>
              </div>
            )}
          </section>
        </div>
      </div>

      {/* Bottom Sticky Action Bar (Reset berwarna Merah, Terapkan berwarna Electric Cyan) */}
      <div
        className="border-t border-[#1e2329] bg-[#090a0b]/95 backdrop-blur-md px-4 pt-3 shrink-0"
        style={{ paddingBottom: 'calc(0.875rem + env(safe-area-inset-bottom, 0px))' }}
      >
        <div className="mx-auto max-w-2xl grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={handleReset}
            className="h-12 rounded-xl border border-rose-400/45 bg-rose-500/12 text-sm font-semibold text-rose-300 hover:bg-rose-500/20 active:scale-[0.99] transition-all"
          >
            Reset
          </button>
          <button
            type="button"
            onClick={handleApply}
            className="h-12 rounded-xl border border-sky-400/55 bg-sky-400/15 text-sm font-semibold text-sky-300 hover:bg-sky-400/20 active:scale-[0.99] transition-all"
          >
            Terapkan
          </button>
        </div>
      </div>
      <MonthPickerModal
        isOpen={isDraftMonthPickerOpen}
        selectedYear={draftYear}
        selectedMonth={draftMonth}
        currentYear={currentYear}
        currentMonth={currentMonth}
        onSelect={(y, m) => {
          setDraftYear(y);
          setDraftMonth(m);
        }}
        onClose={() => setIsDraftMonthPickerOpen(false)}
      />
    </div>
  );
};
