# Pengujian browser ReBite

Chrome melalui Playwright, 2 Januari 2027. Setiap gambar merekam satu viewport. Beberapa halaman memiliki gambar tambahan setelah digulir. Tampilan mobile menggunakan emulasi perangkat di Chrome.

## Batas pengujian

- Pengguna login secara manual melalui Vite dan NestJS yang terhubung ke Neon. Beranda berhasil memuat empat produk. Tidak ada gambar sesi pribadi yang disimpan.
- Sesi dokumentasi memakai frontend Vite yang sama. GET produk dan detail mengambil katalog asli melalui proxy. Untuk menguji tombol muat lebih banyak, Playwright menyajikan 23 produk simulasi.
- Di sesi dokumentasi, endpoint privat diarahkan ke NestJS terpisah. Prisma diganti dengan data dalam memori. Login, JWT, perhitungan checkout, pembuatan gambar QR, filter, dan navigasi tetap melalui aplikasi. Profil, riwayat, nomor pesanan dan kode klaim bersifat sintetis. QR tidak dapat dipakai untuk mengambil pesanan asli.
- Ketiga fitur AI memakai Groq dengan hasil `source: ai`. Informasi makanan dan anggaran memakai katalog publik, ringkasan memakai jumlah transaksi dan porsi simulasi.
- Contoh checkout memakai dua Paket Bento seharga Rp20.000 per paket, layanan Rp1.000, dan promo HEMAT10 sebesar Rp4.000. Total Rp37.000. Dua klik menghasilkan satu permintaan per sesi.
- Keenam rute privat kembali ke login tanpa sesi. Setelah logout, tombol Kembali tetap menampilkan login. Pengujian terakhir tidak menemukan error console, request gagal, gambar rusak, atau halaman lebih lebar dari viewport.
- Tidak ada akun, transaksi, perubahan profil, atau perubahan katalog yang disimpan ke Neon. Pengujian akses tulis admin hanya memakai E2E dengan Prisma tiruan.

## Galeri

| Halaman | Desktop 1440 × 900 | Mobile 390 × 844 |
| --- | --- | --- |
| Login | [Desktop](desktop/01-login.png) | [Mobile](mobile/01-login.png) |
| Formulir daftar tanpa pengiriman | [Desktop](desktop/01b-daftar.png) | [Mobile](mobile/01b-daftar.png) |
| Beranda | [Desktop](desktop/02-beranda.png) | [Mobile](mobile/02-beranda.png) |
| Katalog | [Desktop](desktop/02b-katalog.png) | [Mobile](mobile/02b-katalog.png) |
| Katalog setelah memuat halaman kedua | [Desktop](desktop/02c-pagination.png) | [Mobile](mobile/02c-pagination.png) |
| Detail makanan | [Desktop](desktop/03-detail.png) | [Mobile](mobile/03-detail.png) |
| Informasi makanan dari Groq | [Desktop](desktop/03b-informasi-ai.png) | [Mobile](mobile/03b-informasi-ai.png) |
| Checkout | [Desktop](desktop/04-checkout.png) | [Mobile](mobile/04-checkout.png) |
| Total dan promo | [Desktop](desktop/04b-total.png) | [Mobile](mobile/04b-total.png) |
| Rekomendasi anggaran dari Groq | [Desktop](desktop/04c-anggaran-ai.png) | [Mobile](mobile/04c-anggaran-ai.png) |
| Tiket uji | [Desktop](desktop/05-tiket.png) | [Mobile](mobile/05-tiket.png) |
| Bagian bawah tiket | [Desktop](desktop/05b-klaim.png) | [Mobile](mobile/05b-klaim.png) |
| Riwayat dan ringkasan Groq | [Desktop](desktop/06-riwayat.png) | [Mobile](mobile/06-riwayat.png) |
| Rincian pesanan | [Desktop](desktop/06b-detail-pesanan.png) | [Mobile](mobile/06b-detail-pesanan.png) |
| Riwayat halaman kedua | [Desktop](desktop/06c-pagination.png) | [Mobile](mobile/06c-pagination.png) |
| Profil sintetis | [Desktop](desktop/07-profil.png) | [Mobile](mobile/07-profil.png) |
| Sesudah logout dan tombol Kembali | [Desktop](desktop/08-logout.png) | [Mobile](mobile/08-logout.png) |
