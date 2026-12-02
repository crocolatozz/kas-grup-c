# Kas Grup C (`v1.3.0`)

Aplikasi web **Progressive Web App (PWA)** pencatatan kas dan transaksi keuangan **Kas Grup C** bernuansa *native app* untuk iOS Safari dan desktop, menggunakan tema gelap **Carbon** (`#090a0b`) dengan aksen **Electric Cyan** (`#38bdf8`) yang terukur serta tipografi angka sejajar (`tabular-nums`).

## Fitur Utama

- **Real-time Firebase Firestore (`urea1b-project-database`)**:
  - Akses publik *read-only* tanpa login untuk seluruh anggota grup.
  - Mode Admin dibuka melalui **secret tap 5 kali** pada judul `Kas Grup C` di header dan **Custom Numeric Keypad 6 digit** di layar (tanpa memunculkan *soft keyboard*, dengan *peek* angka singkat dan *masking* ikon SVG) untuk verifikasi PIN (`SHA-256 adminHash`). Setelah berhasil, status *unlocked* disimpan **permanen** di `localStorage` perangkat (ala Developer Mode Android) dan pemicu tap 5x judul dinonaktifkan secara permanen.
  - Operasi tulis aman (*create*, *update*, *soft-delete* `isDeleted: true`), penambahan kategori baru, **edit cepat kategori kustom** (nama, ikon, warna + sinkronisasi batch transaksi), serta **hapus kategori kustom** dengan migrasi otomatis seluruh transaksi terkait ke `Lainnya`.
  - **Windowed Firestore Subscription, Cursor Search & Status Sinkronisasi**: Listener realtime aktif hanya berlangganan rentang 3 bulan terbaru (dilengkapi indikator non-intrusif `hasPendingWrites` saat menunggu konfirmasi server) disertai agregasi `Saldo Lalu` di sisi server (`getAggregateFromServer`), pemuatan bulan lawas *on-demand*, serta paginasi kursor (`limit` + `startAfter`) pada Pencarian Lintas Riwayat.
- **Auto-Seed & Upsert Idempoten 132 Transaksi Asli**:
  - Dokumen deterministik `mm-001` s/d `mm-132` (sumber `2026-12-01.xlsx` Money Manager) pada `kas_grup_c_transactions` dengan total pemasukan `Rp 81.768.801`, pengeluaran `Rp 62.138.801`, dan saldo akhir terverifikasi **`Rp 19.630.000`**.
  - 5 kategori bawaan dengan palet warna & ikon SVG khusus (`Kas` Hijau, `Konsumsi` Kuning, `Rekreasi` Ungu, `Transportasi` Biru, `Lainnya` Slate) pada `kas_grup_c_categories`.
  - Mengecek keberadaan dan status dokumen (`isDeleted`) sebelum menulis agar tidak duplikat dan tidak mengembalikan data yang sudah dihapus.
- **Navigasi Bulan, Month Picker & Standar Tanggal `DD/MM/YYYY`**:
  - Label bulan/tahun rata tengah berukuran tegas membuka **Month Picker** dengan penanda outline biru untuk memilih bulan dan tahun secara langsung.
  - Format tanggal singkat diseragamkan ke `DD/MM/YYYY` tanpa tampilan jam di UI (timestamp lengkap tetap tersimpan di balik layar untuk akurasi urutan), dan field tanggal di form transaksi memakai format tanggal panjang dengan stepper `<` / `>`.
  - `Saldo Lalu` dihitung kumulatif dari seluruh transaksi aktif sebelum awal bulan aktif; kartu ringkasan menampilkan **Saldo Akhir** dengan efek *Odometer rolling number* (`390ms ease-out` + *cold-start readiness gate* + jeda pasca-tutup modal) dan 3 kolom sejajar (`Saldo Lalu` | `Masuk` | `Keluar`), serta mendukung gestur **tarik untuk memperbarui (*Pull-to-Refresh*)** di halaman utama.
- **Halaman Penuh Pencarian Lintas Riwayat & Filter**:
  - Pencarian tampil sebagai **halaman penuh (*full page view*)** berlatar solid gelap yang menelusuri seluruh riwayat transaksi serta bebas dari dobel tombol `x`.
  - Filter tampil sebagai **halaman penuh (*full page view*)** dengan ikon SVG pada setiap label dan pil (`Tipe Transaksi`, `Kategori`, `Filter Tanggal` termasuk pemilih bulan mandiri pada tab `Per Bulan`), tombol **Reset** merah, serta kartu hasil filter 2 baris + 3 kolom metrik (`Masuk`, `Keluar`, `Selisih`).
