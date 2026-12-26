import React from "react";
import { requirePageAuth } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";
import { getStoreSetting } from "@/lib/store-setting";
import { SettingsClient } from "@/components/settings/settings-client";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const currentUser = await requirePageAuth(["ADMIN"]);

  const [setting, users] = await Promise.all([
    getStoreSetting(),
    prisma.user.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        createdAt: true,
        _count: { select: { transactions: true } },
      },
      orderBy: [{ role: "asc" }, { name: "asc" }],
    }),
  ]);

  return (
    <SettingsClient
      currentUserId={currentUser.id}
      initialSetting={{
        storeName: setting.storeName,
        storeTagline: setting.storeTagline ?? "",
        address: setting.address,
        phone: setting.phone ?? "",
        receiptFooter: setting.receiptFooter,
        defaultPaperSize: setting.defaultPaperSize,
      }}
      initialUsers={users.map((u) => ({
        id: u.id,
        name: u.name,
        email: u.email,
        role: u.role,
        isActive: u.isActive,
        transactionCount: u._count.transactions,
        createdAt: u.createdAt.toISOString(),
      }))}
    />
  );
}
