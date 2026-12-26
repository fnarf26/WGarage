import React from "react";
import { requirePageAuth } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";
import { StockClient } from "@/components/stock/stock-client";

export const dynamic = "force-dynamic";

export default async function StockPage() {
  await requirePageAuth(["ADMIN"]);

  const [products, movements] = await Promise.all([
    prisma.product.findMany({
      where: { isActive: true },
      select: {
        id: true,
        name: true,
        sku: true,
        variant: true,
        stock: true,
        minStock: true,
        unit: true,
        category: { select: { name: true } },
      },
      orderBy: [{ stock: "asc" }, { name: "asc" }],
    }),
    prisma.stockMovement.findMany({
      take: 150,
      orderBy: { createdAt: "desc" },
      include: {
        product: {
          select: { id: true, name: true, sku: true, variant: true, unit: true },
        },
        user: { select: { id: true, name: true, role: true } },
        transaction: { select: { id: true, transactionNumber: true } },
      },
    }),
  ]);

  const initialMovements = movements.map((m) => ({
    id: m.id,
    type: m.type,
    quantityChange: m.quantityChange,
    stockBefore: m.stockBefore,
    stockAfter: m.stockAfter,
    notes: m.notes,
    createdAt: m.createdAt.toISOString(),
    product: m.product,
    user: m.user,
    transaction: m.transaction,
  }));

  return (
    <StockClient
      initialProducts={products}
      initialMovements={initialMovements}
    />
  );
}
