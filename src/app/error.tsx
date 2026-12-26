"use client";

import React, { useEffect } from "react";
import { AlertCircle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Application error:", error);
  }, [error]);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 text-center">
      <div className="max-w-md space-y-4 rounded-xl border border-slate-200 bg-white p-8 shadow-xs">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 text-red-600">
          <AlertCircle className="h-6 w-6" />
        </div>
        <div className="space-y-1.5">
          <h2 className="text-lg font-bold text-slate-900">Terjadi Gangguan Sistem</h2>
          <p className="text-sm text-slate-500">
            Gagal memuat halaman. Pastikan koneksi database MySQL aktif lalu coba muat ulang.
          </p>
        </div>
        <Button onClick={() => reset()} className="gap-1.5">
          <RotateCcw className="h-4 w-4" />
          Muat Ulang Halaman
        </Button>
      </div>
    </div>
  );
}
