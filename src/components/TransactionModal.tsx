import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useModalLock } from '../hooks/useModalLock';
import type {
  AccountSource,
  CategoryColorKey,
  CategoryIconKey,
  CategoryItem,
  TransactionItem,
  TransactionType,
} from '../types/kas';
import {
  formatDayHeaderID,
  formatLongDateWithDayID,
  formatRupiah,
  formatThousandInput,
  getCurrentWIBDateTimeStrings,
  getWIBComponents,
  parseThousandInput,
  shiftWIBDateStr,
} from '../utils/formatters';
import {
  AccountIcon,
  ArrowDownLeftIcon,
  ArrowUpRightIcon,
  BanIcon,
  BanknoteIcon,
  CalendarIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CloseIcon,
  EditIcon,
  FileTextIcon,
  FloppyDiskIcon,
  NoteIcon,
  PlusIcon,
  SquarePenIcon,
  TagIcon,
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
    excludeFromReport: boolean;
    isDraft: boolean;
  }) => Promise<void>;
  onSoftDelete: (id: string) => Promise<void>;
  onCreateCategory: (payload: {
    name: string;
    icon: CategoryIconKey;
    color: CategoryColorKey;
  }) => Promise<CategoryItem | null>;
  onUpdateCategory: (
    existing: CategoryItem,
    payload: {
      name: string;
      icon: CategoryIconKey;
      color: CategoryColorKey;
    }
  ) => Promise<CategoryItem | null>;
  onDeleteCategory: (existing: CategoryItem) => Promise<boolean>;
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
  onUpdateCategory,
  onDeleteCategory,
}) => {
  const [type, setType] = useState<TransactionType>('expense');
  const [amountInput, setAmountInput] = useState('');
  const [dateStr, setDateStr] = useState('');
  const [timeStr, setTimeStr] = useState('');
  const [account, setAccount] = useState<AccountSource>('Bank');
  const [category, setCategory] = useState('Kas');
  const [note, setNote] = useState('');
  const [description, setDescription] = useState('');
  const [excludeFromReport, setExcludeFromReport] = useState(false);
  const [submitTarget, setSubmitTarget] = useState<'final' | 'draft' | null>(null);
  const [formError, setFormError] = useState('');

  const backdropRef = useRef<HTMLDivElement>(null);
  const contentScrollRef = useRef<HTMLDivElement>(null);
  const hasEditedDateRef = useRef(false);

  const keyboardInsets = useModalLock({
    isOpen,
    backdropRef,
    scrollContainerRef: contentScrollRef,
    trackKeyboard: true,
  });

  // Custom soft-delete confirmation state (transaksi)
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Inline "+ Baru" / Edit / Delete custom category state
  const [categoryEditorMode, setCategoryEditorMode] = useState<'closed' | 'create' | 'edit'>(
    'closed'
  );
  const [editingCategory, setEditingCategory] = useState<CategoryItem | null>(null);
  const [catNameInput, setCatNameInput] = useState('');
  const [catIconInput, setCatIconInput] = useState<CategoryIconKey>('operasional');
  const [catColorInput, setCatColorInput] = useState<CategoryColorKey>('cyan');
  const [isSavingCategory, setIsSavingCategory] = useState(false);
  const [confirmDeleteCat, setConfirmDeleteCat] = useState(false);
  const [isDeletingCategory, setIsDeletingCategory] = useState(false);

  const transactionId = transaction?.id ?? null;

  useEffect(() => {
    if (!isOpen) return;
    hasEditedDateRef.current = false;
    setFormError('');
    setConfirmDeleteOpen(false);
    setCategoryEditorMode('closed');
    setEditingCategory(null);
    setCatNameInput('');
    setConfirmDeleteCat(false);
    setIsDeletingCategory(false);

    if (transaction && (mode === 'edit' || mode === 'detail')) {
      const isEditingDraft = mode === 'edit' && transaction.isDraft === true;
      const dateParts = isEditingDraft
        ? getCurrentWIBDateTimeStrings()
        : getWIBComponents(transaction.timestampMs);
      setType(transaction.type);
      setAmountInput(formatThousandInput(String(transaction.amount)));
      setDateStr(dateParts.dateStr);
      setTimeStr(dateParts.timeWithSecondsStr);
      setAccount(transaction.account);
      setCategory(transaction.category);
      setNote(transaction.note || '');
      setDescription(transaction.description || '');
      setExcludeFromReport(transaction.excludeFromReport === true);
    } else {
      const now = getCurrentWIBDateTimeStrings();
      setType('expense');
      setAmountInput('');
      setDateStr(now.dateStr);
      setTimeStr(now.timeWithSecondsStr);
      setAccount('Bank');
      setCategory(categories[0]?.name || 'Kas');
      setNote('');
      setDescription('');
      setExcludeFromReport(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, mode, transactionId]);

  // Esc menutup lapisan teratas lebih dulu: konfirmasi hapus, panel kategori, lalu modal
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented || e.isComposing) return;
      if (submitTarget !== null || isDeleting || isSavingCategory || isDeletingCategory) return;
      e.preventDefault();
      if (confirmDeleteOpen) {
        setConfirmDeleteOpen(false);
      } else if (confirmDeleteCat) {
        setConfirmDeleteCat(false);
      } else if (categoryEditorMode !== 'closed') {
        setCategoryEditorMode('closed');
        setEditingCategory(null);
      } else {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    isOpen,
    submitTarget,
    isDeleting,
    isSavingCategory,
    isDeletingCategory,
    confirmDeleteOpen,
    confirmDeleteCat,
    categoryEditorMode,
    onClose,
  ]);

  if (!isOpen || typeof document === 'undefined') return null;

  const isDetail = mode === 'detail';
  const isSubmitting = submitTarget !== null;
  const formattedLongDate = dateStr ? formatLongDateWithDayID(dateStr) : 'Pilih Tanggal';
  // Nominal panjang mengecil di layar kecil; minimal 16px agar iOS tidak auto-zoom saat fokus
  const nominalSizeClass =
    amountInput.length > 9
      ? 'text-[clamp(16px,4.9vw,22px)] max-[374px]:text-base max-[374px]:tracking-tight max-[359px]:tracking-tighter'
      : 'text-[clamp(16px,4.9vw,22px)]';
  const nominalAccentClass = type === 'income' ? 'text-emerald-400' : 'text-rose-400';

  const blurActiveField = () => {
    const activeEl = document.activeElement;
    if (
      activeEl instanceof HTMLInputElement ||
      activeEl instanceof HTMLTextAreaElement ||
      activeEl instanceof HTMLSelectElement
    ) {
      activeEl.blur();
    }
  };

  const handleRequestClose = () => {
    blurActiveField();
    onClose();
  };

  const handleStepDate = (e: React.MouseEvent, deltaDays: number) => {
    e.preventDefault();
    e.stopPropagation();
    const baseDate = dateStr || getCurrentWIBDateTimeStrings().dateStr;
    hasEditedDateRef.current = true;
    setDateStr(shiftWIBDateStr(baseDate, deltaDays));
    if (formError) setFormError('');
  };

  const handleOpenCreateCategory = () => {
    if (categoryEditorMode === 'create') {
      setCategoryEditorMode('closed');
      return;
    }
    setEditingCategory(null);
    setConfirmDeleteCat(false);
    setCatNameInput('');
    setCatIconInput('operasional');
    setCatColorInput('cyan');
    setCategoryEditorMode('create');
  };

  const handleOpenEditCategory = (cat: CategoryItem) => {
    if (cat.isDefault) return;
    setEditingCategory(cat);
    setConfirmDeleteCat(false);
    setCatNameInput(cat.name.slice(0, 15));
    setCatIconInput(cat.icon);
    setCatColorInput(cat.color);
    setCategoryEditorMode('edit');
  };

  const handleSaveAction = async (asDraft: boolean) => {
    if (isDetail || isSubmitting) return;

    const numericAmount = parseThousandInput(amountInput);
    if (numericAmount <= 0) {
      setFormError('Masukkan nominal transaksi lebih dari 0.');
      return;
    }
    if (!dateStr) {
      setFormError('Tanggal transaksi wajib diisi.');
      return;
    }
    if (!category) {
      setFormError('Pilih salah satu kategori transaksi.');
      return;
    }

    const nowWib = getCurrentWIBDateTimeStrings();
    const isExistingDraft = transaction?.isDraft === true;
    const effectiveDateStr =
      isExistingDraft && !hasEditedDateRef.current ? nowWib.dateStr : dateStr;
    const effectiveTimeStr = isExistingDraft
      ? nowWib.timeWithSecondsStr
      : timeStr || nowWib.timeWithSecondsStr;

    blurActiveField();
    setFormError('');
    setSubmitTarget(asDraft ? 'draft' : 'final');
    try {
      await onSave({
        type,
        amount: numericAmount,
        category,
        account,
        note,
        description,
        dateStr: effectiveDateStr,
        timeStr: effectiveTimeStr,
        excludeFromReport,
        isDraft: asDraft,
      });
    } finally {
      setSubmitTarget(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await handleSaveAction(false);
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

  const handleSaveCategoryEditor = async () => {
    const trimmed = catNameInput.trim().slice(0, 15);
    if (!trimmed || isSavingCategory) return;
    setIsSavingCategory(true);
    try {
      if (categoryEditorMode === 'edit' && editingCategory) {
        const prevName = editingCategory.name;
        const updated = await onUpdateCategory(editingCategory, {
          name: trimmed,
          icon: catIconInput,
          color: catColorInput,
        });
        if (updated) {
          if (category.toLowerCase() === prevName.toLowerCase()) {
            setCategory(updated.name);
          }
          setCategoryEditorMode('closed');
          setEditingCategory(null);
          setCatNameInput('');
          setConfirmDeleteCat(false);
        }
      } else {
        const created = await onCreateCategory({
          name: trimmed,
          icon: catIconInput,
          color: catColorInput,
        });
        if (created) {
          setCategory(created.name);
          setCategoryEditorMode('closed');
          setCatNameInput('');
          setConfirmDeleteCat(false);
        }
      }
    } finally {
      setIsSavingCategory(false);
    }
  };

  const handleConfirmDeleteCategory = async () => {
    if (!editingCategory || editingCategory.isDefault || isDeletingCategory) return;
    setIsDeletingCategory(true);
    try {
      const deletedName = editingCategory.name;
      const ok = await onDeleteCategory(editingCategory);
      if (ok) {
        if (category.toLowerCase() === deletedName.toLowerCase()) {
          setCategory('Lainnya');
        }
        setCategoryEditorMode('closed');
        setEditingCategory(null);
        setCatNameInput('');
        setConfirmDeleteCat(false);
      }
    } finally {
      setIsDeletingCategory(false);
    }
  };

  return createPortal(
    <div
      ref={backdropRef}
      style={{
        paddingTop:
          keyboardInsets.top > 0
            ? `calc(0.75rem + env(safe-area-inset-top, 0px) + ${keyboardInsets.top}px)`
            : 'calc(1rem + env(safe-area-inset-top, 0px))',
        paddingBottom:
          keyboardInsets.bottom > 0
            ? `${keyboardInsets.bottom + 12}px`
            : 'calc(1rem + env(safe-area-inset-bottom, 0px))',
        paddingLeft: 'calc(0.75rem + env(safe-area-inset-left, 0px))',
        paddingRight: 'calc(0.75rem + env(safe-area-inset-right, 0px))',
      }}
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 overscroll-none animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tx-modal-title"
    >
      <div className="w-full max-w-md max-h-[min(100%,50rem)] flex flex-col rounded-2xl border border-[#1e2329] bg-[#090a0b] shadow-2xl overflow-hidden">
        {/* Modal Header Ringkas */}
        <div className="flex items-center justify-between px-4 py-1.5 border-b border-[#1e2329] bg-[#111316] shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            {mode === 'detail' ? (
              <FileTextIcon className="w-4.5 h-4.5 text-sky-300 shrink-0" />
            ) : (
              <SquarePenIcon className="w-4.5 h-4.5 text-sky-300 shrink-0" />
            )}
            <h2 id="tx-modal-title" className="text-base font-semibold text-[#f4f6f8] truncate">
              {mode === 'create'
                ? 'Tambah Transaksi'
                : mode === 'edit'
                  ? 'Edit Transaksi'
                  : 'Detail Transaksi'}
            </h2>
          </div>
          <button
            type="button"
            onClick={handleRequestClose}
            aria-label="Tutup modal"
            className="-mr-1.5 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-[#9ca3af] hover:text-[#f4f6f8] hover:bg-white/5 transition-colors"
          >
            <CloseIcon className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div
          ref={contentScrollRef}
          className="min-h-0 flex-1 overflow-y-auto overscroll-y-contain px-3.5 pt-2.5 pb-3"
        >
          {isDetail && transaction ? (
            <div className="space-y-3.5">
              {/* Hero Nominal Detail */}
              <div className="rounded-2xl border border-[#1e2329] bg-[#111316] p-4 text-center">
                <span
                  className={`text-[13px] font-medium ${
                    transaction.type === 'income' ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {transaction.type === 'income' ? 'Pemasukan' : 'Pengeluaran'}
                </span>
                <p
                  className={`mt-1 text-2xl font-bold tabular-nums ${
                    transaction.isDraft || transaction.excludeFromReport
                      ? 'text-[#94a3b8]'
                      : transaction.type === 'income'
                        ? 'text-emerald-400'
                        : 'text-rose-400'
                  }`}
                >
                  {formatRupiah(transaction.amount, transaction.type)}
                </p>
                {transaction.isDraft ? (
                  <div className="mt-2 flex justify-center">
                    <span className="inline-flex items-center rounded-full border border-[#64748b]/45 bg-[#334155]/40 px-2.5 py-0.5 text-xs font-semibold text-[#cbd5e1]">
                      Draft
                    </span>
                  </div>
                ) : (
                  <>
                    {transaction.excludeFromReport && (
                      <div className="mt-1 flex items-center justify-center gap-1 text-xs font-medium text-[#9ca3af]">
                        <BanIcon className="w-3.5 h-3.5 text-[#9ca3af] shrink-0" />
                        <span>Dikecualikan</span>
                      </div>
                    )}
                    <p className="mt-1.5 text-[13px] text-[#9ca3af]">{formattedLongDate}</p>
                  </>
                )}
              </div>

              <div className="divide-y divide-[#1e2329] rounded-2xl border border-[#1e2329] bg-[#111316]">
                <div className="flex items-center justify-between px-4 py-3">
                  <span className="text-[13px] text-[#9ca3af]">Kategori</span>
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
                    <span className="text-[15px] font-medium text-[#f4f6f8]">
                      {transaction.category}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between px-4 py-3">
                  <span className="text-[13px] text-[#9ca3af]">Sumber Dana</span>
                  <div className="flex items-center gap-1.5 text-[15px] font-medium text-[#f4f6f8]">
                    <AccountIcon account={transaction.account} className="w-4 h-4 text-sky-300" />
                    <span>{transaction.account}</span>
                  </div>
                </div>

                <div className="px-4 py-3">
                  <span className="block text-[13px] text-[#9ca3af]">Catatan</span>
                  <p className="mt-1 text-[15px] text-[#f4f6f8] leading-relaxed">
                    {transaction.note || 'Tidak ada catatan'}
                  </p>
                </div>

                {transaction.description && (
                  <div className="px-4 py-3">
                    <span className="block text-[13px] text-[#9ca3af]">Keterangan</span>
                    <p className="mt-1 text-[15px] text-[#d1d5db] leading-relaxed">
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
                  <p className="text-[13px] font-medium text-rose-200 leading-relaxed">
                    Hapus transaksi ini? Daftar transaksi dan saldo akan otomatis diperbarui.
                  </p>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteOpen(false)}
                      disabled={isDeleting}
                      className="h-10 rounded-xl border border-[#1e2329] bg-[#111316] text-[13px] font-medium text-[#d1d5db] hover:bg-white/5"
                    >
                      Batal
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleConfirmDelete()}
                      disabled={isDeleting}
                      className="h-10 rounded-xl border border-rose-400/50 bg-rose-500/20 text-[13px] font-semibold text-rose-200 hover:bg-rose-500/30 disabled:opacity-50"
                    >
                      {isDeleting ? 'Menghapus...' : 'Ya, Hapus'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <form id="tx-form" autoComplete="off" onSubmit={handleSubmit} className="space-y-2.5">
              {/* Toggle Pemasukan / Pengeluaran di atas Kartu 1 */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setType('income')}
                  className={`inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border text-sm font-medium transition-colors ${
                    type === 'income'
                      ? 'border-emerald-400/55 bg-emerald-400/12 text-emerald-300'
                      : 'border-[#1e2329] bg-[#111316] text-[#9ca3af] hover:text-[#f4f6f8]'
                  }`}
                >
                  <ArrowDownLeftIcon className="w-4 h-4 shrink-0" />
                  <span>Pemasukan</span>
                </button>
                <button
                  type="button"
                  onClick={() => setType('expense')}
                  className={`inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border text-sm font-medium transition-colors ${
                    type === 'expense'
                      ? 'border-rose-400/55 bg-rose-400/12 text-rose-300'
                      : 'border-[#1e2329] bg-[#111316] text-[#9ca3af] hover:text-[#f4f6f8]'
                  }`}
                >
                  <ArrowUpRightIcon className="w-4 h-4 shrink-0" />
                  <span>Pengeluaran</span>
                </button>
              </div>

              {/* Kartu 1: Tanggal + Nominal & Sumber Dana */}
              <section
                aria-label="Tanggal, nominal, dan sumber dana"
                className="rounded-2xl border border-[#1e2329] bg-[#111316] p-2.5 sm:p-3 space-y-2"
              >
                {/* Tanggal: ikon kalender di kiri, kontrol < tanggal > di kanan */}
                <div className="flex items-center gap-2 min-w-0">
                  <label
                    htmlFor="tx-date"
                    aria-label="Tanggal transaksi"
                    className="inline-flex h-10 w-5 items-center justify-center text-sky-300 shrink-0 cursor-pointer"
                  >
                    <CalendarIcon className="w-5 h-5" />
                  </label>
                  <div className="min-w-0 flex-1 flex items-center h-11 rounded-xl border border-[#1e2329] bg-[#090a0b] focus-within:border-sky-400/60 focus-within:ring-1 focus-within:ring-sky-400/40">
                    <button
                      type="button"
                      onClick={(e) => handleStepDate(e, -1)}
                      aria-label="Tanggal sebelumnya"
                      className="inline-flex h-full w-10 shrink-0 items-center justify-center rounded-lg text-[#9ca3af] hover:text-[#f4f6f8] hover:bg-white/5 active:scale-95 transition-all"
                    >
                      <ChevronLeftIcon className="w-5 h-5" />
                    </button>

                    <div className="@container relative flex-1 h-full flex items-center justify-center min-w-0">
                      <span
                        className={`text-sm font-medium text-center truncate ${
                          dateStr ? 'text-[#f4f6f8]' : 'text-[#8a92a0]'
                        }`}
                      >
                        {/* Format ringkas saat ruang sempit agar tanggal tidak terpotong */}
                        <span className="text-xs @[9.5rem]:text-sm @[12rem]:hidden">
                          {dateStr ? formatDayHeaderID(dateStr) : formattedLongDate}
                        </span>
                        <span className="hidden @[12rem]:inline">{formattedLongDate}</span>
                      </span>
                      <input
                        id="tx-date"
                        type="date"
                        value={dateStr}
                        onChange={(e) => {
                          hasEditedDateRef.current = true;
                          setDateStr(e.target.value);
                        }}
                        onClick={(e) => {
                          try {
                            e.currentTarget.showPicker?.();
                          } catch {
                            // Ignore unsupported showPicker
                          }
                        }}
                        className="date-input-overlay absolute inset-0 h-full w-full opacity-0 cursor-pointer text-base"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={(e) => handleStepDate(e, 1)}
                      aria-label="Tanggal berikutnya"
                      className="inline-flex h-full w-10 shrink-0 items-center justify-center rounded-lg text-[#9ca3af] hover:text-[#f4f6f8] hover:bg-white/5 active:scale-95 transition-all"
                    >
                      <ChevronRightIcon className="w-5 h-5" />
                    </button>
                  </div>
                </div>

                {/* Nominal & Sumber Dana sejajar: font besar adaptif (16px-22px) + Tunai & Bank sama tinggi (h-12) */}
                <div className="flex items-center gap-2 min-w-0">
                  <label
                    htmlFor="tx-amount"
                    aria-label="Nominal transaksi"
                    className="inline-flex h-12 w-5 items-center justify-center text-sky-300 shrink-0 cursor-pointer"
                  >
                    <BanknoteIcon className="w-5 h-5" />
                  </label>

                  <div className="min-w-0 flex-1 h-12 flex items-center rounded-xl border border-[#1e2329] bg-[#090a0b] px-2.5 max-[359px]:px-1.5 sm:px-3 focus-within:border-sky-400/60 focus-within:ring-1 focus-within:ring-sky-400/40 transition-colors">
                    <span
                      className={`${nominalSizeClass} max-[359px]:text-xs font-bold leading-none select-none shrink-0 mr-1.5 max-[359px]:mr-1 ${nominalAccentClass}`}
                    >
                      Rp
                    </span>
                    <input
                      id="tx-amount"
                      name="tx-nominal-input"
                      type="text"
                      inputMode="numeric"
                      autoComplete="off"
                      autoCorrect="off"
                      autoCapitalize="off"
                      spellCheck={false}
                      aria-autocomplete="none"
                      data-form-type="other"
                      maxLength={11}
                      placeholder="0"
                      value={amountInput}
                      onChange={(e) => {
                        const digits = e.target.value.replace(/\D/g, '').slice(0, 9);
                        setAmountInput(formatThousandInput(digits));
                        if (formError) setFormError('');
                      }}
                      className={`min-w-0 flex-1 w-full bg-transparent ${nominalSizeClass} font-bold leading-none tabular-nums placeholder:text-[#8a92a0] focus:outline-none ${nominalAccentClass}`}
                    />
                  </div>

                  <div
                    role="group"
                    aria-label="Sumber dana"
                    className="flex items-center gap-1.5 shrink-0"
                  >
                    <button
                      type="button"
                      onClick={() => setAccount('Bank')}
                      aria-label="Bank"
                      aria-pressed={account === 'Bank'}
                      title="Bank"
                      className={`inline-flex h-12 w-11 max-[359px]:w-9 items-center justify-center rounded-xl border transition-colors ${
                        account === 'Bank'
                          ? 'border-sky-400/60 bg-sky-400/15 text-sky-300'
                          : 'border-[#1e2329] bg-[#090a0b] text-[#9ca3af] hover:text-sky-300'
                      }`}
                    >
                      <AccountIcon account="Bank" className="w-5 h-5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setAccount('Tunai')}
                      aria-label="Tunai"
                      aria-pressed={account === 'Tunai'}
                      title="Tunai"
                      className={`inline-flex h-12 w-11 max-[359px]:w-9 items-center justify-center rounded-xl border transition-colors ${
                        account === 'Tunai'
                          ? 'border-emerald-400/60 bg-emerald-400/15 text-emerald-300'
                          : 'border-[#1e2329] bg-[#090a0b] text-[#9ca3af] hover:text-emerald-300'
                      }`}
                    >
                      <AccountIcon account="Tunai" className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              </section>

              {/* Kartu 2: Kategori 2-kolom + Baru */}
              <section
                aria-label="Kategori transaksi"
                className="rounded-2xl border border-[#1e2329] bg-[#111316] p-2.5 sm:p-3"
              >
                <div className="space-y-2">
                  <div className="flex items-center gap-1.5 text-[13px] font-medium text-[#d1d5db]">
                    <TagIcon className="w-4 h-4 text-sky-300 shrink-0" />
                    <span>Kategori</span>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {categories.map((cat) => {
                      const active = category.toLowerCase() === cat.name.toLowerCase();
                      const palette =
                        CATEGORY_COLOR_MAP[cat.color] ?? CATEGORY_COLOR_MAP.slate;
                      const canQuickEdit = isAdmin && !cat.isDefault;

                      return (
                        <div
                          key={cat.id}
                          className={`flex items-center h-9.5 rounded-xl border transition-colors ${
                            active
                              ? palette.pillActive
                              : 'border-[#1e2329] bg-[#090a0b] text-[#d1d5db] hover:border-[#2a313a]'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => setCategory(cat.name)}
                            className="flex-1 min-w-0 h-full flex items-center gap-2 pl-2.5 pr-1.5 text-left"
                          >
                            <CategoryIcon icon={cat.icon} color={cat.color} size="sm" />
                            <span className="text-[13px] sm:text-sm font-medium truncate">
                              {cat.name}
                            </span>
                          </button>
                          {canQuickEdit && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleOpenEditCategory(cat);
                              }}
                              aria-label={`Edit atau hapus kategori ${cat.name}`}
                              title={`Edit kategori ${cat.name}`}
                              className="inline-flex h-8 w-8 mr-0.5 shrink-0 items-center justify-center rounded-lg text-[#9ca3af] hover:text-sky-300 hover:bg-white/10 transition-colors"
                            >
                              <EditIcon className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      );
                    })}

                    {isAdmin && (
                      <button
                        type="button"
                        onClick={handleOpenCreateCategory}
                        className={`flex items-center justify-center gap-1.5 h-9.5 px-3 rounded-xl border border-dashed text-[13px] sm:text-sm font-medium transition-colors ${
                          categoryEditorMode === 'create'
                            ? 'border-sky-400/60 bg-sky-400/10 text-sky-300'
                            : 'border-[#2a313a] bg-[#090a0b] text-[#9ca3af] hover:text-sky-300 hover:border-sky-400/40'
                        }`}
                      >
                        <PlusIcon className="w-4 h-4" />
                        <span>Baru</span>
                      </button>
                    )}
                  </div>

                  {/* Inline New / Edit / Delete Custom Category Panel */}
                  {isAdmin && categoryEditorMode !== 'closed' && (
                    <div className="animate-fade-in mt-2 rounded-2xl border border-sky-400/30 bg-[#0d1014] p-3 space-y-2.5">
                      <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#1e2329]">
                        <span className="text-[13px] font-medium text-[#9ca3af]">
                          {categoryEditorMode === 'edit' ? 'Edit Kategori' : 'Pratinjau'}
                        </span>
                        <div
                          className={`inline-flex items-center gap-2 rounded-xl border px-2.5 py-1 max-w-[200px] ${
                            (CATEGORY_COLOR_MAP[catColorInput] ?? CATEGORY_COLOR_MAP.slate).pillActive
                          }`}
                        >
                          <CategoryIcon icon={catIconInput} color={catColorInput} size="sm" />
                          <span className="text-[13px] font-medium truncate">
                            {catNameInput.trim() || 'Kategori Baru'}
                          </span>
                        </div>
                      </div>

                      {!confirmDeleteCat ? (
                        <>
                          <div className="space-y-1">
                            <div className="flex items-center justify-between gap-2">
                              <label
                                htmlFor="new-cat-name"
                                className="block text-[13px] font-medium text-[#d1d5db]"
                              >
                                {categoryEditorMode === 'edit' ? 'Nama Kategori' : 'Nama Kategori Baru'}
                              </label>
                              <span className="text-xs text-[#8a92a0] tabular-nums">
                                {catNameInput.length}/15
                              </span>
                            </div>
                            <input
                              id="new-cat-name"
                              type="text"
                              maxLength={15}
                              value={catNameInput}
                              onChange={(e) => setCatNameInput(e.target.value.slice(0, 15))}
                              className="w-full h-10 rounded-xl border border-[#1e2329] bg-[#090a0b] px-3 text-base text-[#f4f6f8] focus:border-sky-400/60 focus:outline-none"
                            />
                          </div>

                        <div className="space-y-1">
                          <span className="block text-[13px] font-medium text-[#d1d5db]">
                            Pilih Ikon
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {PRESET_ICONS.map((preset) => {
                              const activePalette =
                                CATEGORY_COLOR_MAP[catColorInput] ?? CATEGORY_COLOR_MAP.slate;
                              const isSelectedIcon = catIconInput === preset.icon;
                              return (
                                <button
                                  key={preset.icon}
                                  type="button"
                                  onClick={() => setCatIconInput(preset.icon)}
                                  title={preset.label}
                                  className={`inline-flex h-9 w-9 items-center justify-center rounded-xl border transition-colors ${
                                    isSelectedIcon
                                      ? `${activePalette.border} ${activePalette.bg} ${activePalette.text}`
                                      : 'border-[#1e2329] bg-[#090a0b] text-[#9ca3af] hover:text-[#f4f6f8]'
                                  }`}
                                >
                                  <CategoryGlyph icon={preset.icon} className="w-5 h-5" />
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div className="space-y-1">
                          <span className="block text-[13px] font-medium text-[#d1d5db]">
                            Pilih Warna
                          </span>
                          <div className="flex flex-wrap gap-2">
                            {PRESET_COLORS.map((c) => (
                              <button
                                key={c}
                                type="button"
                                onClick={() => setCatColorInput(c)}
                                aria-label={`Warna ${c}`}
                                className={`h-7 w-7 rounded-full flex items-center justify-center border ${
                                  catColorInput === c
                                    ? 'border-white scale-110'
                                    : 'border-transparent opacity-70 hover:opacity-100'
                                } transition-all`}
                              >
                                <span className={`h-4 w-4 rounded-full ${COLOR_SWATCH_CLASS[c]}`} />
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-1">
                          {categoryEditorMode === 'edit' && editingCategory && !editingCategory.isDefault ? (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteCat(true)}
                              className="inline-flex h-9 items-center gap-1.5 px-3 rounded-xl border border-rose-400/40 bg-rose-500/10 text-[13px] font-medium text-rose-300 hover:bg-rose-500/20 transition-colors"
                            >
                              <TrashIcon className="w-3.5 h-3.5" />
                              <span>Hapus</span>
                            </button>
                          ) : (
                            <span />
                          )}

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setCategoryEditorMode('closed');
                                setEditingCategory(null);
                                setConfirmDeleteCat(false);
                              }}
                              className="h-9 px-3 rounded-xl border border-[#1e2329] text-[13px] font-medium text-[#9ca3af] hover:text-[#f4f6f8]"
                            >
                              Batal
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleSaveCategoryEditor()}
                              disabled={!catNameInput.trim() || isSavingCategory}
                              className="h-9 px-3.5 rounded-xl border border-sky-400/50 bg-sky-400/15 text-[13px] font-semibold text-sky-300 hover:bg-sky-400/20 disabled:opacity-40"
                            >
                              {isSavingCategory
                                ? 'Menyimpan...'
                                : categoryEditorMode === 'edit'
                                  ? 'Simpan'
                                  : 'Simpan Kategori'}
                            </button>
                          </div>
                        </div>
                      </>
                    ) : (
                      <div className="animate-fade-in rounded-xl border border-rose-400/35 bg-rose-500/10 p-3 space-y-2.5">
                        <p className="text-[13px] font-medium text-rose-200 leading-relaxed">
                          Hapus kategori &ldquo;{editingCategory?.name}&rdquo;? Seluruh transaksi dengan kategori ini akan dipindahkan otomatis ke <strong>Lainnya</strong>.
                        </p>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteCat(false)}
                            disabled={isDeletingCategory}
                            className="h-9 rounded-xl border border-[#1e2329] bg-[#111316] text-[13px] font-medium text-[#d1d5db] hover:bg-white/5"
                          >
                            Batal
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleConfirmDeleteCategory()}
                            disabled={isDeletingCategory}
                            className="h-9 rounded-xl border border-rose-400/50 bg-rose-500/20 text-[13px] font-semibold text-rose-200 hover:bg-rose-500/30 disabled:opacity-50"
                          >
                            {isDeletingCategory ? 'Menghapus...' : 'Ya, Hapus'}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
                </div>
              </section>

              {/* Kartu 3: Catatan (terpisah di bawah Kartu Kategori) */}
              <section
                aria-label="Catatan transaksi"
                className="rounded-2xl border border-[#1e2329] bg-[#111316] p-2.5 sm:p-3"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <label
                    htmlFor="tx-note"
                    aria-label="Catatan transaksi"
                    className="inline-flex h-10 w-5 items-center justify-center text-sky-300 shrink-0 cursor-pointer"
                  >
                    <NoteIcon className="w-5 h-5" />
                  </label>
                  <div className="min-w-0 flex-1">
                    <input
                      id="tx-note"
                      type="text"
                      placeholder="Catatan"
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      className="w-full h-10 rounded-xl border border-[#1e2329] bg-[#090a0b] px-3 text-base text-[#f4f6f8] placeholder:text-[#8a92a0] focus:border-sky-400/60 focus:outline-none focus:ring-1 focus:ring-sky-400/40"
                    />
                  </div>
                </div>
              </section>

              {/* Kartu 4: Kecualikan dari laporan (terpisah di bawah Kartu Catatan) */}
              <section
                aria-label="Opsi pengecualian laporan"
                className="rounded-2xl border border-[#1e2329] bg-[#111316] p-2.5 sm:p-3"
              >
                <button
                  type="button"
                  role="switch"
                  aria-checked={excludeFromReport}
                  onClick={() => setExcludeFromReport((prev) => !prev)}
                  className="w-full flex items-center justify-between gap-3 text-left"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <span className="inline-flex h-7 w-5 items-center justify-center text-sky-300 shrink-0">
                      <BanIcon className="w-4.5 h-4.5" />
                    </span>
                    <span className="text-sm font-medium text-[#d1d5db] truncate">
                      Kecualikan dari laporan
                    </span>
                  </span>
                  <span
                    aria-hidden="true"
                    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors ${
                      excludeFromReport
                        ? 'border-sky-400/60 bg-sky-400/25'
                        : 'border-[#2a313a] bg-[#090a0b]'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 rounded-full transition-transform ${
                        excludeFromReport
                          ? 'translate-x-5.5 bg-sky-300'
                          : 'translate-x-1 bg-[#6b7280]'
                      }`}
                    />
                  </span>
                </button>
              </section>

              {formError && <p className="text-[13px] text-rose-400">{formError}</p>}
            </form>
          )}
        </div>

        {/* Footer 3 Tombol Full-Width (khusus mode tambah/edit) */}
        {!isDetail && (
          <div className="shrink-0 border-t border-[#1e2329] bg-[#111316] px-3.5 py-2.5 space-y-2">
            <button
              type="submit"
              form="tx-form"
              disabled={isSubmitting}
              className="w-full inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-sky-400/55 bg-sky-400/15 text-sm font-semibold text-sky-300 hover:bg-sky-400/20 disabled:opacity-50 transition-colors"
            >
              <FloppyDiskIcon className="w-4 h-4 shrink-0" />
              <span>
                {submitTarget === 'final' ? 'Menyimpan...' : 'Simpan Transaksi'}
              </span>
            </button>

            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => void handleSaveAction(true)}
              className="w-full inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-[#64748b]/45 bg-[#334155]/35 text-sm font-semibold text-[#cbd5e1] hover:bg-[#334155]/50 hover:text-[#e2e8f0] disabled:opacity-50 transition-colors"
            >
              <FileTextIcon className="w-4 h-4 shrink-0" />
              <span>
                {submitTarget === 'draft' ? 'Menyimpan Draft...' : 'Simpan Draft'}
              </span>
            </button>

            <button
              type="button"
              disabled={isSubmitting}
              onClick={handleRequestClose}
              className="w-full inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-[#1e2329] bg-[#16191d] text-sm font-medium text-[#9ca3af] hover:text-[#d1d5db] hover:bg-white/5 disabled:opacity-50 transition-colors"
            >
              <CloseIcon className="w-4 h-4 shrink-0" />
              <span>Batal</span>
            </button>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
};
