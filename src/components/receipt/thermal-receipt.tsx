"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  formatPaymentMethodLabel,
  formatReceiptDateTime,
  formatRupiah,
} from "@/lib/format";

export interface ReceiptItemData {
  id: string;
  productName: string;
  productSku: string;
  productVariant: string | null;
  productUnit: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
}

export interface ReceiptTransactionData {
  id: string;
  transactionNumber: string;
  cashierName: string;
  totalAmount: number;
  paidAmount: number;
  changeAmount: number;
  paymentMethod: string;
  status: string;
  notes?: string | null;
  createdAt: string;
  items: ReceiptItemData[];
}

export interface ReceiptStoreSetting {
  storeName: string;
  storeTagline?: string | null;
  address: string;
  phone?: string | null;
  receiptFooter: string;
  defaultPaperSize: "MM_58" | "MM_80";
}

interface ThermalReceiptProps {
  transaction: ReceiptTransactionData;
  store: ReceiptStoreSetting;
  paperSize: "MM_58" | "MM_80";
}

export function ThermalReceipt({
  transaction,
  store,
  paperSize,
}: ThermalReceiptProps) {
  const is58 = paperSize === "MM_58";
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const receiptContent = (
    <div
      data-paper={paperSize}
      className={`printable-receipt mx-auto bg-white text-black font-mono border border-slate-200 shadow-xs ${
        is58
          ? "w-[220px] p-3 text-[11px] leading-[1.35]"
          : "w-[302px] p-4 text-[12px] leading-[1.4]"
      }`}
    >
      {/* Header Toko */}
      <div className="text-center space-y-0.5">
        <p className={`font-bold tracking-wide uppercase ${is58 ? "text-[14px]" : "text-[16px]"}`}>
          {store.storeName}
        </p>
        {store.storeTagline && (
          <p className="text-[10px] text-slate-700 print:text-black">
            {store.storeTagline}
          </p>
        )}
        <p className="text-[10px] leading-snug">{store.address}</p>
        {store.phone && <p className="text-[10px]">Telp: {store.phone}</p>}
      </div>

      <div className="my-2 border-t border-dashed border-black/60" />

      {/* Meta Transaksi */}
      <div className="space-y-0.5 text-[10px]">
        <div className="flex justify-between gap-2">
          <span>No.</span>
          <span className="font-bold text-right">{transaction.transactionNumber}</span>
        </div>
        <div className="flex justify-between gap-2">
          <span>Tgl</span>
          <span className="text-right">{formatReceiptDateTime(transaction.createdAt)}</span>
        </div>
        <div className="flex justify-between gap-2">
          <span>Kasir</span>
          <span className="text-right truncate max-w-[65%]">{transaction.cashierName}</span>
        </div>
        <div className="flex justify-between gap-2">
          <span>Bayar</span>
          <span className="text-right">
            {formatPaymentMethodLabel(transaction.paymentMethod)}
          </span>
        </div>
      </div>

      <div className="my-2 border-t border-dashed border-black/60" />

      {/* Daftar Produk */}
      <div className="space-y-1.5">
        {transaction.items.map((item) => (
          <div key={item.id} className="space-y-0.5">
            <p className="font-semibold break-words">
              {item.productName}
              {item.productVariant ? ` ${item.productVariant}` : ""}
            </p>
            <div className="flex justify-between gap-2 text-[10px]">
              <span>
                {item.quantity} {item.productUnit} x {formatRupiah(item.unitPrice)}
              </span>
              <span className="font-semibold shrink-0">
                {formatRupiah(item.subtotal)}
              </span>
            </div>
          </div>
        ))}
      </div>

      <div className="my-2 border-t border-dashed border-black/60" />

      {/* Ringkasan Total */}
      <div className="space-y-1">
        <div className="flex justify-between font-bold text-[12px]">
          <span>TOTAL</span>
          <span>{formatRupiah(transaction.totalAmount)}</span>
        </div>
        <div className="flex justify-between text-[11px]">
          <span>Bayar ({formatPaymentMethodLabel(transaction.paymentMethod)})</span>
          <span>{formatRupiah(transaction.paidAmount)}</span>
        </div>
        <div className="flex justify-between font-semibold text-[11px]">
          <span>Kembalian</span>
          <span>{formatRupiah(transaction.changeAmount)}</span>
        </div>
      </div>

      <div className="my-2.5 border-t border-dashed border-black/60" />

      {/* Ucapan Terima Kasih */}
      <div className="text-center space-y-1 pt-0.5">
        <p className="text-[10px] leading-snug whitespace-pre-line">
          {store.receiptFooter}
        </p>
        <p className="text-[9px] text-slate-500 print:text-black">
          -- Struk Resmi {store.storeName} --
        </p>
      </div>
    </div>
  );

  return (
    <>
      {/* Preview di layar (disembunyikan saat print agar tidak terpotong modal/transform) */}
      <div className="print:hidden">{receiptContent}</div>

      {/* Portal langsung ke document.body khusus untuk @media print */}
      {mounted &&
        createPortal(
          <div className="print-receipt-portal hidden print:block">
            <style>{`
              @media print {
                @page {
                  size: ${is58 ? "58mm" : "80mm"} auto;
                  margin: 0;
                }
              }
            `}</style>
            {receiptContent}
          </div>,
          document.body
        )}
    </>
  );
}
