import React, { useEffect, useState } from 'react';
import type {
  AccountSource,
  CategoryColorKey,
  CategoryIconKey,
  CategoryItem,
  TransactionItem,
  TransactionType,
} from '../types/kas';
import {
  formatFullDateTimeID,
  formatRupiah,
  formatThousandInput,
  getCurrentWIBDateTimeStrings,
  getWIBComponents,
  parseThousandInput,
} from '../utils/formatters';
import {
  AccountIcon,
  ChevronDownIcon,
  CloseIcon,
  EditIcon,
  PlusIcon,
  TrashIcon,
} from './icons/AppIcons';
import {
  CATEGORY_COLOR_MAP,
  CategoryGlyph,
  CategoryIcon,
  inferCategoryAppearance,
} from './icons/CategoryIcon';

export type TransactionModalMode = 'create' | 'edit' | 'detail';

interface TransactionModalProps {
  isOpen: boolean;
  mode: TransactionModalMode;
  transaction: TransactionItem | null;
  categories: CategoryItem[];
  isAdmin: boolean;
  onClose: () => void;
  onSwitchToEdit: () => void;
  onSave: (payload: {
    type: TransactionType;
    amount: number;
    category: string;
    account: AccountSource;
    note: string;
    description?: string;
    dateStr: string;
    timeStr: string;
  }) => Promise<void>;
  onSoftDelete: (id: string) => Promise<void>;
  onCreateCategory: (payload: {
    name: string;
    icon: CategoryIconKey;
    color: CategoryColorKey;
  }) => Promise<CategoryItem | null>;
}

const PRESET_ICONS: Array<{ icon: CategoryIconKey; label: string }> = [
  { icon: 'operasional', label: 'Operasional' },
  { icon: 'perlengkapan', label: 'Perlengkapan' },
  { icon: 'kesehatan', label: 'Sosial' },
  { icon: 'tagihan', label: 'Tagihan' },
  { icon: 'donasi', label: 'Donasi' },
  { icon: 'lainnya', label: 'Umum' },
];

const PRESET_COLORS: CategoryColorKey[] = [
  'emerald',
  'yellow',
  'violet',
  'blue',
  'cyan',
  'amber',
  'rose',
  'teal',
  'indigo',
  'slate',
];

const COLOR_SWATCH_CLASS: Record<CategoryColorKey, string> = {
  emerald: 'bg-emerald-400',
  yellow: 'bg-yellow-400',
  violet: 'bg-violet-400',
  blue: 'bg-blue-400',
  cyan: 'bg-sky-400',
  amber: 'bg-amber-400',
  rose: 'bg-rose-400',
  teal: 'bg-teal-400',
  indigo: 'bg-indigo-400',
  slate: 'bg-slate-400',
};

