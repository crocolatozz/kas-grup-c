import React, { useState } from 'react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { CloseIcon, DownloadIcon } from './icons/AppIcons';

export const PWAInstallControl: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled || (!isInstallable && !isIOS)) {
    return null;
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-center gap-3">
        {isInstallable && (
          <button
            type="button"
            onClick={() => void install()}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-sky-400/35 bg-sky-400/10 px-3 text-xs font-medium text-sky-300 hover:bg-sky-400/15 transition-colors"
          >
            <DownloadIcon className="w-3.5 h-3.5" />
            <span>Install Aplikasi</span>
          </button>
        )}

        {!isInstallable && isIOS && (
          <button
            type="button"
            onClick={() => setShowIOSGuide(true)}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-sky-400/35 bg-sky-400/10 px-3 text-xs font-medium text-sky-300 hover:bg-sky-400/15 transition-colors"
          >
            <DownloadIcon className="w-3.5 h-3.5" />
            <span>Pasang di iPhone</span>
          </button>
        )}
      </div>

      {showIOSGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-fade-in"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ios-install-title"
          onClick={() => setShowIOSGuide(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-[#1e2329] bg-[#111316] p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#1e2329]">
              <h2 id="ios-install-title" className="text-base font-semibold text-[#f4f6f8]">
                Pasang Kas Grup C di iOS
              </h2>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                aria-label="Tutup panduan"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-[#9ca3af] hover:text-[#f4f6f8] hover:bg-white/5"
              >
                <CloseIcon className="w-4 h-4" />
              </button>
            </div>
            <ol className="mt-4 space-y-2.5 text-sm text-[#d1d5db] list-decimal list-inside">
              <li>
                Ketuk ikon <strong className="text-[#f4f6f8]">Bagikan (Share)</strong> pada bilah Safari.
              </li>
              <li>
                Gulir ke bawah lalu pilih{' '}
                <strong className="text-[#f4f6f8]">Tambahkan ke Layar Utama</strong>.
              </li>
              <li>
                Ketuk <strong className="text-sky-300">Tambah</strong> untuk menjalankan sebagai aplikasi penuh.
              </li>
            </ol>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="mt-5 w-full h-11 rounded-xl border border-sky-400/40 bg-sky-400/15 text-sm font-medium text-sky-300 hover:bg-sky-400/20 transition-colors"
            >
              Mengerti
            </button>
          </div>
        </div>
      )}
    </>
  );
};
