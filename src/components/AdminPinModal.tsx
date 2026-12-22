import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useModalLock } from '../hooks/useModalLock';
import {
  BackspaceIcon,
  CloseIcon,
  LockIcon,
} from './icons/AppIcons';

interface AdminPinModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** Mengembalikan pesan error, atau null bila PIN benar */
  onVerifyPin: (pin: string) => Promise<string | null>;
}

const PIN_SLOTS = 8;
const KEYPAD_DIGITS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'] as const;

export const AdminPinModal: React.FC<AdminPinModalProps> = ({
  isOpen,
  onClose,
  onVerifyPin,
}) => {
  const [pin, setPin] = useState('');
  const [peekIndex, setPeekIndex] = useState<number | null>(null);
  const [isVerifying, setIsVerifying] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const peekTimerRef = useRef<number | null>(null);
  const submitTimerRef = useRef<number | null>(null);
  const backdropRef = useRef<HTMLDivElement>(null);
  const contentScrollRef = useRef<HTMLDivElement>(null);

  useModalLock({
    isOpen,
    backdropRef,
    scrollContainerRef: contentScrollRef,
    trackKeyboard: false,
  });

  const clearTimers = useCallback(() => {
    if (peekTimerRef.current !== null) {
      window.clearTimeout(peekTimerRef.current);
      peekTimerRef.current = null;
    }
    if (submitTimerRef.current !== null) {
      window.clearTimeout(submitTimerRef.current);
      submitTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (isOpen) {
      setPin('');
      setPeekIndex(null);
      setErrorMsg('');
      setIsVerifying(false);
    } else {
      clearTimers();
    }
    return () => clearTimers();
  }, [isOpen, clearTimers]);

  const submitPin = useCallback(
    async (pinValue: string) => {
      if (pinValue.length !== PIN_SLOTS || isVerifying) return;
      clearTimers();
      setPeekIndex(null);
      setIsVerifying(true);
      setErrorMsg('');
      const error = await onVerifyPin(pinValue);
      setIsVerifying(false);
      if (error) {
        setErrorMsg(error);
        setPin('');
      }
    },
    [clearTimers, isVerifying, onVerifyPin]
  );

  const handleDigitPress = useCallback(
    (digit: string) => {
      if (isVerifying) return;
      if (pin.length >= PIN_SLOTS) return;

      const nextPin = pin + digit;
      const newIdx = nextPin.length - 1;
      setPin(nextPin);
      setErrorMsg('');
      setPeekIndex(newIdx);

      clearTimers();
      peekTimerRef.current = window.setTimeout(() => {
        setPeekIndex(null);
      }, 450);

      if (nextPin.length === PIN_SLOTS) {
        submitTimerRef.current = window.setTimeout(() => {
          void submitPin(nextPin);
        }, 160);
      }
    },
    [clearTimers, isVerifying, pin, submitPin]
  );

  const handleBackspace = useCallback(() => {
    if (isVerifying || pin.length === 0) return;
    clearTimers();
    setPeekIndex(null);
    setPin((prev) => prev.slice(0, -1));
    if (errorMsg) setErrorMsg('');
  }, [clearTimers, errorMsg, isVerifying, pin.length]);

  const handleClear = useCallback(() => {
    if (isVerifying) return;
    clearTimers();
    setPeekIndex(null);
    setPin('');
    setErrorMsg('');
  }, [clearTimers, isVerifying]);

  // Support physical desktop keyboard without rendering any <input> (prevents mobile soft keyboard)
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (/^[0-9]$/.test(e.key)) {
        e.preventDefault();
        handleDigitPress(e.key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      } else if (e.key === 'Enter' && pin.length > 0) {
        e.preventDefault();
        void submitPin(pin);
      } else if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleBackspace, handleDigitPress, isOpen, onClose, pin, submitPin]);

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
      aria-labelledby="admin-pin-title"
    >
      <div className="w-full max-w-sm max-h-full flex flex-col rounded-2xl border border-[#1e2329] bg-[#111316] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="shrink-0 flex items-center justify-between px-5 pt-4 pb-3.5 border-b border-[#1e2329]">
          <div className="flex items-center gap-2.5">
            <LockIcon className="w-5 h-5 text-sky-300 shrink-0" />
            <div>
              <h2 id="admin-pin-title" className="text-base font-semibold text-[#f4f6f8]">
                Akses Mode Admin
              </h2>
              <p className="text-[13px] text-[#9ca3af]">Ketuk 8 digit PIN pada papan angka</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal PIN"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-[#9ca3af] hover:text-[#f4f6f8] hover:bg-white/5 transition-colors"
          >
            <CloseIcon className="w-5 h-5" />
          </button>
        </div>

        <div
          ref={contentScrollRef}
          className="min-h-0 flex-1 overflow-y-auto overscroll-y-contain px-5 pt-4 pb-5 space-y-4"
        >
          {/* PIN Indicator Slots (Brief Digit Peek -> * Mask) */}
          <div className="space-y-2">
            <div
              className="grid grid-cols-8 gap-1.5"
              aria-label={`PIN terisi ${pin.length} dari ${PIN_SLOTS} digit`}
            >
              {Array.from({ length: PIN_SLOTS }).map((_, idx) => {
                const hasDigit = idx < pin.length;
                const isPeeking = peekIndex === idx && hasDigit;

                return (
                  <div
                    key={idx}
                    className={`h-11 rounded-xl border flex items-center justify-center transition-colors ${
                      hasDigit
                        ? 'border-sky-400/55 bg-sky-400/10 text-sky-300'
                        : 'border-[#1e2329] bg-[#090a0b] text-[#4b5563]'
                    }`}
                  >
                    {hasDigit ? (
                      isPeeking ? (
                        <span className="inline-flex items-center justify-center text-lg font-semibold leading-none tabular-nums text-sky-300">
                          {pin[idx]}
                        </span>
                      ) : (
                        <span
                          aria-hidden="true"
                          className="inline-flex items-center justify-center text-lg font-semibold leading-none translate-y-[0.14em] text-[#f4f6f8] select-none"
                        >
                          *
                        </span>
                      )
                    ) : (
                      <span
                        aria-hidden="true"
                        className="inline-flex items-center justify-center text-base font-medium leading-none text-[#4b5563] select-none"
                      >
                        -
                      </span>
                    )}
                  </div>
                );
              })}
            </div>

            {errorMsg && (
              <p
                role="alert"
                className="text-center text-[13px] text-rose-400 animate-fade-in"
              >{errorMsg}</p>
            )}
          </div>

          {/* Custom On-Screen Numeric Keypad (0-9 + Clear + SVG Backspace) */}
          <div className="grid grid-cols-3 gap-2 select-none">
            {KEYPAD_DIGITS.map((digit) => (
              <button
                key={digit}
                type="button"
                onClick={() => handleDigitPress(digit)}
                disabled={isVerifying}
                className="h-12 rounded-xl border border-[#1e2329] bg-[#090a0b] text-lg font-semibold text-[#f4f6f8] tabular-nums hover:border-sky-400/40 hover:bg-[#16191d] active:scale-95 active:bg-sky-400/15 transition-all disabled:opacity-50"
              >
                {digit}
              </button>
            ))}

            <button
              type="button"
              onClick={handleClear}
              disabled={isVerifying || pin.length === 0}
              className="h-12 rounded-xl border border-[#1e2329] bg-[#090a0b] text-[13px] font-medium text-[#9ca3af] hover:text-[#f4f6f8] hover:bg-[#16191d] active:scale-95 transition-all disabled:opacity-40"
            >
              Reset
            </button>

            <button
              type="button"
              onClick={() => handleDigitPress('0')}
              disabled={isVerifying}
              className="h-12 rounded-xl border border-[#1e2329] bg-[#090a0b] text-lg font-semibold text-[#f4f6f8] tabular-nums hover:border-sky-400/40 hover:bg-[#16191d] active:scale-95 active:bg-sky-400/15 transition-all disabled:opacity-50"
            >
              0
            </button>

            <button
              type="button"
              onClick={handleBackspace}
              disabled={isVerifying || pin.length === 0}
              aria-label="Hapus satu digit"
              className="h-12 rounded-xl border border-[#1e2329] bg-[#090a0b] inline-flex items-center justify-center text-[#d1d5db] hover:text-[#f4f6f8] hover:bg-[#16191d] active:scale-95 transition-all disabled:opacity-40"
            >
              <BackspaceIcon className="w-5 h-5" />
            </button>
          </div>

          {/* Action Buttons */}
          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="h-11 rounded-xl border border-[#1e2329] bg-[#16191d] text-sm font-medium text-[#d1d5db] hover:bg-white/5 transition-colors"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={() => void submitPin(pin)}
              disabled={pin.length !== PIN_SLOTS || isVerifying}
              className="h-11 rounded-xl border border-sky-400/50 bg-sky-400/15 text-sm font-semibold text-sky-300 hover:bg-sky-400/20 disabled:opacity-40 transition-colors"
            >
              {isVerifying ? 'Memeriksa...' : 'Buka Admin'}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};
