<div align="center">
  <img src="./public/logo-wgarage-readme.png" alt="WGarage Logo" width="200" />
  <h1>WGarage</h1>
  <p><strong>Sistem Manajemen Stok &amp; Kasir (POS) Toko Onderdil, Perlengkapan Motor &amp; Bengkel</strong></p>

  <p>
    <img src="https://img.shields.io/badge/Next.js-15-000000?style=for-the-badge&logo=nextdotjs&logoColor=white" alt="Next.js 15" />
    <img src="https://img.shields.io/badge/React-19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React 19" />
    <img src="https://img.shields.io/badge/TypeScript-5.8-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
    <img src="https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS v4" />
    <img src="https://img.shields.io/badge/Prisma-v6-2D3748?style=for-the-badge&logo=prisma&logoColor=white" alt="Prisma ORM" />
    <img src="https://img.shields.io/badge/MySQL-8-4479A1?style=for-the-badge&logo=mysql&logoColor=white" alt="MySQL" />
  </p>
</div>

---

## Tentang WGarage

**WGarage** adalah aplikasi web full-stack untuk operasional toko perlengkapan motor, onderdil, dan bengkel. Dirancang agar cepat digunakan di kasir (*Point of Sale*), akurat dalam melacak stok tiap varian produk, serta responsif diakses baik melalui komputer kasir maupun smartphone (1 jaringan lokal / LAN).

## Tampilan Aplikasi

| Halaman Login | Dashboard Admin |
| :---: | :---: |
| <img src="./public/screenshots/login.png" alt="Halaman Login WGarage" width="100%" /> | <img src="./public/screenshots/dashboard.jpg" alt="Dashboard Admin WGarage" width="100%" /> |
| *Autentikasi internal Admin &amp; Kasir dengan tema bengkel modern* | *KPI real-time, grafik pendapatan interaktif, stok menipis &amp; transaksi terbaru* |

| Halaman Kasir (POS) &amp; Checkout | Manajemen Stok &amp; Riwayat |
| :---: | :---: |
| <img src="./public/screenshots/pos-checkout.png" alt="Halaman Kasir POS WGarage" width="100%" /> | <img src="./public/screenshots/stock-management.png" alt="Manajemen Stok WGarage" width="100%" /> |
| *Pencarian cepat, filter kategori ikon, keranjang &amp; checkout multi-metode* | *Pemantauan stok menipis, restock cepat, penyesuaian opname &amp; pagination* |

<div align="center">
  <p><strong>Pratinjau &amp; Cetak Struk Thermal (58 mm &amp; 80 mm)</strong></p>
  <img src="./public/screenshots/receipt-thermal.png" alt="Struk Thermal WGarage" width="380" />
</div>

## Fitur Utama

### 1. Autentikasi & Hak Akses (`ADMIN` & `CASHIER`)
- Login berbasis email & password menggunakan **Auth.js v5** (`next-auth`) dan **bcrypt**.
- Proteksi rute di **Middleware**, **Server Components**, dan **API Routes** (tanpa registrasi publik).
- Pengelolaan akun pegawai internal langsung oleh Admin melalui menu **Pengaturan Toko**.

### 2. Dashboard Admin & Analitik Pendapatan
- **Ringkasan KPI Real-Time**: Pendapatan hari ini, jumlah transaksi hari ini, total produk aktif, total kategori, dan total stok barang.
- **Grafik Pendapatan Interaktif**: Filter rentang waktu **Minggu**, **Bulan**, **Tahun**, maupun **Rentang Tanggal Kustom** dengan animasi halus.
- **Monitoring Operasional**: Daftar produk dengan stok menipis/habis dan ringkasan transaksi terbaru.
- **Riwayat Pendapatan (`/revenue`)**: Rekapitulasi pendapatan harian, rincian metode pembayaran (**Tunai**, **QRIS**, **Transfer**), dan estimasi laba kotor.

### 3. Halaman Kasir / POS Cepat (`/pos`)
- Pencarian instan berdasarkan nama produk, SKU, barcode, atau merek (mendukung enter-to-add untuk scanner barcode).
- Filter kategori dengan kartu ikon yang dapat diperluas/diringkas.
- Keranjang belanja dengan thumbnail foto produk dan kontrol kuantitas instan.
- **Mobile-First POS**: Floating checkout bar di bagian bawah layar HP dan tampilan detail checkout penuh.
- **Pembayaran Pintar**: Input nominal & kembalian khusus **Tunai**; nominal otomatis pas untuk **QRIS** & **Transfer**.
- **Transaksi Atomik**: Pemrosesan checkout menggunakan `prisma.$transaction` dengan kalkulasi harga ulang di sisi server dan proteksi anti-stok negatif.

