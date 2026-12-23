# Changelog — Kas Grup C

Semua perubahan penting pada proyek ini dicatat dalam berkas ini menggunakan format **Major / Minor / Patch / Bug Fix** (`1.x.x`).

## [1.6.4] — 23/12/2026 (`Patch`)

### Diperbarui
- Tombol sumber dana Bank dan Tunai kembali berada di samping kolom nominal pada form transaksi.
- Huruf nominal mengecil otomatis di layar kecil agar nominal hingga 9 digit tampil utuh.
- Tanda `Dikecualikan` kini juga muncul pada transaksi draft di daftar, pencarian, dan detail.
- Ringkasan Saldo Lalu, Masuk, dan Keluar kini tampil 3 kolom juga di layar selebar 384px.

## [1.6.3] — 22/12/2026 (`Patch`)

### Diperbarui
- Pilihan sumber dana di form transaksi kini menampilkan teks Bank dan Tunai pada baris sendiri, sehingga kolom nominal lebih lega.
- Tombol panah tanggal dan tombol tutup diperbesar agar mudah disentuh, serta tanggal tidak lagi terpotong di layar kecil.
- Tombol Esc di keyboard kini menutup konfirmasi, panel kategori, lalu form transaksi secara berurutan.

## [1.6.2] — 22/12/2026 (`Patch`)

### Diperbaiki
- Kategori baru dengan nama mirip (misalnya A&B dan A-B) tidak lagi saling menimpa.
- Teks abu-abu sekunder dibuat lebih terang agar mudah dibaca, dan kerangka loading tidak lagi keluar dari kartu.
- Penghapusan paket yang tidak dipakai serta pembaruan paket yang memiliki celah keamanan.

## [1.6.1] — 22/12/2026 (`Patch`)

### Diperbaiki
- Nominal Saldo Lalu, Masuk, Keluar, dan Selisih tidak lagi terpotong: ringkasan otomatis menjadi baris saat layar sempit atau nominal panjang.
- Simpan, edit, dan hapus transaksi saat offline tidak lagi macet; perubahan masuk antrean perangkat dan terkirim otomatis saat tersambung, dengan pemberitahuan bila ditolak server.
- Edit dan hapus kategori kini mewajibkan koneksi internet agar perubahan transaksi terkait tidak berjalan sebagian.

## [1.6.0] — 22/12/2026 (`Minor`)

### Keamanan
- Mode Admin kini memakai akun Firebase Authentication: alur tetap ketuk judul 5x lalu PIN, tetapi PIN diverifikasi server dan tidak lagi tersimpan di kode aplikasi.
- PIN Admin menjadi 8 digit dan sesi tersimpan permanen di perangkat; Admin perlu login ulang satu kali.
- Izin tulis database dibatasi ke akun Admin melalui Firestore Rules; anggota lain tetap dapat melihat tanpa login.

## [1.5.1] — 22/12/2026 (`Patch`)

### Diperbaiki
- **Hapus Auto-Seed**: Penghapusan auto-seed data awal dari aplikasi agar pengunjung dengan koneksi terputus tidak lagi menimpa hasil edit admin atau memunculkan kembali transaksi yang sudah dihapus.
- **Saldo Saat Offline**: Saldo tetap berstatus memuat (bukan Rp 0) saat server belum terjangkau, lalu dimuat otomatis setelah tersambung; perangkat yang pernah tersambung memakai Saldo Lalu terakhir dari server.

## [1.5.0] — 12/12/2026 (`Minor`)

### Ditambahkan & Diperbarui
- **Kartu Transaksi Collapsible Ala Blinder Jendela**: Menambahkan mekanisme buka-tutup pada seluruh kartu grup transaksi (`Draft` maupun grup tanggal normal) dengan transisi CSS `grid-template-rows` (`0fr <-> 1fr`, `360ms cubic-bezier(0.22, 1, 0.36, 1)`) yang kalem dan aman terhadap ketukan cepat maupun layout shift horizontal, tanpa batasan *single-open* dan dengan seluruh baris header sebagai area sentuh.
- **Ikon SVG Chevron Berotasi Khusus di Header Draft**: Menambahkan ikon chevron SVG berotasi halus (`0deg <-> 90deg`) di sebelah kiri pill `Draft` sejajar dengan total pemasukan (`+`) / pengeluaran (`-`), sementara header grup tanggal normal tetap bersih tanpa chevron.
- **Default & Memori Sesi Aktif**: Mengatur kartu `Draft` tertutup secara default dan kartu grup tanggal normal terbuka saat *cold start* atau refresh; status buka-tutup disimpan murni di memori sesi aktif (`App.tsx`) sehingga tetap bertahan saat berpindah bulan (`<` / `>`) dan otomatis reset saat refresh tanpa memengaruhi `Saldo Lalu`, `Masuk`, `Keluar`, `Saldo Akhir`, maupun rekap filter.

