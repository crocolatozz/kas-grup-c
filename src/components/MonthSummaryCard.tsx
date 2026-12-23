import React, { useEffect, useRef, useState } from 'react';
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

interface SummaryMetric {
  label: string;
  value: number;
  valueClass: string;
}

/**
 * 3 kolom bila seluruh nominal muat; menjadi baris label-nominal saat kartu sempit
 * atau nominalnya panjang, agar angka tidak pernah terpotong.
 * Batas 19.5rem (312px) memuat 3 nominal 8 digit pada layar 384px.
 */
const SummaryMetrics: React.FC<{
  metrics: SummaryMetric[];
  isLoading?: boolean;
  className?: string;
}> = ({ metrics, isLoading = false, className = '' }) => {
  const isLong = metrics.some((m) => formatRupiah(m.value).length > 13);
  const gridClass = isLong
    ? '@sm:grid-cols-3 @sm:gap-0 @sm:divide-x @sm:text-center'
    : '@[19.5rem]:grid-cols-3 @[19.5rem]:gap-0 @[19.5rem]:divide-x @[19.5rem]:text-center';
  const cellClass = isLong ? '@sm:block @sm:px-1' : '@[19.5rem]:block @[19.5rem]:px-1';
  const valueSpacing = isLong ? '@sm:mt-1' : '@[19.5rem]:mt-1';
  const skeletonSpacing = isLong ? '@sm:mt-1.5 @sm:mx-auto' : '@[19.5rem]:mt-1.5 @[19.5rem]:mx-auto';

  return (
    <div className={`@container ${className}`}>
      <div className={`grid grid-cols-1 gap-2 divide-[#1e2329] ${gridClass}`}>
        {metrics.map((m) => (
          <div
            key={m.label}
            className={`flex items-baseline justify-between gap-3 min-w-0 ${cellClass}`}
          >
            <p className="text-[13px] font-medium text-[#9ca3af]">{m.label}</p>
            {isLoading ? (
              <div className={`h-4 w-20 rounded bg-white/10 animate-pulse ${skeletonSpacing}`} />
            ) : (
              <p
                className={`text-[13px] sm:text-sm font-semibold tabular-nums whitespace-nowrap ${valueSpacing} ${m.valueClass}`}
              >
                {formatRupiah(m.value)}
              </p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

interface MonthSummaryCardProps {
  year: number;
  monthIndex: number;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  onOpenMonthPicker: () => void;
  summary: MonthlySummary;
  isSummaryReady?: boolean;
  deferOdometer?: boolean;
  hasActiveFilter: boolean;
  typeFilter: 'all' | TransactionType;
  categoryFilter: string;
  dateFilter: DateFilterState;
  filteredSummary: FilteredSummary;
  onResetFilters: () => void;
}

const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'] as const;

interface OdometerDigitProps {
  digit: number;
  animateOnMount: boolean;
  reducedMotion: boolean;
}

const OdometerDigit: React.FC<OdometerDigitProps> = ({
  digit,
  animateOnMount,
  reducedMotion,
}) => {
  const [renderedDigit, setRenderedDigit] = useState<number>(() =>
    animateOnMount && !reducedMotion ? 0 : digit
  );

  useEffect(() => {
    if (reducedMotion) {
      setRenderedDigit(digit);
      return;
    }
    if (renderedDigit === digit) return;
    let frame1 = 0;
    let frame2 = 0;
    frame1 = requestAnimationFrame(() => {
      frame2 = requestAnimationFrame(() => {
        setRenderedDigit(digit);
      });
    });
    return () => {
      cancelAnimationFrame(frame1);
      cancelAnimationFrame(frame2);
    };
  }, [digit, reducedMotion, renderedDigit]);

  return (
    <span
      aria-hidden="true"
      className="relative inline-block overflow-hidden align-bottom h-[1.15em] leading-[1.15em]"
    >
      {/* Lebar identik metrik font tabular-nums tanpa pergeseran horizontal */}
      <span className="invisible block h-[1.15em] leading-[1.15em] select-none">0</span>
      <span
        className={`absolute left-0 right-0 top-0 flex flex-col will-change-transform ${
          reducedMotion
            ? ''
            : 'transition-transform duration-[390ms] ease-out'
        }`}
        style={{
          transform: `translate3d(0, -${renderedDigit * 1.15}em, 0)`,
        }}
      >
        {DIGITS.map((d) => (
          <span
            key={d}
            className="block h-[1.15em] leading-[1.15em] text-center select-none"
          >
            {d}
          </span>
        ))}
      </span>
    </span>
  );
};

interface OdometerRupiahProps {
  value: number;
  animateOnMount?: boolean;
  className?: string;
}

const OdometerRupiah: React.FC<OdometerRupiahProps> = ({
  value,
  animateOnMount = false,
  className = '',
}) => {
  const formatted = formatRupiah(value);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  const chars = formatted.split('');

  return (
    <p
      aria-label={formatted}
      className={`inline-flex items-baseline justify-center tabular-nums leading-[1.15em] ${className}`}
    >
      <span className="sr-only">{formatted}</span>
      {chars.map((char, idx) => {
        const rightSlotKey = `pos-${chars.length - 1 - idx}`;
        const code = char.charCodeAt(0);
        const isDigit = code >= 48 && code <= 57;

        if (isDigit) {
          return (
            <OdometerDigit
              key={rightSlotKey}
              digit={code - 48}
              animateOnMount={animateOnMount}
              reducedMotion={reducedMotion}
            />
          );
        }

        return (
          <span
            key={`${rightSlotKey}-${char}`}
            aria-hidden="true"
            className="inline-block h-[1.15em] leading-[1.15em] whitespace-pre"
          >
            {char}
          </span>
        );
      })}
    </p>
  );
};

export const MonthSummaryCard: React.FC<MonthSummaryCardProps> = ({
  year,
  monthIndex,
  onPrevMonth,
  onNextMonth,
  onOpenMonthPicker,
  summary,
  isSummaryReady = true,
  deferOdometer = false,
  hasActiveFilter,
  typeFilter,
  categoryFilter,
  dateFilter,
  filteredSummary,
  onResetFilters,
}) => {
  const monthLabel = formatMonthYearID(year, monthIndex);

  // Tahan tampilan angka sampai snapshot awal + Saldo Lalu selesai dimuat;
  // saat berganti bulan atau menunggu modal transaksi menutup, tahan nilai terakhir yang sudah settled
  // agar odometer tidak pernah reset ke 0 atau bertabrakan dengan transisi tutup modal.
  const hasSettledOnceRef = useRef(isSummaryReady);
  const [settledSummary, setSettledSummary] = useState<MonthlySummary>(summary);

  useEffect(() => {
    if (!isSummaryReady || deferOdometer) return;
    hasSettledOnceRef.current = true;
    setSettledSummary((prev) =>
      prev.carryOver === summary.carryOver &&
      prev.income === summary.income &&
      prev.expense === summary.expense &&
      prev.endingBalance === summary.endingBalance
        ? prev
        : summary
    );
  }, [isSummaryReady, deferOdometer, summary]);

  const showColdStartSkeleton = !hasSettledOnceRef.current && !isSummaryReady;
  const shouldAnimateColdStartMount = !hasSettledOnceRef.current && isSummaryReady;
  const activeSummary = isSummaryReady && !deferOdometer ? summary : settledSummary;

  const filterCriteriaParts: string[] = [];
  if (typeFilter === 'income') filterCriteriaParts.push('Pemasukan');
  if (typeFilter === 'expense') filterCriteriaParts.push('Pengeluaran');
  if (categoryFilter !== 'all') filterCriteriaParts.push(categoryFilter);
  if (dateFilter.mode === 'single' && dateFilter.singleDate) {
    filterCriteriaParts.push(formatShortDateID(dateFilter.singleDate));
  } else if (dateFilter.mode === 'range' && (dateFilter.startDate || dateFilter.endDate)) {
    const startLabel = dateFilter.startDate ? formatShortDateID(dateFilter.startDate) : '...';
    const endLabel = dateFilter.endDate ? formatShortDateID(dateFilter.endDate) : '...';
    filterCriteriaParts.push(`${startLabel} — ${endLabel}`);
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
              {showColdStartSkeleton ? (
                <div
                  aria-hidden="true"
                  className="mt-1.5 h-[30px] sm:h-[34px] w-44 rounded-lg bg-white/10 animate-pulse"
                />
              ) : (
                <OdometerRupiah
                  value={activeSummary.endingBalance}
                  animateOnMount={shouldAnimateColdStartMount}
                  className={`mt-1.5 text-[26px] sm:text-3xl font-bold tracking-tight ${
                    activeSummary.endingBalance < 0 ? 'text-rose-400' : 'text-[#f4f6f8]'
                  }`}
                />
              )}
            </div>

            <SummaryMetrics
              className="pt-4"
              isLoading={showColdStartSkeleton}
              metrics={[
                { label: 'Saldo Lalu', value: activeSummary.carryOver, valueClass: 'text-[#d1d5db]' },
                { label: 'Masuk', value: activeSummary.income, valueClass: 'text-emerald-400' },
                { label: 'Keluar', value: activeSummary.expense, valueClass: 'text-rose-400' },
              ]}
            />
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

          <SummaryMetrics
            className="pt-3.5"
            metrics={[
              { label: 'Masuk', value: filteredSummary.income, valueClass: 'text-emerald-400' },
              { label: 'Keluar', value: filteredSummary.expense, valueClass: 'text-rose-400' },
              {
                label: 'Selisih',
                value: filteredSummary.net,
                valueClass: filteredSummary.net < 0 ? 'text-rose-400' : 'text-[#f4f6f8]',
              },
            ]}
          />
        </div>
      )}
    </section>
  );
};
