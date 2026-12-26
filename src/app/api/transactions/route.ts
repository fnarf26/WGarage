import { NextRequest, NextResponse } from "next/server";
import { PaymentMethod, Prisma, StockMovementType, TransactionStatus } from "@prisma/client";
import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth-guard";
import { createTransactionSchema } from "@/lib/validations";

function getJakartaDateCode(date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date); // YYYY-MM-DD
  return parts.replace(/-/g, "");
}

function getJakartaDayBounds(date = new Date()): { start: Date; end: Date } {
  const dateStr = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
  return {
    start: new Date(`${dateStr}T00:00:00+07:00`),
    end: new Date(`${dateStr}T23:59:59.999+07:00`),
  };
}

export async function GET(request: NextRequest) {
  const { user, errorResponse } = await requireApiAuth(["ADMIN", "CASHIER"]);
  if (errorResponse) return errorResponse;

  const sp = request.nextUrl.searchParams;
  const q = sp.get("q")?.trim() ?? "";
  const startDate = sp.get("startDate")?.trim() ?? "";
  const endDate = sp.get("endDate")?.trim() ?? "";
  const cashierId = sp.get("cashierId")?.trim() ?? "";
  const paymentMethod = sp.get("paymentMethod")?.trim() ?? "";

  const where: Prisma.TransactionWhereInput = {};

  // Kasir hanya melihat transaksi miliknya sendiri
  if (user.role === "CASHIER") {
    where.cashierId = user.id;
  } else if (cashierId && cashierId !== "ALL") {
    where.cashierId = cashierId;
  }

  if (q) {
    where.transactionNumber = { contains: q };
  }

  if (
    paymentMethod &&
    paymentMethod !== "ALL" &&
    ["CASH", "QRIS", "TRANSFER"].includes(paymentMethod)
  ) {
    where.paymentMethod = paymentMethod as PaymentMethod;
  }

  if (startDate || endDate) {
    where.createdAt = {};
    if (startDate && /^\d{4}-\d{2}-\d{2}$/.test(startDate)) {
      where.createdAt.gte = new Date(`${startDate}T00:00:00+07:00`);
    }
    if (endDate && /^\d{4}-\d{2}-\d{2}$/.test(endDate)) {
      where.createdAt.lte = new Date(`${endDate}T23:59:59.999+07:00`);
    }
  }

  const transactions = await prisma.transaction.findMany({
    where,
    take: 200,
    orderBy: { createdAt: "desc" },
    include: {
      cashier: { select: { id: true, name: true, email: true } },
      items: {
        select: {
          id: true,
          quantity: true,
        },
      },
    },
  });

  const data = transactions.map((t) => ({
    id: t.id,
    transactionNumber: t.transactionNumber,
    cashier: t.cashier,
    itemCount: t.items.length,
    totalQuantity: t.items.reduce((sum, item) => sum + item.quantity, 0),
    totalAmount: Number(t.totalAmount),
    paidAmount: Number(t.paidAmount),
    changeAmount: Number(t.changeAmount),
    paymentMethod: t.paymentMethod,
    status: t.status,
    notes: t.notes,
    createdAt: t.createdAt.toISOString(),
  }));

  return NextResponse.json({ data });
}