## [1.4.4] — 10/12/2026 (`Patch`)

### Diperbaiki & Diperbarui
- **Hapus Balok Hitam & Seimbangkan Posisi Tengah Semua Modal iOS PWA**: Memindahkan seluruh modal pop-up (`TransactionModal`, `AdminPinModal`, `MonthPickerModal`, `ChangelogModal`) ke portal `document.body` dengan hook bersama `useModalLock`, mengganti penguncian `body.position = fixed` serta pemotongan `bottom: auto` / efek `backdrop-blur-md` pemicu balok hitam di safe-area bawah iOS PWA menjadi overlay full-bleed `bg-black/80` berpadding `safe-area-inset-top/bottom` simetris dan adaptasi keyboard berbasis padding.
- **Total Pemasukan (+) & Pengeluaran (-) di Header Kartu Draft**: Menampilkan total nominal pemasukan (hijau `+`) dan/atau pengeluaran (merah `-`) item draft (mengabaikan item berstatus `Kecualikan dari laporan`) di sisi kanan header kartu `Draft` tanpa menampilkan nilai `0`, sambil menjaga draft tetap tidak masuk hitungan `Saldo Lalu`, `Masuk`, `Keluar`, `Saldo Akhir`, maupun rekap filter.
- **Ikon Biru pada Kartu `Kecualikan dari laporan`**: Mengubah warna ikon SVG lingkaran tercoret di kartu ke-4 modal transaksi menjadi biru (`text-sky-300`) agar seragam dengan ikon kartu form lain, sementara ikon di label `Dikecualikan` pada daftar riwayat, pencarian, dan kartu detail tetap abu-abu redup.
- **Tanggal Finalisasi Draft Otomatis Saat Disimpan**: Memastikan draft yang diedit dan difinalkan melalui tombol `Simpan Transaksi` otomatis memakai tanggal serta waktu WIB aktif saat finalisasi (atau tanggal pilihan jika diubah manual saat finalisasi), bukan tanggal lama ketika draft pertama kali dibuat.

## [1.4.3] — 09/12/2026 (`Patch`)

### Ditambahkan & Diperbarui
- **Kunci Scroll Latar Belakang Modal Input Transaksi**: Mengunci scroll latar belakang/backdrop saat modal transaksi terbuka (termasuk saat keyboard HP/iOS muncul) sambil memulihkan posisi scroll halaman secara akurat saat modal ditutup, dengan konten modal `min-h-0 flex-1 overflow-y-auto` serta header dan footer `shrink-0`.
- **Header Modal Berikon & Footer 3 Tombol Full-Width Berikon SVG**: Menambahkan inline SVG pensil dan kertas (`square-pen`) di kiri judul `Tambah Transaksi` / `Edit Transaksi` serta mengubah footer modal menjadi 3 baris penuh: **Simpan Transaksi** (biru + ikon disket), **Simpan Draft** (abu-abu kebiruan terang kontras + ikon lembar dokumen), dan **Batal** (abu-abu netral gelap + ikon silang).
- **Default Sumber Dana `Bank` & Tukar Posisi Bank/Tunai**: Mengatur pilihan awal sumber dana pada form transaksi baru menjadi `Bank` tanpa menimpa data transaksi saat mode edit, sekaligus menukar posisi tombol `Bank` dan `Tunai` secara konsisten.
- **Fitur `Kecualikan dari laporan` (Kartu ke-4)**: Menambahkan kartu ke-4 berisi toggle `Kecualikan dari laporan` di bawah kartu Catatan; transaksi dikecualikan tetap tersimpan dan bisa diedit dengan nominal abu-abu redup serta label `Dikecualikan` berikon lingkaran tercoret abu-abu di bawah nominal, tanpa dihitung ke pemasukan, pengeluaran, saldo lalu, saldo akhir, maupun rekap filter.
- **Mode Draft (`Stay on Top`, Carry Over & Pill `Draft`)**: Mendukung penyimpanan draft melalui `Simpan Draft` yang tidak terikat tanggal, otomatis terbawa ke bulan berikutnya hingga difinalkan via `Simpan Transaksi`, belum masuk hitungan laporan/saldo/filter, serta tampil paling atas tepat di bawah Saldo Akhir dengan kartu standar berlabel pill `Draft` abu-abu kebiruan terang dan nominal abu-abu redup tanpa keterangan tambahan di bawah nominal.

## [1.4.2] — 03/12/2026 (`Patch`)

