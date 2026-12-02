import React from 'react';
import type {
  DateFilterState,
  FilteredSummary,
  MonthlySummary,
  TransactionType,
} from '../types/kas';
import {
  formatMonthYearID,
  formatRupiah,
  formatShortDateID,
} from '../utils/formatters';
import { ChevronLeftIcon, ChevronRightIcon } from './icons/AppIcons';

interface MonthSummaryCardProps {
  year: number;
  monthIndex: number;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  onOpenMonthPicker: () => void;
  summary: MonthlySummary;
  hasActiveFilter: boolean;
  typeFilter: 'all' | TransactionType;
  categoryFilter: string;
  dateFilter: DateFilterState;
  filteredSummary: FilteredSummary;
  onResetFilters: () => void;
}

export const MonthSummaryCard: React.FC<MonthSummaryCardProps> = ({
  year,
  monthIndex,
  onPrevMonth,
  onNextMonth,
  onOpenMonthPicker,
  summary,
  hasActiveFilter,
  typeFilter,
  categoryFilter,
  dateFilter,
  filteredSummary,
  onResetFilters,
}) => {
  const monthLabel = formatMonthYearID(year, monthIndex);

  const filterCriteriaParts: string[] = [];
  if (typeFilter === 'income') filterCriteriaParts.push('Pemasukan');
  if (typeFilter === 'expense') filterCriteriaParts.push('Pengeluaran');
  if (categoryFilter !== 'all') filterCriteriaParts.push(categoryFilter);
  if (dateFilter.mode === 'single' && dateFilter.singleDate) {
    filterCriteriaParts.push(formatShortDateID(dateFilter.singleDate));
  } else if (dateFilter.mode === 'range' && (dateFilter.startDate || dateFilter.endDate)) {
    const startLabel = dateFilter.startDate ? formatShortDateID(dateFilter.startDate) : '...';
    const endLabel = dateFilter.endDate ? formatShortDateID(dateFilter.endDate) : '...';
    filterCriteriaParts.push(`${startLabel} s/d ${endLabel}`);
  } else {
    filterCriteriaParts.push(monthLabel);
  }
  const filterCriteriaText = filterCriteriaParts.join(' · ');

  return (
    <section aria-label="Navigasi bulan dan ringkasan saldo" className="space-y-3">
      {/* Sembunyikan Month Switcher & Saldo Akhir saat filter aktif agar fokus ke hasil filter */}
      {!hasActiveFilter && (
        <>
          {/* Month Switcher */}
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
              className="flex-1 flex items-center justify-center px-3 h-11 rounded-xl text-center text-[17px] sm:text-lg font-semibold tracking-tight text-[#f4f6f8] hover:bg-white/5 transition-colors whitespace-nowrap"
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

          {/* Main Balance Summary Card */}
          <div className="rounded-2xl border border-[#1e2329] bg-[#111316] p-4 sm:p-5">
            <div className="flex flex-col items-center text-center pb-4 border-b border-[#1e2329]">
              <span className="text-[13px] font-medium text-[#9ca3af]">
                Saldo Akhir
              </span>
              <p
                className={`mt-1.5 text-[26px] sm:text-3xl font-bold tracking-tight tabular-nums ${
                  summary.endingBalance < 0 ? 'text-rose-400' : 'text-[#f4f6f8]'
                }`}
              >
                {formatRupiah(summary.endingBalance)}
              </p>
            </div>

            <div className="grid grid-cols-3 divide-x divide-[#1e2329] pt-4 text-center">
              <div className="px-1.5 min-w-0">
                <p className="text-[13px] font-medium text-[#9ca3af]">Saldo Lalu</p>
                <p className="mt-1 text-[13px] sm:text-sm font-semibold text-[#d1d5db] tabular-nums truncate">
                  {formatRupiah(summary.carryOver)}
                </p>
              </div>
              <div className="px-1.5 min-w-0">
                <p className="text-[13px] font-medium text-[#9ca3af]">Masuk</p>
                <p className="mt-1 text-[13px] sm:text-sm font-semibold text-emerald-400 tabular-nums truncate">
                  {formatRupiah(summary.income)}
                </p>
              </div>
              <div className="px-1.5 min-w-0">
                <p className="text-[13px] font-medium text-[#9ca3af]">Keluar</p>
                <p className="mt-1 text-[13px] sm:text-sm font-semibold text-rose-400 tabular-nums truncate">
                  {formatRupiah(summary.expense)}
                </p>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Filtered Result Summary Card (2 Baris Header + Tombol Reset Merah + 3 Kolom Metrik) */}
      {hasActiveFilter && (
        <div className="animate-fade-in rounded-2xl border border-sky-400/35 bg-[#111316] p-4 sm:p-5">
          <div className="flex items-start justify-between gap-3 pb-3.5 border-b border-[#1e2329]">
            <div className="min-w-0 flex-1 space-y-1">
              <p className="text-sm font-semibold text-sky-300 tabular-nums">
                Hasil Filter ({filteredSummary.count} transaksi)
              </p>
              <p className="text-[13px] text-[#9ca3af] tabular-nums leading-relaxed break-words">
                {filterCriteriaText}
              </p>
            </div>
            <button
              type="button"
              onClick={onResetFilters}
              className="inline-flex h-9 shrink-0 items-center justify-center rounded-xl border border-rose-400/45 bg-rose-500/12 px-3.5 text-[13px] font-semibold text-rose-300 hover:bg-rose-500/20 active:scale-95 transition-all"
            >
              Reset
            </button>
          </div>

          <div className="grid grid-cols-3 divide-x divide-[#1e2329] pt-3.5 text-center">
            <div className="px-1.5 min-w-0">
              <p className="text-[13px] font-medium text-[#9ca3af]">Masuk</p>
              <p className="mt-1 text-[13px] sm:text-sm font-semibold text-emerald-400 tabular-nums truncate">
                {formatRupiah(filteredSummary.income)}
              </p>
            </div>
            <div className="px-1.5 min-w-0">
              <p className="text-[13px] font-medium text-[#9ca3af]">Keluar</p>
              <p className="mt-1 text-[13px] sm:text-sm font-semibold text-rose-400 tabular-nums truncate">
                {formatRupiah(filteredSummary.expense)}
              </p>
            </div>
            <div className="px-1.5 min-w-0">
              <p className="text-[13px] font-medium text-[#9ca3af]">Selisih</p>
              <p
                className={`mt-1 text-[13px] sm:text-sm font-semibold tabular-nums truncate ${
                  filteredSummary.net < 0 ? 'text-rose-400' : 'text-[#f4f6f8]'
                }`}
              >
                {formatRupiah(filteredSummary.net)}
              </p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
