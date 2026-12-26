import React from "react";
import { requirePageAuth } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";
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

  return <RevenueHistoryClient initialRecords={dailyRecords} />;
}