### Diperbaiki & Diperbarui
- **Perlebar Ruang Kartu Bulan & Saldo Khusus Layar Lebar**: Menyesuaikan proporsi grid desktop menjadi `lg:grid-cols-[450px_minmax(0,1fr)] xl:grid-cols-[460px_minmax(0,1fr)]` dengan padding sel `lg:px-2` sehingga porsi kolom daftar transaksi lebih ramping sementara kartu pemilih bulan dan ringkasan saldo (`Saldo Akhir`, `Saldo Lalu`, `Masuk`, `Keluar`, maupun `Hasil Filter`) tampil lega dan bebas elipsis (`...`), tanpa mengubah tata letak maupun perilaku tampilan mobile.
- **Stabilitas Posisi Kartu Kiri Saat Berpindah Bulan di Layar Lebar**: Menambahkan `min-w-0 lg:self-start lg:sticky lg:top-[4.5625rem]` pada blok kiri agar rata atas konsisten dengan awal `<main>` (`57px` header + `16px` padding atas) dan tetap diam stabil di posisinya saat berpindah antar-bulan meski tinggi daftar transaksi di kolom kanan berubah drastis.
- **Penyeragaman Favicon & Thumbnail Browser Transparan**: Menghapus kotak latar belakang gelap dan border frame pada `public/icons/icon.svg` serta menambahkan `public/favicon.svg`, `public/favicon.ico` (`16/32/48px`), `public/icons/favicon-32.png`, dan `public/icons/favicon-48.png` berlatar transparan penuh (`index.html` & `public/sw.js` diperbarui), sambil menjaga ikon PWA Android (`icon-192.png`, `icon-512.png`, `icon-maskable-512.png`), `apple-touch-icon.png`, dan seluruh splash screen iOS tetap utuh.
- **Pembersihan Dead Code & Aset Tidak Terpakai**: Menghapus fungsi mati `resyncSeedToFirestore`, konstanta `BULAN_SINGKAT_ID`, properti warna kategori `dot`, kelas CSS/aturan input lawas (`.font-mono-num`, `.no-scrollbar`, `.pb-safe`, `input[type="time"]`, `.date-input-custom`), pemuatan font `JetBrains Mono` yang tidak dipakai di `index.html`, komentar usang, serta aset yatim `public/assets/aistudio/money-bags_efd8fd32.png` dengan daftar pre-cache `public/sw.js` tetap sinkron.

## [1.4.1] — 03/12/2026 (`Patch`)

### Diperbaiki & Diperbarui
- **Perbaikan Footer Mepet Dasar Layar iOS & Keseimbangan FAB `+`**: Memastikan rantai tinggi penuh layar iOS Safari & PWA (`html` `min-height: 100%`, `body` `min-height: 100dvh` flex column, `#root` `flex: 1 0 auto`, wrapper utama `min-h-[100dvh] flex-1 flex flex-col`, `<main className="flex-1 ... pb-[4.25rem]">`, dan `footer` `mt-auto` dengan `paddingBottom: calc(0.5rem + env(safe-area-inset-bottom, 0px) * 0.55)`), ditambah *blur* input aktif serta pemulihan `scrollY` berbasis `visualViewport` + *settle timer* saat menutup atau menyimpan transaksi agar footer selalu menempel pas di batas bawah layar tanpa berhenti nanggung dan tidak terangkat setelah buka-tutup modal; sekaligus menurunkan posisi tombol `+` secara proporsional (`calc(env(safe-area-inset-bottom, 0px) * 0.55 + 4.35rem)`).
- **Pemisahan Kartu Catatan di Modal Transaksi (3 Kartu)**: Memisahkan input `Catatan` menjadi Kartu 3 tersendiri di bawah Kartu Kategori (`Kartu 1`: Tanggal + Nominal/Tunai/Bank, `Kartu 2`: Kategori + Baru, `Kartu 3`: Catatan) dengan gaya kartu gelap `#111316` berborder `#1e2329` dan padding ringkas yang tetap nyaman di layar iOS.

## [1.4.0] — 03/12/2026 (`Minor`)

### Ditambahkan & Diperbarui
- **Grouping 2 Kartu Modal Transaksi**: Mengelompokkan pemilih `Tanggal` dan baris `Nominal + Sumber Dana` (`Tunai`/`Bank`) ke dalam Kartu 1, serta grid `Kategori` 2 kolom (`+ Baru`) dan input `Catatan` ke dalam Kartu 2 dengan gaya kartu gelap `#111316` berborder `#1e2329` selaras dengan halaman Filter di bawah toggle `Pemasukan`/`Pengeluaran`, sekaligus menjaga tinggi total modal tetap muat 1 layar HP tanpa scroll.
- **Pembesaran Font Nominal Adaptif & Penyeimbangan Tombol Tunai/Bank**: Memperbesar ukuran font nominal serta prefiks `Rp` berwarna dinamis (`clamp(16px, 4.9vw, 22px)`) agar mengisi ruang kotak input secara proporsional hingga 9 digit (`999.999.999`) tanpa overflow di layar `< 352px` maupun auto-zoom iOS Safari, serta menyamakan tinggi tombol `Tunai` (hijau) & `Bank` (biru) menjadi `h-12` (`48px` x `44px`) sejajar baris nominal.
- **Batas Maksimal 15 Karakter Kategori Kustom**: Menerapkan `maxLength={15}`, penghitung karakter `x/15`, serta pemangkasan input/paste aman di UI dan layanan Firestore saat membuat maupun mengubah kategori kustom agar label tetap rapi di grid 2 kolom.
- **Footer di Dasar Aliran Dokumen & FAB `+` Tetap Fixed**: Memindahkan footer (`© 2026 — Developed by FIKRI` + pil `v1.4.0`) dari posisi `fixed` ke dasar aliran dokumen (`min-h-dvh flex flex-col` dengan `<main className="flex-1 ... pb-[4.5rem]">` dan `mt-auto shrink-0` pada `<footer>`) sehingga tetap berada di bawah layar saat daftar pendek/kosong dan ikut bergulir di bagian paling bawah saat daftar panjang, dengan tombol `+` tetap `fixed` di pojok kanan bawah.