export async function POST(request: NextRequest) {
  const { user, errorResponse } = await requireApiAuth(["ADMIN", "CASHIER"]);
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const parsed = createTransactionSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message ?? "Data transaksi tidak valid.",
          issues: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const { paymentMethod, paidAmount, notes } = parsed.data;

    // Gabungkan item dengan productId yang sama agar tidak bisa mengakali batas stok
    const quantityByProduct = new Map<string, number>();
    for (const item of parsed.data.items) {
      const current = quantityByProduct.get(item.productId) ?? 0;
      quantityByProduct.set(item.productId, current + item.quantity);
    }

    // Urutkan productId secara deterministik untuk menghindari deadlock InnoDB
    const sortedProductIds = Array.from(quantityByProduct.keys()).sort();

    const result = await prisma.$transaction(async (tx) => {
      // 1. Ambil harga & stok aktual langsung dari database (jangan percaya perhitungan client!)
      const dbProducts = await tx.product.findMany({
        where: {
          id: { in: sortedProductIds },
          isActive: true,
        },
      });

      const productMap = new Map(dbProducts.map((p) => [p.id, p]));

      for (const productId of sortedProductIds) {
        if (!productMap.has(productId)) {
          throw new Error("PRODUCT_NOT_FOUND");
        }
      }

      // 2. Hitung ulang seluruh subtotal & total transaksi di server menggunakan Prisma.Decimal
      let totalAmount = new Prisma.Decimal(0);
      const preparedItems: Array<{
        productId: string;
        productName: string;
        productSku: string;
        productVariant: string | null;
        productUnit: string;
        quantity: number;
        unitPrice: Prisma.Decimal;
        costPrice: Prisma.Decimal;
        subtotal: Prisma.Decimal;
        stockBefore: number;
      }> = [];

      for (const productId of sortedProductIds) {
        const product = productMap.get(productId)!;
        const qty = quantityByProduct.get(productId)!;

        if (product.stock < qty) {
          throw new Error(
            `INSUFFICIENT_STOCK|${product.name}${product.variant ? ` (${product.variant})` : ""}|${product.stock}|${product.unit}`
          );
        }

        const subtotal = product.sellPrice.mul(qty);
        totalAmount = totalAmount.add(subtotal);

        preparedItems.push({
          productId: product.id,
          productName: product.name,
          productSku: product.sku,
          productVariant: product.variant,
          productUnit: product.unit,
          quantity: qty,
          unitPrice: product.sellPrice,
          costPrice: product.costPrice,
          subtotal,
          stockBefore: product.stock,
        });
      }

      // 3. Validasi pembayaran di server
      const paidDecimal = new Prisma.Decimal(paidAmount);
      if (paidDecimal.lt(totalAmount)) {
        throw new Error(`INSUFFICIENT_PAYMENT|${totalAmount.toFixed(0)}|${paidDecimal.toFixed(0)}`);
      }
      const changeAmount = paidDecimal.sub(totalAmount);

      // 4. Kurangi stok secara atomik (cegah stok negatif & race condition)
      for (const item of preparedItems) {
        const updated = await tx.product.updateMany({
          where: {
            id: item.productId,
            isActive: true,
            stock: { gte: item.quantity },
          },
          data: {
            stock: { decrement: item.quantity },
          },
        });

        if (updated.count === 0) {
          const latest = await tx.product.findUnique({
            where: { id: item.productId },
            select: { stock: true },
          });
          throw new Error(
            `INSUFFICIENT_STOCK|${item.productName}|${latest?.stock ?? 0}|${item.productUnit}`
          );
        }
      }

      // 5. Buat nomor transaksi unik WG-YYYYMMDD-XXXX
      const now = new Date();
      const dateCode = getJakartaDateCode(now);
      const { start, end } = getJakartaDayBounds(now);
      const todayCount = await tx.transaction.count({
        where: { createdAt: { gte: start, lte: end } },
      });

      let transactionNumber = `WG-${dateCode}-${String(todayCount + 1).padStart(4, "0")}`;
      const existingTrxNum = await tx.transaction.findUnique({
        where: { transactionNumber },
        select: { id: true },
      });
      if (existingTrxNum) {
        transactionNumber = `WG-${dateCode}-${String(todayCount + 1).padStart(4, "0")}-${crypto
          .randomBytes(2)
          .toString("hex")
          .toUpperCase()}`;
      }

      // 6. Simpan Transaksi & Snapshot TransactionItem
      const transaction = await tx.transaction.create({
        data: {
          transactionNumber,
          cashierId: user.id,
          totalAmount,
          paidAmount: paidDecimal,
          changeAmount,
          paymentMethod: paymentMethod as PaymentMethod,
          status: TransactionStatus.COMPLETED,
          notes: notes || null,
          items: {
            create: preparedItems.map((item) => ({
              productId: item.productId,
              productName: item.productName,
              productSku: item.productSku,
              productVariant: item.productVariant,
              productUnit: item.productUnit,
              quantity: item.quantity,
              unitPrice: item.unitPrice,
              costPrice: item.costPrice,
              subtotal: item.subtotal,
            })),
          },
        },
        include: {
          cashier: { select: { id: true, name: true, email: true } },
          items: true,
        },
      });

      // 7. Catat riwayat pergerakan stok (SALE) untuk setiap produk terjual
      await tx.stockMovement.createMany({
        data: preparedItems.map((item) => ({
          productId: item.productId,
          userId: user.id,
          transactionId: transaction.id,
          type: StockMovementType.SALE,
          quantityChange: -item.quantity,
          stockBefore: item.stockBefore,
          stockAfter: item.stockBefore - item.quantity,
          notes: `Penjualan kasir ${transaction.transactionNumber}`,
        })),
      });

      return transaction;
    });

    const storeSetting = await prisma.storeSetting.findUnique({
      where: { id: "default" },
    });

    return NextResponse.json(
      {
        data: {
          id: result.id,
          transactionNumber: result.transactionNumber,
          cashierName: result.cashier.name,
          totalAmount: Number(result.totalAmount),
          paidAmount: Number(result.paidAmount),
          changeAmount: Number(result.changeAmount),
          paymentMethod: result.paymentMethod,
          status: result.status,
          notes: result.notes,
          createdAt: result.createdAt.toISOString(),
          items: result.items.map((item) => ({
            id: item.id,
            productId: item.productId,
            productName: item.productName,
            productSku: item.productSku,
            productVariant: item.productVariant,
            productUnit: item.productUnit,
            quantity: item.quantity,
            unitPrice: Number(item.unitPrice),
            subtotal: Number(item.subtotal),
          })),
        },
        storeSetting: storeSetting
          ? {
              storeName: storeSetting.storeName,
              storeTagline: storeSetting.storeTagline,
              address: storeSetting.address,
              phone: storeSetting.phone,
              receiptFooter: storeSetting.receiptFooter,
              defaultPaperSize: storeSetting.defaultPaperSize,
            }
          : null,
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "PRODUCT_NOT_FOUND") {
        return NextResponse.json(
          { error: "Salah satu produk di keranjang tidak ditemukan atau sudah dinonaktifkan." },
          { status: 400 }
        );
      }
      if (error.message.startsWith("INSUFFICIENT_STOCK|")) {
        const [, prodName, avail, unit] = error.message.split("|");
        return NextResponse.json(
          {
            error: `Stok "${prodName}" tidak mencukupi. Stok tersedia saat ini: ${avail} ${unit}.`,
          },
          { status: 400 }
        );
      }
      if (error.message.startsWith("INSUFFICIENT_PAYMENT|")) {
        const [, totalStr] = error.message.split("|");
        return NextResponse.json(
          {
            error: `Nominal pembayaran kurang dari total transaksi (Rp${Number(totalStr).toLocaleString("id-ID")}).`,
          },
          { status: 400 }
        );
      }
    }
    console.error("POST /api/transactions error:", error);
    return NextResponse.json(
      { error: "Gagal memproses transaksi penjualan. Silakan coba lagi." },
      { status: 500 }
    );
  }
}
