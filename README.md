# Kas Grup C (`v1.6.4`)

Aplikasi web **Progressive Web App (PWA)** pencatatan kas dan transaksi keuangan **Kas Grup C** bernuansa *native app* untuk iOS Safari dan desktop, menggunakan tema gelap **Carbon** (`#090a0b`) dengan aksen **Electric Cyan** (`#38bdf8`) yang terukur serta tipografi angka sejajar (`tabular-nums`).

## Fitur Utama

- **Real-time Firebase Firestore (`urea1b-project-database`)**:
  - Akses publik *read-only* tanpa login untuk seluruh anggota grup.
  - Mode Admin dibuka melalui **secret tap 5 kali** pada judul `Kas Grup C` lalu **PIN 8 digit** di keypad layar. PIN adalah password akun Admin di Firebase Authentication, diverifikasi server, dan tidak pernah disimpan di kode. Sesi login tersimpan permanen di perangkat.
  - Operasi tulis aman (*create*, *update*, *soft-delete* `isDeleted: true`), penambahan kategori baru, **edit cepat kategori kustom** (nama, ikon, warna + sinkronisasi batch transaksi), serta **hapus kategori kustom** dengan migrasi otomatis seluruh transaksi terkait ke `Lainnya`.
  - **Windowed Firestore Subscription, Cursor Search & Status Sinkronisasi**: Listener realtime aktif hanya berlangganan rentang 3 bulan terbaru (dilengkapi indikator non-intrusif `hasPendingWrites` saat menunggu konfirmasi server) disertai agregasi `Saldo Lalu` di sisi server (`getAggregateFromServer`), pemuatan bulan lawas *on-demand*, serta paginasi kursor (`limit` + `startAfter`) pada Pencarian Lintas Riwayat.
- **Kategori Bawaan**:
  - 5 kategori bawaan dengan palet warna & ikon SVG khusus (`Kas` Hijau, `Konsumsi` Kuning, `Rekreasi` Ungu, `Transportasi` Biru, `Lainnya` Slate) pada `kas_grup_c_categories`.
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

2. **`kas_grup_c_categories`**
   - `id`: string (`cat-kas`, `cat-konsumsi`, dst.)
   - `name`: string
   - `icon`: string key SVG
   - `color`: string key palet
   - `isDefault`: boolean
   - `isDeleted`: boolean
   - `order`: number

## Setup Akun Admin & Firestore Rules

1. Firebase Console > **Authentication** > **Sign-in method**: aktifkan **Email/Password**.
2. **Authentication** > **Users** > **Add user**: email `admin-kas-grup-c@example.com`, password = PIN baru **tepat 8 digit angka**. Jangan memakai ulang PIN lama dan jangan menulis PIN di repo.
3. Salin **User UID** akun tersebut ke `UID_ADMIN` pada rules berikut.
4. **Firestore Database** > **Rules**: ganti hanya fungsi `isValidKasAdmin` dan dua blok `kas_grup_c_*`, **tanpa mengubah aturan `diloc_master_parameter`**. Pastikan tidak ada aturan lain yang membuka seluruh koleksi (mis. `match /{document=**}` dengan `allow write`), karena rules bersifat saling menambah izin.

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function isValidKasAdmin() {
      return request.auth != null && request.auth.uid == 'UID_ADMIN';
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

Untuk mengganti PIN atau mencabut akses perangkat yang hilang, hapus akun lama, buat akun baru dengan email yang sama, lalu perbarui UID di rules.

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
