export const APP_NAME = 'Kas Grup C';
export const APP_VERSION = '1.2.0';
export const APP_UPDATE_TYPE = 'Minor';

export interface ChangelogRelease {
  version: string;
  type: 'Major' | 'Minor' | 'Bug Fix';
  date: string;
  items: string[];
}

export const CHANGELOG_RELEASES: ChangelogRelease[] = [
  {
    version: '1.2.0',
    type: 'Minor',
    date: '01 Des 2026',
    items: [
      'Rekonstruksi ikon kantong uang "Rp" ke vektor SVG Electric Cyan pada favicon, apple-touch-icon, manifest PWA (192/512/maskable), dan splash screen.',
      'Perbesar ukuran font bulan & tahun di kartu switcher dan ubah tombol kembali ke bulan berjalan menjadi pil bulat mengambang (position: absolute) berisi ikon saja.',
      'Transformasi Pencarian Lintas Riwayat dan Filter Transaksi menjadi halaman penuh (Full Page View) dengan navigasi kembali yang jelas, ikon SVG di seluruh label/pil filter, tombol Reset merah, serta perataan vertikal ikon chevron input tanggal.',
      'Desain ulang modal PIN Admin dengan custom numeric keypad di layar (tanpa soft keyboard HP), peek angka singkat, dan masking ikon SVG.',
      'Penyederhanaan footer dengan pil abu-abu versi saja, penghapusan simbol titik pada header accordion changelog, serta workflow GitHub Actions deploy ke GitHub Pages.',
    ],
  },
  {
    version: '1.1.0',
    type: 'Minor',
    date: '01 Des 2026',
    items: [
      'Month Picker langsung saat mengetuk label bulan & tahun di tengah switcher.',
      'Floating chevron kontekstual (fast-forward / fast-backward) di bawah panah navigasi untuk melompat ke bulan berjalan.',
      'Modal pencarian khusus lintas seluruh riwayat transaksi dengan backdrop blur dan satu tombol clear yang bersih.',
      'Modal filter khusus dengan filter tanggal (tanggal tertentu atau rentang tanggal) serta warna pil sesuai kategori.',
      'Pembaruan pewarnaan kategori (Kas: Hijau, Konsumsi: Kuning, Rekreasi: Ungu, Transportasi: Biru) dan ikon baru (sendok & garpu, hotel, mobil/taksi).',
      'Seluruh modal diposisikan di tengah layar dengan safe-area iOS terjaga, daftar update scrollable berformat bullet, dan Changelog Accordion.',
    ],
  },
  {
    version: '1.0.1',
    type: 'Bug Fix',
    date: '01 Des 2026',
    items: [
      'Pemasangan kredensial Web App Firebase produksi (urea1b-project-database).',
      'Sinkronisasi dan verifikasi 132 transaksi asli (mm-001 s/d mm-132) dengan saldo akhir Rp 19.630.000.',
      'Dukungan kolom Keterangan (description) serta presisi detik (+07:00) dan tombol Admin Sinkronkan Seed.',
    ],
  },
  {
    version: '1.0.0',
    type: 'Major',
    date: '01 Des 2026',
    items: [
      'Rilis perdana PWA Kas Grup C bertema Carbon (#090a0b) dan Electric Cyan (#38bdf8) terukur.',
      'Integrasi Firestore real-time dengan mode publik read-only dan mode Admin via secret tap 5x + SHA-256 PIN.',
      'Carry-over kumulatif Saldo Lalu, daftar harian format Indonesia, Dual-Mode Update, dan Toast 4-varian.',
    ],
  },
];

/**
 * Compares two semantic version strings (e.g. "1.0.0" vs "1.1.0").
 * Returns -1 if a < b, 0 if equal, 1 if a > b.
 */
export function compareSemver(a: string, b: string): number {
  const cleanA = a.replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
  const cleanB = b.replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
  const len = Math.max(cleanA.length, cleanB.length, 3);

  for (let i = 0; i < len; i += 1) {
    const numA = cleanA[i] ?? 0;
    const numB = cleanB[i] ?? 0;
    if (numA < numB) return -1;
    if (numA > numB) return 1;
  }
  return 0;
}