## [1.3.1] — 02/12/2026 (`Patch`)

### Diperbaiki & Diperbarui
- **Background Forced Update & Pembersihan UI Install/Update**: Menghapus tombol install PWA di footer/browser (`PWAInstallControl`, `usePWAInstall`) serta seluruh notifikasi pembaruan (`UpdateModal`, toast pembaruan/sukses update, penundaan sesi), dan mengaktifkan pembaruan otomatis Service Worker di latar belakang (`skipWaiting` + `clients.claim` + reload aman satu kali per versi saat `controllerchange` ketika modal transaksi/PIN tidak sedang aktif).
- **Pull-to-Refresh Tanpa Cooldown, Header Terkunci & Peringatan Offline**: Menghilangkan jeda tunggu antar tarikan dengan tetap mempertahankan kunci antrean dan validasi sumbu vertikal, mengunci `<header>` (`fixed top-0`) agar judul `Kas Grup C`, Filter, dan Pencarian tidak ikut turun saat layar ditarik, serta menampilkan toast peringatan saat seluruh request refresh gagal (offline) tanpa mereset data maupun `Saldo Akhir`.
- **Masking PIN Admin Bintang (`*`)**: Mengganti masking titik/ikon pada `AdminPinModal` menjadi karakter `*` sejajar di tengah (`font-semibold`) dan `-` pada slot kosong agar serasi dengan angka papan PIN.
- **Penyempurnaan Baris Nominal & Sumber Dana Modal Transaksi**: Mengembalikan ikon Nominal ke ikon uang kertas (`BanknoteIcon`), menampilkan prefiks `Rp` berwarna dinamis (hijau untuk Pemasukan, merah untuk Pengeluaran) di dalam kotak input lebar adaptif berkapasitas 9 digit (`999.999.999`) sejajar rapat dengan tombol ikon `Tunai` (hijau) & `Bank` (biru), serta mengatur spasi form `space-y-4` agar tetap muat 1 layar HP tanpa scroll dan bebas overflow di layar sempit.
- **Splash Screen iOS Tanpa Bingkai, Fade-In Halus, Kalibrasi Odometer & Footer Terkunci**: Meregenerasi seluruh aset splash screen portret di `public/splash/` tanpa bingkai kotak di atas latar `#090a0b` (sinkron dengan `kas-grup-c-v1.3.1`), menambahkan animasi `.animate-app-enter` (`260ms ease-out`) saat konten utama muncul, memperbaiki animasi awal Odometer `Saldo Akhir` agar meluncur mulus sejak transisi *cold-start* dan setelah modal transaksi tertutup, serta mengunci `<footer>` di bagian bawah layar (`fixed bottom-0`) dengan jarak tombol `+` yang konstan.

## [1.3.0] — 02/12/2026 (`Minor`)

### Ditambahkan & Diperbarui
- **Splash Screen Statis iOS (`public/splash/`)**: Menambahkan gambar pembuka portret gelap polos (`#090a0b`) untuk berbagai ukuran layar iPhone beserta tag `<link rel="apple-touch-startup-image">` jalur relatif `./splash/...` dan pendaftaran aset di Service Worker (`kas-grup-c-v1.3.0`).
- **Pull-to-Refresh Halaman Utama**: Menambahkan gestur tarik ke bawah khusus di halaman utama saat `scrollY === 0` (dengan penjagaan sumbu vertikal, pengabaian sentuhan elemen interaktif, pembatasan tarikan, dan kunci antrean) untuk menyegarkan tanggal WIB aktif, daftar transaksi, dan `Saldo Lalu` tanpa mereset `Saldo Akhir` ke `0`.
- **Modal Konfirmasi Pembaruan (`Perbarui Sekarang` / `Nanti`)**: Menyimpan penundaan pilihan `"Nanti"` per sesi, memberi jeda pengecekan otomatis, serta menunda kemunculan modal pembaruan ketika modal transaksi atau PIN sedang aktif hingga selesai ditutup.
- **Gabungan Baris Nominal & Sumber Dana Modal Transaksi**: Menggabungkan input Nominal (ikon `Rp` biru statis + kotak angka 9 digit bebas teks `Rp` dan bebas saran autofill) sejajar dengan tombol ikon `Tunai` (hijau) dan `Bank` (biru) dalam 1 baris ringkas agar modal tetap muat 1 layar HP tanpa scroll.
- **Perbaikan Filter, Kalibrasi Odometer & Footer**: Menambahkan pemilih bulan mandiri (`<` / label bulan / `>`) di bawah tab `Per Bulan` pada halaman Filter yang hanya diterapkan saat `"Terapkan"` ditekan dan bersih saat `"Reset"`, mengganti `"s/d"` menjadi `" — "`, mengkalibrasi animasi Odometer `Saldo Akhir` (`390ms ease-out`) agar berjalan setelah transisi tutup modal selesai, menurunkan posisi footer secara aman di atas safe-area di bawah tombol `+`, serta menyederhanakan istilah teknis di seluruh UI.

