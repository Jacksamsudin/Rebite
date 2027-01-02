# ReBite

ReBite membantu pengguna mencari makanan surplus, memesan sesuai stok, dan menunjukkan tiket QR saat pengambilan. Frontend React dan Vite berada di direktori utama. API NestJS di `be/` memakai Prisma ORM dan PostgreSQL, termasuk Neon.

## Menjalankan secara lokal

Gunakan Node.js 24 dan npm. Jalankan perintah berikut dari direktori utama dengan PowerShell. Perintah penyalinan hanya membuat file konfigurasi yang belum ada.

```powershell
npm ci
if (!(Test-Path .env)) { Copy-Item .env.example .env }
Set-Location be
npm ci
if (!(Test-Path .env)) { Copy-Item .env.example .env }
```

Isi `DATABASE_URL` untuk database yang dituju dan `JWT_SECRET` dengan rahasia acak yang kuat di `be/.env`. Untuk Neon, gunakan connection string PostgreSQL yang disediakan proyek beserta pengaturan SSL. Simpan kunci dan kredensial hanya di backend.

Dari folder `be/`, periksa skema dan buat Prisma Client.

```powershell
npx prisma validate
npx prisma generate
```

Jika database **lokal terpisah dan kosong**, periksa kembali tujuannya sebelum menjalankan langkah opsional berikut. Jangan menjalankan migrasi ke database bersama tanpa persetujuan tim.

```powershell
npx prisma migrate deploy
node --env-file=.env prisma/seed-products.js
```

Seed memakai empat produk dari `public/makanan.json`. Produk dengan nama yang belum ada akan dibuat. Untuk nama yang sudah ada, hanya harga normal yang masih kosong yang dapat diisi. Stok, harga jual, dan status nonaktif tetap dipertahankan. Katalog aplikasi dibaca dari API.

