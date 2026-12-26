import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth-guard";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(_request: NextRequest, { params }: RouteParams) {
  const { user, errorResponse } = await requireApiAuth(["ADMIN", "CASHIER"]);
  if (errorResponse) return errorResponse;

  const { id } = await params;

  const transaction = await prisma.transaction.findUnique({
    where: { id },
    include: {
      cashier: { select: { id: true, name: true, email: true } },
      items: { orderBy: { createdAt: "asc" } },
    },
  });

  if (!transaction) {
    return NextResponse.json(
      { error: "Transaksi tidak ditemukan." },
      { status: 404 }
    );
  }

  // Kasir hanya boleh mengakses transaksi miliknya sendiri
  if (user.role === "CASHIER" && transaction.cashierId !== user.id) {
    return NextResponse.json(
      { error: "Akses ditolak. Anda hanya dapat melihat transaksi yang Anda proses." },
      { status: 403 }
    );
  }

  const storeSetting = await prisma.storeSetting.findUnique({
    where: { id: "default" },
  });

  return NextResponse.json({
    data: {
      id: transaction.id,
      transactionNumber: transaction.transactionNumber,
      cashierId: transaction.cashierId,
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
    storeSetting,
  });
}