### 4. Struk Thermal (`58 mm` & `80 mm`) & Riwayat Transaksi
- Pratinjau struk thermal dengan pilihan ukuran kertas **58 mm** dan **80 mm** langsung sebelum mencetak.
- Pencetakan bersih via browser printing (`@media print`) dengan portal khusus cetak agar struk utuh dan tidak terpotong.
- Halaman **Riwayat Transaksi** & **Detail Transaksi** berbasis snapshot harga dengan fitur cetak ulang struk.

### 5. Manajemen Kategori, Produk & Audit Stok
- **Kategori**: CRUD kategori dengan proteksi hapus jika masih digunakan oleh produk.
- **Produk & Varian**: Setiap ukuran/varian dicatat sebagai SKU mandiri lengkap dengan harga modal, harga jual, batas minimum stok, dan unggah foto produk opsional.
- **Manajemen Stok & Riwayat Mutasi**: Restock barang masuk, stok keluar, penyesuaian opname, serta jejak audit `StockMovement` lengkap.
- **Responsif & Pagination**: Seluruh halaman manajemen mendukung tampilan kartu mobile yang rapi, pilihan jumlah data per halaman (`5` / `10` / `25` / `50`), dan navigasi nomor halaman.

---

## Tech Stack

| Lapisan | Teknologi |
| :--- | :--- |
| **Framework** | Next.js 15 (App Router, Turbopack), React 19, TypeScript |
| **Styling & UI** | Tailwind CSS v4, shadcn/ui, Radix UI, Lucide React, Sonner |
| **Database & ORM** | MySQL, Prisma ORM v6 |
| **Autentikasi** | Auth.js v5 (`next-auth`), `bcrypt` |
| **Validasi & Form** | Zod, React Hook Form |

---

## Struktur Proyek

```text
WGarage/
├── prisma/
│   ├── schema.prisma          # Skema database MySQL (User, Category, Product, StockMovement, Transaction, StoreSetting)
│   └── seed.ts                # Data awal (Admin, Kasir, Kategori, Produk, Transaksi contoh)
├── public/
│   ├── logo-wgarage.png       # Logo aplikasi transparan
│   └── uploads/products/      # Penyimpanan foto produk
└── src/
    ├── app/
    │   ├── (dashboard)/       # Halaman Admin & Kasir (Dashboard, Kategori, Produk, Stok, Transaksi, Pendapatan, Pengaturan)
    │   ├── api/               # REST API Routes (Auth, Categories, Products, Stock, Transactions, Dashboard, Settings, Upload)
    │   ├── login/             # Halaman Login
    │   └── pos/               # Halaman Kasir (POS)
    ├── components/            # Komponen UI, Layout, Brand, POS, Struk Thermal, Pagination
    └── lib/                   # Helper Auth, Prisma Client, Format Rupiah/Tanggal, Validasi Zod
```

---

## Instalasi & Menjalankan Secara Lokal

### 1. Prasyarat
- **Node.js** v20+
- **MySQL** (misalnya melalui Laragon atau MySQL Server lokal)

### 2. Konfigurasi Lingkungan
Salin file `.env.example` menjadi `.env`:

```bash
cp .env.example .env
```

Sesuaikan nilai pada `.env` (khususnya `DATABASE_URL` dan `AUTH_SECRET`):

```env
DATABASE_URL="mysql://root:@127.0.0.1:3306/wgarage"
AUTH_SECRET="ganti-dengan-random-secret-minimal-32-karakter"
AUTH_TRUST_HOST=true
```

### 3. Setup Database & Jalankan Aplikasi

```bash
# Install dependencies
npm install

# Generate Prisma Client & sinkronkan skema ke MySQL
npm run db:generate
npm run db:push

# Isi data awal (Admin, Kasir, Kategori, Produk & Transaksi)
npm run db:seed

# Jalankan server development
npm run dev
```

Buka **`http://localhost:3000`** di browser laptop, atau akses melalui HP di jaringan Wi-Fi yang sama menggunakan `http://<IP-Lokal-Laptop>:3000`.

---

## Kredensial Awal (Seed Database)

| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin (Pemilik)** | `admin@wgarage.id` | `AdminWGarage123!` |
| **Kasir (Pegawai)** | `kasir@wgarage.id` | `KasirWGarage123!` |

---

## Perintah Penting

| Perintah | Keterangan |
| :--- | :--- |
| `npm run dev` | Menjalankan server development (`next dev --turbopack`) |
| `npm run build` | Build aplikasi untuk production |
| `npm run start` | Menjalankan hasil build production |
| `npm run typecheck` | Pengecekan tipe TypeScript (`tsc --noEmit`) |
| `npm run lint` | Pengecekan ESLint (`next lint`) |
| `npm run db:studio` | Membuka Prisma Studio untuk melihat isi database |
