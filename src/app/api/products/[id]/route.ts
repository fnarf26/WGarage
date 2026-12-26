import { NextRequest, NextResponse } from "next/server";
import { Prisma, StockMovementType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth-guard";
import { productSchema } from "@/lib/validations";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function PUT(request: NextRequest, { params }: RouteParams) {
  const { user, errorResponse } = await requireApiAuth(["ADMIN"]);
  if (errorResponse) return errorResponse;

  const { id } = await params;

  try {
    const body = await request.json();
    const parsed = productSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message ?? "Data produk tidak valid.",
          issues: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const data = parsed.data;

    const existing = await prisma.product.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Produk tidak ditemukan." }, { status: 404 });
    }

    const categoryExists = await prisma.category.findUnique({
      where: { id: data.categoryId },
      select: { id: true },
    });
    if (!categoryExists) {
      return NextResponse.json(
        { error: "Kategori yang dipilih tidak ditemukan." },
        { status: 400 }
      );
    }

    const updated = await prisma.$transaction(async (tx) => {
      const product = await tx.product.update({
        where: { id },
        data: {
          name: data.name,
          sku: data.sku,
          barcode: data.barcode ? data.barcode : null,
          categoryId: data.categoryId,
          brand: data.brand ? data.brand : null,
          variant: data.variant ? data.variant : null,
          costPrice: new Prisma.Decimal(data.costPrice),
          sellPrice: new Prisma.Decimal(data.sellPrice),
          stock: data.stock,
          unit: data.unit,
          minStock: data.minStock,
          imageUrl: data.imageUrl ? data.imageUrl : null,
          description: data.description ? data.description : null,
          isActive: data.isActive ?? existing.isActive,
        },
        include: {
          category: { select: { id: true, name: true } },
        },
      });

      // Jika stok diubah lewat form edit produk, wajib catat StockMovement
      if (data.stock !== existing.stock) {
        const diff = data.stock - existing.stock;
        await tx.stockMovement.create({
          data: {
            productId: product.id,
            userId: user.id,
            type: StockMovementType.ADJUSTMENT,
            quantityChange: diff,
            stockBefore: existing.stock,
            stockAfter: data.stock,
            notes: "Penyesuaian stok melalui edit data produk",
          },
        });
      }

      return product;
    });

    return NextResponse.json({
      data: {
        ...updated,
        costPrice: Number(updated.costPrice),
        sellPrice: Number(updated.sellPrice),
      },
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      const target = String(error.meta?.target ?? "");
      if (target.includes("barcode")) {
        return NextResponse.json(
          { error: "Barcode sudah digunakan oleh produk lain." },
          { status: 409 }
        );
      }
      return NextResponse.json(
        { error: "SKU sudah digunakan oleh produk lain." },
        { status: 409 }
      );
    }
    console.error("PUT /api/products/[id] error:", error);
    return NextResponse.json(
      { error: "Gagal memperbarui produk." },
      { status: 500 }
    );
  }
}

export async function DELETE(_request: NextRequest, { params }: RouteParams) {
  const { errorResponse } = await requireApiAuth(["ADMIN"]);
  if (errorResponse) return errorResponse;

  const { id } = await params;

  try {
    const existing = await prisma.product.findUnique({
      where: { id },
      include: { _count: { select: { transactionItems: true } } },
    });

    if (!existing) {
      return NextResponse.json({ error: "Produk tidak ditemukan." }, { status: 404 });
    }

    if (existing._count.transactionItems > 0) {
      return NextResponse.json(
        {
          error: `Produk "${existing.name}" tidak dapat dihapus karena sudah tercatat pada ${existing._count.transactionItems} riwayat penjualan. Nonaktifkan produk ini agar tidak tampil di kasir.`,
        },
        { status: 409 }
      );
    }

    await prisma.product.delete({ where: { id } });
    return NextResponse.json({ message: "Produk berhasil dihapus." });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2003") {
      return NextResponse.json(
        { error: "Produk sudah memiliki riwayat transaksi dan tidak dapat dihapus permanen." },
        { status: 409 }
      );
    }
    console.error("DELETE /api/products/[id] error:", error);
    return NextResponse.json(
      { error: "Gagal menghapus produk." },
      { status: 500 }
    );
  }
}