Jalankan `npm run start:dev` dari `be/`. Buka terminal kedua di direktori utama dan jalankan `npm run dev`. Buka alamat yang diberikan Vite, biasanya [localhost port 5173](http://localhost:5173).

## Konfigurasi

| Variabel | Kegunaan |
| --- | --- |
| `VITE_API_URL` | Basis URL frontend termasuk `/api`. Nilai lokal `/api` menggunakan proxy Vite ke port backend. Untuk hosting terpisah, gunakan URL lengkap API saat build. |
| `PORT` | Port NestJS, default 3000. Proxy lokal membaca nilai di `be/.env`. |
| `CORS_ORIGINS` | Daftar origin frontend lengkap, dipisah koma tanpa path. |
| `ADMIN_USER_IDS` | ID akun admin yang sudah diverifikasi, dipisah koma. Jika kosong, perubahan katalog dan penukaran tiket ditolak. |
| `DEMO_USER_PASSWORD` | Opsional, hanya untuk skrip akun demo lokal. Tidak dipakai untuk registrasi atau login biasa. |
| `GROQ_API_KEY` | Kunci Groq milik backend. Jangan gunakan awalan `VITE_` untuk rahasia. |
| `GROQ_API_URL` | Endpoint resmi `https://api.groq.com/openai/v1/chat/completions`. |
| `GROQ_MODEL` | Model yang dipakai ketiga fitur, `openai/gpt-oss-20b`. |

## Integrasi Groq

Gunakan tiga variabel `GROQ_*` di `be/.env` sesuai [template backend](be/.env.example). Jika kunci sudah tersimpan sebagai `GROQ_API_KEY`, pertahankan nilainya. Mulai ulang backend setelah mengubah konfigurasi. Lihat [model aktif](https://console.groq.com/docs/models) dan [batas paket gratis](https://console.groq.com/docs/rate-limits) sebelum mengganti model. Aplikasi tidak mengganti provider atau menaikkan paket otomatis.

| Fitur dan endpoint privat | Data untuk Groq | Hasil lokal saat Groq tidak tersedia |
| --- | --- | --- |
| Detail makanan · `POST /api/ai/foods/{id}/information` | Pertanyaan dan nama, kategori, deskripsi, harga serta stok produk aktif | Deskripsi katalog |
| Rekomendasi anggaran · `POST /api/orders/budget-recommendation` | Anggaran, biaya layanan dan maksimal 30 produk aktif sesuai stok serta harga | Maksimal lima pilihan dari katalog |
| Dampak penyelamatan makanan · `GET /api/order-history/me/ai-summary` | Jumlah transaksi dan porsi PAID atau COMPLETED milik pengguna dari JWT | Statistik transaksi atau pesan riwayat kosong |

Server memeriksa ulang ID produk, harga, stok dan jumlah rekomendasi. Total belanja ditambahkan secara lokal. ID pengguna hanya dipakai untuk filter dan pemisahan cache di backend. Hindari informasi pribadi pada pertanyaan dan deskripsi produk. Filter lokal mengenali beberapa pola seperti email, nomor telepon dan kredensial lalu memakai fallback. Filter ini tidak dapat mendeteksi semua bentuk data pribadi.

Respons `source: "ai"` menandai hasil Groq, termasuk hasil yang masih ada di cache. Respons `source: "fallback"` menandai hasil lokal ketika konfigurasi belum lengkap, data tidak cukup, kuota habis, jawaban gagal diproses atau batas waktu 10 detik terlewati. Permintaan identik berbagi hasil selama 60 detik per proses, dengan maksimal 100 entri per layanan.

## API dan alur pemesanan

Buka [Swagger UI](http://localhost:3000/api/docs) atau [OpenAPI JSON](http://localhost:3000/api/docs-json) sesuai port backend. Untuk akun baru, gunakan `POST /api/auth/register` di Swagger, lalu masuk melalui halaman login. Untuk menguji endpoint privat di Swagger, masukkan nilai `accessToken` dari register atau login ke **Authorize**.

- Login menyimpan token dan profil sesi di `sessionStorage`. Profil tersedia melalui `GET` dan `PATCH /api/users/me`.
- `GET /api/products` menerima `page`, `limit`, `search`, dan `kategori`. Admin dapat menambah produk melalui POST dan mengubah atau menonaktifkannya melalui PATCH atau DELETE pada `/api/products/{id}`. Soft delete memakai `isAvailable=false` agar relasi transaksi tetap utuh.
- Checkout menghitung ulang harga jual, biaya layanan Rp1.000, dan promo HEMAT10 di server. Perubahan stok dan pembuatan pesanan berlangsung dalam satu transaksi. Pembayaran masih simulasi. Tombol dikunci saat permintaan berlangsung. Jika koneksi putus setelah mengirim pembayaran, cek riwayat sebelum mencoba lagi.
- Setelah pembayaran, `POST /api/tickets` membuat atau mengambil tiket unik berdasarkan `orderId`. QR berasal dari backend. Tiket dapat dicetak dan dibuka kembali dari riwayat. Endpoint `/api/tickets/test/verify` hanya memeriksa format dan tidak menukarkan tiket.
- `GET /api/order-history/me` mendukung filter status dan pagination. `hasMore` menunjukkan adanya halaman berikutnya. Batas halaman maksimum 100 entri. Pemilik hanya dapat membatalkan pesanan PENDING.
- Helmet aktif. Batas umum per IP per endpoint adalah 100 permintaan per menit. Login dan registrasi masing-masing dibatasi 10 per menit. Penghitung disimpan di memori proses.

## Demonstrasi admin melalui Swagger

Pengelolaan produk dilakukan melalui Swagger. Gunakan backend dengan database uji terpisah. Untuk menyiapkan admin demo, daftarkan akun sintetis, ambil nilai `id` dari `GET /api/users/me`, lalu masukkan ID itu ke `ADMIN_USER_IDS` pada proses uji saja. Muat ulang backend setelah perubahan konfigurasi. Jangan menebak ID akun dari urutan registrasi.

1. Masuk melalui `POST /api/auth/login`. Klik **Authorize** dan tempel nilai `accessToken` tanpa awalan Bearer. Jangan bagikan token atau tangkapan layar bagian Curl.
2. Pada bagian **Produk**, gunakan **Try it out** dan **Execute** untuk `POST /api/products`. Simpan ID dari respons 201.
3. Baca produk dengan `GET /api/products/{id}`. Ubah harga dan stok melalui `PATCH /api/products/{id}`. Uji checkout menggunakan akun pembeli saat produk masih aktif.
4. Untuk penukaran, gunakan `POST /api/tickets/verify` sebagai admin. Isi `kode` dari tiket aktif pembeli. Respons 200 menandai tiket USED dan pesanan COMPLETED dalam satu transaksi. Percobaan kedua menghasilkan 409. Endpoint `/api/tickets/test/verify` hanya memeriksa format.
5. Nonaktifkan produk melalui `DELETE /api/products/{id}`. Detail publik kemudian mengembalikan 404. Item transaksi tetap tersimpan.
6. Ganti token dengan akun biasa untuk memeriksa respons 403 pada operasi admin. Hapus otorisasi untuk memeriksa respons 401. Akses baca katalog tetap publik.

[Bukti integrasi PostgreSQL dan Swagger](docs/integration/README.md) memuat hasil uji serta batasannya. [Galeri browser](docs/screenshots/README.md) berisi pengujian tampilan dari sesi terpisah dengan data privat simulasi.

## Pengujian dan build

Dari direktori utama jalankan `npm test`, `npm run lint`, dan `npm run build`. Dari `be/` jalankan perintah berikut.

```powershell
npm test -- --runInBand
npm run test:e2e -- --runInBand
npm run lint
npm run build
```

Unit test dan E2E memakai data tiruan untuk Prisma dan tidak memerlukan akses ke Neon. E2E menjalankan server HTTP NestJS dengan validasi, JWT, Swagger, dan pembatasan permintaan. Tes otomatis memakai simulasi Groq dan tidak menggunakan kuota. Untuk uji langsung melalui Swagger, gunakan akun dan data uji terpisah, lalu periksa field `source` untuk setiap endpoint. Ringkasan AI membutuhkan setidaknya satu transaksi PAID atau COMPLETED.

Hasil build frontend berada di `dist/` dan backend di `be/dist/`. File `vercel.json` mengatur build frontend dan rute React Router. Backend perlu dijalankan terpisah dengan origin frontend yang diizinkan. Konfigurasi ini tidak menjalankan deployment.
