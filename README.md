# ARENIO — Katalog Sepatu Pria UMKM

Aplikasi web katalog produk UMKM sepatu pria **ARENIO** yang dibangun menggunakan **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, dan **PostgreSQL** (Neon / Supabase melalui Vercel Marketplace), serta di-deploy menggunakan **Vercel**.

Proyek ini dibuat untuk memenuhi **Tugas Individu Mata Kuliah Cloud Computing**:
- **Brand**: ARENIO
- **Nama**: Muhammad Fakhri
- **NIM**: 241011701106
- **Program Studi**: Sistem Informasi

---

## Fitur Utama

1. **Katalog Produk Minimalis & Responsif**
   - Desain modern dengan dominasi warna putih, hitam, abu-abu muda, dan aksen cokelat kulit.
   - Hero section *"STEP INTO YOUR STYLE"* dengan tombol **Shop Now**.
   - Tiga kategori produk: **New Arrivals**, **Dress Shoes**, dan **Boots**.
   - Bagian **Featured Collection** dalam grid responsif 3 kolom menampilkan foto, nama produk, harga dalam **Rupiah**, dan deskripsi dari PostgreSQL.
   - Fitur **Search** dan pratinjau **Cart** ringan di navbar (tanpa sistem login, checkout, atau pembayaran).

2. **Formulir Tambah Produk**
   - Input **Nama Produk**, **Harga Produk (Rp)**, dan **Deskripsi Produk**.
   - Validasi input di sisi client dan server.
   - Notifikasi berhasil atau gagal saat menyimpan produk.
   - Daftar produk otomatis diperbarui setelah data tersimpan ke PostgreSQL dan tetap bertahan saat halaman di-refresh atau aplikasi di-deploy ulang.

3. **Database PostgreSQL & Endpoint API**
   - Tabel `products` (`id`, `name`, `price`, `description`, `created_at`) dibuat otomatis jika belum tersedia serta dilengkapi data awal contoh sepatu ARENIO.
   - `GET /api/products` — Mengambil seluruh daftar produk dari PostgreSQL.
   - `POST /api/products` — Memvalidasi dan menyimpan produk baru ke PostgreSQL.
   - `GET /health` — Memeriksa status aplikasi dan koneksi aktif ke PostgreSQL.

---

## Struktur Proyek

```text
arenio/
├── public/
│   └── images/                # Aset foto studio sepatu pria ARENIO
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   └── products/
│   │   │       └── route.ts   # Endpoint GET & POST /api/products
│   │   ├── health/
│   │   │   └── route.ts       # Endpoint GET /health (cek koneksi DB)
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   └── page.tsx           # Halaman utama SSR katalog ARENIO
│   ├── components/
│   │   └── ArenioCatalog.tsx  # UI katalog, filter kategori, search, & form tambah produk
│   └── lib/
│       ├── catalog.ts         # Formatter Rupiah & pemetaan gambar/kategori sepatu
│       └── db.ts              # Koneksi PostgreSQL server-side & inisialisasi tabel
├── .env.example               # Template environment variable
├── .gitignore                 # Mengabaikan .env / .env.local agar kredensial tidak terunggah
├── next.config.ts
└── package.json
```

---

## Cara Menjalankan Proyek Secara Lokal

1. **Masuk ke direktori proyek dan instal dependensi:**
   ```bash
   cd arenio
   npm install
   ```

2. **Siapkan environment variable:**
   Salin file `.env.example` menjadi `.env.local`:
   ```bash
   cp .env.example .env.local
   ```
   Lalu isi `DATABASE_URL` dengan connection string PostgreSQL Anda (dari Neon, Supabase, atau PostgreSQL lokal):
   ```env
   DATABASE_URL="postgresql://username:password@ep-example.us-east-2.aws.neon.tech/neondb?sslmode=require"
   ```

