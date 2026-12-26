import React from "react";
import { requirePageAuth } from "@/lib/auth-guard";
import { getStoreSetting } from "@/lib/store-setting";
import { AppShell } from "@/components/layout/app-sidebar";

export default async function DashboardGroupLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [user, setting] = await Promise.all([
    requirePageAuth(["ADMIN", "CASHIER"]),
    getStoreSetting(),
  ]);

  return (
    <AppShell user={user} storeName={setting.storeName}>
      {children}
    </AppShell>
  );
}
