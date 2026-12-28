import React from "react";
import { requirePageAuth } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";
import type { RevenuePoint } from "@/components/dashboard/revenue-chart-card";
import { RevenueHistoryClient } from "@/components/revenue/revenue-history-client";

export const dynamic = "force-dynamic";

interface DailyTrxRow {
  dateKey: string;
  transactionCount: bigint | number;
  cashTotal: string | number;
  qrisTotal: string | number;
  transferTotal: string | number;
  totalRevenue: string | number;
}

interface DailyCostRow {
  dateKey: string;
  totalCost: string | number;
}

export default async function RevenueHistoryPage() {
  await requirePageAuth(["ADMIN"]);

  // Agregasi langsung di MySQL dengan GROUP BY (efisien bahkan untuk ratusan ribu transaksi)
  const [trxRows, costRows] = await Promise.all([
    prisma.$queryRaw<DailyTrxRow[]>`
      SELECT
        DATE_FORMAT(DATE_ADD(createdAt, INTERVAL 7 HOUR), '%Y-%m-%d') AS dateKey,
        COUNT(*) AS transactionCount,
        COALESCE(SUM(CASE WHEN paymentMethod = 'CASH' THEN totalAmount ELSE 0 END), 0) AS cashTotal,
        COALESCE(SUM(CASE WHEN paymentMethod = 'QRIS' THEN totalAmount ELSE 0 END), 0) AS qrisTotal,
        COALESCE(SUM(CASE WHEN paymentMethod = 'TRANSFER' THEN totalAmount ELSE 0 END), 0) AS transferTotal,
        COALESCE(SUM(totalAmount), 0) AS totalRevenue
      FROM Transaction
      WHERE status = 'COMPLETED'
      GROUP BY dateKey
      ORDER BY dateKey DESC
      LIMIT 365
    `,
    prisma.$queryRaw<DailyCostRow[]>`
      SELECT
        DATE_FORMAT(DATE_ADD(t.createdAt, INTERVAL 7 HOUR), '%Y-%m-%d') AS dateKey,
        COALESCE(SUM(ti.costPrice * ti.quantity), 0) AS totalCost
      FROM TransactionItem ti
      INNER JOIN Transaction t ON t.id = ti.transactionId
      WHERE t.status = 'COMPLETED'
      GROUP BY dateKey
      ORDER BY dateKey DESC
      LIMIT 365
    `,
  ]);

  const costMap = new Map(costRows.map((c) => [c.dateKey, Number(c.totalCost)]));

  const dailyRecords = trxRows.map((row) => {
    const totalRevenue = Number(row.totalRevenue);
    const totalCost = costMap.get(row.dateKey) ?? 0;
    return {
      date: row.dateKey,
      transactionCount: Number(row.transactionCount),
      cashTotal: Number(row.cashTotal),
      qrisTotal: Number(row.qrisTotal),
      transferTotal: Number(row.transferTotal),
      totalRevenue,
      estimatedProfit: totalRevenue - totalCost,
    };
  });

  // Siapkan data awal grafik 7 hari terakhir dari agregasi yang sudah diambil
  const todayDateStr = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  const weekStart = new Date(`${todayDateStr}T00:00:00+07:00`);
  weekStart.setUTCDate(weekStart.getUTCDate() - 6);

  const trxMap = new Map(
    trxRows.map((r) => [
      r.dateKey,
      { revenue: Number(r.totalRevenue), count: Number(r.transactionCount) },
    ])
  );

  const initialChartPoints: RevenuePoint[] = [];
  const cursor = new Date(weekStart);
  for (let i = 0; i < 7; i++) {
    const dateKey = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Jakarta",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(cursor);
    const val = trxMap.get(dateKey) ?? { revenue: 0, count: 0 };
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

  return (
    <RevenueHistoryClient
      initialRecords={dailyRecords}
      initialChartPoints={initialChartPoints}
      initialWeekRevenue={initialWeekRevenue}
      initialWeekCount={initialWeekCount}
      todayDateStr={todayDateStr}
    />
  );
}
