import React from "react";
import { notFound, redirect } from "next/navigation";
import { requirePageAuth } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";
import { getStoreSetting } from "@/lib/store-setting";
import { TransactionDetailClient } from "@/components/transactions/transaction-detail-client";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function TransactionDetailPage({ params }: PageProps) {
  const user = await requirePageAuth(["ADMIN", "CASHIER"]);
  const { id } = await params;

  const [transaction, setting] = await Promise.all([
    prisma.transaction.findUnique({
      where: { id },
      include: {
        cashier: { select: { id: true, name: true, email: true } },
        items: { orderBy: { createdAt: "asc" } },
      },
    }),
    getStoreSetting(),
  ]);

  if (!transaction) {
    notFound();
  }

  if (user.role === "CASHIER" && transaction.cashierId !== user.id) {
    redirect("/transactions");
  }

  return (
    <TransactionDetailClient
      transaction={{
        id: transaction.id,
        transactionNumber: transaction.transactionNumber,
        cashierName: transaction.cashier.name,
        totalAmount: Number(transaction.totalAmount),
        paidAmount: Number(transaction.paidAmount),
        changeAmount: Number(transaction.changeAmount),
        paymentMethod: transaction.paymentMethod,
        status: transaction.status,
        notes: transaction.notes,
        createdAt: transaction.createdAt.toISOString(),
        items: transaction.items.map((item) => ({
          id: item.id,
          productName: item.productName,
          productSku: item.productSku,
          productVariant: item.productVariant,
          productUnit: item.productUnit,
          quantity: item.quantity,
          unitPrice: Number(item.unitPrice),
          subtotal: Number(item.subtotal),
        })),
      }}
      store={setting}
    />
  );
}