## [1.2.6] — 2026-12-01 (`Bug Fix`)

### Diperbaiki & Diperbarui
- **Odometer Rolling Number `Saldo Akhir` & Cold-Start Readiness Gate**: Menambahkan animasi per digit berdurasi `250ms` (`cubic-bezier(0.22, 1, 0.36, 1)`) dengan tinggi baris terkunci agar bebas jitter di iOS Safari, dukungan `prefers-reduced-motion`, serta menahan render/roll hingga snapshot window realtime dan `Saldo Lalu` selesai dimuat (dan mempertahankan nilai terakhir saat berpindah bulan tanpa reset ke `0`).
- **Spacing Modal Transaksi & Input Nominal Bebas Autofill**: Memperlebar jarak antar baris di modal Tambah/Edit Transaksi (`space-y-3.5`) agar terasa lega namun tetap muat 1 halaman HP tanpa scroll, serta menonaktifkan saran history/autofill browser pada input Nominal (`autoComplete="off"`, `autoCorrect="off"`, `spellCheck={false}`).
- **Toast Cold-Start Pasca-Update & Penegakan `adminHash`**: Menambahkan deteksi pembaruan versi saat *cold start* untuk menampilkan toast `"Diperbarui ke v1.2.6"` tepat satu kali per rilis, sekaligus memisahkan verifikasi PIN (`ADMIN_PIN_HASH`) dari payload tulis Firestore (`ADMIN_HASH`) di seluruh mutasi dan migrasi batch dengan rollback aman.
- **Preservasi Scroll, Indikator `hasPendingWrites` & Paginasi Kursor Search**: Menjaga posisi `scrollY` daftar transaksi saat membuka/menutup modal atau sub-halaman Pencarian/Filter, menampilkan indikator non-intrusif ketika `snapshot.metadata.hasPendingWrites` aktif, serta menerapkan paginasi kursor `limit` + `startAfter` pada Pencarian Lintas Riwayat.

## [1.2.5] — 2026-12-01 (`Bug Fix`)

### Diperbaiki & Diperbarui
- **Penyeragaman Sumber Dana & Catatan Modal Transaksi**: Menghapus label teks `Sumber Dana` dan `Catatan`, memindahkan masing-masing 1 ikon SVG ke sisi kiri sejajar dengan baris Tanggal & Nominal, mempertahankan ikon di dalam tombol `Tunai`/`Bank`, menambahkan `placeholder="Catatan"` berukuran `16px` (`text-base`), dan menjaga seluruh form tetap muat 1 halaman HP tanpa scroll.
- **Kalibrasi Hierarki Ukuran Font**: Menyelaraskan ukuran font teks kecil/menengah (`12px–14px` label metrik, header harian, filter, dan modal) dengan kolom input `16px` tanpa membesarkan `Saldo Akhir` maupun judul header dan bebas overflow.
- **Hapus Kategori Kustom Admin + Migrasi Otomatis ke `Lainnya`**: Menambahkan aksi hapus (soft-delete) khusus kategori kustom non-bawaan dengan konfirmasi inline dan migrasi otomatis batch seluruh transaksi terkait ke `Lainnya`.
- **Windowed Firestore Subscription & Bulan Lawas On-Demand**: Membatasi listener realtime ke 3 bulan terbaru + perhitungan agregat `Saldo Lalu` di server (`getAggregateFromServer`), memuat bulan lawas/filter/pencarian secara *on-demand*, menyelaraskan `firestore.indexes.json`, dan merotasi cache Service Worker ke `kas-grup-c-v1.2.5`.

## [1.2.4] — 2026-12-01 (`Bug Fix`)

