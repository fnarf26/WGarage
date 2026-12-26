import React from "react";
import Link from "next/link";
import { ArrowLeft, Wrench } from "lucide-react";
import { WGarageLogo } from "@/components/brand/wgarage-logo";
import { Button } from "@/components/ui/button";

export default function NotFoundPage() {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 text-center">
      <WGarageLogo size="md" />
      <div className="mt-8 max-w-md space-y-3">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
          <Wrench className="h-6 w-6" />
        </div>
        <h1 className="text-2xl font-bold text-slate-900">Halaman Tidak Ditemukan</h1>
        <p className="text-sm text-slate-500">
          Halaman atau data transaksi yang Anda cari tidak tersedia atau telah dipindahkan.
        </p>
        <div className="pt-2">
          <Link href="/">
            <Button className="gap-1.5">
              <ArrowLeft className="h-4 w-4" />
              Kembali ke Beranda
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
