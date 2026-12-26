import React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Boxes,
  LayoutDashboard,
  Package,
  ReceiptText,
  ShoppingCart,
  Tags,
  TrendingUp,
} from "lucide-react";
import { requirePageAuth } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";
import {
  formatDateTime,
  formatNumber,
  formatPaymentMethodLabel,
  formatRupiah,
  getEndOfTodayJakarta,
  getStartOfTodayJakarta,
} from "@/lib/format";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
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

export const dynamic = "force-dynamic";

interface LowStockRow {
  id: string;
  name: string;
  sku: string;
  variant: string | null;
  stock: number;
  minStock: number;
  unit: string;
  categoryName: string;
}

interface DailyAggRow {
  dateKey: string;
  revenue: string | number;
  cnt: bigint | number;
}

export default async function DashboardPage() {
  await requirePageAuth(["ADMIN"]);

  const todayStart = getStartOfTodayJakarta();
  const todayEnd = getEndOfTodayJakarta();
  const todayDateStr = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  const weekStart = new Date(`${todayDateStr}T00:00:00+07:00`);
  weekStart.setUTCDate(weekStart.getUTCDate() - 6);

  const [
    productSummary,
    totalCategories,
    todayStats,
    lowStockCountRows,
    lowStockProducts,
    recentTransactions,
    weekAggRows,
  ] = await Promise.all([
    prisma.product.aggregate({
      where: { isActive: true },
      _count: { id: true },
      _sum: { stock: true },
    }),
    prisma.category.count(),
    prisma.transaction.aggregate({
      where: {
        status: "COMPLETED",
        createdAt: { gte: todayStart, lte: todayEnd },
      },
      _count: { id: true },
      _sum: { totalAmount: true },
    }),
    prisma.$queryRaw<Array<{ cnt: bigint }>>`
      SELECT COUNT(*) AS cnt
      FROM Product
      WHERE isActive = true AND stock <= minStock
    `,
    prisma.$queryRaw<LowStockRow[]>`
      SELECT
        p.id,
        p.name,
        p.sku,
        p.variant,
        p.stock,
        p.minStock,
        p.unit,
        c.name AS categoryName
      FROM Product p
      INNER JOIN Category c ON c.id = p.categoryId
      WHERE p.isActive = true AND p.stock <= p.minStock
      ORDER BY p.stock ASC, p.name ASC
      LIMIT 8
    `,
    prisma.transaction.findMany({
      take: 8,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        transactionNumber: true,
        totalAmount: true,
        paymentMethod: true,
        createdAt: true,
        cashier: { select: { name: true } },
        items: { select: { quantity: true } },
      },
    }),
    prisma.$queryRaw<DailyAggRow[]>`
      SELECT
        DATE_FORMAT(DATE_ADD(createdAt, INTERVAL 7 HOUR), '%Y-%m-%d') AS dateKey,
        COALESCE(SUM(totalAmount), 0) AS revenue,
        COUNT(*) AS cnt
      FROM Transaction
      WHERE status = 'COMPLETED'
        AND createdAt >= ${weekStart}
        AND createdAt <= ${todayEnd}
      GROUP BY dateKey
      ORDER BY dateKey ASC
    `,
  ]);

  const totalProducts = productSummary._count.id ?? 0;
  const totalStock = productSummary._sum.stock ?? 0;
  const todayTransactionsCount = todayStats._count.id ?? 0;
  const todayRevenue = Number(todayStats._sum.totalAmount ?? 0);
  const lowStockCount = Number(lowStockCountRows[0]?.cnt ?? 0);

  // Petakan hasil agregasi SQL 7 hari ke bucket grafik
  const aggMap = new Map<string, { revenue: number; count: number }>();
  for (const row of weekAggRows) {
    aggMap.set(row.dateKey, {
      revenue: Number(row.revenue),
      count: Number(row.cnt),
    });
  }

  const initialChartPoints: RevenuePoint[] = [];
  const cursor = new Date(weekStart);
  for (let i = 0; i < 7; i++) {
    const dateKey = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Jakarta",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(cursor);
    const val = aggMap.get(dateKey) ?? { revenue: 0, count: 0 };
    initialChartPoints.push({
      label: new Intl.DateTimeFormat("id-ID", {
        day: "2-digit",
        month: "short",
        timeZone: "Asia/Jakarta",
      }).format(new Date(`${dateKey}T12:00:00+07:00`)),
      revenue: val.revenue,
      count: val.count,
    });
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  const initialWeekRevenue = initialChartPoints.reduce((s, p) => s + p.revenue, 0);
  const initialWeekCount = initialChartPoints.reduce((s, p) => s + p.count, 0);

  const statCards = [
    {
      title: "Pendapatan Hari Ini",
      value: formatRupiah(todayRevenue),
      subtitle: `${formatNumber(todayTransactionsCount)} transaksi selesai`,
      icon: TrendingUp,
      accent: "bg-orange-50 text-orange-600",
      outline:
        "from-orange-300/80 via-amber-200/70 to-slate-200/80 hover:from-orange-500 hover:via-amber-400 hover:to-orange-300",
    },
    {
      title: "Transaksi Hari Ini",
      value: formatNumber(todayTransactionsCount),
      subtitle: "Penjualan hari ini",
      icon: ReceiptText,
      accent: "bg-slate-100 text-slate-700",
      outline:
        "from-slate-300/80 via-orange-200/60 to-slate-200/80 hover:from-orange-400 hover:via-amber-300 hover:to-slate-300",
    },
    {
      title: "Produk Aktif",
      value: formatNumber(totalProducts),
      subtitle: `${formatNumber(totalCategories)} kategori aktif`,
      icon: Package,
      accent: "bg-slate-100 text-slate-700",
      outline:
        "from-slate-300/80 via-orange-200/60 to-slate-200/80 hover:from-orange-400 hover:via-amber-300 hover:to-slate-300",
    },
    {
      title: "Total Kategori",
      value: formatNumber(totalCategories),
      subtitle: "Kelompok onderdil",
      icon: Tags,
      accent: "bg-slate-100 text-slate-700",
      outline:
        "from-slate-300/80 via-orange-200/60 to-slate-200/80 hover:from-orange-400 hover:via-amber-300 hover:to-slate-300",
    },
    {
      title: "Total Stok",
      value: formatNumber(totalStock),
      subtitle:
        lowStockCount > 0
          ? `${lowStockCount} perlu restock`
          : "Stok aman",
      icon: Boxes,
      accent:
        lowStockCount > 0
          ? "bg-amber-50 text-amber-700"
          : "bg-emerald-50 text-emerald-700",
      outline:
        lowStockCount > 0
          ? "from-amber-300/80 via-orange-200/70 to-slate-200/80 hover:from-amber-500 hover:via-orange-400 hover:to-amber-300"
          : "from-emerald-300/70 via-slate-200/80 to-orange-200/60 hover:from-emerald-400 hover:via-orange-300 hover:to-slate-300",
    },
  ];

  return (
    <div className="space-y-5 sm:space-y-6 min-w-0">
      {/* Page Header */}
      <PageHeader
        title="Dashboard WGarage"
        description="Ringkasan operasional stok onderdil dan penjualan harian toko."
        icon={<LayoutDashboard className="h-5 w-5" />}
        actions={
          <>
            <Link href="/stock">
              <Button variant="outline" size="sm" className="bg-white/90">
                Kelola Stok
              </Button>
            </Link>
            <Link href="/pos">
              <Button size="sm" className="gap-1.5 shadow-xs">
                <ShoppingCart className="h-4 w-4" />
                Buka Kasir (POS)
              </Button>
            </Link>
          </>
        }
      />

      {/* KPI Cards: kompak kesamping dulu (auto-fit) di mobile + outline gradasi elegan */}
      <div className="grid grid-cols-[repeat(auto-fit,minmax(142px,1fr))] gap-2.5 sm:gap-4 sm:grid-cols-3 xl:grid-cols-5">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.title}
              className={`group min-w-0 rounded-xl bg-gradient-to-br p-[1px] shadow-2xs transition-all duration-300 ease-out hover:-translate-y-0.5 hover:shadow-[0_10px_24px_-8px_rgba(234,88,12,0.18)] ${card.outline}`}
            >
              <Card className="h-full rounded-[11px] border-0 bg-white/95 shadow-none">
                <CardContent className="p-3 sm:p-5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[11px] sm:text-xs font-medium text-slate-500">
                        {card.title}
                      </p>
                      <p className="mt-1 sm:mt-2 truncate text-base sm:text-xl font-bold tracking-tight text-slate-900 transition-colors duration-200 group-hover:text-orange-600">
                        {card.value}
                      </p>
                    </div>
                    <div
                      className={`flex h-7 w-7 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-lg transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-3 ${card.accent}`}
                    >
                      <Icon className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                    </div>
                  </div>
                  <p className="mt-1 sm:mt-2.5 truncate text-[10px] sm:text-xs text-slate-500">
                    {card.subtitle}
                  </p>
                </CardContent>
              </Card>
            </div>
          );
        })}
      </div>

      {/* Grafik Pendapatan Interaktif & Filter Rentang */}
      <RevenueChartCard
        initialPoints={initialChartPoints}
        initialTotalRevenue={initialWeekRevenue}
        initialTotalCount={initialWeekCount}
        todayDateStr={todayDateStr}
      />

      {/* Two Main Data Tables (Responsif: card list di mobile, tabel penuh di sm+) */}
      <div className="grid gap-4 sm:gap-6 xl:grid-cols-12">
        {/* Produk Stok Menipis */}
        <div className="min-w-0 xl:col-span-5 rounded-xl bg-gradient-to-br from-amber-300/75 via-slate-200/80 to-orange-200/70 p-[1px] shadow-2xs transition-all duration-300 ease-out hover:-translate-y-0.5 hover:from-amber-400 hover:via-orange-300 hover:to-amber-300 hover:shadow-[0_10px_24px_-8px_rgba(217,119,6,0.16)]">
          <Card className="h-full rounded-[11px] border-0 bg-white/95 shadow-none flex flex-col">
            <CardHeader className="flex flex-row items-start justify-between gap-2 space-y-0 p-4 sm:p-5 pb-3">
              <div className="min-w-0 space-y-1">
                <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
                  <span className="truncate">Stok Menipis</span>
                </CardTitle>
                <CardDescription className="text-xs sm:text-sm">
                  Produk di bawah atau sama dengan batas minimum.
                </CardDescription>
              </div>
              <Link href="/stock" className="shrink-0">
                <Button variant="ghost" size="sm" className="h-8 px-2.5 text-xs gap-1">
                  Restock
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            </CardHeader>
            <CardContent className="p-0 flex-1">
              {lowStockProducts.length === 0 ? (
                <div className="px-5 py-10 text-center text-sm text-slate-500">
                  Semua produk memiliki stok yang mencukupi.
                </div>
              ) : (
                <>
                  {/* Tampilan Mobile: List Card Kompak & Tanpa Overflow */}
                  <div className="divide-y divide-slate-100 sm:hidden">
                    {lowStockProducts.map((product) => (
                      <div
                        key={product.id}
                        className="flex items-center justify-between gap-3 px-4 py-3"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-slate-900">
                            {product.name}
                            {product.variant ? ` (${product.variant})` : ""}
                          </p>
                          <p className="truncate text-[11px] text-slate-500">
                            {product.sku} · {product.categoryName}
                          </p>
                        </div>
                        <div className="flex shrink-0 flex-col items-end gap-1">
                          {product.stock === 0 ? (
                            <Badge variant="destructive" className="text-[10px] px-1.5 py-0">
                              Habis
                            </Badge>
                          ) : (
                            <Badge variant="warning" className="text-[10px] px-1.5 py-0">
                              Menipis
                            </Badge>
                          )}
                          <span className="font-mono text-[11px] text-slate-500">
                            <strong className="text-slate-900">{product.stock}</strong>/{product.minStock} {product.unit}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Tampilan Tablet & Desktop: Tabel */}
                  <div className="hidden sm:block">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Produk</TableHead>
                          <TableHead className="text-right">Stok</TableHead>
                          <TableHead className="text-right">Status</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {lowStockProducts.map((product) => (
                          <TableRow key={product.id}>
                            <TableCell>
                              <div className="font-medium text-slate-900">
                                {product.name}
                                {product.variant ? ` (${product.variant})` : ""}
                              </div>
                              <div className="text-xs text-slate-500">
                                {product.sku} · {product.categoryName}
                              </div>
                            </TableCell>
                            <TableCell className="text-right font-mono text-xs">
                              <span className="font-semibold text-slate-900">
                                {product.stock}
                              </span>
                              <span className="text-slate-400">
                                /{product.minStock} {product.unit}
                              </span>
                            </TableCell>
                            <TableCell className="text-right">
                              {product.stock === 0 ? (
                                <Badge variant="destructive">Habis</Badge>
                              ) : (
                                <Badge variant="warning">Menipis</Badge>
                              )}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Transaksi Terbaru */}
        <div className="min-w-0 xl:col-span-7 rounded-xl bg-gradient-to-br from-orange-300/70 via-slate-200/80 to-amber-200/70 p-[1px] shadow-2xs transition-all duration-300 ease-out hover:-translate-y-0.5 hover:from-orange-400 hover:via-amber-300 hover:to-orange-300 hover:shadow-[0_10px_24px_-8px_rgba(234,88,12,0.16)]">
          <Card className="h-full rounded-[11px] border-0 bg-white/95 shadow-none flex flex-col">
            <CardHeader className="flex flex-row items-start justify-between gap-2 space-y-0 p-4 sm:p-5 pb-3">
              <div className="min-w-0 space-y-1">
                <CardTitle className="text-sm sm:text-base">Transaksi Terbaru</CardTitle>
                <CardDescription className="text-xs sm:text-sm">
                  Ringkasan penjualan terakhir melalui kasir.
                </CardDescription>
              </div>
              <Link href="/transactions" className="shrink-0">
                <Button variant="ghost" size="sm" className="h-8 px-2.5 text-xs gap-1">
                  Lihat Semua
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            </CardHeader>
            <CardContent className="p-0 flex-1">
              {recentTransactions.length === 0 ? (
                <div className="px-5 py-10 text-center text-sm text-slate-500">
                  Belum ada transaksi penjualan tercatat.
                </div>
              ) : (
                <>
                  {/* Tampilan Mobile: List Card Kompak & Interaktif */}
                  <div className="divide-y divide-slate-100 sm:hidden">
                    {recentTransactions.map((trx) => {
                      const totalQty = trx.items.reduce((acc, i) => acc + i.quantity, 0);
                      return (
                        <Link
                          key={trx.id}
                          href={`/transactions/${trx.id}`}
                          className="flex items-center justify-between gap-3 px-4 py-3 transition-colors active:bg-slate-50"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <span className="truncate font-mono text-xs font-semibold text-slate-900">
                                {trx.transactionNumber}
                              </span>
                              <Badge variant="outline" className="shrink-0 px-1.5 py-0 text-[10px]">
                                {formatPaymentMethodLabel(trx.paymentMethod)}
                              </Badge>
                            </div>
                            <p className="mt-0.5 truncate text-[11px] text-slate-500">
                              {trx.cashier.name} · {totalQty} item · {formatDateTime(trx.createdAt)}
                            </p>
                          </div>
                          <div className="shrink-0 text-right">
                            <p className="text-sm font-bold text-slate-900">
                              {formatRupiah(trx.totalAmount)}
                            </p>
                          </div>
                        </Link>
                      );
                    })}
                  </div>

                  {/* Tampilan Tablet & Desktop: Tabel */}
                  <div className="hidden sm:block">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>No. Transaksi</TableHead>
                          <TableHead>Kasir</TableHead>
                          <TableHead className="text-center">Item</TableHead>
                          <TableHead>Bayar</TableHead>
                          <TableHead className="text-right">Total</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {recentTransactions.map((trx) => {
                          const totalQty = trx.items.reduce((acc, i) => acc + i.quantity, 0);
                          return (
                            <TableRow key={trx.id}>
                              <TableCell>
                                <Link
                                  href={`/transactions/${trx.id}`}
                                  className="font-mono text-xs font-semibold text-slate-900 hover:text-orange-600 hover:underline"
                                >
                                  {trx.transactionNumber}
                                </Link>
                                <div className="text-[11px] text-slate-500">
                                  {formatDateTime(trx.createdAt)}
                                </div>
                              </TableCell>
                              <TableCell className="text-sm text-slate-700">
                                {trx.cashier.name}
                              </TableCell>
                              <TableCell className="text-center text-xs font-medium text-slate-600">
                                {totalQty}
                              </TableCell>
                              <TableCell>
                                <Badge variant="outline" className="text-[11px]">
                                  {formatPaymentMethodLabel(trx.paymentMethod)}
                                </Badge>
                              </TableCell>
                              <TableCell className="text-right font-semibold text-slate-900">
                                {formatRupiah(trx.totalAmount)}
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