### Diperbaiki & Diperbarui
- **FAB `+` Bulat Kaca Transparan (`position: fixed`)**: Mengubah tombol `+` menjadi bulat sempurna (`w-14 h-14 rounded-full`) berlatar kaca gelap transparan (`bg-zinc-900/55 backdrop-blur-md border-white/20 text-white`) di `right-5 bottom-[calc(env(safe-area-inset-bottom)+5.25rem)]`, dengan *bottom padding* memadai agar item transaksi terbawah tidak tertutup saat scroll.
- **Modal Tambah Transaksi 1 Halaman Tanpa Scroll**: Menghapus label luar pada Tipe Transaksi (ikon SVG langsung di depan tulisan di dalam tombol Pemasukan/Pengeluaran), memindahkan ikon kalender ke kiri + `< tanggal >` di kanan, memindahkan ikon nominal ke kiri + input `Rp 0` dinamis di kanan, serta merapikan *spacing* vertikal agar muat 1 layar HP tanpa scroll.
- **Anti-Zoom & Header Solid Bebas Blur**: Menambahkan proteksi pinch/double-tap zoom (`user-scalable=no`, `touch-action: manipulation`, listener `gesturestart`/`gesturechange`), memastikan font seluruh `<input>`/`<textarea>` minimal `16px` (`text-base`) agar Safari iOS tidak auto-zoom, serta mengganti header area atas dari `backdrop-blur` menjadi latar solid gelap `#090a0b`.
- **Pembersihan Optimistic State Aman & Cache SW**: Mengganti komparasi jam lokal `updatedAt` dengan pencocokan deterministik ID & field snapshot (`settled` + `isSnapshotSynced`) serta merotasi cache Service Worker ke `kas-grup-c-v1.2.4`.
- **Node.js CI v24 LTS, Edit Cepat Kategori Kustom & Skalabilitas >1.500 Dokumen**: Menaikkan versi Node.js CI ke `24`, menambahkan aksi edit cepat kategori kustom milik Admin (nama, ikon, warna + pembaruan batch transaksi), serta menyiapkan `firestore.indexes.json` dan paginasi bertahap otomatis (`IntersectionObserver`) di daftar transaksi & pencarian.

## [1.2.3] — 2026-12-01 (`Bug Fix`)

### Diperbaiki & Diperbarui
- **Ikon SVG Standalone & Ikon Label Form**: Menghapus seluruh bingkai/kotak pembungkus ikon SVG yang berdiri sendiri di daftar transaksi, grid kategori, pencarian, pratinjau kategori baru, detail, filter, empty state, header modal, dan Toast dengan proporsi seragam (`w-6 h-6`, `w-5 h-5`, `w-10 h-10`) serta menambahkan ikon SVG pada seluruh 6 label form `TransactionModal`.
- **Stepper Tanggal `<` / `>` & Native Date Picker**: Mengganti chevron dropdown tanggal di `TransactionModal` dengan tombol penggeser hari `<` / `>` berbasis `+07:00` yang aman tanpa memicu picker/submit form, sambil mempertahankan area tengah untuk membuka native date picker di iOS Safari & Android.
- **Input Nominal Dinamis & Label Ringkas**: Mengubah label menjadi `Nominal` dengan prefiks `Rp` dan angka yang berubah hijau (*emerald*) untuk Pemasukan dan merah (*rose*) untuk Pengeluaran, serta `placeholder="0"` abu-abu netral.
- **FAB `+` di Atas Footer & Kartu Hasil Filter Baru**: Memposisikan tombol `+` biru solid dengan `position: sticky` tepat di atas garis batas footer, menyembunyikan Month Switcher serta `Saldo Akhir` saat filter aktif, dan merancang ulang kartu hasil filter dengan 2 baris kriteria + tombol `Reset` merah + 3 kolom metrik (`Masuk`, `Keluar`, `Selisih`).
- **Tipografi Native, Optimistic State & Determinisme Lockfile**: Menaikkan font UI sub-12px ke minimal `12px–13px`, menonaktifkan seleksi teks UI (kecuali input/textarea), menambahkan *optimistic UI overlay* terdeduplikasi dengan *rollback* aman dan *smooth auto-scroll* khusus setelah simpan/edit transaksi, meregenerasi `package-lock.json` (`esbuild@^0.27.0` + `vite@8.4.0`), serta merotasi cache Service Worker ke `kas-grup-c-v1.2.3`.

## [1.2.2] — 2026-12-01 (`Bug Fix`)

### Diperbaiki & Diperbarui
- **Resolusi `ERESOLVE` & Workflow GitHub Actions**: Menyelaraskan `esbuild` ke `^0.27.0` agar cocok dengan `vite@8.4.0` dan menambahkan `--legacy-peer-deps` pada `npm install` di `.github/workflows/deploy.yml`.
- **Unlock Admin Permanen ala Developer Mode Android**: Menyimpan status admin *unlocked* di `localStorage` perangkat setelah PIN terverifikasi, menghapus ikon gembok di header, serta menonaktifkan trigger tap 5x judul secara permanen setelah terbuka.
- **Floating `+` Biru Solid & Pembersihan Navigasi**: Mengubah FAB `+` menjadi biru solid kontras tinggi, menghapus tombol loncat bulan (`>>`), dan menghapus titik biru pada Month Picker (cukup outline biru).
- **Penghapusan Jam UI & Standarisasi Tanggal**: Menghapus seluruh tampilan jam di UI (kartu transaksi, pencarian, detail, serta field Jam & teks *Waktu tercatat* di modal transaksi) dengan tetap menyimpan timestamp penuh di balik layar, menyeragamkan format tanggal singkat ke `DD/MM/YYYY`, dan memakai format tanggal panjang pada field tanggal di modal Tambah Transaksi.

