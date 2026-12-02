import React, { useRef } from 'react';
import { FilterIcon, SearchIcon } from './icons/AppIcons';

interface HeaderProps {
  isFilterOpen: boolean;
  hasActiveFilter: boolean;
  onToggleFilter: () => void;
  isSearchOpen: boolean;
  hasActiveSearch: boolean;
  onToggleSearch: () => void;
  isAdmin: boolean;
  onSecretAdminTrigger: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  isFilterOpen,
  hasActiveFilter,
  onToggleFilter,
  isSearchOpen,
  hasActiveSearch,
  onToggleSearch,
  isAdmin,
  onSecretAdminTrigger,
}) => {
  const tapCountRef = useRef(0);
  const resetTimerRef = useRef<number | null>(null);

  const handleTitleTap = () => {
    if (isAdmin) return;

    tapCountRef.current += 1;
    if (resetTimerRef.current) {
      window.clearTimeout(resetTimerRef.current);
    }

    if (tapCountRef.current >= 5) {
      tapCountRef.current = 0;
      onSecretAdminTrigger();
      return;
    }

    resetTimerRef.current = window.setTimeout(() => {
      tapCountRef.current = 0;
    }, 2200);
  };

  return (
    <>
      <header className="fixed top-0 left-0 right-0 z-30 pt-safe bg-[#090a0b] border-b border-[#1e2329]">
        <div className="mx-auto max-w-5xl px-4 h-14 grid grid-cols-[44px_1fr_44px] items-center">
          {/* Kiri: Tombol Filter */}
          <button
            type="button"
            onClick={onToggleFilter}
            aria-label="Buka atau tutup filter"
            aria-expanded={isFilterOpen}
            className={`relative inline-flex h-11 w-11 items-center justify-center rounded-xl border transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/60 ${
              isFilterOpen || hasActiveFilter
                ? 'border-sky-400/50 bg-sky-400/10 text-sky-300'
                : 'border-transparent bg-transparent text-[#9ca3af] hover:text-[#f4f6f8] hover:bg-white/5'
            }`}
          >
            <FilterIcon className="w-5 h-5" />
            {hasActiveFilter && (
              <span
                className="absolute top-2 right-2 h-1.5 w-1.5 rounded-full bg-sky-400"
                aria-hidden="true"
              />
            )}
          </button>

          {/* Tengah: Judul Kas Grup C (Title Case; terkunci setelah admin aktif permanen) */}
          <div className="flex justify-center">
            {isAdmin ? (
              <span className="px-3 py-2 text-base sm:text-lg font-semibold tracking-tight text-[#f4f6f8] whitespace-nowrap shrink-0 select-none">
                Kas Grup C
              </span>
            ) : (
              <button
                type="button"
                onClick={handleTitleTap}
                className="px-3 py-2 rounded-xl text-base sm:text-lg font-semibold tracking-tight text-[#f4f6f8] whitespace-nowrap shrink-0 select-none active:opacity-80 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/60"
              >
                Kas Grup C
              </button>
            )}
          </div>

          {/* Kanan: Tombol Search */}
          <button
            type="button"
            onClick={onToggleSearch}
            aria-label="Buka atau tutup pencarian"
            aria-expanded={isSearchOpen}
            className={`relative inline-flex h-11 w-11 items-center justify-center rounded-xl border transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/60 ${
              isSearchOpen || hasActiveSearch
                ? 'border-sky-400/50 bg-sky-400/10 text-sky-300'
                : 'border-transparent bg-transparent text-[#9ca3af] hover:text-[#f4f6f8] hover:bg-white/5'
            }`}
          >
            <SearchIcon className="w-5 h-5" />
            {hasActiveSearch && (
              <span
                className="absolute top-2 right-2 h-1.5 w-1.5 rounded-full bg-sky-400"
                aria-hidden="true"
              />
            )}
          </button>
        </div>
      </header>
      <div className="pt-safe shrink-0" aria-hidden="true">
        <div className="h-[57px]" />
      </div>
    </>
  );
};
