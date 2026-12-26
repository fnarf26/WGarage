"use client";

import React, { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  Eye,
  Filter,
  Loader2,
  Printer,
  ReceiptText,
  RotateCcw,
  Search,
} from "lucide-react";
import {
  formatDateTime,
  formatNumber,
  formatPaymentMethodLabel,
  formatRupiah,
} from "@/lib/format";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/layout/page-header";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { DataPagination, PageSizeSelector } from "@/components/ui/data-pagination";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ReceiptModal } from "@/components/receipt/receipt-modal";
import type {
  ReceiptStoreSetting,
  ReceiptTransactionData,
} from "@/components/receipt/thermal-receipt";

export interface TransactionRow {
  id: string;
  transactionNumber: string;
  cashier: { id: string; name: string; email: string };
  itemCount: number;
  totalQuantity: number;
  totalAmount: number;
  paidAmount: number;
  changeAmount: number;
  paymentMethod: string;
  status: string;
  createdAt: string;
}

interface TransactionsClientProps {
  userRole: "ADMIN" | "CASHIER";
  initialTransactions: TransactionRow[];
  cashiers: { id: string; name: string; role: string }[];
  storeSetting: ReceiptStoreSetting;
}

export function TransactionsClient({
  userRole,
  initialTransactions,
  cashiers,
  storeSetting,
}: TransactionsClientProps) {
  const [transactions, setTransactions] =
    useState<TransactionRow[]>(initialTransactions);
  const [search, setSearch] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [cashierId, setCashierId] = useState("ALL");
  const [paymentMethod, setPaymentMethod] = useState("ALL");
  const [pageSize, setPageSize] = useState<number>(10);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [isLoading, setIsLoading] = useState(false);

  const [reprintTrx, setReprintTrx] = useState<ReceiptTransactionData | null>(null);
  const [reprintStore, setReprintStore] = useState<ReceiptStoreSetting>(storeSetting);
  const [reprintOpen, setReprintOpen] = useState(false);
  const [loadingReprintId, setLoadingReprintId] = useState<string | null>(null);

  const fetchFiltered = async (overrides?: {
    q?: string;
    startDate?: string;
    endDate?: string;
    cashierId?: string;
    paymentMethod?: string;
  }) => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams();
      const qVal = overrides?.q ?? search;
      const startVal = overrides?.startDate ?? startDate;
      const endVal = overrides?.endDate ?? endDate;
      const cashierVal = overrides?.cashierId ?? cashierId;
      const methodVal = overrides?.paymentMethod ?? paymentMethod;

      if (qVal.trim()) params.set("q", qVal.trim());
      if (startVal) params.set("startDate", startVal);
      if (endVal) params.set("endDate", endVal);
      if (userRole === "ADMIN" && cashierVal !== "ALL") params.set("cashierId", cashierVal);
      if (methodVal !== "ALL") params.set("paymentMethod", methodVal);

      const res = await fetch(`/api/transactions?${params.toString()}`);
      if (!res.ok) {
        toast.error("Gagal memuat riwayat transaksi.");
        return;
      }
      const json = await res.json();
      setTransactions(json.data);
      setCurrentPage(1);
    } catch {
      toast.error("Terjadi kesalahan jaringan.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetFilters = async () => {
    setSearch("");
    setStartDate("");
    setEndDate("");
    setCashierId("ALL");
    setPaymentMethod("ALL");
    await fetchFiltered({
      q: "",
      startDate: "",
      endDate: "",
      cashierId: "ALL",
      paymentMethod: "ALL",
    });
  };

  const handleOpenReprint = async (id: string) => {
    setLoadingReprintId(id);
    try {
      const res = await fetch(`/api/transactions/${id}`);
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error ?? "Gagal memuat struk transaksi.");
        return;
      }
      setReprintTrx(json.data);
      if (json.storeSetting) {
        setReprintStore({
          storeName: json.storeSetting.storeName,
          storeTagline: json.storeSetting.storeTagline,
          address: json.storeSetting.address,
          phone: json.storeSetting.phone,
          receiptFooter: json.storeSetting.receiptFooter,
          defaultPaperSize: json.storeSetting.defaultPaperSize,
        });
      }
      setReprintOpen(true);
    } catch {
      toast.error("Gagal menghubungi server.");
    } finally {
      setLoadingReprintId(null);
    }
  };

  const totalRevenue = transactions
    .filter((t) => t.status === "COMPLETED")
    .reduce((sum, t) => sum + t.totalAmount, 0);

  const safePage = Math.min(
    currentPage,
    Math.max(1, Math.ceil(transactions.length / pageSize))
  );
  const paginatedTransactions = transactions.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  );

  return (
    <div className="space-y-5 sm:space-y-6 min-w-0">
      <PageHeader
        className="no-print"
        title="Riwayat Transaksi"
        description={
          userRole === "ADMIN"
            ? "Seluruh riwayat penjualan toko, detail item, dan cetak ulang struk."
            : "Riwayat transaksi penjualan yang Anda proses serta cetak ulang struk."
        }
        icon={<ReceiptText className="h-5 w-5" />}
        actions={
          <div className="flex items-center gap-3 rounded-xl border border-orange-200/70 bg-white/90 px-3.5 py-2 shadow-2xs">
            <div>
              <p className="text-[11px] font-medium text-slate-500">
                Total ({formatNumber(transactions.length)} transaksi)
              </p>
              <p className="font-mono text-sm sm:text-base font-bold text-slate-900">
                {formatRupiah(totalRevenue)}
              </p>
            </div>
          </div>
        }
      />

      {/* Filters */}
      <Card className="no-print min-w-0 overflow-hidden">
        <CardHeader className="p-4 sm:p-5 pb-4 space-y-3">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              fetchFiltered();
            }}
            className="grid gap-2.5 sm:gap-3 sm:grid-cols-2 lg:grid-cols-12"
          >
            <div className="relative sm:col-span-2 lg:col-span-3">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                placeholder="Cari nomor transaksi (WG-...)..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>

            <div className="grid grid-cols-2 gap-2 sm:contents">
              <div className="lg:col-span-2">
                <Input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  aria-label="Tanggal mulai"
                  title="Dari tanggal"
                />
              </div>

              <div className="lg:col-span-2">
                <Input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  aria-label="Tanggal akhir"
                  title="Sampai tanggal"
                />
              </div>
            </div>

            {userRole === "ADMIN" && (
              <div className="lg:col-span-2">
                <Select value={cashierId} onValueChange={setCashierId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Semua Kasir" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">Semua Kasir</SelectItem>
                    {cashiers.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className={userRole === "ADMIN" ? "lg:col-span-1" : "lg:col-span-3"}>
              <Select value={paymentMethod} onValueChange={setPaymentMethod}>
                <SelectTrigger>
                  <SelectValue placeholder="Metode" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">Semua</SelectItem>
                  <SelectItem value="CASH">Tunai</SelectItem>
                  <SelectItem value="QRIS">QRIS</SelectItem>
                  <SelectItem value="TRANSFER">Transfer</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center gap-2 lg:col-span-2">
              <Button type="submit" disabled={isLoading} className="flex-1 gap-1.5">
                {isLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Filter className="h-4 w-4" />
                )}
                Filter
              </Button>
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={handleResetFilters}
                title="Reset filter"
              >
                <RotateCcw className="h-4 w-4" />
              </Button>
            </div>
          </form>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
            <PageSizeSelector
              pageSize={pageSize}
              onPageSizeChange={(size) => {
                setPageSize(size);
                setCurrentPage(1);
              }}
            />
            <p className="text-xs text-slate-500">
              Total{" "}
              <span className="font-semibold text-slate-800">
                {formatNumber(transactions.length)}
              </span>{" "}
              transaksi
            </p>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {transactions.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-14 text-center px-4">
              <ReceiptText className="h-9 w-9 text-slate-300 mb-2" />
              <p className="text-sm font-medium text-slate-700">
                Tidak ada transaksi ditemukan
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Transaksi yang berhasil diproses dari halaman kasir akan tampil di sini.
              </p>
            </div>
          ) : (
            <>
              {/* Tampilan Mobile: List Card Transaksi Responsif */}
              <div className="divide-y divide-slate-100 sm:hidden">
                {paginatedTransactions.map((trx) => (
                  <div key={trx.id} className="px-4 py-3.5 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Link
                            href={`/transactions/${trx.id}`}
                            className="font-mono text-xs font-bold text-slate-900 hover:text-orange-600"
                          >
                            {trx.transactionNumber}
                          </Link>
                          <Badge
                            variant={
                              trx.status === "COMPLETED"
                                ? "success"
                                : trx.status === "REFUNDED"
                                  ? "warning"
                                  : "destructive"
                            }
                            className="text-[10px] px-1.5 py-0"
                          >
                            {trx.status === "COMPLETED"
                              ? "Selesai"
                              : trx.status === "REFUNDED"
                                ? "Refund"
                                : "Batal"}
                          </Badge>
                        </div>
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          {formatDateTime(trx.createdAt)} · {trx.cashier.name}
                        </p>
                      </div>
                      <Badge variant="outline" className="shrink-0 text-[10px] px-1.5 py-0">
                        {formatPaymentMethodLabel(trx.paymentMethod)}
                      </Badge>
                    </div>

                    <div className="flex items-center justify-between gap-2 rounded-lg bg-slate-50/90 px-3 py-2">
                      <div>
                        <p className="text-[11px] text-slate-500">
                          {trx.totalQuantity} item ({trx.itemCount} jenis)
                        </p>
                        <p className="font-mono text-sm font-bold text-slate-900">
                          {formatRupiah(trx.totalAmount)}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        <Link href={`/transactions/${trx.id}`}>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 px-2.5 gap-1 text-xs"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            Detail
                          </Button>
                        </Link>
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-8 px-2.5 gap-1 text-xs bg-white"
                          disabled={loadingReprintId === trx.id}
                          onClick={() => handleOpenReprint(trx.id)}
                        >
                          {loadingReprintId === trx.id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Printer className="h-3.5 w-3.5" />
                          )}
                          Struk
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Tampilan Tablet & Desktop: Tabel */}
              <div className="hidden sm:block">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>No. Transaksi</TableHead>
                      <TableHead>Tanggal &amp; Waktu</TableHead>
                      <TableHead>Kasir</TableHead>
                      <TableHead className="text-center">Jumlah Item</TableHead>
                      <TableHead>Pembayaran</TableHead>
                      <TableHead className="text-right">Total Transaksi</TableHead>
                      <TableHead className="text-center">Status</TableHead>
                      <TableHead className="text-right">Aksi</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paginatedTransactions.map((trx) => (
                      <TableRow key={trx.id}>
                        <TableCell>
                          <Link
                            href={`/transactions/${trx.id}`}
                            className="font-mono text-xs font-bold text-slate-900 hover:text-orange-600 hover:underline"
                          >
                            {trx.transactionNumber}
                          </Link>
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-xs text-slate-600">
                          {formatDateTime(trx.createdAt)}
                        </TableCell>
                        <TableCell className="text-sm text-slate-700">
                          {trx.cashier.name}
                        </TableCell>
                        <TableCell className="text-center text-xs text-slate-600">
                          <span className="font-semibold text-slate-900">
                            {trx.totalQuantity}
                          </span>{" "}
                          ({trx.itemCount} jenis)
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">
                            {formatPaymentMethodLabel(trx.paymentMethod)}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right font-mono font-bold text-slate-900">
                          {formatRupiah(trx.totalAmount)}
                        </TableCell>
                        <TableCell className="text-center">
                          <Badge
                            variant={
                              trx.status === "COMPLETED"
                                ? "success"
                                : trx.status === "REFUNDED"
                                  ? "warning"
                                  : "destructive"
                            }
                          >
                            {trx.status === "COMPLETED"
                              ? "Selesai"
                              : trx.status === "REFUNDED"
                                ? "Refund"
                                : "Batal"}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="inline-flex items-center gap-1">
                            <Link href={`/transactions/${trx.id}`}>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-8 gap-1 text-xs"
                              >
                                <Eye className="h-3.5 w-3.5" />
                                Detail
                              </Button>
                            </Link>
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-8 gap-1 text-xs"
                              disabled={loadingReprintId === trx.id}
                              onClick={() => handleOpenReprint(trx.id)}
                            >
                              {loadingReprintId === trx.id ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <Printer className="h-3.5 w-3.5" />
                              )}
                              Struk
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              <DataPagination
                currentPage={safePage}
                pageSize={pageSize}
                totalItems={transactions.length}
                itemLabel="transaksi"
                onPageChange={setCurrentPage}
              />
            </>
          )}
        </CardContent>
      </Card>

      {/* Modal Cetak Ulang Struk */}
      <ReceiptModal
        open={reprintOpen}
        onOpenChange={setReprintOpen}
        transaction={reprintTrx}
        store={reprintStore}
        userRole={userRole}
        isReprint
      />
    </div>
  );
}
