import type { AccountSource, CategoryItem, TransactionItem, TransactionType } from '../types/kas';
import { buildWIBTimestamp } from '../utils/formatters';

export const SEED_VERSION = '1.0.1';
export const EXPECTED_SEED_COUNT = 132;
export const EXPECTED_SEED_INCOME = 81_768_801;
export const EXPECTED_SEED_EXPENSE = 62_138_801;
export const TARGET_SEED_BALANCE = 19_630_000;

export const DEFAULT_CATEGORIES: CategoryItem[] = [
  {
    id: 'cat-kas',
    name: 'Kas',
    icon: 'kas',
    color: 'emerald',
    isDefault: true,
    isDeleted: false,
    order: 1,
  },
  {
    id: 'cat-konsumsi',
    name: 'Konsumsi',
    icon: 'konsumsi',
    color: 'yellow',
    isDefault: true,
    isDeleted: false,
    order: 2,
  },
  {
    id: 'cat-rekreasi',
    name: 'Rekreasi',
    icon: 'rekreasi',
    color: 'violet',
    isDefault: true,
    isDeleted: false,
    order: 3,
  },
  {
    id: 'cat-transportasi',
    name: 'Transportasi',
    icon: 'transportasi',
    color: 'blue',
    isDefault: true,
    isDeleted: false,
    order: 4,
  },
  {
    id: 'cat-lainnya',
    name: 'Lainnya',
    icon: 'lainnya',
    color: 'slate',
    isDefault: true,
    isDeleted: false,
    order: 5,
  },
];

export interface RawSeedRow {
  id: string;
  date: string; // YYYY-MM-DD (+07:00)
  time: string; // HH:mm:ss (+07:00)
  type: TransactionType;
  account: AccountSource;
  category: string;
  amount: number;
  note: string;
  description: string;
}

/**
 * 132 baris transaksi asli (sumber: 2026-12-01.xlsx Money Manager)
 * Format: ID|Tanggal Jam|Tipe|Akun|Kategori|Nominal|Catatan|Keterangan
 * Total Pemasukan: Rp 81.768.801 | Total Pengeluaran: Rp 62.138.801 | Saldo Akhir: Rp 19.630.000
 */