- **Ikon Kantong Uang Rp SVG, Splash Screen iOS, Anti-Zoom & GitHub Pages**:
  - Aset PWA (`favicon`, `apple-touch-icon`, `192x192`, `512x512`, `maskable`, dan *splash screen* statis portret `#090a0b` di `public/splash/`) menggunakan ikon kantong uang berlabel `Rp` bertema Electric Cyan di atas latar gelap Carbon, lengkap dengan konfirmasi pembaruan (`Perbarui Sekarang` / `Nanti`).
  - Anti-pinch/double-tap zoom, ukuran font input minimal `16px` (`text-base`) agar bebas auto-zoom keyboard iOS, serta deploy otomatis ke GitHub Pages (`kas-grup-c`) via `.github/workflows/deploy.yml` (Node.js 24 LTS) dengan `base: './'`.

## Struktur Koleksi Firestore

Project Firebase: `urea1b-project-database` (terisolasi dari koleksi `diloc_master_parameter`).

1. **`kas_grup_c_transactions`**
   - `id`: string (`mm-001`..`mm-132` atau `tx-...`)
   - `type`: `'income' | 'expense'`
   - `amount`: number (Rupiah bulat)
   - `category`: string
   - `account`: `'Tunai' | 'Bank'`
   - `note`: string
   - `description`: string (keterangan opsional)
   - `dateISO`: string (dikunci ke zona `+07:00`, contoh `2026-12-01T12:00:00+07:00`)
   - `timestampMs`: number
   - `isDeleted`: boolean (`true` untuk *soft-delete*)
   - `deletedAt`: string | null
   - `createdAt`, `updatedAt`: string ISO
   - `adminHash`: string SHA-256

2. **`kas_grup_c_categories`**
   - `id`: string (`cat-kas`, `cat-konsumsi`, dst.)
   - `name`: string
   - `icon`: string key SVG
   - `color`: string key palet
   - `isDefault`: boolean
   - `isDeleted`: boolean
   - `order`: number
   - `adminHash`: string SHA-256

## Setup Firestore & Rules

Tambahkan aturan berikut pada Firestore Rules project `urea1b-project-database` **tanpa menyentuh atau mengubah aturan koleksi `diloc_master_parameter`**:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function isValidKasAdmin() {
      return request.resource.data.adminHash == 'd4fdc4eb5d38f2f92a899bc433a9686716ed8ce3b6fe224eafed9c693c81cbd6';
    }

    match /kas_grup_c_transactions/{docId} {
      allow read: if true;
      allow create, update: if isValidKasAdmin();
      allow delete: if false;
    }

    match /kas_grup_c_categories/{docId} {
      allow read: if true;
      allow create, update: if isValidKasAdmin();
      allow delete: if false;
    }
  }
}
```

### Konfigurasi Kredensial Web Firebase

Isi variabel lingkungan pada `.env` (atau sesuaikan langsung di `src/config/firebase.ts`) sesuai konfigurasi Web App pada project `urea1b-project-database`:

```bash
VITE_FIREBASE_API_KEY="..."
VITE_FIREBASE_AUTH_DOMAIN="urea1b-project-database.firebaseapp.com"
VITE_FIREBASE_PROJECT_ID="urea1b-project-database"
VITE_FIREBASE_STORAGE_BUCKET="urea1b-project-database.firebasestorage.app"
VITE_FIREBASE_MESSAGING_SENDER_ID="..."
VITE_FIREBASE_APP_ID="..."
```

### Verifikasi & Auto-Seed 132 Data

- Helper `verifySeedIntegrity()` pada `src/data/seedData.ts` memvalidasi jumlah tepat **132 baris** (`mm-001`..`mm-132`), pemasukan `Rp 81.768.801`, pengeluaran `Rp 62.138.801`, dan saldo akhir bersih **`Rp 19.630.000`**.
- Fungsi `ensureSeededData()` otomatis memeriksa ID `mm-001`..`mm-132` secara idempoten saat aplikasi dijalankan.

## Pengembangan Lokal & Deploy GitHub Pages

```bash
# Install dependensi
npm install

# Jalankan mode pengembangan (port 3000)
npm run dev

# Build produksi (output di folder dist/, base: './')
npm run build
```

Untuk deploy ke **GitHub Pages**:
1. Pastikan `base: './'` tetap aktif di `vite.config.ts`.
2. Workflow `.github/workflows/deploy.yml` otomatis menjalankan `npm run build` dan men-deploy isi `dist/` ke GitHub Pages (`https://crocolatozz.github.io/kas-grup-c/`) setiap kali push ke branch `main`.

---

© 2026 — Developed by FIKRI
