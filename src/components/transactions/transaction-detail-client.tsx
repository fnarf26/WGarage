"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Printer, ReceiptText, ShieldCheck } from "lucide-react";
import {
  formatDateTime,
  formatPaymentMethodLabel,
  formatRupiah,
} from "@/lib/format";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  ThermalReceipt,
  type ReceiptStoreSetting,
  type ReceiptTransactionData,
} from "@/components/receipt/thermal-receipt";

export function TransactionDetailClient({
  transaction,
  store,
}: {
  transaction: ReceiptTransactionData;
  store: ReceiptStoreSetting;
}) {
  const [paperSize, setPaperSize] = useState<"MM_58" | "MM_80">(
    store.defaultPaperSize || "MM_58"
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <PageHeader
        className="no-print"
        leading={
          <Link href="/transactions">
            <Button variant="outline" size="icon" aria-label="Kembali" className="bg-white/90">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
        }
        icon={<ReceiptText className="h-5 w-5" />}
        title={
          <>
            <h1 className="font-mono text-lg sm:text-xl font-bold text-slate-900">
              {transaction.transactionNumber}
            </h1>
            <Badge variant="success">
              {transaction.status === "COMPLETED" ? "Selesai" : transaction.status}
            </Badge>
          </>
        }
        description={`${formatDateTime(transaction.createdAt)} · Kasir: ${transaction.cashierName}`}
        actions={
          <>
            <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
              <button
                type="button"
                onClick={() => setPaperSize("MM_58")}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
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
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  paperSize === "MM_80"
                    ? "bg-slate-900 text-white"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                80 mm
              </button>
            </div>
            <Button onClick={() => window.print()} size="sm" className="gap-1.5 shadow-xs">
              <Printer className="h-4 w-4" />
              Cetak Ulang Struk
            </Button>
          </>
        }
      />

      {/* Main Content Grid */}
      <div className="grid gap-6 xl:grid-cols-12 items-start">
        {/* Rincian Item */}
        <div className="no-print xl:col-span-7 space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Detail Produk Terjual</CardTitle>
              <CardDescription>
                Nama dan harga produk disimpan sebagai snapshot saat transaksi dilakukan.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Produk</TableHead>
                    <TableHead className="text-center">Qty</TableHead>
                    <TableHead className="text-right">Harga Satuan</TableHead>
                    <TableHead className="text-right">Subtotal</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {transaction.items.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell>
                        <p className="font-semibold text-slate-900">
                          {item.productName}
                          {item.productVariant ? ` (${item.productVariant})` : ""}
                        </p>
                        <p className="font-mono text-xs text-slate-500">
                          {item.productSku}
                        </p>
                      </TableCell>
                      <TableCell className="text-center font-mono text-xs font-semibold">
                        {item.quantity} {item.productUnit}
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs">
                        {formatRupiah(item.unitPrice)}
                      </TableCell>
                      <TableCell className="text-right font-mono font-bold text-slate-900">
                        {formatRupiah(item.subtotal)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5 space-y-2.5 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Metode Pembayaran</span>
                <span className="font-semibold text-slate-900">
                  {formatPaymentMethodLabel(transaction.paymentMethod)}
                </span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Total Belanja</span>
                <span className="font-mono font-bold text-slate-900">
                  {formatRupiah(transaction.totalAmount)}
                </span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Total Pembayaran</span>
                <span className="font-mono font-semibold text-slate-900">
                  {formatRupiah(transaction.paidAmount)}
                </span>
              </div>
              <div className="flex justify-between text-emerald-700 font-semibold border-t border-slate-100 pt-2.5">
                <span>Kembalian</span>
                <span className="font-mono">{formatRupiah(transaction.changeAmount)}</span>
              </div>
              {transaction.notes && (
                <div className="border-t border-slate-100 pt-2.5 text-xs text-slate-500">
                  <span className="font-semibold text-slate-700">Catatan:</span>{" "}
                  {transaction.notes}
                </div>
              )}
              <div className="flex items-center gap-1.5 pt-2 text-[11px] text-slate-400">
                <ShieldCheck className="h-3.5 w-3.5" />
                Transaksi selesai bersifat permanen dan tidak dapat dihapus langsung demi integritas pembukuan.
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Preview Struk Thermal */}
        <div className="xl:col-span-5">
          <Card className="print:border-none print:shadow-none">
            <CardHeader className="no-print pb-3">
              <CardTitle className="text-base">Pratinjau Struk Thermal ({paperSize === "MM_58" ? "58 mm" : "80 mm"})</CardTitle>
              <CardDescription>
                Saat dicetak, seluruh navigasi dashboard disembunyikan otomatis.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex justify-center bg-slate-100/70 py-6 rounded-b-xl print:bg-white print:p-0">
              <ThermalReceipt
                transaction={transaction}
                store={store}
                paperSize={paperSize}
              />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
