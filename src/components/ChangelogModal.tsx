import React, { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { CHANGELOG_RELEASES } from '../config/version';
import { useModalLock } from '../hooks/useModalLock';
import { ChevronDownIcon, CloseIcon } from './icons/AppIcons';

interface ChangelogModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ChangelogModal: React.FC<ChangelogModalProps> = ({ isOpen, onClose }) => {
  const [openVersion, setOpenVersion] = useState<string>(
    CHANGELOG_RELEASES[0]?.version ?? '1.5.0'
  );
  const backdropRef = useRef<HTMLDivElement>(null);
  const contentScrollRef = useRef<HTMLDivElement>(null);

  useModalLock({
    isOpen,
    backdropRef,
    scrollContainerRef: contentScrollRef,
    trackKeyboard: false,
  });

  if (!isOpen || typeof document === 'undefined') return null;

  return createPortal(
    <div
      ref={backdropRef}
      style={{
        paddingTop: 'calc(1rem + env(safe-area-inset-top, 0px))',
        paddingBottom: 'calc(1rem + env(safe-area-inset-bottom, 0px))',
        paddingLeft: 'calc(1rem + env(safe-area-inset-left, 0px))',
        paddingRight: 'calc(1rem + env(safe-area-inset-right, 0px))',
      }}
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 overscroll-none animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="changelog-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md max-h-[min(100%,38rem)] flex flex-col rounded-2xl border border-[#1e2329] bg-[#111316] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 pt-4 pb-3.5 border-b border-[#1e2329] shrink-0">
          <div>
            <h2 id="changelog-modal-title" className="text-base font-semibold text-[#f4f6f8]">
              Riwayat Pembaruan
            </h2>
            <p className="text-[13px] text-[#9ca3af]">Catatan rilis Kas Grup C</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup riwayat pembaruan"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-[#9ca3af] hover:text-[#f4f6f8] hover:bg-white/5 transition-colors"
          >
            <CloseIcon className="w-5 h-5" />
          </button>
        </div>

        <div
          ref={contentScrollRef}
          className="min-h-0 flex-1 overflow-y-auto overscroll-y-contain p-4 space-y-2.5"
        >
          {CHANGELOG_RELEASES.map((release) => {
            const isExpanded = openVersion === release.version;
            return (
              <div
                key={release.version}
                className="rounded-xl border border-[#1e2329] bg-[#090a0b] overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() =>
                    setOpenVersion((prev) =>
                      prev === release.version ? '' : release.version
                    )
                  }
                  aria-expanded={isExpanded}
                  className="w-full flex items-center justify-between px-4 py-3 text-left hover:bg-white/[0.025] transition-colors"
                >
                  <div className="flex items-center gap-2 text-sm">
                    <span className="font-semibold text-[#f4f6f8] tabular-nums">
                      v{release.version}
                    </span>
                    <span className="text-xs text-sky-300">{release.type}</span>
                    <span className="text-xs text-[#6b7280] tabular-nums">
                      {release.date}
                    </span>
                  </div>
                  <ChevronDownIcon
                    className={`w-4 h-4 text-[#9ca3af] transition-transform duration-200 ${
                      isExpanded ? 'rotate-180 text-sky-300' : ''
                    }`}
                  />
                </button>

                {isExpanded && (
                  <div className="px-4 pb-3.5 pt-1 border-t border-[#1e2329] animate-fade-in">
                    <ul className="max-h-48 overflow-y-auto space-y-1.5 pr-1 text-[13px] text-[#d1d5db] leading-relaxed list-disc pl-4">
                      {release.items.map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>,
    document.body
  );
};
