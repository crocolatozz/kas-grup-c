import React, { useEffect, useState } from 'react';
import { ChevronLeftIcon, ChevronRightIcon, CloseIcon } from './icons/AppIcons';

interface MonthPickerModalProps {
  isOpen: boolean;
  selectedYear: number;
  selectedMonth: number;
  currentYear: number;
  currentMonth: number;
  onSelect: (year: number, monthIndex: number) => void;
  onClose: () => void;
}

const BULAN_LIST = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

export const MonthPickerModal: React.FC<MonthPickerModalProps> = ({
  isOpen,
  selectedYear,
  selectedMonth,
  currentYear,
  currentMonth,
  onSelect,
  onClose,
}) => {
  const [pickerYear, setPickerYear] = useState(selectedYear);

  useEffect(() => {
    if (isOpen) {
      setPickerYear(selectedYear);
    }
  }, [isOpen, selectedYear]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="month-picker-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm max-h-[85dvh] flex flex-col rounded-2xl border border-[#1e2329] bg-[#111316] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 pt-4 pb-3.5 border-b border-[#1e2329]">
          <h2 id="month-picker-title" className="text-base font-semibold text-[#f4f6f8]">
            Pilih Bulan & Tahun
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pemilih bulan"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-[#9ca3af] hover:text-[#f4f6f8] hover:bg-white/5 transition-colors"
          >
            <CloseIcon className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto">
          {/* Year Selector */}
          <div className="flex items-center justify-between rounded-xl border border-[#1e2329] bg-[#090a0b] px-2 py-1">
            <button
              type="button"
              onClick={() => setPickerYear((y) => y - 1)}
              aria-label="Tahun sebelumnya"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-[#9ca3af] hover:text-[#f4f6f8] hover:bg-white/5 transition-colors"
            >
              <ChevronLeftIcon className="w-4 h-4" />
            </button>
            <span className="text-base font-bold text-[#f4f6f8] tabular-nums">
              {pickerYear}
            </span>
            <button
              type="button"
              onClick={() => setPickerYear((y) => y + 1)}
              aria-label="Tahun berikutnya"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-[#9ca3af] hover:text-[#f4f6f8] hover:bg-white/5 transition-colors"
            >
              <ChevronRightIcon className="w-4 h-4" />
            </button>
          </div>

          {/* 12-Month Grid */}
          <div className="grid grid-cols-3 gap-2">
            {BULAN_LIST.map((label, idx) => {
              const isSelected = pickerYear === selectedYear && idx === selectedMonth;
              const isTodayMonth = pickerYear === currentYear && idx === currentMonth;

              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => {
                    onSelect(pickerYear, idx);
                    onClose();
                  }}
                  className={`relative h-11 rounded-xl border text-xs sm:text-sm font-medium transition-colors ${
                    isSelected
                      ? 'border-sky-400/60 bg-sky-400/15 text-sky-300 font-semibold'
                      : isTodayMonth
                        ? 'border-sky-400/30 bg-[#090a0b] text-[#f4f6f8] hover:border-sky-400/50'
                        : 'border-[#1e2329] bg-[#090a0b] text-[#d1d5db] hover:border-[#2a313a] hover:text-[#f4f6f8]'
                  }`}
                >
                  <span>{label.slice(0, 3)}</span>
                  {isTodayMonth && !isSelected && (
                    <span
                      className="absolute bottom-1.5 left-1/2 -translate-x-1/2 h-1 w-1 rounded-full bg-sky-400"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
