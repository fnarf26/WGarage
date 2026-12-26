"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, LayoutDashboard, Printer, RotateCcw } from "lucide-react";
import {
  ThermalReceipt,
  type ReceiptStoreSetting,
  type ReceiptTransactionData,
} from "@/components/receipt/thermal-receipt";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface ReceiptModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  transaction: ReceiptTransactionData | null;
  store: ReceiptStoreSetting;
  userRole: "ADMIN" | "CASHIER";
  onNewTransaction?: () => void;
  isReprint?: boolean;
}

export function ReceiptModal({
  open,
  onOpenChange,
  transaction,
  store,
  userRole,
  onNewTransaction,
  isReprint = false,
}: ReceiptModalProps) {
  const [paperSize, setPaperSize] = useState<"MM_58" | "MM_80">(
    store.defaultPaperSize || "MM_58"
  );

  useEffect(() => {
    setPaperSize(store.defaultPaperSize || "MM_58");
  }, [store.defaultPaperSize]);

  if (!transaction) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md sm:max-w-lg">
        <DialogHeader className="no-print">
          <DialogTitle className="flex items-center gap-2 text-emerald-700">
            <CheckCircle2 className="h-5 w-5" />
            {isReprint ? "Pratinjau & Cetak Ulang Struk" : "Transaksi Berhasil!"}
          </DialogTitle>
          <DialogDescription>
            {isReprint
              ? `Nomor struk ${transaction.transactionNumber}. Pilih ukuran kertas thermal sebelum mencetak.`
              : `Transaksi ${transaction.transactionNumber} telah tersimpan dan stok produk otomatis diperbarui.`}
          </DialogDescription>
        </DialogHeader>

        {/* Pilihan Ukuran Kertas Thermal */}
        <div className="no-print flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
          <span className="text-xs font-medium text-slate-600">Ukuran Kertas Thermal</span>
          <div className="inline-flex rounded-md border border-slate-200 bg-white p-0.5">
            <button
              type="button"
              onClick={() => setPaperSize("MM_58")}
              className={`rounded px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                paperSize === "MM_58"
                  ? "bg-slate-900 text-white"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              58 mm
            </button>
            <button
              type="button"
              onClick={() => setPaperSize("MM_80")}
              className={`rounded px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                paperSize === "MM_80"
                  ? "bg-slate-900 text-white"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              80 mm
            </button>
          </div>
        </div>

        {/* Preview Struk */}
        <div className="flex justify-center rounded-xl bg-slate-100/80 p-4 print:bg-white print:p-0">
          <ThermalReceipt
            transaction={transaction}
            store={store}
            paperSize={paperSize}
          />
        </div>

        {/* Action Buttons */}
        <div className="no-print flex flex-col gap-2 pt-1">
          <Button onClick={handlePrint} className="w-full gap-2 font-semibold">
            <Printer className="h-4 w-4" />
            Cetak Struk ({paperSize === "MM_58" ? "58 mm" : "80 mm"})
          </Button>

          <div className="grid grid-cols-2 gap-2">
            {onNewTransaction ? (
              <Button
                type="button"
                variant="outline"
                onClick={onNewTransaction}
                className="gap-1.5"
              >
                <RotateCcw className="h-4 w-4" />
                Transaksi Baru
              </Button>
            ) : (
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
              >
                Tutup
              </Button>
            )}

            <Link
              href={userRole === "ADMIN" ? "/dashboard" : "/transactions"}
              className="w-full"
            >
              <Button type="button" variant="secondary" className="w-full gap-1.5">
                <LayoutDashboard className="h-4 w-4" />
                {userRole === "ADMIN" ? "Ke Dashboard" : "Riwayat Transaksi"}
              </Button>
            </Link>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