const RAW_SEED_LINES: readonly string[] = [
  'mm-001|2026-12-01 08:25:35|income|Bank|Kas|400000|Reimburse 5R bulan November|',
  'mm-002|2026-12-01 08:25:13|income|Bank|Kas|1000000|Uang rekreasi Najib|',
  'mm-003|2026-11-17 09:20:34|income|Bank|Kas|12000000|Uang rekreasi dari petro|',
  'mm-004|2026-11-16 09:17:49|income|Bank|Kas|4000000|Uang rekreasi dari yayasan|',
  'mm-005|2026-11-13 17:17:42|income|Bank|Kas|300000|Uang rekreasi dari K3PG|',
  'mm-006|2026-11-13 17:16:57|expense|Tunai|Konsumsi|420000|Konsumsi 5R|',
  'mm-007|2026-10-29 20:41:36|income|Bank|Kas|1000000|Uang rekreasi bang je|',
  'mm-008|2026-10-20 12:37:36|expense|Bank|Rekreasi|9000000|DP singhasari|',
  'mm-009|2026-10-20 12:31:14|income|Bank|Kas|1201|Pembulatan|',
  'mm-010|2026-09-24 06:50:53|expense|Bank|Rekreasi|1200000|Transfer duit rekreasi topiq ke grup D|',
  'mm-011|2026-08-31 09:36:54|income|Bank|Kas|10800000|Dari doddy|',
  'mm-012|2026-07-31 19:07:57|expense|Bank|Rekreasi|10800000|Transfer ke doddy|',
  'mm-013|2026-07-24 08:40:38|expense|Tunai|Konsumsi|20000|Kekurangan 5R|',
  'mm-014|2026-06-29 19:46:34|income|Bank|Kas|400000|Duit 5R|',
  'mm-015|2026-06-25 13:01:49|expense|Tunai|Konsumsi|408000|5R|',
  'mm-016|2026-06-19 17:15:31|income|Tunai|Kas|115000|Sisa dana housekeeping|',
  'mm-017|2026-05-11 07:47:57|income|Bank|Kas|400000|Uang 5R mei|',
  'mm-018|2026-05-01 12:07:47|income|Bank|Kas|20000|Opang ganti sei sapi|',
  'mm-019|2026-05-01 11:58:19|expense|Bank|Konsumsi|195298|Sei sapi 5R|',
  'mm-020|2026-04-30 11:43:11|income|Tunai|Kas|10800000|Uang rekreasi|',
  'mm-021|2026-04-03 07:55:45|expense|Tunai|Konsumsi|10000|Kekurangan 5R|',
  'mm-022|2026-03-13 08:57:16|income|Bank|Kas|400000|Inovasi opang|',
  'mm-023|2026-03-12 15:25:01|income|Bank|Kas|405000|Bayar bukber mas guntur|',
  'mm-024|2026-03-12 15:16:39|income|Bank|Kas|627000|Bayar bukber mas miong|',
  'mm-025|2026-03-12 07:06:52|income|Bank|Kas|314000|Bayar bukber gopal|',
  'mm-026|2026-03-12 07:06:27|income|Bank|Kas|532000|Bayar bukber mas azis|',
  'mm-027|2026-03-12 07:05:50|income|Bank|Kas|1346000|Bayar bukber mas ghulam|',
  'mm-028|2026-03-12 07:05:35|income|Bank|Kas|405000|Bayar bukber opang|',
  'mm-029|2026-03-12 03:12:01|income|Bank|Kas|314000|Bayar bukber fikri|',
  'mm-030|2026-03-12 03:11:38|income|Bank|Kas|157000|Bayar bukber fahmi|',
  'mm-031|2026-03-10 19:24:52|expense|Bank|Konsumsi|5411993|Bukber vasa grup c|',
  'mm-032|2026-03-10 15:58:08|income|Bank|Kas|400000|Inovasi guntur|',
  'mm-033|2026-03-08 10:14:40|expense|Bank|Konsumsi|1000000|DP bukber vasa grup c|',
  'mm-034|2026-03-07 16:28:31|income|Bank|Kas|500000|Donasi mas azis|',
  'mm-035|2026-03-06 19:29:59|income|Bank|Kas|400000|Inovasi fikri|',
  'mm-036|2026-03-06 19:29:25|income|Bank|Kas|500000|Donasi mas ghulam|',
  'mm-037|2026-03-06 19:28:34|income|Bank|Kas|200000|Inovasi ajul|',
  'mm-038|2026-02-27 20:13:54|income|Bank|Kas|113000|Sisa 5R|',
  'mm-039|2025-07-25 09:34:12|expense|Tunai|Konsumsi|400000|Konsumsi 5R|',
  'mm-040|2025-06-30 19:13:44|income|Bank|Kas|400000|Uang 5R juni|',
  'mm-041|2025-06-27 11:10:12|expense|Bank|Konsumsi|77500|Degan konsumsi 5R|',
  'mm-042|2025-06-27 11:09:12|expense|Bank|Konsumsi|260000|Hotways konsumsi 5R|',
  'mm-043|2025-06-07 11:24:05|income|Bank|Kas|400000|Uang 5R mei|',
  'mm-044|2025-04-22 15:48:47|income|Bank|Kas|400000|5R april|',
  'mm-045|2025-04-04 06:04:54|expense|Bank|Konsumsi|294000|Konsumsi 5R rujak|',
  'mm-046|2025-03-21 13:38:50|expense|Bank|Konsumsi|946500|Bukber grup C|',
  'mm-047|2025-03-12 23:50:37|income|Tunai|Kas|250000|Dana bukber dari p rizal|',
  'mm-048|2025-03-09 15:09:57|expense|Bank|Konsumsi|500000|DP pawon cabe bukber grup C|',
  'mm-049|2025-03-09 15:08:22|income|Bank|Kas|400000|5R Ramadhan|',
  'mm-050|2025-01-29 19:45:35|income|Bank|Kas|250000|Dari pak makki|',
  'mm-051|2025-01-17 13:20:01|income|Bank|Kas|66000|Reimburse bogor|',
  'mm-052|2025-01-17 13:19:36|income|Bank|Kas|225000|Reimburse bogor|',
  'mm-053|2025-01-17 13:18:04|income|Bank|Kas|400000|Fee pembuatan materi|',
  'mm-054|2024-12-11 21:19:29|expense|Bank|Konsumsi|66000|Cafe|',
  'mm-055|2024-12-11 21:04:29|expense|Bank|Konsumsi|225000|Makan malam|',
  'mm-056|2024-10-31 12:04:41|income|Tunai|Kas|200000|Reward post test opang|',
  'mm-057|2024-10-21 09:31:46|expense|Bank|Rekreasi|660000|Cashback rekreasi fikri|',
  'mm-058|2024-10-21 08:54:38|expense|Bank|Rekreasi|425000|Cashback rekreasi mas miong|',
  'mm-059|2024-10-16 09:27:56|expense|Bank|Rekreasi|1550000|Cashback rekreasi pak adit|',
  'mm-060|2024-10-14 09:31:28|income|Bank|Kas|506000|Bayar rekreasi mas ghulam|',
  'mm-061|2024-10-14 09:30:47|income|Bank|Kas|1362000|Bayar rekreasi mas guntur|',
  'mm-062|2024-10-14 09:29:58|expense|Bank|Rekreasi|610000|Cashback rekreasi opang|',
  'mm-063|2024-10-14 09:29:35|expense|Bank|Rekreasi|1415000|Cashback rekreasi fahmy|',
  'mm-064|2024-10-14 09:29:07|expense|Bank|Rekreasi|470000|Cashback rekreasi ajul|',
  'mm-065|2024-10-13 14:39:36|expense|Bank|Rekreasi|350000|Extra bed mas ghulam|',
  'mm-066|2024-10-13 14:38:22|expense|Bank|Rekreasi|5400|Kekurangan pohon inn|',
  'mm-067|2024-10-13 14:36:17|expense|Bank|Konsumsi|1704640|Lunch mang engking|',
  'mm-068|2024-10-13 14:35:47|expense|Tunai|Konsumsi|50000|Charge breakfast rio|',
  'mm-069|2024-10-13 14:35:10|expense|Tunai|Konsumsi|150000|Charge breakfast bang je|',
  'mm-070|2024-10-13 14:34:00|expense|Tunai|Transportasi|20000|Parkir mang engking|',
  'mm-071|2024-10-13 13:06:40|income|Tunai|Kas|100000|Deposit check in return|',
  'mm-072|2024-10-12 22:39:02|expense|Bank|Rekreasi|3262000|Tiket JTP2|',
  'mm-073|2024-10-12 22:22:10|expense|Tunai|Konsumsi|174000|Tambahan dinner pondok desa|',
  'mm-074|2024-10-12 22:19:57|expense|Tunai|Transportasi|500000|Sangu sopir|',
  'mm-075|2024-10-12 21:07:06|expense|Tunai|Rekreasi|20000|Parkir pondok desa|',
  'mm-076|2024-10-12 19:12:24|expense|Tunai|Rekreasi|15000|Parkir pohon inn|',
  'mm-077|2024-10-12 15:22:43|expense|Tunai|Rekreasi|100000|Deposit check in|',
  'mm-078|2024-10-12 13:11:06|expense|Bank|Transportasi|200000|E-Toll|',
  'mm-079|2024-10-12 08:44:42|expense|Tunai|Konsumsi|146000|Rokok + air mineral|',
  'mm-080|2024-10-11 21:59:50|expense|Bank|Rekreasi|3357000|Pelunasan hotel pohon inn|',
  'mm-081|2024-10-11 21:38:32|expense|Bank|Rekreasi|500000|Door prize|',
  'mm-082|2024-10-11 21:37:07|expense|Bank|Konsumsi|2742300|Dinner pondok desa|',
  'mm-083|2024-10-11 19:06:11|expense|Bank|Rekreasi|84000|Bayar banner|',
  'mm-084|2024-10-11 18:03:20|income|Bank|Kas|1000000|Dana rekreasi rio|',
  'mm-085|2024-10-11 15:05:35|income|Bank|Kas|8500000|Dana rekreasi dari keuangan|',
  'mm-086|2024-10-11 09:35:21|income|Bank|Kas|4000000|Dana rekreasi dari Yayasan|',
  'mm-087|2024-10-10 09:34:45|expense|Bank|Rekreasi|700000|DP mang engking|',
  'mm-088|2024-10-08 13:02:59|income|Tunai|Kas|250000|Dana rekreasi dari K3PG|',
  'mm-089|2024-10-07 22:23:23|expense|Bank|Rekreasi|1302600|Roti rekreasi|',
  'mm-090|2024-09-11 14:25:10|expense|Bank|Rekreasi|4203000|DP 50% kamar pohon inn|',
  'mm-091|2024-07-05 08:03:09|expense|Tunai|Konsumsi|315000|Rawon pak di|',
  'mm-092|2024-07-05 08:02:37|income|Tunai|Kas|250000|Uang start up|',
  'mm-093|2024-04-10 23:10:39|income|Tunai|Kas|300000|Uang start up|',
  'mm-094|2024-04-08 15:32:58|income|Tunai|Kas|8000000|Uang rekreasi grup C|',
  'mm-095|2024-04-03 02:10:05|expense|Tunai|Konsumsi|180000|Krawu shutdown|',
  'mm-096|2024-03-28 11:33:52|income|Bank|Kas|250000|Uang shutdown + prill|',
  'mm-097|2024-03-25 20:48:46|expense|Tunai|Konsumsi|1343000|Bukber grup C|',
  'mm-098|2024-03-17 07:58:01|expense|Bank|Lainnya|1000000|WD SS 380 & LIMOVA|',
  'mm-099|2024-03-17 07:57:04|income|Bank|Kas|500000|5R Ramadhan|',
  'mm-100|2024-03-13 23:46:44|income|Bank|Kas|375000|Lelang sepeda pak leo|',
  'mm-101|2024-02-29 20:51:18|income|Tunai|Kas|100000|SS punk|',
  'mm-102|2024-02-29 20:51:04|income|Tunai|Kas|100000|SS rio|',
  'mm-103|2024-02-29 20:50:29|income|Tunai|Kas|350000|SS 380 harapan 1|',
  'mm-104|2024-02-29 20:50:05|income|Tunai|Kas|500000|SS 380|',
  'mm-105|2024-02-29 20:49:09|income|Tunai|Kas|500000|SS limova|',
  'mm-106|2024-02-15 00:23:12|income|Tunai|Kas|40000|Sisa 5R|',
  'mm-107|2023-12-15 10:55:50|income|Tunai|Kas|20000|Sisa 5R|',
  'mm-108|2023-11-17 11:15:45|income|Tunai|Kas|22000|Sisa 5R|',
  'mm-109|2023-11-05 23:53:38|income|Bank|Kas|40000|Sisa uang start up|',
  'mm-110|2023-10-28 07:26:18|expense|Tunai|Lainnya|20000|Tilik ajul|',
  'mm-111|2023-10-20 14:07:58|income|Tunai|Kas|50000|Sisa 5R|',
  'mm-112|2023-10-10 19:34:37|income|Tunai|Kas|10000|Tambak bayar bubur|',
  'mm-113|2023-09-22 12:20:44|income|Tunai|Kas|24000|Sisa 5R|',
  'mm-114|2023-07-29 19:52:57|income|Tunai|Kas|50000|Sisa 5R|',
  'mm-115|2023-06-30 13:18:50|income|Tunai|Kas|82000|Sisa 5R bulan juni|',
  'mm-116|2023-05-05 12:10:41|expense|Tunai|Konsumsi|8000|Kurang e 5R|Krawu',
  'mm-117|2023-04-12 13:34:01|income|Bank|Kas|100000|Sisa urunan opang|Lunas',
  'mm-118|2023-04-12 12:07:11|income|Bank|Kas|350000|Urunan ajul|',
  'mm-119|2023-04-12 12:05:30|income|Bank|Kas|300000|Urunan gopal|',
  'mm-120|2023-04-12 11:35:40|income|Tunai|Kas|200000|Urunan opang|Kurang 100rb',
  'mm-121|2023-04-12 11:34:47|income|Bank|Kas|300000|Urunan fikri|',
  'mm-122|2023-04-12 11:34:13|income|Bank|Kas|400000|5R|',
  'mm-123|2023-04-12 11:33:40|income|Bank|Kas|300000|Urunan mas miong|',
  'mm-124|2023-04-12 11:33:23|income|Bank|Kas|300000|Urunan mas ghulam|',
  'mm-125|2023-04-12 11:30:38|income|Bank|Kas|300000|Urunan fahmi|',
  'mm-126|2023-04-11 21:38:19|expense|Tunai|Transportasi|10000|Parkir duren|Dibayar mas ghulam',
  'mm-127|2023-04-11 21:36:49|expense|Bank|Konsumsi|561500|Duren|',
  'mm-128|2023-04-11 21:32:51|expense|Bank|Transportasi|100000|Emoney ajul|',
  'mm-129|2023-04-11 21:32:39|expense|Tunai|Transportasi|100000|Bensin ajul|',
  'mm-130|2023-04-11 21:32:04|expense|Tunai|Transportasi|50000|Valet layar|Duit ajul',
  'mm-131|2023-04-11 21:31:18|expense|Bank|Konsumsi|2501070|Layar seafood|',
  'mm-132|2023-04-11 21:29:58|income|Bank|Kas|1097600|Uang kas|',
];