export const TransactionModal: React.FC<TransactionModalProps> = ({
  isOpen,
  mode,
  transaction,
  categories,
  isAdmin,
  onClose,
  onSwitchToEdit,
  onSave,
  onSoftDelete,
  onCreateCategory,
}) => {
  const [type, setType] = useState<TransactionType>('expense');
  const [amountInput, setAmountInput] = useState('');
  const [dateStr, setDateStr] = useState('');
  const [timeStr, setTimeStr] = useState('');
  const [account, setAccount] = useState<AccountSource>('Tunai');
  const [category, setCategory] = useState('Kas');
  const [note, setNote] = useState('');
  const [description, setDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  // Custom soft-delete confirmation state
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Inline "+ Baru" category creator state
  const [isAddingCategory, setIsAddingCategory] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [newCatIcon, setNewCatIcon] = useState<CategoryIconKey>('operasional');
  const [newCatColor, setNewCatColor] = useState<CategoryColorKey>('cyan');
  const [isSavingCategory, setIsSavingCategory] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setFormError('');
    setConfirmDeleteOpen(false);
    setIsAddingCategory(false);
    setNewCatName('');

    if (transaction && (mode === 'edit' || mode === 'detail')) {
      const parts = getWIBComponents(transaction.timestampMs);
      setType(transaction.type);
      setAmountInput(formatThousandInput(String(transaction.amount)));
      setDateStr(parts.dateStr);
      setTimeStr(parts.timeStr);
      setAccount(transaction.account);
      setCategory(transaction.category);
      setNote(transaction.note || '');
      setDescription(transaction.description || '');
    } else {
      const now = getCurrentWIBDateTimeStrings();
      setType('expense');
      setAmountInput('');
      setDateStr(now.dateStr);
      setTimeStr(now.timeStr);
      setAccount('Tunai');
      setCategory(categories[0]?.name || 'Kas');
      setNote('');
      setDescription('');
    }
  }, [isOpen, mode, transaction, categories]);

  if (!isOpen) return null;

  const isDetail = mode === 'detail';
  const formattedPreviewDate = formatFullDateTimeID(dateStr, timeStr);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isDetail || isSubmitting) return;

    const numericAmount = parseThousandInput(amountInput);
    if (numericAmount <= 0) {
      setFormError('Masukkan nominal transaksi lebih dari 0.');
      return;
    }
    if (!dateStr || !timeStr) {
      setFormError('Tanggal dan jam transaksi wajib diisi.');
      return;
    }
    if (!category) {
      setFormError('Pilih salah satu kategori transaksi.');
      return;
    }

    setFormError('');
    setIsSubmitting(true);
    try {
      await onSave({
        type,
        amount: numericAmount,
        category,
        account,
        note,
        description,
        dateStr,
        timeStr,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!transaction || isDeleting) return;
    setIsDeleting(true);
    try {
      await onSoftDelete(transaction.id);
    } finally {
      setIsDeleting(false);
      setConfirmDeleteOpen(false);
    }
  };

  const handleCreateNewCategory = async () => {
    const trimmed = newCatName.trim();
    if (!trimmed || isSavingCategory) return;
    setIsSavingCategory(true);
    try {
      const created = await onCreateCategory({
        name: trimmed,
        icon: newCatIcon,
        color: newCatColor,
      });
      if (created) {
        setCategory(created.name);
        setIsAddingCategory(false);
        setNewCatName('');
      }
    } finally {
      setIsSavingCategory(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tx-modal-title"
    >
      <div className="w-full max-w-md max-h-[86dvh] flex flex-col rounded-2xl border border-[#1e2329] bg-[#111316] shadow-2xl overflow-hidden">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-5 pt-5 pb-4 border-b border-[#1e2329] shrink-0">
          <h2 id="tx-modal-title" className="text-base font-semibold text-[#f4f6f8]">
            {mode === 'create'
              ? 'Tambah Transaksi'
              : mode === 'edit'
                ? 'Ubah Transaksi'
                : 'Detail Transaksi'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-[#9ca3af] hover:text-[#f4f6f8] hover:bg-white/5 transition-colors"
          >
            <CloseIcon className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div
          className="flex-1 overflow-y-auto px-5 pt-4 pb-5 space-y-5"
        >
          {isDetail && transaction ? (
            <div className="space-y-4">
              {/* Hero Nominal Detail */}
              <div className="rounded-2xl border border-[#1e2329] bg-[#0e1013] p-4 text-center">
                <span
                  className={`text-xs font-medium ${
                    transaction.type === 'income' ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {transaction.type === 'income' ? 'Pemasukan' : 'Pengeluaran'}
                </span>
                <p
                  className={`mt-1 text-2xl font-bold tabular-nums ${
                    transaction.type === 'income' ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {formatRupiah(transaction.amount, transaction.type)}
                </p>
                <p className="mt-1.5 text-xs text-[#9ca3af] tabular-nums">
                  {formattedPreviewDate}
                </p>
              </div>

              <div className="divide-y divide-[#1e2329] rounded-2xl border border-[#1e2329] bg-[#0e1013]">
                <div className="flex items-center justify-between px-4 py-3">
                  <span className="text-xs text-[#9ca3af]">Kategori</span>
                  <div className="flex items-center gap-2">
                    {(() => {
                      const found = categories.find(
                        (c) => c.name.toLowerCase() === transaction.category.toLowerCase()
                      );
                      const appearance = found
                        ? { icon: found.icon, color: found.color }
                        : inferCategoryAppearance(transaction.category);
                      return (
                        <CategoryIcon
                          icon={appearance.icon}
                          color={appearance.color}
                          size="sm"
                        />
                      );
                    })()}
                    <span className="text-sm font-medium text-[#f4f6f8]">
                      {transaction.category}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between px-4 py-3">
                  <span className="text-xs text-[#9ca3af]">Sumber Dana</span>
                  <div className="flex items-center gap-1.5 text-sm font-medium text-[#f4f6f8]">
                    <AccountIcon account={transaction.account} className="w-4 h-4 text-sky-300" />
                    <span>{transaction.account}</span>
                  </div>
                </div>

                <div className="px-4 py-3">
                  <span className="block text-xs text-[#9ca3af]">Catatan</span>
                  <p className="mt-1 text-sm text-[#f4f6f8] leading-relaxed">
                    {transaction.note || 'Tidak ada catatan'}
                  </p>
                </div>

                {transaction.description && (
                  <div className="px-4 py-3">
                    <span className="block text-xs text-[#9ca3af]">Keterangan</span>
                    <p className="mt-1 text-sm text-[#d1d5db] leading-relaxed">
                      {transaction.description}
                    </p>
                  </div>
                )}
              </div>

              {isAdmin && !confirmDeleteOpen && (
                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteOpen(true)}
                    className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-rose-400/35 bg-rose-400/10 text-sm font-medium text-rose-300 hover:bg-rose-400/15 transition-colors"
                  >
                    <TrashIcon className="w-4 h-4" />
                    <span>Hapus</span>
                  </button>
                  <button
                    type="button"
                    onClick={onSwitchToEdit}
                    className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-sky-400/50 bg-sky-400/15 text-sm font-semibold text-sky-300 hover:bg-sky-400/20 transition-colors"
                  >
                    <EditIcon className="w-4 h-4" />
                    <span>Edit</span>
                  </button>
                </div>
              )}

              {isAdmin && confirmDeleteOpen && (
                <div className="animate-fade-in rounded-2xl border border-rose-400/35 bg-rose-400/10 p-4 space-y-3">
                  <p className="text-xs font-medium text-rose-200 leading-relaxed">
                    Hapus transaksi ini? Data akan ditandai terhapus (soft-delete) dan saldo otomatis diperbarui.
                  </p>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteOpen(false)}
                      disabled={isDeleting}
                      className="h-10 rounded-xl border border-[#1e2329] bg-[#111316] text-xs font-medium text-[#d1d5db] hover:bg-white/5"
                    >
                      Batal
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleConfirmDelete()}
                      disabled={isDeleting}
                      className="h-10 rounded-xl border border-rose-400/50 bg-rose-500/20 text-xs font-semibold text-rose-200 hover:bg-rose-500/30 disabled:opacity-50"
                    >
                      {isDeleting ? 'Menghapus...' : 'Ya, Hapus'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <form id="tx-form" onSubmit={handleSubmit} className="space-y-4">
              {/* Tipe Transaksi (Label di atas) */}
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#d1d5db]">
                  Tipe Transaksi
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setType('income')}
                    className={`h-11 rounded-xl border text-sm font-medium transition-colors ${
                      type === 'income'
                        ? 'border-emerald-400/55 bg-emerald-400/12 text-emerald-300'
                        : 'border-[#1e2329] bg-[#090a0b] text-[#9ca3af] hover:text-[#f4f6f8]'
                    }`}
                  >
                    Pemasukan
                  </button>
                  <button
                    type="button"
                    onClick={() => setType('expense')}
                    className={`h-11 rounded-xl border text-sm font-medium transition-colors ${
                      type === 'expense'
                        ? 'border-rose-400/55 bg-rose-400/12 text-rose-300'
                        : 'border-[#1e2329] bg-[#090a0b] text-[#9ca3af] hover:text-[#f4f6f8]'
                    }`}
                  >
                    Pengeluaran
                  </button>
                </div>
              </div>

              {/* Tanggal & Jam terpisah (Label di atas) */}
              <div className="space-y-1.5">
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="min-w-0 space-y-1.5">
                    <label
                      htmlFor="tx-date"
                      className="block text-xs font-medium text-[#d1d5db]"
                    >
                      Tanggal
                    </label>
                    <div className="relative flex items-center">
                      <input
                        id="tx-date"
                        type="date"
                        value={dateStr}
                        onChange={(e) => setDateStr(e.target.value)}
                        className="date-input-custom w-full h-11 rounded-xl border border-[#1e2329] bg-[#090a0b] pl-3 pr-10 text-sm text-[#f4f6f8] tabular-nums focus:border-sky-400/60 focus:outline-none focus:ring-1 focus:ring-sky-400/40"
                      />
                      <ChevronDownIcon className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-sky-300" />
                    </div>
                  </div>
                  <div className="min-w-0 space-y-1.5">
                    <label
                      htmlFor="tx-time"
                      className="block text-xs font-medium text-[#d1d5db]"
                    >
                      Jam (24 Jam)
                    </label>
                    <input
                      id="tx-time"
                      type="time"
                      value={timeStr}
                      onChange={(e) => setTimeStr(e.target.value)}
                      className="w-full h-11 rounded-xl border border-[#1e2329] bg-[#090a0b] px-3 text-sm text-[#f4f6f8] tabular-nums focus:border-sky-400/60 focus:outline-none focus:ring-1 focus:ring-sky-400/40"
                    />
                  </div>
                </div>
                <p className="text-[11px] text-[#9ca3af] tabular-nums">
                  Waktu tercatat: <span className="text-sky-300">{formattedPreviewDate}</span>
                </p>
              </div>

              {/* Nominal (Label di atas) */}
              <div className="space-y-1.5">
                <label
                  htmlFor="tx-amount"
                  className="block text-xs font-medium text-[#d1d5db]"
                >
                  Nominal (Rp)
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-medium text-[#9ca3af]">
                    Rp
                  </span>
                  <input
                    id="tx-amount"
                    type="text"
                    inputMode="numeric"
                    value={amountInput}
                    onChange={(e) => {
                      setAmountInput(formatThousandInput(e.target.value));
                      if (formError) setFormError('');
                    }}
                    className="w-full h-12 rounded-xl border border-[#1e2329] bg-[#090a0b] pl-10 pr-4 text-base font-semibold text-[#f4f6f8] tabular-nums focus:border-sky-400/60 focus:outline-none focus:ring-1 focus:ring-sky-400/40"
                  />
                </div>
              </div>

              {/* Sumber Dana (Label di atas) */}
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#d1d5db]">
                  Sumber Dana
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  {(['Tunai', 'Bank'] as const).map((src) => {
                    const active = account === src;
                    return (
                      <button
                        key={src}
                        type="button"
                        onClick={() => setAccount(src)}
                        className={`inline-flex h-11 items-center justify-center gap-2 rounded-xl border text-sm font-medium transition-colors ${
                          active
                            ? 'border-sky-400/60 bg-sky-400/12 text-sky-300'
                            : 'border-[#1e2329] bg-[#090a0b] text-[#9ca3af] hover:text-[#f4f6f8]'
                        }`}
                      >
                        <AccountIcon
                          account={src}
                          className={`w-4 h-4 ${active ? 'text-sky-300' : 'text-[#9ca3af]'}`}
                        />
                        <span>{src}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Kategori 2-kolom Grid (Label di atas) */}
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#d1d5db]">
                  Kategori
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {categories.map((cat) => {
                    const active = category === cat.name;
                    const palette =
                      CATEGORY_COLOR_MAP[cat.color] ?? CATEGORY_COLOR_MAP.slate;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setCategory(cat.name)}
                        className={`flex items-center gap-2.5 h-12 px-3 rounded-xl border text-left transition-colors ${
                          active
                            ? palette.pillActive
                            : 'border-[#1e2329] bg-[#090a0b] text-[#d1d5db] hover:border-[#2a313a]'
                        }`}
                      >
                        <CategoryIcon icon={cat.icon} color={cat.color} size="sm" />
                        <span className="text-xs sm:text-sm font-medium truncate">
                          {cat.name}
                        </span>
                      </button>
                    );
                  })}

                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => setIsAddingCategory((prev) => !prev)}
                      className={`flex items-center justify-center gap-1.5 h-12 px-3 rounded-xl border border-dashed text-xs sm:text-sm font-medium transition-colors ${
                        isAddingCategory
                          ? 'border-sky-400/60 bg-sky-400/10 text-sky-300'
                          : 'border-[#2a313a] bg-transparent text-[#9ca3af] hover:text-sky-300 hover:border-sky-400/40'
                      }`}
                    >
                      <PlusIcon className="w-4 h-4" />
                      <span>Baru</span>
                    </button>
                  )}
                </div>

                {/* Inline New Category Creator */}
                {isAdmin && isAddingCategory && (
                  <div className="animate-fade-in mt-2 rounded-2xl border border-sky-400/30 bg-[#0d1014] p-3.5 space-y-3">
                    {/* Pratinjau Kategori Real-Time */}
                    <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#1e2329]">
                      <span className="text-[11px] font-medium text-[#9ca3af]">
                        Pratinjau
                      </span>
                      <div
                        className={`inline-flex items-center gap-2 rounded-xl border px-2.5 py-1.5 max-w-[200px] ${
                          (CATEGORY_COLOR_MAP[newCatColor] ?? CATEGORY_COLOR_MAP.slate).pillActive
                        }`}
                      >
                        <CategoryIcon icon={newCatIcon} color={newCatColor} size="sm" />
                        <span className="text-xs font-medium truncate">
                          {newCatName.trim() || 'Kategori Baru'}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="new-cat-name"
                        className="block text-xs font-medium text-[#d1d5db]"
                      >
                        Nama Kategori Baru
                      </label>
                      <input
                        id="new-cat-name"
                        type="text"
                        value={newCatName}
                        onChange={(e) => setNewCatName(e.target.value)}
                        className="w-full h-10 rounded-xl border border-[#1e2329] bg-[#090a0b] px-3 text-sm text-[#f4f6f8] focus:border-sky-400/60 focus:outline-none"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <span className="block text-xs font-medium text-[#d1d5db]">
                        Pilih Ikon
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {PRESET_ICONS.map((preset) => {
                          const activePalette =
                            CATEGORY_COLOR_MAP[newCatColor] ?? CATEGORY_COLOR_MAP.slate;
                          const isSelectedIcon = newCatIcon === preset.icon;
                          return (
                            <button
                              key={preset.icon}
                              type="button"
                              onClick={() => setNewCatIcon(preset.icon)}
                              title={preset.label}
                              className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border transition-colors ${
                                isSelectedIcon
                                  ? `${activePalette.border} ${activePalette.bg} ${activePalette.text}`
                                  : 'border-[#1e2329] bg-[#090a0b] text-[#9ca3af] hover:text-[#f4f6f8]'
                              }`}
                            >
                              <CategoryGlyph icon={preset.icon} className="w-4 h-4" />
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <span className="block text-xs font-medium text-[#d1d5db]">
                        Pilih Warna
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {PRESET_COLORS.map((c) => (
                          <button
                            key={c}
                            type="button"
                            onClick={() => setNewCatColor(c)}
                            aria-label={`Warna ${c}`}
                            className={`h-7 w-7 rounded-full flex items-center justify-center border ${
                              newCatColor === c
                                ? 'border-white scale-110'
                                : 'border-transparent opacity-70 hover:opacity-100'
                            } transition-all`}
                          >
                            <span className={`h-4 w-4 rounded-full ${COLOR_SWATCH_CLASS[c]}`} />
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setIsAddingCategory(false)}
                        className="h-9 px-3 rounded-xl border border-[#1e2329] text-xs font-medium text-[#9ca3af] hover:text-[#f4f6f8]"
                      >
                        Batal
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleCreateNewCategory()}
                        disabled={!newCatName.trim() || isSavingCategory}
                        className="h-9 px-3.5 rounded-xl border border-sky-400/50 bg-sky-400/15 text-xs font-semibold text-sky-300 hover:bg-sky-400/20 disabled:opacity-40"
                      >
                        {isSavingCategory ? 'Menyimpan...' : 'Simpan Kategori'}
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Catatan (Label di atas, input polos tanpa placeholder contoh) */}
              <div className="space-y-1.5">
                <label
                  htmlFor="tx-note"
                  className="block text-xs font-medium text-[#d1d5db]"
                >
                  Catatan
                </label>
                <input
                  id="tx-note"
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  className="w-full h-11 rounded-xl border border-[#1e2329] bg-[#090a0b] px-3.5 text-sm text-[#f4f6f8] focus:border-sky-400/60 focus:outline-none focus:ring-1 focus:ring-sky-400/40"
                />
              </div>

              {formError && <p className="text-xs text-rose-400">{formError}</p>}

              <div className="grid grid-cols-2 gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="h-11 rounded-xl border border-[#1e2329] bg-[#16191d] text-sm font-medium text-[#d1d5db] hover:bg-white/5 transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="h-11 rounded-xl border border-sky-400/55 bg-sky-400/15 text-sm font-semibold text-sky-300 hover:bg-sky-400/20 disabled:opacity-50 transition-colors"
                >
                  {isSubmitting
                    ? 'Menyimpan...'
                    : mode === 'edit'
                      ? 'Simpan Perubahan'
                      : 'Simpan Transaksi'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
