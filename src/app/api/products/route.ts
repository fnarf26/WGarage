import { NextRequest, NextResponse } from "next/server";
import { Prisma, StockMovementType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth-guard";
import { productSchema } from "@/lib/validations";

export async function GET(request: NextRequest) {
  const { user, errorResponse } = await requireApiAuth(["ADMIN", "CASHIER"]);
  if (errorResponse) return errorResponse;

  const searchParams = request.nextUrl.searchParams;
  const q = searchParams.get("q")?.trim() ?? "";
  const categoryId = searchParams.get("categoryId")?.trim() ?? "";
  const stockFilter = searchParams.get("stockFilter")?.trim() ?? "";
  const includeInactive =
    user.role === "ADMIN" && searchParams.get("includeInactive") === "true";

  const where: Prisma.ProductWhereInput = {};

  if (!includeInactive) {
    where.isActive = true;
  }

  if (categoryId && categoryId !== "ALL") {
    where.categoryId = categoryId;
  }

  if (q) {
    where.OR = [
      { name: { contains: q } },
      { sku: { contains: q } },
      { barcode: { contains: q } },
      { brand: { contains: q } },
      { variant: { contains: q } },
    ];
  }

  const products = await prisma.product.findMany({
    where,
    include: {
      category: {
        select: { id: true, name: true },
      },
      _count: {
        select: { transactionItems: true },
      },
    },
    orderBy: [{ name: "asc" }, { variant: "asc" }],
  });

  let filtered = products;
  if (stockFilter === "LOW") {
    filtered = products.filter((p) => p.stock > 0 && p.stock <= p.minStock);
  } else if (stockFilter === "OUT") {
    filtered = products.filter((p) => p.stock === 0);
  } else if (stockFilter === "CRITICAL") {
    filtered = products.filter((p) => p.stock <= p.minStock);
  }

  // Serialisasi Decimal menjadi number/string aman untuk JSON
  const serialized = filtered.map((p) => ({
    id: p.id,
    name: p.name,
    sku: p.sku,
    barcode: p.barcode,
    categoryId: p.categoryId,
    category: p.category,
    brand: p.brand,
    variant: p.variant,
    costPrice: user.role === "ADMIN" ? Number(p.costPrice) : undefined,
    sellPrice: Number(p.sellPrice),
    stock: p.stock,
    unit: p.unit,
    minStock: p.minStock,
    imageUrl: p.imageUrl,
    description: p.description,
    isActive: p.isActive,
    salesCount: p._count.transactionItems,
    createdAt: p.createdAt,
    updatedAt: p.updatedAt,
  }));

  return NextResponse.json({ data: serialized });
}

export async function POST(request: NextRequest) {
  const { user, errorResponse } = await requireApiAuth(["ADMIN"]);
  if (errorResponse) return errorResponse;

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

    // Pastikan kategori ada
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

    const created = await prisma.$transaction(async (tx) => {
      const product = await tx.product.create({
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
          isActive: data.isActive ?? true,
        },
        include: {
          category: { select: { id: true, name: true } },
        },
      });

      if (data.stock > 0) {
        await tx.stockMovement.create({
          data: {
            productId: product.id,
            userId: user.id,
            type: StockMovementType.INITIAL,
            quantityChange: data.stock,
            stockBefore: 0,
            stockAfter: data.stock,
            notes: "Stok awal saat penambahan produk baru",
          },
        });
      }

      return product;
    });

    return NextResponse.json(
      {
        data: {
          ...created,
          costPrice: Number(created.costPrice),
          sellPrice: Number(created.sellPrice),
        },
      },
      { status: 201 }
    );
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
        { error: "SKU sudah digunakan oleh produk lain. Setiap varian harus memiliki SKU unik." },
        { status: 409 }
      );
    }
    console.error("POST /api/products error:", error);
    return NextResponse.json(
      { error: "Gagal menambahkan produk." },
      { status: 500 }
    );
  }
}
