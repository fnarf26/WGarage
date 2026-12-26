import { NextRequest, NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { PaperSize } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth-guard";
import { storeSettingSchema } from "@/lib/validations";
import { getStoreSetting } from "@/lib/store-setting";

export async function GET() {
  const { errorResponse } = await requireApiAuth(["ADMIN", "CASHIER"]);
  if (errorResponse) return errorResponse;

  const setting = await getStoreSetting();
  return NextResponse.json({ data: setting });
}

export async function PUT(request: NextRequest) {
  const { errorResponse } = await requireApiAuth(["ADMIN"]);
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const parsed = storeSettingSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message ?? "Data pengaturan toko tidak valid.",
          issues: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const updated = await prisma.storeSetting.upsert({
      where: { id: "default" },
      update: {
        storeName: parsed.data.storeName,
        storeTagline: parsed.data.storeTagline || null,
        address: parsed.data.address,
        phone: parsed.data.phone || null,
        receiptFooter: parsed.data.receiptFooter,
        defaultPaperSize: parsed.data.defaultPaperSize as PaperSize,
      },
      create: {
        id: "default",
        storeName: parsed.data.storeName,
        storeTagline: parsed.data.storeTagline || null,
        address: parsed.data.address,
        phone: parsed.data.phone || null,
        receiptFooter: parsed.data.receiptFooter,
        defaultPaperSize: parsed.data.defaultPaperSize as PaperSize,
      },
    });

    revalidateTag("store-setting");
    return NextResponse.json({ data: updated });
  } catch (error) {
    console.error("PUT /api/settings error:", error);
    return NextResponse.json(
      { error: "Gagal menyimpan pengaturan toko." },
      { status: 500 }
    );
  }
}
