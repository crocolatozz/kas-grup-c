# AI_RULES.md — Standar Pengembangan Kas Grup C

Dokumen ini menjadi pedoman wajib bagi setiap pembaruan kode pada repositori **Kas Grup C**.

## 1. Aturan Kerja & Sinkronisasi Versi

1. **Konfirmasi Rencana**: Sampaikan dan konfirmasi rencana perubahan sebelum memodifikasi file saat bekerja pada iterasi lanjutan.
2. **Konvensi Penamaan Versi (`1.x.x`)**:
   - **Major (`X.0.0`)**: Rilis perdana atau perubahan arsitektur/skema besar.
   - **Minor (`1.X.0`)**: Penambahan fitur baru yang kompatibel ke belakang.
   - **Bug Fix / Patch (`1.0.X`)**: Perbaikan bug, penyempurnaan UI minor, atau optimalisasi performa.
3. **Sinkronisasi Versi Serentak**: Setiap rilis versi wajib disinkronkan serentak pada file-file berikut:
   - `package.json`
   - `index.html` (`<meta name="app-version">`)
   - `src/config/version.ts` (`APP_VERSION`)
   - `public/sw.js` (`APP_VERSION` & prefix cache `kas-grup-c-v...`)
   - `public/version.json` (`version`, `latestVersion`, `minRequiredVersion`, `updateMode`)
   - `README.md`
   - `CHANGELOG.md`
4. **Build Vite**: Pertahankan `base: './'` pada `vite.config.ts` agar kompatibel dengan GitHub Pages dan sub-path hosting.

## 2. Standar UI/UX

- **Palet Warna Carbon + Electric Cyan Terukur**:
  - Latar utama Carbon `#090a0b`, permukaan `#111316`, border tipis `#1e2329`.
  - Aksen Electric Cyan (`#38bdf8`) dan soft cyan (`#7dd3fc`) digunakan seperlunya untuk border aktif, tint transparan, indikator fokus, atau ikon aktif — hindari blok solid cyan mencolok di area luas.
  - Hijau untuk **Pemasukan**, merah untuk **Pengeluaran**.
- **Tipografi & Angka**:
  - Seluruh nominal Rupiah dan jam/tanggal numerik wajib menggunakan `font-variant-numeric: tabular-nums`.
  - Format tanggal singkat tampilan UI diseragamkan ke `DD/MM/YYYY` (header grup harian: `Selasa, 01/12/2026`) tanpa menampilkan jam di UI, sedangkan modal Tambah/Detail memakai format tanggal panjang (`Selasa, 01 Desember 2026`). Zona waktu dikunci `+07:00` saat parsing dan penyimpanan timestamp lengkap di balik layar.
- **Nol Emoji & Nol Dialog Bawaan Browser**:
  - Dilarang menggunakan emoji di kode maupun UI; gunakan inline SVG kontekstual.
  - Dilarang menggunakan `alert()`, `confirm()`, atau `prompt()` bawaan browser; gunakan In-App Toast 4-varian (`success`, `info`, `warning`, `error`) atau Custom Modal.
- **iOS Safari PWA Safe-Area & Anti-Zoom**:
  - Gunakan `viewport-fit=cover`, `maximum-scale=1.0, user-scalable=no`, `touch-action: manipulation`, `overflow-x: clip`, `env(safe-area-inset-top)`, dan `env(safe-area-inset-bottom)` pada header, toast, modal, tombol aksi, dan footer.
  - Pastikan seluruh `<input>` dan `<textarea>` berukuran font minimal `16px` (`text-base`) untuk mencegah auto-zoom keyboard iOS Safari, dan gunakan latar solid gelap `#090a0b` (tanpa `backdrop-blur`) pada header/area atas layar.
  - Gunakan *single-layer static PNG splash screen* dan transisi tampilan *pure opacity fade-in*.
- **Credit Footer**:
  - Wajib menampilkan footer *low-key* dengan teks persis:
    `© 2026 — Developed by FIKRI`

## 3. Aturan Keamanan & Firestore

- **Isolasi Koleksi**: Aplikasi terhubung ke project `urea1b-project-database` menggunakan dua koleksi khusus: `kas_grup_c_transactions` dan `kas_grup_c_categories`. Dilarang menyentuh atau mengubah koleksi maupun aturan `diloc_master_parameter`.
- **Akses Publik vs Admin**:
  - Publik bersifat *read-only*.
  - Mode Admin dibuka melalui **secret tap 5 kali** pada judul `Kas Grup C` di header lalu validasi PIN `170057` terhadap `ADMIN_PIN_HASH` (`77b63095699fdda6c5090377b807e3e5e04cbc508c8bf371d91458112dc1b1da`); setelah berhasil, status *unlocked* disimpan permanen di `localStorage` perangkat dan trigger tap 5x judul dinonaktifkan.
- **Soft-Delete & Admin Hash**:
  - Seluruh operasi tulis (create, update, soft-delete, create/update/delete category, dan batch migrasi ke `Lainnya`) wajib menyertakan `ADMIN_HASH` (`d4fdc4eb5d38f2f92a899bc433a9686716ed8ce3b6fe224eafed9c693c81cbd6`) sesuai aturan keamanan Firestore.
  - Penghapusan transaksi maupun kategori kustom wajib menggunakan *soft-delete* (`isDeleted: true`) dan penghapusan kategori kustom harus memigrasikan transaksi terkait ke `Lainnya`; seluruh daftar serta perhitungan saldo (termasuk carry-over `Saldo Lalu`) wajib menyaring dokumen `isDeleted === true`.
- **Tanpa Auto-Seed**: Aplikasi dilarang menulis ke Firestore tanpa aksi eksplisit Admin; dilarang menambahkan kembali seed otomatis saat aplikasi dibuka.
- **Windowed Firestore, Status Sinkronisasi & Paginasi Kursor**:
  - Listener realtime aktif dibatasi ke rentang bulan terbaru (disertai pemantauan `snapshot.metadata.hasPendingWrites`), bulan lawas dimuat *on-demand*, dan Pencarian Lintas Riwayat dimuat bertahap dengan paginasi kursor (`limit` + `startAfter`) selaras dengan `firestore.indexes.json`.

## 4. Alur Dual-Mode Update & Toast Pasca-Update

- Service Worker (`kas-grup-c`) **tidak boleh** mengunduh atau mengaktifkan aset pembaruan secara diam-diam di *background* dan **tidak boleh** melakukan *forced blind reload* tanpa interaksi pengguna.
- Aplikasi memeriksa `public/version.json` dengan `cache: 'no-store'`:
  - **`optional`**: Menampilkan modal ringan dengan tombol **Update** dan **Nanti**.
  - **`forced`** (atau `currentVersion < minRequiredVersion`): Menampilkan modal pengunci (*blocking modal*) dengan tombol **Update Sekarang**.
- Setelah pengguna menekan tombol update, aset terbaru dimuat, cache lama `kas-grup-c-*` dibersihkan, halaman di-reload, modal otomatis tertutup, dan langsung muncul Toast sukses `Berhasil diperbarui ke v1.x.x`.
