import React from "react";
import { requirePageAuth } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";
import { ProductsClient } from "@/components/products/products-client";

export const dynamic = "force-dynamic";

export default async function ProductsPage() {
  await requirePageAuth(["ADMIN"]);

  const [products, categories] = await Promise.all([
    prisma.product.findMany({
      include: {
        category: { select: { id: true, name: true } },
        _count: { select: { transactionItems: true } },
      },
      orderBy: [{ isActive: "desc" }, { name: "asc" }, { variant: "asc" }],
    }),
    prisma.category.findMany({
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
  ]);

  const initialProducts = products.map((p) => ({
    id: p.id,
    name: p.name,
    sku: p.sku,
    barcode: p.barcode,
    categoryId: p.categoryId,
    category: p.category,
    brand: p.brand,
    variant: p.variant,
    costPrice: Number(p.costPrice),
    sellPrice: Number(p.sellPrice),
    stock: p.stock,
    unit: p.unit,
    minStock: p.minStock,
    imageUrl: p.imageUrl,
    description: p.description,
    isActive: p.isActive,
    salesCount: p._count.transactionItems,
  }));

  return (
    <ProductsClient
      initialProducts={initialProducts}
      categories={categories}
    />
  );
}
