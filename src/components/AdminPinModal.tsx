import React, { useEffect, useRef, useState } from 'react';
import { CloseIcon, LockIcon } from './icons/AppIcons';

interface AdminPinModalProps {
  isOpen: boolean;
  onClose: () => void;
  onVerifyPin: (pin: string) => Promise<boolean>;
}

export const AdminPinModal: React.FC<AdminPinModalProps> = ({
  isOpen,
  onClose,
  onVerifyPin,
}) => {
  const [pin, setPin] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setPin('');
      setErrorMsg('');
      const timer = window.setTimeout(() => inputRef.current?.focus(), 80);
      return () => window.clearTimeout(timer);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pin.trim() || isVerifying) return;
    setIsVerifying(true);
    setErrorMsg('');
    const ok = await onVerifyPin(pin.trim());
    setIsVerifying(false);
    if (!ok) {
      setErrorMsg('PIN tidak valid. Periksa kembali kode akses Admin.');
      setPin('');
      inputRef.current?.focus();
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-pin-title"
    >
      <div className="w-full max-w-sm rounded-2xl border border-[#1e2329] bg-[#111316] pb-5 shadow-2xl">
        <div className="flex items-center justify-between px-5 pt-5 pb-4 border-b border-[#1e2329]">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-sky-400/30 bg-sky-400/10 text-sky-300">
              <LockIcon className="w-4 h-4" />
            </span>
            <div>
              <h2 id="admin-pin-title" className="text-base font-semibold text-[#f4f6f8]">
                Akses Mode Admin
              </h2>
              <p className="text-xs text-[#9ca3af]">Masukkan PIN untuk kelola transaksi</p>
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

        <form onSubmit={handleSubmit} className="px-5 pt-4 space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="admin-pin-input"
              className="block text-xs font-medium text-[#d1d5db]"
            >
              PIN Rahasia Admin
            </label>
            <input
              ref={inputRef}
              id="admin-pin-input"
              type="password"
              inputMode="numeric"
              autoComplete="off"
              value={pin}
              onChange={(e) => {
                setPin(e.target.value.replace(/\D/g, ''));
                if (errorMsg) setErrorMsg('');
              }}
              className="w-full h-12 rounded-xl border border-[#1e2329] bg-[#090a0b] px-4 text-center text-lg font-semibold tracking-[0.35em] text-[#f4f6f8] tabular-nums focus:border-sky-400/60 focus:outline-none focus:ring-1 focus:ring-sky-400/40"
            />
            {errorMsg && <p className="text-xs text-rose-400">{errorMsg}</p>}
          </div>

          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="h-11 rounded-xl border border-[#1e2329] bg-[#16191d] text-sm font-medium text-[#d1d5db] hover:bg-white/5 transition-colors"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={!pin || isVerifying}
              className="h-11 rounded-xl border border-sky-400/50 bg-sky-400/15 text-sm font-semibold text-sky-300 hover:bg-sky-400/20 disabled:opacity-40 transition-colors"
            >
              {isVerifying ? 'Memeriksa...' : 'Buka Admin'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
