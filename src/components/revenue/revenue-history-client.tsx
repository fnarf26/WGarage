"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Banknote,
  Calendar,
  ReceiptText,
  RotateCcw,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { formatDateOnly, formatNumber, formatRupiah } from "@/lib/format";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { DataPagination, PageSizeSelector } from "@/components/ui/data-pagination";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/layout/page-header";
import { RevenueChartCard, type RevenuePoint } from "@/components/dashboard/revenue-chart-card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export interface DailyRevenueRecord {
  date: string;
  transactionCount: number;
  cashTotal: number;
  qrisTotal: number;
  transferTotal: number;
  totalRevenue: number;
  estimatedProfit: number;
}

interface RevenueHistoryClientProps {
  initialRecords: DailyRevenueRecord[];
  initialChartPoints: RevenuePoint[];
  initialWeekRevenue: number;
  initialWeekCount: number;
  todayDateStr: string;
}

export function RevenueHistoryClient({
  initialRecords,
  initialChartPoints,
  initialWeekRevenue,
  initialWeekCount,
  todayDateStr,
}: RevenueHistoryClientProps) {
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [pageSize, setPageSize] = useState<number>(10);
  const [currentPage, setCurrentPage] = useState<number>(1);

  const filtered = useMemo(() => {
    return initialRecords.filter((rec) => {
      if (startDate && rec.date < startDate) return false;
      if (endDate && rec.date > endDate) return false;
      return true;
    });
  }, [initialRecords, startDate, endDate]);

  const summary = useMemo(() => {
    return filtered.reduce(
      (acc, r) => {
        acc.totalRevenue += r.totalRevenue;
        acc.estimatedProfit += r.estimatedProfit;
        acc.transactionCount += r.transactionCount;
        return acc;
      },
      { totalRevenue: 0, estimatedProfit: 0, transactionCount: 0 }
    );
  }, [filtered]);

  const avgPerDay = filtered.length > 0 ? summary.totalRevenue / filtered.length : 0;

  const safePage = Math.min(
    currentPage,
    Math.max(1, Math.ceil(filtered.length / pageSize))
  );
  const paginatedRecords = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, safePage, pageSize]);

  return (
    <div className="space-y-5 sm:space-y-6 min-w-0">
      <PageHeader
        title="Riwayat Pendapatan"
        description="Rekapitulasi pendapatan harian, rincian metode pembayaran, dan estimasi laba kotor."
        icon={<TrendingUp className="h-5 w-5" />}
        actions={
          <Link href="/transactions">
            <Button variant="outline" size="sm" className="gap-1.5 bg-white/90">
              <ReceiptText className="h-4 w-4" />
              Lihat Per Struk Transaksi
            </Button>
          </Link>
        }
      />

      {/* Ringkasan KPI (Kompak kesamping 2x2 di mobile + outline gradasi elegan) */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-4">
        <div className="group min-w-0 rounded-xl bg-gradient-to-br from-orange-300/80 via-amber-200/70 to-slate-200/80 p-[1px] shadow-2xs transition-all duration-300 hover:-translate-y-0.5 hover:from-orange-500 hover:via-amber-400 hover:to-orange-300 hover:shadow-[0_10px_24px_-8px_rgba(234,88,12,0.18)]">
          <Card className="h-full rounded-[11px] border-0 bg-white/95 shadow-none">
            <CardContent className="p-3 sm:p-5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-[11px] sm:text-xs font-medium text-slate-500">
                    Total Pendapatan
                  </p>
                  <p className="mt-1 sm:mt-2 truncate text-base sm:text-xl font-bold text-slate-900 group-hover:text-orange-600 transition-colors">
                    {formatRupiah(summary.totalRevenue)}
                  </p>
                </div>
                <div className="flex h-7 w-7 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-lg bg-orange-50 text-orange-600">
                  <TrendingUp className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                </div>
              </div>
              <p className="mt-1 sm:mt-2 truncate text-[10px] sm:text-xs text-slate-500">
                Dari {filtered.length} hari tercatat
              </p>
            </CardContent>
          </Card>
        </div>

        <div className="group min-w-0 rounded-xl bg-gradient-to-br from-emerald-300/75 via-slate-200/80 to-teal-200/70 p-[1px] shadow-2xs transition-all duration-300 hover:-translate-y-0.5 hover:from-emerald-400 hover:via-teal-300 hover:to-emerald-300 hover:shadow-[0_10px_24px_-8px_rgba(16,185,129,0.16)]">
          <Card className="h-full rounded-[11px] border-0 bg-white/95 shadow-none">
            <CardContent className="p-3 sm:p-5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-[11px] sm:text-xs font-medium text-slate-500">
                    Estimasi Laba
                  </p>
                  <p className="mt-1 sm:mt-2 truncate text-base sm:text-xl font-bold text-emerald-700">
                    {formatRupiah(summary.estimatedProfit)}
                  </p>
                </div>
                <div className="flex h-7 w-7 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
                  <Wallet className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                </div>
              </div>
              <p className="mt-1 sm:mt-2 truncate text-[10px] sm:text-xs text-slate-500">
                Selisih jual &amp; modal
              </p>
            </CardContent>
          </Card>
        </div>

        <div className="group min-w-0 rounded-xl bg-gradient-to-br from-slate-300/80 via-orange-200/60 to-slate-200/80 p-[1px] shadow-2xs transition-all duration-300 hover:-translate-y-0.5 hover:from-orange-400 hover:via-amber-300 hover:to-slate-300 hover:shadow-[0_10px_24px_-8px_rgba(234,88,12,0.14)]">
          <Card className="h-full rounded-[11px] border-0 bg-white/95 shadow-none">
            <CardContent className="p-3 sm:p-5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-[11px] sm:text-xs font-medium text-slate-500">
                    Rata-rata / Hari
                  </p>
                  <p className="mt-1 sm:mt-2 truncate text-base sm:text-xl font-bold text-slate-900">
                    {formatRupiah(Math.round(avgPerDay))}
                  </p>
                </div>
                <div className="flex h-7 w-7 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
                  <Banknote className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                </div>
              </div>
              <p className="mt-1 sm:mt-2 truncate text-[10px] sm:text-xs text-slate-500">
                Hari bertransaksi
              </p>
            </CardContent>
          </Card>
        </div>

        <div className="group min-w-0 rounded-xl bg-gradient-to-br from-slate-300/80 via-orange-200/60 to-slate-200/80 p-[1px] shadow-2xs transition-all duration-300 hover:-translate-y-0.5 hover:from-orange-400 hover:via-amber-300 hover:to-slate-300 hover:shadow-[0_10px_24px_-8px_rgba(234,88,12,0.14)]">
          <Card className="h-full rounded-[11px] border-0 bg-white/95 shadow-none">
            <CardContent className="p-3 sm:p-5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-[11px] sm:text-xs font-medium text-slate-500">
                    Total Transaksi
                  </p>
                  <p className="mt-1 sm:mt-2 truncate text-base sm:text-xl font-bold text-slate-900">
                    {formatNumber(summary.transactionCount)}
                  </p>
                </div>
                <div className="flex h-7 w-7 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
                  <ReceiptText className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                </div>
              </div>
              <p className="mt-1 sm:mt-2 truncate text-[10px] sm:text-xs text-slate-500">
                Transaksi selesai
              </p>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Grafik Pendapatan Interaktif */}
      <RevenueChartCard
        initialPoints={initialChartPoints}
        initialTotalRevenue={initialWeekRevenue}
        initialTotalCount={initialWeekCount}
        todayDateStr={todayDateStr}
        showHistoryLink={false}
      />

      {/* Filter Tanggal & Tabel Harian */}
      <Card className="min-w-0 overflow-hidden">
        <CardHeader className="p-4 sm:p-5 pb-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 sm:flex-none">
                <Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <Input
                  type="date"
                  value={startDate}
                  onChange={(e) => {
                    setStartDate(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="pl-9 w-full sm:w-[160px]"
                  aria-label="Dari tanggal"
                />
              </div>
              <span className="text-xs text-slate-400 shrink-0">s/d</span>
              <Input
                type="date"
                value={endDate}
                onChange={(e) => {
                  setEndDate(e.target.value);
                  setCurrentPage(1);
                }}
                className="flex-1 sm:flex-none sm:w-[150px]"
                aria-label="Sampai tanggal"
              />
              {(startDate || endDate) && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setStartDate("");
                    setEndDate("");
                    setCurrentPage(1);
                  }}
                  className="gap-1.5"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset
                </Button>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between lg:justify-end gap-3">
              <PageSizeSelector
                pageSize={pageSize}
                onPageSizeChange={(size) => {
                  setPageSize(size);
                  setCurrentPage(1);
                }}
              />
              <p className="text-xs text-slate-500">
                Total{" "}
                <span className="font-semibold text-slate-800">{filtered.length}</span>{" "}
                hari
              </p>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {filtered.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500">
              Belum ada data pendapatan pada rentang tanggal ini.
            </div>
          ) : (
            <>
              {/* Tampilan Mobile: List Card Pendapatan Harian */}
              <div className="divide-y divide-slate-100 sm:hidden">
                {paginatedRecords.map((row) => (
                  <div key={row.date} className="px-4 py-3.5 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-slate-900">
                          {formatDateOnly(`${row.date}T12:00:00+07:00`)}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {formatNumber(row.transactionCount)} transaksi
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-mono text-sm font-bold text-slate-900">
                          {formatRupiah(row.totalRevenue)}
                        </p>
                        <p className="font-mono text-[11px] font-semibold text-emerald-700">
                          Laba {formatRupiah(row.estimatedProfit)}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-1.5 rounded-lg bg-slate-50/90 px-2.5 py-2 text-center">
                      <div>
                        <p className="text-[10px] text-slate-400">Tunai</p>
                        <p className="font-mono text-[11px] font-medium text-slate-700 truncate">
                          {formatRupiah(row.cashTotal)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] text-slate-400">QRIS</p>
                        <p className="font-mono text-[11px] font-medium text-slate-700 truncate">
                          {formatRupiah(row.qrisTotal)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] text-slate-400">Transfer</p>
                        <p className="font-mono text-[11px] font-medium text-slate-700 truncate">
                          {formatRupiah(row.transferTotal)}
                        </p>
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
                      <TableHead>Tanggal</TableHead>
                      <TableHead className="text-center">Transaksi</TableHead>
                      <TableHead className="text-right">Tunai</TableHead>
                      <TableHead className="text-right">QRIS</TableHead>
                      <TableHead className="text-right">Transfer</TableHead>
                      <TableHead className="text-right">Total Pendapatan</TableHead>
                      <TableHead className="text-right">Estimasi Laba</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paginatedRecords.map((row) => (
                      <TableRow key={row.date}>
                        <TableCell className="font-semibold text-slate-900 whitespace-nowrap">
                          {formatDateOnly(`${row.date}T12:00:00+07:00`)}
                        </TableCell>
                        <TableCell className="text-center font-mono text-xs">
                          {formatNumber(row.transactionCount)}
                        </TableCell>
                        <TableCell className="text-right font-mono text-xs text-slate-600">
                          {formatRupiah(row.cashTotal)}
                        </TableCell>
                        <TableCell className="text-right font-mono text-xs text-slate-600">
                          {formatRupiah(row.qrisTotal)}
                        </TableCell>
                        <TableCell className="text-right font-mono text-xs text-slate-600">
                          {formatRupiah(row.transferTotal)}
                        </TableCell>
                        <TableCell className="text-right font-mono font-bold text-slate-900">
                          {formatRupiah(row.totalRevenue)}
                        </TableCell>
                        <TableCell className="text-right font-mono font-semibold text-emerald-700">
                          {formatRupiah(row.estimatedProfit)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              <DataPagination
                currentPage={safePage}
                pageSize={pageSize}
                totalItems={filtered.length}
                itemLabel="hari"
                onPageChange={setCurrentPage}
              />
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
