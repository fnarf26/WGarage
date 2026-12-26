import type { Metadata } from "next";
import { Toaster } from "sonner";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "WGarage — Sistem Stok & Kasir Toko Onderdil Motor",
    template: "%s | WGarage",
  },
  description:
    "Aplikasi manajemen stok produk dan kasir (POS) untuk toko perlengkapan motor, onderdil, dan kebutuhan bengkel.",
  icons: {
    icon: "/logo-wgarage.png",
    shortcut: "/logo-wgarage.png",
    apple: "/logo-wgarage.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body className="min-h-screen font-sans">
        {children}
        <Toaster
          position="top-right"
          richColors
          closeButton
          toastOptions={{
            className: "font-sans",
          }}
        />
      </body>
    </html>
  );
}
