import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth-guard";
import { categorySchema } from "@/lib/validations";

export async function GET(request: NextRequest) {
  const { errorResponse } = await requireApiAuth(["ADMIN", "CASHIER"]);
  if (errorResponse) return errorResponse;

  const q = request.nextUrl.searchParams.get("q")?.trim() ?? "";

  const categories = await prisma.category.findMany({
    where: q
      ? {
          OR: [
            { name: { contains: q } },
            { description: { contains: q } },
          ],
        }
      : undefined,
    orderBy: { name: "asc" },
    include: {
      _count: {
        select: { products: true },
      },
    },
  });

  return NextResponse.json({ data: categories });
}

export async function POST(request: NextRequest) {
  const { errorResponse } = await requireApiAuth(["ADMIN"]);
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const parsed = categorySchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message ?? "Data kategori tidak valid.",
          issues: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const category = await prisma.category.create({
      data: {
        name: parsed.data.name,
        description: parsed.data.description || null,
      },
      include: {
        _count: { select: { products: true } },
      },
    });

    return NextResponse.json({ data: category }, { status: 201 });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return NextResponse.json(
        { error: "Nama kategori sudah terdaftar. Gunakan nama lain." },
        { status: 409 }
      );
    }
    console.error("POST /api/categories error:", error);
    return NextResponse.json(
      { error: "Gagal menambahkan kategori." },
      { status: 500 }
    );
  }
}
