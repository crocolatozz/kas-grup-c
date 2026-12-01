# Kas Grup C (`v1.1.0`)

Aplikasi web **Progressive Web App (PWA)** pencatatan kas dan transaksi keuangan **Kas Grup C** bernuansa *native app* untuk iOS Safari dan desktop, menggunakan tema gelap **Carbon** (`#090a0b`) dengan aksen **Electric Cyan** (`#38bdf8`) yang terukur serta tipografi angka sejajar (`tabular-nums`).

## Fitur Utama

- **Real-time Firebase Firestore (`urea1b-project-database`)**:
  - Akses publik *read-only* tanpa login untuk seluruh anggota grup.
  - Mode Admin dibuka melalui **secret tap 5 kali** pada judul `Kas Grup C` di header dan verifikasi PIN (`SHA-256 adminHash`).
  - Operasi tulis aman (*create*, *update*, *soft-delete* `isDeleted: true`) dan penambahan kategori baru.
- **Auto-Seed & Upsert Idempoten 132 Transaksi Asli**:
  - Dokumen deterministik `mm-001` s/d `mm-132` (sumber `2026-12-01.xlsx` Money Manager) pada `kas_grup_c_transactions` dengan total pemasukan `Rp 81.768.801`, pengeluaran `Rp 62.138.801`, dan saldo akhir terverifikasi **`Rp 19.630.000`**.
  - 5 kategori bawaan dengan palet warna & ikon SVG khusus (`Kas` Hijau, `Konsumsi` Kuning, `Rekreasi` Ungu, `Transportasi` Biru, `Lainnya` Slate) pada `kas_grup_c_categories`.
  - Mengecek keberadaan dan status dokumen (`isDeleted`) sebelum menulis agar tidak duplikat dan tidak mengembalikan data yang sudah dihapus.
- **Navigasi Bulan, Month Picker & Floating Chevron**:
  - Label bulan/tahun rata tengah membuka **Month Picker** untuk memilih bulan dan tahun secara langsung.
  - **Floating chevron kontekstual** (*fast-forward* / *fast-backward*) muncul otomatis di bawah panah `<` atau `>` untuk melompat ke bulan berjalan.
  - `Saldo Lalu` dihitung kumulatif dari seluruh transaksi aktif sebelum awal bulan aktif; kartu ringkasan menampilkan **Saldo Akhir** dan 3 kolom sejajar (`Saldo Lalu` | `Masuk` | `Keluar`).
- **Modal Pencarian Lintas Riwayat & Modal Filter Khusus**:
  - Pencarian terfokus di modal khusus dengan *backdrop blur* yang menelusuri seluruh riwayat transaksi.
  - Modal filter terpisah mendukung **Tipe**, **Kategori** (pil berwarna sesuai kategori), dan **Filter Tanggal** (tanggal tertentu atau rentang tanggal).
- **PWA iOS Safari, Dual-Mode Update & Changelog Accordion**:
  - Seluruh modal diposisikan di tengah layar dengan *safe-area* presisi (`viewport-fit=cover`, `env(safe-area-inset-*)`), `overflow-x: clip`, *static PNG splash screen*, dan manifest/cache terisolasi (`kas-grup-c`).
  - Pengecekan pembaruan otomatis saat *cold start* / *refresh* tanpa auto-download diam-diam di *background*, catatan update *scrollable bullet list*, Toast pasca-update, dan **Riwayat Pembaruan** berformat *accordion*.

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
- Fungsi `ensureSeededData()` otomatis memeriksa ID `mm-001`..`mm-132` secara idempoten, dan Mode Admin menyediakan tombol **Sinkronkan Seed** dengan konfirmasi kustom.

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
2. Jalankan `npm run build` lalu publikasikan isi folder `dist/` ke branch `gh-pages` atau melalui GitHub Actions (`actions/upload-pages-artifact` + `actions/deploy-pages`).

---

© 2026 — Developed by FIKRI
