# Hasil integrasi akhir ReBite

Pengujian 2 Januari 2027 di branch `tester` menggunakan Node 24, PostgreSQL 18.7, Prisma 6.19.3, Chrome, Playwright, dan Swagger UI. [Log HTTP dan daftar operasi OpenAPI](hasil.json) tidak memuat token atau kredensial.

## Pemisahan lingkungan

| Lingkungan | Penggunaan |
| --- | --- |
| PostgreSQL lokal | Cluster sementara baru, hanya mendengarkan di loopback, dengan autentikasi SCRAM. Tiga akun sintetis dan satu produk dibuat lewat API. Seluruh pengujian tulis di bawah menggunakan database ini. |
| Neon kelompok | Tidak digunakan untuk pengujian akhir. Login dan katalog asli sudah diperiksa pada [sesi browser sebelumnya](../screenshots/README.md). Tidak ada penulisan, migrasi, atau seed ke Neon. |
| Mock | Unit test dan E2E Jest memakai Prisma tiruan. Bukti di halaman ini berasal dari sesi PostgreSQL lokal yang terpisah dari Jest. |
| Groq | Layanan asli dengan katalog, pertanyaan, anggaran, dan statistik pesanan sintetis. |

Sebelum migrasi, penguji memeriksa direktori data server, nama database sementara, alamat, port, dan ketiadaan tabel publik. Koneksi Prisma diperiksa kembali dengan SQL. Ketiga migrasi dalam repositori diterapkan ke database kosong tersebut, tanpa seed. Status migrasi mutakhir. Koneksi NestJS diperiksa lagi sebelum membuat data. Cluster uji dihentikan setelah pengujian. Konfigurasi admin hanya aktif dalam proses uji.

## Bukti Swagger dan CRUD

[Buka daftar operasi produk](swagger-produk.png). Keempat perubahan keadaan dan pembacaan berikut dijalankan lewat **Try it out** di Swagger UI dengan akun admin sintetis. Bukti hanya menampilkan respons server.

| Operasi | Bukti | Hasil |
| --- | --- | --- |
| POST /api/products | [Create](01-create.png) | 201, produk aktif, harga Rp12.000 dan stok 8 |
| GET /api/products/{id} | [Read](02-read.png) | 200, produk yang baru dibuat dapat dibaca |
| PATCH /api/products/{id} | [Update](03-update.png) | 200, harga Rp10.000 dan stok 9 |
| DELETE /api/products/{id} | [Soft delete](04-soft-delete.png) | 200, isAvailable menjadi false setelah checkout. Stok akhir 7. |

Setelah soft delete, detail mengembalikan 404 dan katalog kosong. SQL mengonfirmasi baris produk dan item transaksi tetap tersimpan. OpenAPI berisi 25 operasi dengan respons 2xx. Seluruh 19 operasi privat mengembalikan 401 tanpa Bearer. Akun biasa mendapat 403 saat menambah, mengubah, menonaktifkan produk, atau menukarkan tiket. Sebelum admin uji ditetapkan, akun tersebut juga mendapat 403. Kedua GET produk bersifat publik.

## Alur pembeli dan penukaran

| Pemeriksaan | Hasil |
| --- | --- |
| Registrasi dan login | Tiga registrasi mendapat 201 dan login mendapat 200. Pembeli juga masuk lewat antarmuka React. |
| Profil | GET, PATCH, GET berhasil. Nama tersimpan di SQL. Pembeli mengubah profil melalui browser, mengosongkan nomor telepon, dan memuat ulang halaman. Nilai telepon menjadi NULL. |
| Katalog dan pencarian | Produk yang diperbarui terbaca lewat API dan halaman detail. |
| Checkout | Pembeli memesan 2 porsi × Rp10.000. HEMAT10 mengurangi Rp2.000, biaya layanan Rp1.000. Total Rp19.000. SQL mengonfirmasi satu pesanan PAID dan stok 9 menjadi 7. |
| Tiket | Gambar QR PNG sama setelah muat ulang. Satu tiket tersimpan dan bisa dibuka lagi dari riwayat. |
| Isolasi akun | Riwayat pembeli berisi satu pesanan. Akun lain memiliki riwayat kosong. Detail dan pembatalan lintas akun mendapat 404. Riwayat lama, ringkasan, pembuatan dan pembacaan tiket lintas akun mendapat 403. |
| Penukaran | Uji format tidak mengubah status ACTIVE. Dua permintaan admin bersamaan menghasilkan satu 200 dan satu 409. Percobaan berikutnya mendapat 409. SQL mengonfirmasi USED dan COMPLETED. Tautan lama tidak membuat tiket atau QR baru. |
| Logout | Setelah keluar, membuka profil mengarahkan pengguna kembali ke login. Logout menghapus sesi browser, tanpa pencabutan JWT di server. |
| Groq | Ketiga fitur mengembalikan `source: ai`. Jawaban menyebut isi roti, rekomendasi sesuai produk dan anggaran Rp22.000, statistik ringkasan sesuai dua porsi. |

## Pemeriksaan kode

- Unit test frontend 3/3, backend 48/48, E2E 22/22. Total 73 pengujian otomatis.
- Build Vite dan NestJS, TypeScript backend, Prisma validate, dan git diff --check lulus.
- Lint backend bersih. Lint root selesai tanpa error dengan dua peringatan no-cond-assign pada artefak kompilasi lama di `be/prisma/prisma.module.js` dan `be/prisma/prisma.service.js`.
- Pengujian ini tidak mencakup pembayaran sungguhan, pemindai QR fisik atau deployment. Pembayaran tetap simulasi. Penukaran diuji dengan mengirim kode melalui API.
- Pengelolaan produk menggunakan Swagger sesuai keputusan tim. Belum ada rubrik resmi UAS dalam repositori untuk memeriksa bobot dan kelengkapan penilaian.
