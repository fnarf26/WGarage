import React from "react";
import { requirePageAuth } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";
import { getStoreSetting } from "@/lib/store-setting";
import { TransactionsClient } from "@/components/transactions/transactions-client";

export const dynamic = "force-dynamic";

export default async function TransactionsPage() {
  const user = await requirePageAuth(["ADMIN", "CASHIER"]);

  const [transactions, cashiers, setting] = await Promise.all([
    prisma.transaction.findMany({
      where: user.role === "CASHIER" ? { cashierId: user.id } : undefined,
      take: 100,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        transactionNumber: true,
        totalAmount: true,
        paidAmount: true,
        changeAmount: true,
        paymentMethod: true,
        status: true,
        createdAt: true,
        cashier: { select: { id: true, name: true, email: true } },
        items: { select: { quantity: true } },
      },
    }),
    user.role === "ADMIN"
      ? prisma.user.findMany({
          select: { id: true, name: true, role: true },
          orderBy: { name: "asc" },
        })
      : Promise.resolve([]),
    getStoreSetting(),
  ]);

  const initialTransactions = transactions.map((t) => ({
    id: t.id,
    transactionNumber: t.transactionNumber,
    cashier: t.cashier,
    itemCount: t.items.length,
    totalQuantity: t.items.reduce((sum, i) => sum + i.quantity, 0),
    totalAmount: Number(t.totalAmount),
    paidAmount: Number(t.paidAmount),
    changeAmount: Number(t.changeAmount),
    paymentMethod: t.paymentMethod,
    status: t.status,
    createdAt: t.createdAt.toISOString(),
  }));

  return (
    <TransactionsClient
      userRole={user.role}
      initialTransactions={initialTransactions}
      cashiers={cashiers}
      storeSetting={setting}
    />
  );
}