export const RAW_SEED_ROWS: RawSeedRow[] = RAW_SEED_LINES.map((line) => {
  const [id, dateTime, type, account, category, amountStr, note, description] =
    line.split('|');
  const [date, time] = dateTime.split(' ');
  return {
    id,
    date,
    time,
    type: type === 'income' ? 'income' : 'expense',
    account: account === 'Bank' ? 'Bank' : 'Tunai',
    category,
    amount: Number(amountStr),
    note: note ?? '',
    description: description ?? '',
  };
});

export function buildSeedTransactions(adminHash: string): TransactionItem[] {
  return RAW_SEED_ROWS.map((row) => {
    const { dateISO, timestampMs } = buildWIBTimestamp(row.date, row.time);
    return {
      id: row.id,
      type: row.type,
      amount: row.amount,
      category: row.category,
      account: row.account,
      note: row.note,
      description: row.description,
      dateISO,
      timestampMs,
      isDeleted: false,
      deletedAt: null,
      createdAt: dateISO,
      updatedAt: dateISO,
      adminHash,
      source: '2026-12-01.xlsx',
      seedVersion: SEED_VERSION,
    };
  });
}

export interface SeedVerificationResult {
  ok: boolean;
  count: number;
  totalIncome: number;
  totalExpense: number;
  netBalance: number;
  targetBalance: number;
  errors: string[];
}

