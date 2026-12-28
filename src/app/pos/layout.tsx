import React from "react";
import { requirePageAuth } from "@/lib/auth-guard";
import { getStoreSetting } from "@/lib/store-setting";
import { PosHeader } from "@/components/pos/pos-header";
import { ScrollToTopButton } from "@/components/layout/scroll-to-top";

export default async function PosLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [user, setting] = await Promise.all([
    requirePageAuth(["ADMIN", "CASHIER"]),
    getStoreSetting(),
  ]);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <PosHeader user={user} storeName={setting.storeName} />
      <main className="flex-1 mx-auto w-full max-w-[1600px] p-3 sm:p-4 lg:p-5">
        {children}
      </main>
      <ScrollToTopButton className="bottom-28 lg:bottom-6" />
    </div>
  );
}
