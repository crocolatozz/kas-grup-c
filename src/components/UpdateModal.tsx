import React from 'react';
import type { UpdatePromptState } from '../hooks/useAppUpdate';
import { RefreshIcon } from './icons/AppIcons';

interface UpdateModalProps {
  state: UpdatePromptState;
  onConfirmUpdate: () => void;
  onLater: () => void;
}

export const UpdateModal: React.FC<UpdateModalProps> = ({
  state,
  onConfirmUpdate,
  onLater,
}) => {
  if (!state.isOpen) return null;

  const isForced = state.mode === 'forced';

  const bulletItems: string[] =
    state.changes && state.changes.length > 0
      ? state.changes
      : state.notes
        ? state.notes
            .split(/\r?\n|•|;\s*/)
            .map((s) => s.trim())
            .filter(Boolean)
        : [
            isForced
              ? 'Versi ini diperlukan agar sinkronisasi data Kas Grup C tetap berjalan normal.'
              : 'Pembaruan ringan tersedia untuk meningkatkan stabilitas dan fitur Kas Grup C.',
          ];

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="update-modal-title"
    >
      <div className="w-full max-w-sm max-h-[85dvh] flex flex-col rounded-2xl border border-[#1e2329] bg-[#111316] p-5 shadow-2xl overflow-hidden">
        <div className="flex items-start gap-3 shrink-0">
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-sky-400/35 bg-sky-400/10 text-sky-300">
            <RefreshIcon className="w-5 h-5" />
          </span>
          <div>
            <h2 id="update-modal-title" className="text-base font-semibold text-[#f4f6f8]">
              {isForced ? 'Pembaruan Wajib Tersedia' : 'Pembaruan Aplikasi Tersedia'}
            </h2>
            <p className="mt-1 text-xs text-[#9ca3af] tabular-nums">
              Versi aktif v{state.currentVersion} → Versi baru v{state.latestVersion}
            </p>
          </div>
        </div>

        {/* Scrollable Bullet List */}
        <div className="mt-4 max-h-48 overflow-y-auto rounded-xl border border-[#1e2329] bg-[#090a0b] p-3.5">
          <ul className="space-y-2 text-xs sm:text-sm text-[#d1d5db] leading-relaxed list-disc pl-4">
            {bulletItems.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        </div>

        <div className={`mt-5 grid gap-2.5 shrink-0 ${isForced ? 'grid-cols-1' : 'grid-cols-2'}`}>
          {!isForced && (
            <button
              type="button"
              onClick={onLater}
              disabled={state.isApplying}
              className="h-11 rounded-xl border border-[#1e2329] bg-[#16191d] text-sm font-medium text-[#d1d5db] hover:bg-white/5 disabled:opacity-40 transition-colors"
            >
              Nanti
            </button>
          )}
          <button
            type="button"
            onClick={onConfirmUpdate}
            disabled={state.isApplying}
            className="h-11 rounded-xl border border-sky-400/50 bg-sky-400/15 text-sm font-semibold text-sky-300 hover:bg-sky-400/20 disabled:opacity-50 transition-colors"
          >
            {state.isApplying
              ? 'Mengunduh...'
              : isForced
                ? 'Update Sekarang'
                : 'Update'}
          </button>
        </div>
      </div>
    </div>
  );
};