3. **Jalankan server pengembangan:**
   ```bash
   npm run dev
   ```
   Buka browser dan kunjungi `http://localhost:3000`.
   Untuk memeriksa koneksi database, buka `http://localhost:3000/health`.

> **Catatan:** Tabel `products` dan 6 data produk contoh ARENIO akan dibuat secara otomatis saat aplikasi atau endpoint `/api/products` / `/health` pertama kali terhubung ke PostgreSQL.

---

## Menghubungkan Database PostgreSQL dari Vercel Marketplace

1. Buka dashboard [Vercel](https://vercel.com) dan pilih proyek Anda (atau buat proyek baru).
2. Masuk ke tab **Storage** atau **Marketplace** -> pilih **Create Database**.
3. Pilih penyedia PostgreSQL dari Vercel Marketplace (**Neon** atau **Supabase**).
4. Ikuti wizard pembuatan database hingga selesai, lalu pilih **Connect Project** untuk menghubungkan database ke proyek Vercel Anda.
5. Pastikan environment variable `DATABASE_URL` telah ditambahkan secara otomatis ke proyek Vercel (untuk environment **Production**, **Preview**, dan **Development**).

---

## Mengatur Environment Variable di Vercel Secara Manual

Jika `DATABASE_URL` belum terpasang otomatis:
1. Buka **Project Settings -> Environment Variables** di dashboard Vercel.
2. Tambahkan variabel:
   - **Key**: `DATABASE_URL`
   - **Value**: *connection string PostgreSQL Anda* (contoh dari Neon/Supabase)
   - **Environments**: centang **Production**, **Preview**, dan **Development**.
3. Klik **Save**, lalu lakukan **Redeploy** agar perubahan berlaku.

---

## Menghubungkan GitHub & Deployment di Vercel

1. **Inisialisasi & Push ke GitHub:**
   ```bash
   git init
   git add .
   git commit -m "Initial commit: ARENIO Next.js PostgreSQL catalog"
   git branch -M main
   git remote add origin https://github.com/<username-anda>/<nama-repo>.git
   git push -u origin main
   ```
   *(Pastikan file `.env` dan `.env.local` tidak ikut terunggah; keduanya sudah diabaikan di `.gitignore`.)*

2. **Hubungkan Repository ke Vercel:**
   - Buka dashboard Vercel -> **Add New... -> Project**.
   - Pilih repository GitHub Anda (`<nama-repo>`).
   - Pastikan **Root Directory** mengarah ke folder proyek (`arenio` jika diletakkan di subfolder, atau `.` jika repository langsung berisi isi folder `arenio`).
   - Pastikan environment variable `DATABASE_URL` sudah terhubung, lalu klik **Deploy**.
   - Setelah selesai, aplikasi dapat diakses publik melalui domain `*.vercel.app`.
   - Setiap `push` ke branch `main` akan otomatis menjalankan **Production Deployment**.

3. **Membuat Preview Deployment pada Branch Terpisah:**
   ```bash
   git checkout -b feat/update-katalog
   # Lakukan perubahan kecil pada kode/tampilan
   git add .
   git commit -m "Update tampilan katalog ARENIO"
   git push -u origin feat/update-katalog
   ```
   - Vercel otomatis membuat **Preview Deployment** dengan URL unik untuk branch tersebut.
   - Uji aplikasi dan `/health` pada URL preview, kemudian lakukan Pull Request / Merge ke branch `main` agar perubahan tayang di URL produksi.

---

## Keamanan Konfigurasi

- Koneksi PostgreSQL hanya dijalankan di **server-side** (`src/lib/db.ts`, API routes, dan Server Component).
- Kredensial database dibaca hanya dari environment variable `process.env.DATABASE_URL` dan tidak pernah ditulis di dalam source code.
- File `.env` dan `.env.local` diblokir oleh `.gitignore`, sedangkan `.env.example` disediakan sebagai referensi tanpa kredensial asli.