## [1.2.1] — 2026-12-01 (`Bug Fix`)

### Diperbaiki & Diperbarui
- **GitHub Actions Workflow (`.github/workflows/deploy.yml`)**: Menghapus `cache: 'npm'` dan mengganti `npm ci` menjadi `npm install` agar deploy ke GitHub Pages berhasil tanpa mewajibkan `package-lock.json`.
- **PIN Admin 6 Digit & Alur Lock/Unlock Header**: Memperbarui PIN Admin menjadi 6 digit (nilai dihapus), menonaktifkan tap 5x judul setelah unlock pertama, menghapus strip Mode Admin Aktif di bawah header (menyisakan FAB `+` kanan bawah), serta menambahkan ikon gembok SVG persisten di kanan judul header untuk mengunci/membuka mode admin dengan transisi halus.
- **Form Transaksi & Pratinjau Warna Kategori**: Memindahkan input `Tanggal` & `Jam (24 Jam)` ke atas `Nominal (Rp)`, menghapus kolom input `Keterangan`, serta menambahkan pratinjau ikon & warna kategori baru secara *real-time*.
- **Keseimbangan Visual & Scrollbar Native**: Menyelaraskan ikon SVG Toast secara vertikal, merapikan posisi chevron input tanggal, menyelaraskan pil bulat bulan berjalan tepat di bawah panah navigasi, dan menyembunyikan scrollbar sambil mempertahankan scroll mulus.

## [1.2.0] — 2026-12-01 (`Minor`)

### Ditambahkan & Diperbarui
- **Ikon Kantong Uang "Rp" Vektor SVG & Aset PWA**: Merekonstruksi ikon kantong uang berlabel `Rp` dengan palet Electric Cyan di atas latar gelap Carbon untuk `favicon`, `apple-touch-icon`, `manifest.json` (`192x192`, `512x512`, `maskable` dengan safe padding), dan *splash screen* PWA.
- **Switcher Bulan & Floating Pil Bulat Ikon Saja**: Memperbesar font bulan/tahun pada switcher utama dan mengganti tombol loncat ke bulan berjalan menjadi pil bulat mengambang (`position: absolute`) berisi ikon SVG saja di bawah panah `<` atau `>` tanpa menggeser kartu saldo.
- **Halaman Penuh Pencarian & Filter (`Full Page View`)**: Mengubah pencarian dan filter menjadi halaman penuh lengkap dengan navigasi kembali, menyembunyikan kartu saldo & switcher bulan saat aktif, menambahkan ikon SVG pada label/pil filter, tombol **Reset** merah, serta memperbaiki perataan vertikal chevron input tanggal.
- **Custom Numeric Keypad Admin Mode**: Mengganti input PIN standar dengan keypad angka di layar (`0–9` + hapus SVG) tanpa memunculkan *soft keyboard* HP, dengan *peek* angka singkat dan *masking* ikon SVG.
- **Footer Ringkas, Accordion Changelog & GitHub Pages Workflow**: Menampilkan pil abu-abu versi saja di footer, menghapus simbol titik pemisah pada header *accordion* riwayat pembaruan, menambahkan `.github/workflows/deploy.yml`, dan menyinkronkan versi `1.2.0` serentak di 7 file terkait serta `kas-grup-c-v1.2.0`.

## [1.1.0] — 2026-12-01 (`Minor`)

