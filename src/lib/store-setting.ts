import { unstable_cache } from "next/cache";
import { PaperSize } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export interface CachedStoreSetting {
  storeName: string;
  storeTagline: string | null;
  address: string;
  phone: string | null;
  receiptFooter: string;
  defaultPaperSize: PaperSize;
}

const DEFAULT_STORE_SETTING: CachedStoreSetting = {
  storeName: "WGarage",
  storeTagline: "Toko Onderdil & Perlengkapan Motor",
  address: "Jl. Raya Bengkel Otomotif No. 28",
  phone: "0812-3456-7890",
  receiptFooter: "Terima kasih telah berbelanja di WGarage!",
  defaultPaperSize: PaperSize.MM_58,
};

/**
 * Mengambil konfigurasi toko dengan cache lintas-request (revalidate 5 menit atau via tag "store-setting").
 * Menghindari query SELECT / UPSERT berulang setiap kali pengguna berpindah halaman.
 */
export const getStoreSetting = unstable_cache(
  async (): Promise<CachedStoreSetting> => {
    const setting = await prisma.storeSetting.findUnique({
      where: { id: "default" },
      select: {
        storeName: true,
        storeTagline: true,
        address: true,
        phone: true,
        receiptFooter: true,
        defaultPaperSize: true,
      },
    });
    return setting ?? DEFAULT_STORE_SETTING;
  },
  ["wgarage-store-setting"],
  {
    revalidate: 300,
    tags: ["store-setting"],
  }
);