export function verifySeedIntegrity(): SeedVerificationResult {
  const errors: string[] = [];

  if (RAW_SEED_ROWS.length !== EXPECTED_SEED_COUNT) {
    errors.push(
      `Jumlah baris harus ${EXPECTED_SEED_COUNT}, ditemukan ${RAW_SEED_ROWS.length}.`
    );
  }

  let totalIncome = 0;
  let totalExpense = 0;
  const seenIds = new Set<string>();

  RAW_SEED_ROWS.forEach((row, index) => {
    const expectedId = `mm-${String(index + 1).padStart(3, '0')}`;
    if (row.id !== expectedId) {
      errors.push(
        `ID tidak berurutan pada indeks ${index}: diharapkan ${expectedId}, ditemukan ${row.id}.`
      );
    }
    if (seenIds.has(row.id)) {
      errors.push(`ID duplikat: ${row.id}`);
    }
    seenIds.add(row.id);

    if (!Number.isFinite(row.amount) || row.amount <= 0) {
      errors.push(`Nominal tidak valid pada ${row.id}: ${row.amount}`);
    }

    if (row.type === 'income') {
      totalIncome += row.amount;
    } else {
      totalExpense += row.amount;
    }
  });

  if (totalIncome !== EXPECTED_SEED_INCOME) {
    errors.push(
      `Total pemasukan (${totalIncome}) tidak sesuai target (${EXPECTED_SEED_INCOME}).`
    );
  }

  if (totalExpense !== EXPECTED_SEED_EXPENSE) {
    errors.push(
      `Total pengeluaran (${totalExpense}) tidak sesuai target (${EXPECTED_SEED_EXPENSE}).`
    );
  }

  const netBalance = totalIncome - totalExpense;
  if (netBalance !== TARGET_SEED_BALANCE) {
    errors.push(
      `Saldo akhir seed (${netBalance}) tidak sama dengan target (${TARGET_SEED_BALANCE}). Selisih: ${TARGET_SEED_BALANCE - netBalance}.`
    );
  }

  return {
    ok: errors.length === 0,
    count: RAW_SEED_ROWS.length,
    totalIncome,
    totalExpense,
    netBalance,
    targetBalance: TARGET_SEED_BALANCE,
    errors,
  };
}
