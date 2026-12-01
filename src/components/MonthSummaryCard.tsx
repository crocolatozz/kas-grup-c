import React from 'react';
import type { DateFilterState, FilteredSummary, MonthlySummary } from '../types/kas';
import { formatMonthYearID, formatRupiah } from '../utils/formatters';
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  ChevronsLeftIcon,
  ChevronsRightIcon,
} from './icons/AppIcons';

interface MonthSummaryCardProps {
  year: number;
  monthIndex: number;
  currentYear: number;
  currentMonth: number;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  onOpenMonthPicker: () => void;
  onJumpToCurrentMonth: () => void;
  summary: MonthlySummary;
  hasActiveFilter: boolean;
  dateFilter: DateFilterState;
  filteredSummary: FilteredSummary;
  onResetFilters: () => void;
}

export const MonthSummaryCard: React.FC<MonthSummaryCardProps> = ({
  year,
  monthIndex,
  currentYear,
  currentMonth,
  onPrevMonth,
  onNextMonth,
  onOpenMonthPicker,
  onJumpToCurrentMonth,
  summary,
  hasActiveFilter,
  dateFilter,
  filteredSummary,
  onResetFilters,
}) => {
  const monthLabel = formatMonthYearID(year, monthIndex);

  const selectedOrdinal = year * 12 + monthIndex;
  const currentOrdinal = currentYear * 12 + currentMonth;
  const isPastMonth = selectedOrdinal < currentOrdinal;
  const isFutureMonth = selectedOrdinal > currentOrdinal;

  return (
    <section aria-label="Navigasi bulan dan ringkasan saldo" className="space-y-3">
      {/* Month Switcher + Contextual Floating Chevron */}
      <div className="relative">
        <div className="flex items-center justify-between gap-2 rounded-2xl border border-[#1e2329] bg-[#111316] px-2 py-1.5">
          <button
            type="button"
            onClick={onPrevMonth}
            aria-label="Bulan sebelumnya"
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-[#9ca3af] hover:text-[#f4f6f8] hover:bg-white/5 active:scale-95 transition-all"
          >
            <ChevronLeftIcon className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={onOpenMonthPicker}
            aria-label="Pilih bulan dan tahun"
            className="flex-1 flex items-center justify-center px-3 h-11 rounded-xl text-center text-sm sm:text-base font-semibold text-[#f4f6f8] hover:bg-white/5 transition-colors whitespace-nowrap"
          >
            <span>{monthLabel}</span>
          </button>

          <button
            type="button"
            onClick={onNextMonth}
            aria-label="Bulan berikutnya"
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-[#9ca3af] hover:text-[#f4f6f8] hover:bg-white/5 active:scale-95 transition-all"
          >
            <ChevronRightIcon className="w-5 h-5" />
          </button>
        </div>

        {/* Floating Contextual Fast-Forward / Fast-Backward Chevron */}
        {(isPastMonth || isFutureMonth) && (
          <div
            className={`mt-1.5 flex ${isFutureMonth ? 'justify-start pl-2' : 'justify-end pr-2'}`}
          >
            <button
              type="button"
              onClick={onJumpToCurrentMonth}
              aria-label="Kembali ke bulan berjalan"
              className="animate-fade-in inline-flex h-8 items-center gap-1 rounded-xl border border-sky-400/40 bg-[#111316]/95 px-2.5 text-[11px] font-medium text-sky-300 shadow-lg shadow-black/40 hover:bg-sky-400/12 active:scale-95 transition-all"
            >
              {isFutureMonth ? (
                <>
                  <ChevronsLeftIcon className="w-3.5 h-3.5" />
                  <span>Bulan Ini</span>
                </>
              ) : (
                <>
                  <span>Bulan Ini</span>
                  <ChevronsRightIcon className="w-3.5 h-3.5" />
                </>
              )}
            </button>
          </div>
        )}
      </div>

      {/* Main Balance Summary Card (Label Saldo Akhir ringkas tanpa bulan/tahun) */}
      <div className="rounded-2xl border border-[#1e2329] bg-[#111316] p-4 sm:p-5">
        <div className="flex flex-col items-center text-center pb-4 border-b border-[#1e2329]">
          <span className="text-xs font-medium text-[#9ca3af]">Saldo Akhir</span>
          <p
            className={`mt-1.5 text-2xl sm:text-3xl font-bold tracking-tight tabular-nums ${
              summary.endingBalance < 0 ? 'text-rose-400' : 'text-[#f4f6f8]'
            }`}
          >
            {formatRupiah(summary.endingBalance)}
          </p>
        </div>

        <div className="grid grid-cols-3 divide-x divide-[#1e2329] pt-4 text-center">
          <div className="px-1.5">
            <p className="text-[11px] sm:text-xs font-medium text-[#9ca3af]">Saldo Lalu</p>
            <p className="mt-1 text-xs sm:text-sm font-semibold text-[#d1d5db] tabular-nums truncate">
              {formatRupiah(summary.carryOver)}
            </p>
          </div>
          <div className="px-1.5">
            <p className="text-[11px] sm:text-xs font-medium text-[#9ca3af]">Masuk</p>
            <p className="mt-1 text-xs sm:text-sm font-semibold text-emerald-400 tabular-nums truncate">
              {formatRupiah(summary.income)}
            </p>
          </div>
          <div className="px-1.5">
            <p className="text-[11px] sm:text-xs font-medium text-[#9ca3af]">Keluar</p>
            <p className="mt-1 text-xs sm:text-sm font-semibold text-rose-400 tabular-nums truncate">
              {formatRupiah(summary.expense)}
            </p>
          </div>
        </div>
      </div>

      {/* Filtered Result Summary */}
      {hasActiveFilter && (
        <div className="animate-fade-in rounded-2xl border border-sky-400/30 bg-sky-400/5 px-4 py-3 space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-medium text-sky-300">
              Hasil Filter ({filteredSummary.count} transaksi)
              {dateFilter.mode === 'single' && dateFilter.singleDate
                ? ` · ${dateFilter.singleDate}`
                : dateFilter.mode === 'range' &&
                    (dateFilter.startDate || dateFilter.endDate)
                  ? ` · ${dateFilter.startDate || '...'} s/d ${dateFilter.endDate || '...'}`
                  : ''}
            </span>
            <button
              type="button"
              onClick={onResetFilters}
              className="text-xs font-medium text-[#9ca3af] hover:text-sky-300 transition-colors"
            >
              Reset
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs tabular-nums">
            <span className="text-emerald-400">
              Masuk: {formatRupiah(filteredSummary.income)}
            </span>
            <span className="text-rose-400">
              Keluar: {formatRupiah(filteredSummary.expense)}
            </span>
            <span className="font-semibold text-[#f4f6f8]">
              Selisih: {formatRupiah(filteredSummary.net)}
            </span>
          </div>
        </div>
      )}
    </section>
  );
};
