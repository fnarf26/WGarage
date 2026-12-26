"use client";

import React from "react";
import Link from "next/link";
import { signOut } from "next-auth/react";
import type { UserRole } from "@prisma/client";
import { LayoutDashboard, LogOut, ReceiptText } from "lucide-react";
import { WGarageLogo } from "@/components/brand/wgarage-logo";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface PosHeaderProps {
  user: {
    name: string;
    role: UserRole;
  };
  storeName: string;
}

export function PosHeader({ user, storeName }: PosHeaderProps) {
  return (
    <header className="no-print sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-14 max-w-[1600px] items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            href={user.role === "ADMIN" ? "/dashboard" : "/pos"}
            className="shrink-0"
            title={user.role === "ADMIN" ? "Kembali ke Dashboard" : "Halaman Kasir"}
          >
            <WGarageLogo
              size="sm"
              subtitle={storeName !== "WGarage" ? `${storeName} · Kasir POS` : "Kasir / Point of Sale"}
            />
          </Link>
        </div>

        <div className="flex items-center gap-2">
          {user.role === "ADMIN" && (
            <Link href="/dashboard">
              <Button variant="outline" size="sm" className="gap-1.5">
                <LayoutDashboard className="h-4 w-4" />
                <span className="hidden sm:inline">Dashboard</span>
              </Button>
            </Link>
          )}
          <Link href="/transactions">
            <Button variant="outline" size="sm" className="gap-1.5">
              <ReceiptText className="h-4 w-4" />
              <span className="hidden sm:inline">Riwayat</span>
            </Button>
          </Link>

          <div className="hidden md:flex items-center gap-2 border-l border-slate-200 pl-3 ml-1">
            <div className="text-right leading-tight">
              <p className="text-xs font-semibold text-slate-800">{user.name}</p>
              <Badge variant="secondary" className="mt-0.5 px-1.5 py-0 text-[10px]">
                {user.role === "ADMIN" ? "Admin" : "Kasir"}
              </Badge>
            </div>
          </div>

          <Button
            variant="ghost"
            size="sm"
            className="text-slate-600 hover:text-red-600 hover:bg-red-50"
            onClick={() => signOut({ callbackUrl: "/login" })}
            title="Keluar"
          >
            <LogOut className="h-4 w-4" />
            <span className="hidden sm:inline">Keluar</span>
          </Button>
        </div>
      </div>
    </header>
  );
}
