import { NextRequest, NextResponse } from "next/server";
import { Prisma, StockMovementType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth-guard";
import { stockAdjustmentSchema } from "@/lib/validations";

export async function GET(request: NextRequest) {
  const { errorResponse } = await requireApiAuth(["ADMIN"]);
  if (errorResponse) return errorResponse;

  const searchParams = request.nextUrl.searchParams;
  const productId = searchParams.get("productId")?.trim() ?? "";
  const type = searchParams.get("type")?.trim() ?? "";
  const q = searchParams.get("q")?.trim() ?? "";

  const where: Prisma.StockMovementWhereInput = {};

  if (productId && productId !== "ALL") {
    where.productId = productId;
  }

  if (
    type &&
    type !== "ALL" &&
    ["INITIAL", "IN", "OUT", "ADJUSTMENT", "SALE"].includes(type)
  ) {
    where.type = type as StockMovementType;
  }

  if (q) {
    where.OR = [
      { notes: { contains: q } },
      { product: { name: { contains: q } } },
      { product: { sku: { contains: q } } },
    ];
  }

  const movements = await prisma.stockMovement.findMany({
    where,
    take: 150,
    orderBy: { createdAt: "desc" },
    include: {
      product: {
        select: {
          id: true,
          name: true,
          sku: true,
          variant: true,
          unit: true,
        },
      },
      user: {
        select: {
          id: true,
          name: true,
          role: true,
        },
      },
      transaction: {
        select: {
          id: true,
          transactionNumber: true,
        },
      },
    },
  });

  return NextResponse.json({ data: movements });
}

export async function POST(request: NextRequest) {
  const { user, errorResponse } = await requireApiAuth(["ADMIN"]);
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const parsed = stockAdjustmentSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message ?? "Data perubahan stok tidak valid.",
          issues: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const { productId, action, quantity, notes } = parsed.data;

    if ((action === "IN" || action === "OUT") && quantity <= 0) {
      return NextResponse.json(
        { error: "Jumlah penambahan atau pengurangan stok harus lebih dari 0." },
        { status: 400 }
      );
    }

    const result = await prisma.$transaction(async (tx) => {
      const product = await tx.product.findUnique({
        where: { id: productId },
      });

      if (!product) {
        throw new Error("PRODUCT_NOT_FOUND");
      }

      const stockBefore = product.stock;
      let stockAfter = stockBefore;
      let quantityChange = 0;

      if (action === "IN") {
        stockAfter = stockBefore + quantity;
        quantityChange = quantity;
      } else if (action === "OUT") {
        if (stockBefore < quantity) {
          throw new Error(`INSUFFICIENT_STOCK:${stockBefore}:${product.unit}`);
        }
        stockAfter = stockBefore - quantity;
        quantityChange = -quantity;
      } else {
        // ADJUSTMENT: menetapkan stok fisik aktual hasil stock opname
        stockAfter = quantity;
        quantityChange = stockAfter - stockBefore;
        if (quantityChange === 0) {
          throw new Error("NO_STOCK_CHANGE");
        }
      }

      if (stockAfter < 0) {
        throw new Error("NEGATIVE_STOCK");
      }

      // Gunakan update atomik agar aman dari race condition
      if (action === "OUT") {
        const updatedCount = await tx.product.updateMany({
          where: { id: productId, stock: { gte: quantity } },
          data: { stock: { decrement: quantity } },
        });
        if (updatedCount.count === 0) {
          throw new Error(`INSUFFICIENT_STOCK:${stockBefore}:${product.unit}`);
        }
      } else {
        await tx.product.update({
          where: { id: productId },
          data: { stock: stockAfter },
        });
      }

      const movement = await tx.stockMovement.create({
        data: {
          productId,
          userId: user.id,
          type: action as StockMovementType,
          quantityChange,
          stockBefore,
          stockAfter,
          notes,
        },
        include: {
          product: {
            select: { id: true, name: true, sku: true, variant: true, unit: true },
          },
          user: {
            select: { id: true, name: true, role: true },
          },
        },
      });

      return movement;
    });

    return NextResponse.json({ data: result }, { status: 201 });
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "PRODUCT_NOT_FOUND") {
        return NextResponse.json({ error: "Produk tidak ditemukan." }, { status: 404 });
      }
      if (error.message.startsWith("INSUFFICIENT_STOCK:")) {
        const [, avail, unit] = error.message.split(":");
        return NextResponse.json(
          { error: `Stok tidak mencukupi. Stok tersedia saat ini: ${avail} ${unit}.` },
          { status: 400 }
        );
      }
      if (error.message === "NO_STOCK_CHANGE") {
        return NextResponse.json(
          { error: "Jumlah stok aktual sama dengan stok saat ini, tidak ada perubahan." },
          { status: 400 }
        );
      }
      if (error.message === "NEGATIVE_STOCK") {
        return NextResponse.json(
          { error: "Stok hasil perubahan tidak boleh bernilai negatif." },
          { status: 400 }
        );
      }
    }
    console.error("POST /api/stock error:", error);
    return NextResponse.json(
      { error: "Gagal menyimpan perubahan stok." },
      { status: 500 }
    );
  }
}
