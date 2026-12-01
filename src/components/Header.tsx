import React, { useRef } from 'react';
import { FilterIcon, LockIcon, SearchIcon, UnlockIcon } from './icons/AppIcons';

interface HeaderProps {
  isFilterOpen: boolean;
  hasActiveFilter: boolean;
  onToggleFilter: () => void;
  isSearchOpen: boolean;
  hasActiveSearch: boolean;
  onToggleSearch: () => void;
  hasUnlockedAdminSession: boolean;
  isAdmin: boolean;
  onSecretAdminTrigger: () => void;
  onToggleAdminLock: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  isFilterOpen,
  hasActiveFilter,
  onToggleFilter,
  isSearchOpen,
  hasActiveSearch,
  onToggleSearch,
  hasUnlockedAdminSession,
  isAdmin,
  onSecretAdminTrigger,
  onToggleAdminLock,
}) => {
  const tapCountRef = useRef(0);
  const resetTimerRef = useRef<number | null>(null);

  const handleTitleTap = () => {
    if (hasUnlockedAdminSession) return;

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
    <header className="sticky top-0 z-30 pt-safe bg-[#090a0b]/90 backdrop-blur-md border-b border-[#1e2329]">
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

        {/* Tengah: Judul Kas Grup C + Ikon Gembok Menempel di Kanan Judul setelah Unlock */}
        <div className="flex justify-center">
          <div className="relative inline-flex items-center">
            {hasUnlockedAdminSession ? (
              <span className="px-2 py-2 text-base sm:text-lg font-semibold tracking-tight text-[#f4f6f8] whitespace-nowrap shrink-0 select-none">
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

            {hasUnlockedAdminSession && (
              <button
                type="button"
                onClick={onToggleAdminLock}
                aria-label={isAdmin ? 'Kunci Mode Admin' : 'Buka Mode Admin'}
                title={isAdmin ? 'Mode Admin Terbuka (ketuk untuk kunci)' : 'Mode Admin Terkunci (ketuk untuk buka)'}
                className={`animate-fade-in absolute left-full ml-1 top-1/2 -translate-y-1/2 inline-flex h-9 w-9 items-center justify-center rounded-xl border transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/60 ${
                  isAdmin
                    ? 'border-sky-400/40 bg-sky-400/12 text-sky-400 hover:bg-sky-400/20'
                    : 'border-sky-400/15 bg-sky-400/[0.04] text-[#647e94] hover:text-[#7f9cb5] hover:border-sky-400/25'
                }`}
              >
                <span className="relative w-4 h-4 flex items-center justify-center">
                  <UnlockIcon
                    className={`absolute inset-0 w-4 h-4 transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                      isAdmin
                        ? 'opacity-100 scale-100 rotate-0'
                        : 'opacity-0 scale-75 -rotate-12 pointer-events-none'
                    }`}
                  />
                  <LockIcon
                    className={`absolute inset-0 w-4 h-4 transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                      !isAdmin
                        ? 'opacity-100 scale-100 rotate-0'
                        : 'opacity-0 scale-75 rotate-12 pointer-events-none'
                    }`}
                  />
                </span>
              </button>
            )}
          </div>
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
  );
};
