export const APP_NAME = 'Kas Grup C';
export const APP_VERSION = '1.6.4';
export const APP_UPDATE_TYPE = 'Patch';

export interface ChangelogRelease {
  version: string;
  type: 'Major' | 'Minor' | 'Patch' | 'Bug Fix';
  date: string;
  items: string[];
}

export const CHANGELOG_RELEASES: ChangelogRelease[] = [
  {
    version: '1.6.4',
    type: 'Patch',
    date: '23/12/2026',
    items: [
      'Tombol sumber dana Bank dan Tunai kembali berada di samping kolom nominal pada form transaksi.',
      'Huruf nominal mengecil otomatis di layar kecil agar nominal hingga 9 digit tampil utuh.',
      'Tanda Dikecualikan kini juga muncul pada transaksi draft di daftar, pencarian, dan detail.',
      'Ringkasan Saldo Lalu, Masuk, dan Keluar kini tampil 3 kolom juga di layar selebar 384px.',
    ],
  },
  {
    version: '1.6.3',
    type: 'Patch',
    date: '22/12/2026',
    items: [
      'Pilihan sumber dana di form transaksi kini menampilkan teks Bank dan Tunai pada baris sendiri, sehingga kolom nominal lebih lega.',
      'Tombol panah tanggal dan tombol tutup diperbesar agar mudah disentuh, serta tanggal tidak lagi terpotong di layar kecil.',
      'Tombol Esc di keyboard kini menutup konfirmasi, panel kategori, lalu form transaksi secara berurutan.',
    ],
  },
  {
    version: '1.6.2',
    type: 'Patch',
    date: '22/12/2026',
    items: [
      'Kategori baru dengan nama mirip (misalnya A&B dan A-B) tidak lagi saling menimpa.',
      'Teks abu-abu sekunder dibuat lebih terang agar mudah dibaca, dan kerangka loading tidak lagi keluar dari kartu.',
      'Penghapusan paket yang tidak dipakai serta pembaruan paket yang memiliki celah keamanan.',
    ],
  },
  {
    version: '1.6.1',
    type: 'Patch',
    date: '22/12/2026',
    items: [
      'Nominal Saldo Lalu, Masuk, Keluar, dan Selisih tidak lagi terpotong: ringkasan otomatis menjadi baris saat layar sempit atau nominal panjang.',
      'Simpan, edit, dan hapus transaksi saat offline tidak lagi macet; perubahan masuk antrean perangkat dan terkirim otomatis saat tersambung, dengan pemberitahuan bila ditolak server.',
      'Edit dan hapus kategori kini mewajibkan koneksi internet agar perubahan transaksi terkait tidak berjalan sebagian.',
    ],
  },
  {
    version: '1.6.0',
    type: 'Minor',
    date: '22/12/2026',
    items: [
      'Mode Admin kini memakai akun Firebase Authentication: alur tetap ketuk judul 5x lalu PIN, tetapi PIN diverifikasi server dan tidak lagi tersimpan di kode aplikasi.',
      'PIN Admin menjadi 8 digit dan sesi tersimpan permanen di perangkat; Admin perlu login ulang satu kali.',
      'Izin tulis database dibatasi ke akun Admin melalui Firestore Rules; anggota lain tetap dapat melihat tanpa login.',
    ],
  },
  {
    version: '1.5.1',
    type: 'Patch',
    date: '22/12/2026',
    items: [
      'Penghapusan auto-seed data awal dari aplikasi agar pengunjung dengan koneksi terputus tidak lagi menimpa hasil edit admin atau memunculkan kembali transaksi yang sudah dihapus.',
      'Saldo tetap berstatus memuat (bukan Rp 0) saat server belum terjangkau, lalu dimuat otomatis setelah tersambung; perangkat yang pernah tersambung memakai Saldo Lalu terakhir dari server.',
    ],
  },
  {
    version: '1.5.0',
    type: 'Minor',
    date: '12/12/2026',
    items: [
      'Penerapan kartu transaksi collapsible pada seluruh grup (kartu Draft dan kartu tanggal normal) dengan animasi halus ala blinder jendela (grid-template-rows 0fr <-> 1fr tanpa bounce), seluruh baris header sebagai area ketuk, serta bebas dibuka bersamaan.',
      'Penambahan ikon SVG chevron berotasi halus di sebelah kiri pill Draft pada header kartu Draft (sejajar dengan ringkasan total + / -), sementara header grup tanggal normal tetap bersih tanpa chevron tambahan.',
      'Pengaturan default sesi aktif: kartu Draft otomatis tertutup dan kartu grup tanggal normal terbuka saat cold start/refresh, dengan status buka-tutup tersimpan di memori sesi aktif saja agar tetap bertahan saat berpindah bulan tanpa memengaruhi hitungan saldo maupun rekap filter.',
    ],
  },
  {
    version: '1.4.4',
    type: 'Patch',
    date: '10/12/2026',
    items: [
      'Penghapusan balok hitam di bagian bawah layar dan penyeimbangan posisi tengah vertikal seluruh pop-up modal di iOS PWA (Transaksi, PIN Admin, Pilih Bulan, dan Riwayat Pembaruan) melalui portal document.body, padding safe-area simetris, penguncian scroll latar aman, dan adaptasi keyboard berbasis padding tanpa memotong backdrop.',
      'Penambahan ringkasan total pemasukan (+ hijau) dan/atau pengeluaran (- merah) pada header kartu Draft sejajar pill Draft tanpa menampilkan nominal 0 serta tetap terpisah dari hitungan laporan, saldo lalu, saldo akhir, maupun rekap filter.',
      'Penyelarasan warna ikon SVG lingkaran tercoret pada kartu ke-4 Kecualikan dari laporan di modal input transaksi menjadi biru (text-sky-300), sambil menjaga warna abu-abu redup pada daftar riwayat, pencarian, dan kartu detail.',
      'Pembaruan tanggal dan waktu finalisasi Draft agar otomatis menggunakan tanggal dan waktu WIB saat difinalkan lewat Simpan Transaksi (atau tanggal pilihan saat finalisasi), bukan tanggal awal ketika draft dibuat.',
    ],
  },
  {
    version: '1.4.3',
    type: 'Patch',
    date: '09/12/2026',
    items: [
      'Penguncian scroll latar belakang saat modal input transaksi terbuka (termasuk saat keyboard HP/iOS muncul) sambil menyimpan dan memulihkan posisi scroll halaman secara akurat saat modal ditutup, serta menjaga area isi modal tetap nyaman di-scroll (min-h-0 flex-1 overflow-y-auto) dengan header dan footer shrink-0.',
      'Penambahan ikon SVG pensil dan kertas (square-pen) pada header modal Tambah/Edit Transaksi serta perubahan footer menjadi 3 baris penuh berikon SVG: Simpan Transaksi (biru + ikon disket), Simpan Draft (abu-abu kebiruan terang kontras + ikon dokumen), dan Batal (abu-abu gelap + ikon silang).',
      'Pemilihan sumber dana Bank secara default saat membuka form transaksi baru tanpa menimpa sumber dana transaksi saat mode edit, disertai pertukaran posisi tombol Bank dan Tunai.',
      'Penambahan kartu ke-4 terpisah di bawah kartu Catatan dengan toggle Kecualikan dari laporan: transaksi tetap tampil di daftar riwayat dengan nominal abu-abu redup terbaca jelas dan label Dikecualikan berikon lingkaran tercoret abu-abu tanpa masuk ke pemasukan, pengeluaran, saldo lalu, saldo akhir, maupun rekap filter.',
      'Penambahan mode Draft yang tersimpan lewat Simpan Draft, tidak terikat tanggal, otomatis terbawa (carry over) lintas bulan, dan tampil stay-on-top tepat di bawah kartu Saldo Akhir dengan pill Draft abu-abu kebiruan terang dan nominal abu-abu redup tanpa keterangan tambahan di bawah nominal hingga difinalkan lewat Simpan Transaksi.',
    ],
  },
  {
    version: '1.4.2',
    type: 'Patch',
    date: '03/12/2026',
    items: [
      'Penyesuaian proporsi kolom khusus layar lebar (lg:grid-cols-[450px_minmax(0,1fr)] xl:grid-cols-[460px_minmax(0,1fr)] dengan lg:px-2) untuk memperlebar kartu pemilih bulan dan ringkasan saldo sambil merampingkan kolom daftar transaksi agar nominal Saldo Lalu, Masuk, Keluar, maupun ringkasan filter tampil utuh tanpa terpotong elipsis (...), tanpa mengubah tata letak mobile.',
      'Penguncian alignment vertikal kolom kiri di layar lebar (min-w-0 lg:self-start lg:sticky lg:top-[4.5625rem]) agar posisi kartu bulan dan saldo tetap diam stabil saat berpindah bulan meski tinggi daftar transaksi berubah.',
      'Penyeragaman aset favicon & thumbnail browser (favicon.svg, icon.svg, favicon.ico, favicon-32.png, favicon-48.png) agar transparan penuh tanpa background gelap maupun border frame, sambil mempertahankan ikon PWA Android, apple-touch-icon iOS, dan splash screen iOS seperti semula.',
      'Pembersihan dead code (resyncSeedToFirestore, BULAN_SINGKAT_ID, properti dot kategori, class CSS .font-mono-num/.no-scrollbar/.pb-safe/date-input-custom/time, serta font JetBrains Mono tidak terpakai) dan penghapusan aset gambar yatim public/assets/aistudio/money-bags_efd8fd32.png.',
    ],
  },
  {
    version: '1.4.1',
    type: 'Patch',
    date: '03/12/2026',
    items: [
      'Perbaikan rantai tinggi kontainer penuh layar iOS Safari & PWA (html, body, #root, dan wrapper utama min-h-[100dvh] flex-1 flex flex-col, main flex-1 pb-[4.25rem], serta footer mt-auto dengan env(safe-area-inset-bottom)) disertai blur input otomatis dan pemulihan scroll berbasis visualViewport saat tutup modal agar footer menempel pas di dasar layar tanpa berhenti nanggung maupun terangkat.',
      'Penyesuaian turun tombol + (FAB) secara proporsional mengikuti posisi footer iOS (tetap fixed di pojok kanan bawah dan aman dari tabrakan dengan teks/badge footer, home indicator, maupun baris transaksi terbawah).',
      'Pemisahan input Catatan ke dalam kartu gelap tersendiri (Kartu 3) di bawah kartu Kategori pada modal transaksi dengan padding ringkas agar tetap nyaman di layar iOS.',
    ],
  },
  {
    version: '1.4.0',
    type: 'Minor',
    date: '03/12/2026',
    items: [
      'Pengelompokan form modal Tambah/Ubah Transaksi menjadi 2 kartu gelap berborder halus (Kartu 1: Tanggal & Nominal/Sumber Dana; Kartu 2: Kategori & Catatan) di bawah toggle Pemasukan/Pengeluaran agar tetap muat 1 layar HP tanpa scroll.',
      'Pembesaran font angka nominal dan prefiks Rp berwarna (hijau Pemasukan / merah Pengeluaran) secara adaptif hingga 9 digit (999.999.999) tanpa horizontal overflow, dengan tinggi tombol ikon Tunai & Bank disamakan (h-12) dan tetap ringkas.',
      'Penerapan batas maksimal 15 karakter (beserta indikator penghitung karakter dan pemangkasan input/paste aman) untuk nama kategori kustom.',
      'Pemindahan footer ("© 2026 — Developed by FIKRI" + badge versi v1.4.0) ke dasar aliran dokumen (min-h-dvh flex flex-col) agar tidak menutupi baris transaksi saat scroll, sementara tombol + tetap fixed dengan jarak bawah yang memadai.',
    ],
  },
  {
    version: '1.3.1',
    type: 'Patch',
    date: '02/12/2026',
    items: [
      'Penghapusan tombol install PWA dan seluruh notifikasi pembaruan (modal konfirmasi maupun toast), serta pengaktifan background forced update otomatis lewat Service Worker dengan reload aman satu kali per versi saat tidak ada modal input yang terbuka.',
      'Penyempurnaan Pull-to-Refresh tanpa jeda tunggu (cooldown), header atas tetap terkunci di posisi atas saat menarik layar, serta toast peringatan jika gagal memuat data saat offline tanpa menghapus data atau saldo yang sudah tampil.',
      'Masking PIN Admin diganti menjadi tanda bintang (*) yang sejajar di tengah dan proporsional dengan angka papan PIN.',
      'Pengembalian ikon Nominal transaksi ke ikon uang kertas, penambahan teks Rp berwarna (hijau Pemasukan / merah Pengeluaran) di dalam kotak nominal berlebar adaptif di sebelah tombol Tunai (hijau) & Bank (biru), serta penyesuaian spasi form agar tetap muat 1 layar HP.',
      'Pembaruan splash screen iOS tanpa bingkai kotak di atas latar gelap polos (#090a0b), efek fade-in halus saat halaman utama muncul, kalibrasi animasi Odometer Saldo Akhir sejak awal buka hingga setelah simpan transaksi, serta penguncian footer di bagian bawah layar dengan jarak tombol + yang konstan.',
    ],
  },
  {
    version: '1.3.0',
    type: 'Minor',
    date: '02/12/2026',
    items: [
      'Penambahan splash screen statis iOS berlatar gelap polos (#090a0b) lengkap untuk layar iPhone beserta pendaftaran aset di Service Worker.',
      'Fitur tarik untuk memperbarui (Pull-to-Refresh) di halaman utama saat posisi scroll paling atas untuk menyegarkan tanggal aktif WIB, daftar transaksi, dan Saldo Lalu tanpa mereset Saldo Akhir ke 0.',
      'Modal konfirmasi pembaruan aplikasi dengan tombol "Perbarui Sekarang" dan "Nanti" (tersimpan sementara per sesi, jeda pengecekan otomatis, serta tertunda aman saat modal input sedang terbuka).',
      'Penggabungan baris Nominal & Sumber Dana pada modal transaksi agar tetap ringkas 1 halaman tanpa scroll: ikon Rp biru statis, kotak nominal 9 digit tanpa teks Rp, serta tombol ikon Tunai (hijau) & Bank (biru).',
      'Penyempurnaan halaman Filter (pemilih bulan mandiri di bawah tab Per Bulan yang hanya diterapkan saat menekan Terapkan, serta pemisah rentang tanggal dengan tanda " — "), kalibrasi animasi Odometer Saldo Akhir 390ms pasca-modal tertutup, penyesuaian jarak bawah footer & tombol +, serta penggunaan bahasa Indonesia yang lebih sederhana di seluruh layar.',
    ],
  },
  {
    version: '1.2.6',
    type: 'Bug Fix',
    date: '01 Des 2026',
    items: [
      'Efek Odometer (rolling number) 250ms berpresisi tinggi per digit pada Saldo Akhir dengan tinggi baris terkunci (anti-jitter iOS Safari), dukungan prefers-reduced-motion, serta cold-start readiness gate hingga Saldo Lalu dan snapshot aktif siap tanpa kedipan nilai 0.',
      'Pelebaran jarak antar baris (space-y-3.5) pada modal Tambah/Edit Transaksi agar terasa lega dan nyaman disentuh sambil tetap muat 1 halaman HP tanpa scroll, serta penonaktifan saran autofill/history browser pada input Nominal.',
      'Toast notifikasi otomatis satu kali pasca-update saat cold start ("Diperbarui ke v1.2.6") beserta pemisahan bersih ADMIN_PIN_HASH (PIN) dan ADMIN_HASH wajib pada seluruh operasi tulis/hapus/migrasi batch Firestore.',
      'Preservasi posisi scroll daftar transaksi saat membuka/menutup modal atau halaman Pencarian/Filter, indikator non-intrusif hasPendingWrites saat perubahan menunggu konfirmasi server, serta paginasi kursor (limit + startAfter) pada Pencarian Lintas Riwayat.',
      'Rotasi cache Service Worker ke kas-grup-c-v1.2.6 dan sinkronisasi versi serentak di seluruh manifest rilis.',
    ],
  },
  {
    version: '1.2.5',
    type: 'Bug Fix',
    date: '01 Des 2026',
    items: [
      'Penyeragaman baris Sumber Dana & Catatan pada modal Tambah/Edit Transaksi: label teks dihapus dengan 1 ikon SVG di sisi kiri, ikon tetap di dalam tombol Tunai/Bank, input Catatan memakai placeholder="Catatan" berukuran 16px (text-base), serta form tetap muat 1 halaman HP tanpa scroll.',
      'Kalibrasi hierarki ukuran font di seluruh antarmuka (label metrik, header harian, filter, dan modal) agar serasi dengan input 16px tanpa membesarkan Saldo Akhir maupun judul utama dan bebas overflow.',
      'Aksi hapus kategori kustom milik Admin (bukan kategori bawaan) dengan konfirmasi inline dan migrasi otomatis seluruh transaksi terkait ke kategori Lainnya.',
      'Windowed Firestore subscription untuk 3 bulan terbaru + agregasi Saldo Lalu di server serta pemuatan bulan lawas/pencarian on-demand lengkap dengan penyelarasan firestore.indexes.json dan fallback aman.',
      'Rotasi cache Service Worker ke kas-grup-c-v1.2.5 serta sinkronisasi versi serentak di seluruh metadata rilis.',
    ],
  },
  {
    version: '1.2.4',
    type: 'Bug Fix',
    date: '01 Des 2026',
    items: [
      'Tombol floating + berbasis layar (position: fixed) berbentuk bulat sempurna dengan efek kaca gelap transparan (bg-zinc-900/55 backdrop-blur-md border-white/20) di right-5 bottom-[calc(env(safe-area-inset-bottom)+5.25rem)] di atas footer, ditambah bottom padding memadai agar item terbawah tidak tertutup.',
      'Penyederhanaan modal Tambah/Edit Transaksi agar muat 1 halaman HP tanpa scroll: ikon SVG langsung di dalam tombol Pemasukan/Pengeluaran (tanpa label), ikon kalender + kontrol < tanggal > di kanan, serta ikon nominal + input Rp 0 dinamis di kanan.',
      'Anti-zoom pinch/double-tap, ukuran font seluruh input/textarea >= 16px (text-base) untuk mencegah auto-zoom keyboard iOS Safari, serta penghapusan efek backdrop-blur di header/area atas layar menjadi latar solid gelap.',
      'Pembersihan optimistic state deterministik berdasarkan pencocokan ID & field snapshot (bebas ketergantungan jam perangkat) serta rotasi cache Service Worker ke kas-grup-c-v1.2.4.',
      'Upgrade Node.js CI ke v24 LTS pada deploy.yml (bebas warning EBADENGINE), fitur edit cepat kategori kustom milik Admin (nama, ikon, warna + sinkronisasi batch transaksi), serta strategi skalabilitas firestore.indexes.json & paginasi daftar/pencarian otomatis (>1.500 dokumen).',
    ],
  },
  {
    version: '1.2.3',
    type: 'Bug Fix',
    date: '01 Des 2026',
    items: [
      'Ikon SVG berdiri sendiri tanpa kotak/frame luar yang proporsional (w-6 h-6 di daftar & grid kategori, w-5 h-5 di tombol/pratinjau/toast/header modal, w-10 h-10 di empty state) serta penambahan ikon SVG pada seluruh label form TransactionModal.',
      'Stepper tanggal (< / >) berbasis zona waktu +07:00 tanpa chevron dropdown pada modal Tambah/Edit Transaksi dengan area tengah tetap membuka native date picker di iOS Safari & Android.',
      'Penyederhanaan label Nominal (tanpa teks Rp) dengan pewarnaan dinamis emerald/rose pada prefiks Rp dan nominal mengikuti tipe transaksi serta placeholder 0 abu-abu netral.',
      'Penempatan tombol floating + tepat di atas garis batas footer (position: sticky dengan safe-area-inset-bottom) agar tidak pernah menutupi footer maupun item transaksi.',
      'Saat filter aktif, Month Switcher dan kartu Saldo Akhir disembunyikan dan digantikan kartu ringkasan filter 2 baris + tombol Reset merah + 3 kolom metrik sejajar (Masuk, Keluar, Selisih).',
      'Audit skala font minimal 12px-13px dengan hierarki Saldo Akhir paling menonjol, penonaktifan blok teks UI agar terasa seperti aplikasi native, pembaruan state optimistik bebas duplikasi/rollback aman, smooth scroll hanya setelah simpan/edit transaksi, dan sinkronisasi package-lock.json + rotasi cache Service Worker kas-grup-c-v1.2.3.',
    ],
  },
  {
    version: '1.2.2',
    type: 'Bug Fix',
    date: '01 Des 2026',
    items: [
      'Penyelarasan versi esbuild (^0.27.0) dengan vite@8.4.0 pada package.json serta penambahan --legacy-peer-deps pada workflow GitHub Actions agar bebas konflik ERESOLVE.',
      'Mode Admin kini berstatus unlocked permanen di localStorage setelah PIN 6 digit benar (ala Developer Mode Android), menghapus ikon gembok di header dan menonaktifkan trigger tap 5x judul secara permanen.',
      'Pembaruan UI: tombol floating + menjadi biru solid kontras tinggi, penghapusan tombol loncat bulan (>>), dan penghapusan titik biru pada Month Picker (cukup outline biru).',
      'Penghapusan seluruh tampilan jam di UI (kartu transaksi, pencarian, detail, dan form Tambah Transaksi termasuk field Jam & teks Waktu tercatat) sambil tetap menyimpan timestamp penuh di balik layar.',
      'Standarisasi seluruh format tanggal singkat ke DD/MM/YYYY serta penggunaan format tanggal panjang (Hari, DD Bulan YYYY) pada field tanggal di modal Tambah Transaksi.',
    ],
  },
  {
    version: '1.2.1',
    type: 'Bug Fix',
    date: '01 Des 2026',
    items: [
      'Perbaikan workflow GitHub Actions (.github/workflows/deploy.yml) agar dapat berjalan dengan npm install tanpa mewajibkan package-lock.json.',
      'Pembaruan PIN Admin menjadi 6 digit dengan SHA-256 hash baru pada custom numeric keypad.',
      'Alur unlock/lock Admin via ikon gembok SVG persisten di kanan judul header setelah unlock pertama (tap 5x judul dinonaktifkan setelah unlock) serta pembersihan strip Mode Admin Aktif.',
      'Penyesuaian urutan form transaksi (Tanggal & Jam dipindah ke atas Nominal, kolom Keterangan dihapus) serta pratinjau ikon & warna kategori baru secara real-time.',
      'Penyempurnaan keseimbangan visual: perataan vertikal ikon Toast, posisi chevron input tanggal lebih proporsional, posisi pil bulan berjalan presisi di bawah panah, dan penyembunyian scrollbar untuk rasa native app.',
    ],
  },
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
