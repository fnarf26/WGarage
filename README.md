# WGarage — Sistem Manajemen Stok & Kasir Toko Onderdil Motor

Aplikasi web full-stack berbasis **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **shadcn/ui**, **Prisma ORM**, dan **MySQL** untuk mengelola stok produk dan transaksi Point of Sale (POS) toko perlengkapan motor, onderdil, dan kebutuhan bengkel.

## Fitur Utama

- **Autentikasi & Role-Based Access Control (Admin & Kasir)**: Login berbasis email & password (`Auth.js` + `bcrypt`), proteksi middleware & server-side pada seluruh halaman dan API, tanpa registrasi publik.
- **Dashboard Admin**: Kartu ringkasan real-time (pendapatan hari ini, transaksi hari ini, total produk, total kategori, total stok), daftar produk stok menipis, serta ringkasan transaksi terbaru.
- **Manajemen Kategori**: CRUD kategori produk dengan proteksi agar kategori yang masih dipakai produk tidak dapat dihapus.
- **Manajemen Produk & Varian**: Pencatatan setiap ukuran/varian sebagai produk terpisah (SKU unik, barcode opsional, harga modal, harga jual, stok, satuan, batas minimum stok, foto opsional).
- **Manajemen Stok & Riwayat Mutasi**: Restock barang masuk, pengurangan stok keluar, koreksi stok opname, pencegahan stok negatif, serta jejak audit `StockMovement` lengkap.
- **Halaman Kasir / POS Cepat**: Pencarian instan nama/SKU/barcode, filter kategori, keranjang belanja responsif, kalkulasi subtotal/total/kembalian Rupiah otomatis, validasi pembayaran, dan pemrosesan transaksi atomik (`prisma.$transaction`) yang menghitung ulang harga di server.
- **Struk Thermal 58 mm & 80 mm**: Tampilan struk siap cetak lewat browser printing (`@media print`) dengan pilihan ukuran kertas 58 mm dan 80 mm.
- **Riwayat Transaksi & Cetak Ulang**: Pencarian nomor transaksi, filter tanggal & kasir, halaman detail transaksi berbasis snapshot harga, serta cetak ulang struk.

## Kredensial Awal (Seed Database)

Setelah menjalankan `npm run db:seed`:

| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin (Pemilik)** | `admin@wgarage.id` | `AdminWGarage123!` |
| **Kasir (Pegawai)** | `kasir@wgarage.id` | `KasirWGarage123!` |

## Instalasi & Menjalankan Secara Lokal

1. Pastikan layanan **MySQL** aktif dan buat database `wgarage`.
2. Salin `.env.example` menjadi `.env` lalu sesuaikan `DATABASE_URL` dan `AUTH_SECRET`.
3. Jalankan perintah berikut:

```bash
npm install
npm run db:generate
npm run db:push
npm run db:seed
npm run dev
```

Buka `http://localhost:3000` pada browser.
