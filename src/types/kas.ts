export type TransactionType = 'income' | 'expense';

export type AccountSource = 'Tunai' | 'Bank';

export type CategoryIconKey =
  | 'kas'
  | 'konsumsi'
  | 'rekreasi'
  | 'transportasi'
  | 'lainnya'
  | 'operasional'
  | 'perlengkapan'
  | 'kesehatan'
  | 'tagihan'
  | 'donasi';

export type CategoryColorKey =
  | 'emerald'
  | 'yellow'
  | 'violet'
  | 'blue'
  | 'slate'
  | 'cyan'
  | 'amber'
  | 'rose'
  | 'indigo'
  | 'teal';

export interface CategoryItem {
  id: string;
  name: string;
  icon: CategoryIconKey;
  color: CategoryColorKey;
  isDefault?: boolean;
  isDeleted?: boolean;
  order?: number;
  createdAt?: string;
  adminHash?: string;
}

export interface TransactionItem {
  id: string;
  type: TransactionType;
  amount: number;
  category: string;
  account: AccountSource;
  note: string;
  description?: string;
  dateISO: string; // Locked to +07:00, e.g. 2026-12-01T12:00:00+07:00
  timestampMs: number;
  isDeleted: boolean;
  deletedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  adminHash?: string;
  source?: string;
  seedVersion?: string;
  manuallyEdited?: boolean;
}

export interface MonthlySummary {
  carryOver: number;
  income: number;
  expense: number;
  endingBalance: number;
}

export interface FilteredSummary {
  count: number;
  income: number;
  expense: number;
  net: number;
}

export type DateFilterMode = 'all' | 'single' | 'range';

export interface DateFilterState {
  mode: DateFilterMode;
  singleDate: string; // YYYY-MM-DD
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
}

export type UpdateMode = 'optional' | 'forced';

export interface VersionManifest {
  version: string;
  latestVersion: string;
  minRequiredVersion: string;
  updateMode: UpdateMode;
  updateType?: string;
  releasedAt?: string;
  notes?: string;
  changes?: string[];
}

export type ToastVariant = 'success' | 'info' | 'warning' | 'error';

export interface ToastMessage {
  id: string;
  variant: ToastVariant;
  title: string;
  description?: string;
  durationMs?: number;
}
