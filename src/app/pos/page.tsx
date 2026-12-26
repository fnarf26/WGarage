import React from "react";
import { requirePageAuth } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";
import { getStoreSetting } from "@/lib/store-setting";
import { PosClient } from "@/components/pos/pos-client";

export const dynamic = "force-dynamic";

export default async function PosPage() {
  const user = await requirePageAuth(["ADMIN", "CASHIER"]);

  const [products, categories, setting] = await Promise.all([
    prisma.product.findMany({
      where: { isActive: true },
      select: {
        id: true,
        name: true,
        sku: true,
        barcode: true,
        categoryId: true,
        brand: true,
        variant: true,
        sellPrice: true,
        stock: true,
        unit: true,
        minStock: true,
        imageUrl: true,
        category: { select: { name: true } },
      },
      orderBy: [{ name: "asc" }, { variant: "asc" }],
    }),
    prisma.category.findMany({
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
    getStoreSetting(),
  ]);

  const initialProducts = products.map((p) => ({
    id: p.id,
    name: p.name,
    sku: p.sku,
    barcode: p.barcode,
    categoryId: p.categoryId,
    categoryName: p.category.name,
    brand: p.brand,
    variant: p.variant,
    sellPrice: Number(p.sellPrice),
    stock: p.stock,
    unit: p.unit,
    minStock: p.minStock,
    imageUrl: p.imageUrl,
  }));

  return (
    <PosClient
      userRole={user.role}
      initialProducts={initialProducts}
      categories={categories}
      storeSetting={setting}
    />
  );
}