### Ditambahkan & Diperbarui
- **Month Picker & Floating Chevron Kontekstual**: Menghapus label *"Ke Bulan Ini"*, menjadikan label bulan/tahun rata tengah sebagai pemicu **Month Picker** langsung, dan menambahkan tombol *floating chevron* (`Bulan Ini`) di bawah panah `<` atau `>` sesuai arah bulan berjalan.
- **Modal Pencarian Lintas Riwayat**: Memindahkan pencarian ke modal khusus berlatar *backdrop blur* yang menelusuri seluruh riwayat transaksi, menyembunyikan kartu saldo & switcher bulan saat aktif, menampilkan instruksi kosong hingga pengguna mengetik, dan memperbaiki bug dobel tombol `x`.
- **Modal Filter Khusus + Filter Tanggal**: Memindahkan panel filter ke modal tersendiri dengan dukungan filter tanggal (tanggal tertentu atau rentang tanggal) serta menyamakan warna pil kategori dengan warna aslinya.
- **Label Saldo Ringkas, Warna & Ikon Kategori Baru**: Mempersingkat label menjadi `Saldo Akhir`, memperbarui warna kategori (`Kas`: Hijau, `Konsumsi`: Kuning, `Rekreasi`: Ungu, `Transportasi`: Biru, `Lainnya`: Slate) serta ikon SVG baru (sendok & garpu, hotel, mobil/taksi).
- **Modal Terpusat, Update Saat Cold Start & Changelog Accordion**: Memposisikan seluruh modal di tengah layar, menghapus tombol *Cek Update* di bagian bawah, menampilkan daftar update berformat *bullet list scrollable*, dan menambahkan modal **Riwayat Pembaruan** berformat *accordion* per versi.
- Menyinkronkan versi `1.1.0` serentak pada seluruh berkas konfigurasi dan Service Worker (`kas-grup-c-v1.1.0`).

## [1.0.1] — 2026-12-01 (`Bug Fix`)

### Diperbaiki & Diperbarui
- Memasang konfigurasi Web App Firebase produksi untuk project `urea1b-project-database` (`src/config/firebase.ts` dan `.env`) tanpa menyentuh koleksi `diloc_master_parameter`.
- Mengganti data seed menjadi 132 transaksi asli dari `2026-12-01.xlsx` (`mm-001` s/d `mm-132`) dengan verifikasi total pemasukan `Rp 81.768.801`, total pengeluaran `Rp 62.138.801`, dan saldo akhir bersih `Rp 19.630.000`.
- Menambahkan dukungan kolom `description` (*Keterangan*) pada model transaksi, pencarian, daftar harian, dan modal detail/tambah/edit.
- Mempertahankan presisi detik (`HH:mm:ss`) pada `buildWIBTimestamp()` agar urutan transaksi di menit yang sama tetap akurat.
- Menambahkan mekanisme upsert idempoten (`seedVersion: '1.0.1'`) serta tombol Admin **Sinkronkan Seed** dengan modal konfirmasi kustom yang tetap menghormati dokumen `isDeleted === true`.
- Menyinkronkan versi `1.0.1` pada seluruh metadata aplikasi dan Service Worker (`kas-grup-c-v1.0.1`).

## [1.0.0] — 2026-12-01 (`Major / Initial Release`)

### Ditambahkan
- Inisialisasi aplikasi PWA **Kas Grup C v1.0.0** dengan tema gelap Carbon (`#090a0b`) dan aksen Electric Cyan (`#38bdf8`) yang terukur.
- Integrasi Firebase Firestore project `urea1b-project-database` dengan koleksi terisolasi `kas_grup_c_transactions` dan `kas_grup_c_categories`.
- Keamanan akses Admin melalui *secret tap* 5 kali pada judul header, verifikasi PIN via SHA-256 `adminHash`, serta mekanisme *soft-delete* (`isDeleted: true`).
- Modul *auto-seed* idempoten 132 transaksi awal (`mm-001` s/d `mm-132`, sumber `2026-12-01.xlsx`) dengan helper verifikasi saldo akhir `Rp 19.630.000` dan 5 kategori bawaan (`Kas`, `Konsumsi`, `Rekreasi`, `Transportasi`, `Lainnya`).
- Header simetris 3 kolom (Filter, `Kas Grup C`, Search), panel Search & Filter horizontal tanpa scrollbar (`Tipe` & `Kategori`), dan ringkasan filter terpisah.
- Switcher bulan Bahasa Indonesia dengan perhitungan carry-over `Saldo Lalu` kumulatif, kartu ringkasan `Saldo Akhir`, dan pengelompokan transaksi harian (`Selasa, 01 Des 2026`).
- Modal Tambah/Edit/Detail transaksi dengan label di atas input, date/time picker terpisah (`+07:00`, tampilan tanpa `WIB`), pemisah ribuan otomatis, sumber dana `Tunai`/`Bank`, grid kategori 2 kolom + `+ Baru`, dan konfirmasi hapus kustom.
- Service Worker (`kas-grup-c-v1.0.0`), static PNG splash screen, ikon PWA iOS/Android, *Dual-Mode Update* (`optional` & `forced`), serta *In-App Toast Notification* 4-varian.
- Dokumentasi repositori lengkap (`README.md`, `AI_RULES.md`, `CHANGELOG.md`) dan credit footer `© 2026 — Developed by FIKRI`.

### Rencana Alur Pembaruan Berikutnya
- `v1.1.0` (*Minor*): Ekspor laporan kas bulanan ke CSV/PDF dan ringkasan komposisi saldo per sumber dana (`Tunai` vs `Bank`).
- `v1.1.x` (*Bug Fix*): Penyesuaian responsif lanjutan dan optimalisasi indeks query Firestore apabila riwayat transaksi melebihi 1.000 baris.
