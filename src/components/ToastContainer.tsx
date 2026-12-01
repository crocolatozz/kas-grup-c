import React from 'react';
import type { ToastMessage, ToastVariant } from '../types/kas';
import { CloseIcon } from './icons/AppIcons';

interface ToastContainerProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

const VARIANT_STYLES: Record<
  ToastVariant,
  { border: string; iconBg: string; iconColor: string }
> = {
  success: {
    border: 'border-emerald-400/30',
    iconBg: 'bg-emerald-400/15',
    iconColor: 'text-emerald-300',
  },
  info: {
    border: 'border-sky-400/30',
    iconBg: 'bg-sky-400/15',
    iconColor: 'text-sky-300',
  },
  warning: {
    border: 'border-amber-400/30',
    iconBg: 'bg-amber-400/15',
    iconColor: 'text-amber-300',
  },
  error: {
    border: 'border-rose-400/30',
    iconBg: 'bg-rose-400/15',
    iconColor: 'text-rose-300',
  },
};

const VariantSvg: React.FC<{ variant: ToastVariant }> = ({ variant }) => {
  switch (variant) {
    case 'success':
      return (
        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path d="m8.5 12.5 2.4 2.4 4.8-4.8" />
        </svg>
      );
    case 'warning':
      return (
        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 4 3 19h18L12 4Z" />
          <path d="M12 10v4M12 17h.01" />
        </svg>
      );
    case 'error':
      return (
        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path d="m15 9-6 6M9 9l6 6" />
        </svg>
      );
    case 'info':
    default:
      return (
        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 11v5M12 8h.01" />
        </svg>
      );
  }
};

export const ToastContainer: React.FC<ToastContainerProps> = ({ toasts, onDismiss }) => {
  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed left-0 right-0 z-50 flex flex-col items-center gap-2 px-4 pointer-events-none"
      style={{ top: 'calc(0.75rem + env(safe-area-inset-top, 0px))' }}
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const style = VARIANT_STYLES[toast.variant];
        return (
          <div
            key={toast.id}
            role="status"
            className={`pointer-events-auto animate-fade-in w-full max-w-md flex items-start gap-3 rounded-2xl border ${style.border} bg-[#111316]/95 backdrop-blur-md px-3.5 py-3 shadow-2xl shadow-black/60`}
          >
            <span
              className={`mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${style.iconBg} ${style.iconColor}`}
            >
              <VariantSvg variant={toast.variant} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-[#f4f6f8] leading-snug">{toast.title}</p>
              {toast.description && (
                <p className="mt-0.5 text-xs text-[#9ca3af] leading-relaxed">
                  {toast.description}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Tutup notifikasi"
              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[#6b7280] hover:text-[#f4f6f8] hover:bg-white/5 transition-colors"
            >
              <CloseIcon className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
