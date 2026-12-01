const HARI_ID = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

const BULAN_PENUH_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

const BULAN_SINGKAT_ID = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;

export function formatRupiah(amount: number, showSign?: 'income' | 'expense'): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  const abs = Math.abs(safe);
  const formatted = abs.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');

  if (showSign === 'income') return `+Rp ${formatted}`;
  if (showSign === 'expense') return `-Rp ${formatted}`;
  if (safe < 0) return `-Rp ${formatted}`;
  return `Rp ${formatted}`;
}

export function formatThousandInput(raw: string): string {
  const digits = raw.replace(/\D/g, '').replace(/^0+(?=\d)/, '');
  if (!digits) return '';
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export function parseThousandInput(formatted: string): number {
  const digits = formatted.replace(/\D/g, '');
  if (!digits) return 0;
  const parsed = parseInt(digits, 10);
  return Number.isFinite(parsed) ? parsed : 0;
}

/**
 * Converts any timestamp (ms) into UTC+7 (WIB) calendar components cleanly,
 * independent of the device's local browser timezone.
 */
export function getWIBComponents(timestampMs: number) {
  const shifted = new Date(timestampMs + WIB_OFFSET_MS);
  const year = shifted.getUTCFullYear();
  const monthIndex = shifted.getUTCMonth();
  const day = shifted.getUTCDate();
  const dayOfWeek = shifted.getUTCDay();
  const hours = shifted.getUTCHours();
  const minutes = shifted.getUTCMinutes();
  const seconds = shifted.getUTCSeconds();

  const pad = (n: number) => n.toString().padStart(2, '0');
  const dateStr = `${year}-${pad(monthIndex + 1)}-${pad(day)}`;
  const timeStr = `${pad(hours)}:${pad(minutes)}`;
  const timeWithSecondsStr = `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;

  return {
    year,
    monthIndex,
    day,
    dayOfWeek,
    hours,
    minutes,
    seconds,
    dateStr,
    timeStr,
    timeWithSecondsStr,
  };
}

export function getCurrentWIBMonthYear(): { year: number; monthIndex: number } {
  const { year, monthIndex } = getWIBComponents(Date.now());
  return { year, monthIndex };
}

export function getCurrentWIBDateTimeStrings(): {
  dateStr: string;
  timeStr: string;
  timeWithSecondsStr: string;
} {
  const { dateStr, timeStr, timeWithSecondsStr } = getWIBComponents(Date.now());
  return { dateStr, timeStr, timeWithSecondsStr };
}

/**
 * Builds an ISO-8601 string locked to +07:00 and returns its exact epoch milliseconds.
 */
export function buildWIBTimestamp(dateStr: string, timeStr: string): {
  dateISO: string;
  timestampMs: number;
} {
  const safeDate = /^\d{4}-\d{2}-\d{2}$/.test(dateStr)
    ? dateStr
    : getCurrentWIBDateTimeStrings().dateStr;
  let safeTime = '12:00:00';
  if (/^\d{2}:\d{2}:\d{2}$/.test(timeStr)) {
    safeTime = timeStr;
  } else if (/^\d{2}:\d{2}$/.test(timeStr)) {
    safeTime = `${timeStr}:00`;
  }
  const dateISO = `${safeDate}T${safeTime}+07:00`;
  const parsed = Date.parse(dateISO);
  return {
    dateISO,
    timestampMs: Number.isFinite(parsed) ? parsed : Date.now(),
  };
}

/**
 * Returns the exact epoch milliseconds for the start of a given (year, monthIndex) in +07:00.
 */
export function getMonthRangeWIB(year: number, monthIndex: number): {
  startMs: number;
  endMs: number;
} {
  const pad = (n: number) => n.toString().padStart(2, '0');
  const startISO = `${year}-${pad(monthIndex + 1)}-01T00:00:00+07:00`;
  const nextYear = monthIndex === 11 ? year + 1 : year;
  const nextMonth = monthIndex === 11 ? 0 : monthIndex + 1;
  const endISO = `${nextYear}-${pad(nextMonth + 1)}-01T00:00:00+07:00`;

  return {
    startMs: Date.parse(startISO),
    endMs: Date.parse(endISO),
  };
}

export function formatMonthYearID(year: number, monthIndex: number): string {
  const monthName = BULAN_PENUH_ID[monthIndex] ?? 'Desember';
  return `${monthName} ${year}`;
}

/**
 * Formats YYYY-MM-DD as "DD/MM/YYYY" (e.g. "01/12/2026")
 */
export function formatShortDateID(dateStr: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return '';
  const [yyyy, mm, dd] = dateStr.split('-');
  return `${dd}/${mm}/${yyyy}`;
}

/**
 * Formats YYYY-MM-DD as "Selasa, 01/12/2026"
 */
export function formatDayHeaderID(dateStr: string): string {
  const { timestampMs } = buildWIBTimestamp(dateStr, '12:00');
  const { dayOfWeek } = getWIBComponents(timestampMs);
  const hari = HARI_ID[dayOfWeek] ?? '';
  const shortDate = formatShortDateID(dateStr);
  return hari ? `${hari}, ${shortDate}` : shortDate;
}

/**
 * Formats YYYY-MM-DD as "Selasa, 01 Desember 2026"
 */
export function formatLongDateWithDayID(dateStr: string): string {
  const { timestampMs } = buildWIBTimestamp(dateStr, '12:00');
  const { year, monthIndex, day, dayOfWeek } = getWIBComponents(timestampMs);
  const hari = HARI_ID[dayOfWeek] ?? '';
  const dd = day.toString().padStart(2, '0');
  const bulan = BULAN_PENUH_ID[monthIndex] ?? '';
  return hari ? `${hari}, ${dd} ${bulan} ${year}` : `${dd} ${bulan} ${year}`;
}

/**
 * Shifts a YYYY-MM-DD date string by deltaDays anchored to +07:00 noon (no UTC/DST drift).
 */
export function shiftWIBDateStr(dateStr: string, deltaDays: number): string {
  const { timestampMs } = buildWIBTimestamp(dateStr, '12:00');
  const nextMs = timestampMs + deltaDays * 24 * 60 * 60 * 1000;
  return getWIBComponents(nextMs).dateStr;
}

export { BULAN_SINGKAT_ID };
