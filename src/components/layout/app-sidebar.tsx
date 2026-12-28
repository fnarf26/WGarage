"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import type { UserRole } from "@prisma/client";
import {
  ArrowLeftRight,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  ReceiptText,
  Settings,
  ShoppingCart,
  Tags,
  TrendingUp,
  X,
} from "lucide-react";
import { WGarageLogo } from "@/components/brand/wgarage-logo";
import { ScrollToTopButton } from "@/components/layout/scroll-to-top";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  roles: UserRole[];
  highlight?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  {
    label: "Dashboard",
    href: "/dashboard",
    icon: LayoutDashboard,
    roles: ["ADMIN"],
  },
  {
    label: "Halaman Kasir (POS)",
    href: "/pos",
    icon: ShoppingCart,
    roles: ["ADMIN", "CASHIER"],
    highlight: true,
  },
  {
    label: "Kategori",
    href: "/categories",
    icon: Tags,
    roles: ["ADMIN"],
  },
  {
    label: "Produk",
    href: "/products",
    icon: Package,
    roles: ["ADMIN"],
  },
  {
    label: "Manajemen Stok",
    href: "/stock",
    icon: ArrowLeftRight,
    roles: ["ADMIN"],
  },
  {
    label: "Riwayat Transaksi",
    href: "/transactions",
    icon: ReceiptText,
    roles: ["ADMIN", "CASHIER"],
  },
  {
    label: "Riwayat Pendapatan",
    href: "/revenue",
    icon: TrendingUp,
    roles: ["ADMIN"],
  },
  {
    label: "Pengaturan Toko",
    href: "/settings",
    icon: Settings,
    roles: ["ADMIN"],
  },
];

interface AppShellProps {
  user: {
    id: string;
    name: string;
    email: string;
    role: UserRole;
  };
  storeName: string;
  children: React.ReactNode;
}

export function AppShell({ user, storeName, children }: AppShellProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [mobileScrollTitle, setMobileScrollTitle] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    setMobileScrollTitle(null);
  }, [pathname]);

  useEffect(() => {
    const onFloatingTitle = (e: Event) => {
      const customEvent = e as CustomEvent<{ title: string | null }>;
      setMobileScrollTitle(customEvent.detail?.title ?? null);
    };
    window.addEventListener("wgarage:floating-title", onFloatingTitle);
    return () =>
      window.removeEventListener("wgarage:floating-title", onFloatingTitle);
  }, []);

  const visibleNav = NAV_ITEMS.filter((item) => item.roles.includes(user.role));

  const renderNavLinks = (onNavigate?: () => void, isCollapsed = false) => (
    <nav className="flex-1 space-y-1 px-3 py-4 overflow-y-auto">
      {visibleNav.map((item) => {
        const Icon = item.icon;
        const isActive =
          pathname === item.href ||
          (item.href !== "/dashboard" && pathname.startsWith(`${item.href}/`));

        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            title={isCollapsed ? item.label : undefined}
            className={cn(
              "flex items-center rounded-lg py-2.5 text-sm font-medium transition-all duration-200",
              isCollapsed ? "justify-center px-2" : "gap-3 px-3",
              isActive
                ? "bg-orange-50 text-orange-700 font-semibold"
                : item.highlight
                  ? "text-slate-800 hover:bg-orange-50/70 hover:text-orange-700"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            )}
          >
            <Icon
              className={cn(
                "h-4 w-4 shrink-0",
                isActive
                  ? "text-orange-600"
                  : item.highlight
                    ? "text-orange-600"
                    : "text-slate-400"
              )}
            />
            {!isCollapsed && <span className="truncate">{item.label}</span>}
          </Link>
        );
      })}
    </nav>
  );

  const renderUserFooter = (isCollapsed = false) => (
    <div className="border-t border-slate-200 p-3">
      <div
        className={cn(
          "mb-3 flex items-center",
          isCollapsed ? "justify-center" : "gap-3 px-1"
        )}
      >
        <div
          title={`${user.name} (${user.role === "ADMIN" ? "Admin" : "Kasir"})`}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-white"
        >
          {user.name
            .split(" ")
            .map((part) => part[0])
            .slice(0, 2)
            .join("")
            .toUpperCase()}
        </div>
        {!isCollapsed && (
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-slate-900">{user.name}</p>
            <div className="mt-0.5 flex items-center gap-1.5">
              <Badge
                variant={user.role === "ADMIN" ? "default" : "secondary"}
                className="px-1.5 py-0 text-[10px]"
              >
                {user.role === "ADMIN" ? "Admin" : "Kasir"}
              </Badge>
              <span className="truncate text-[11px] text-slate-500">{user.email}</span>
            </div>
          </div>
        )}
      </div>
      <Button
        variant="outline"
        size={isCollapsed ? "icon" : "sm"}
        title={isCollapsed ? "Keluar" : undefined}
        className={cn(
          "text-slate-600 hover:text-red-600 hover:border-red-200 hover:bg-red-50/50",
          isCollapsed ? "w-full justify-center" : "w-full justify-start"
        )}
        onClick={() => signOut({ callbackUrl: "/login" })}
      >
        <LogOut className="h-4 w-4 shrink-0" />
        {!isCollapsed && <span>Keluar</span>}
      </Button>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Desktop Sidebar dengan tombol buka-tutup */}
      <aside
        className={cn(
          "no-print hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 border-r border-slate-200 bg-white z-30 transition-all duration-300 ease-in-out",
          collapsed ? "lg:w-[76px]" : "lg:w-64"
        )}
      >
        <div
          className={cn(
            "flex h-16 items-center border-b border-slate-200",
            collapsed ? "justify-center px-2" : "justify-between px-4"
          )}
        >
          {!collapsed && (
            <Link
              href={user.role === "ADMIN" ? "/dashboard" : "/pos"}
              className="flex items-center min-w-0"
            >
              <WGarageLogo
                size="sm"
                subtitle={storeName !== "WGarage" ? storeName : "Onderdil & Bengkel"}
              />
            </Link>
          )}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => setCollapsed((prev) => !prev)}
            title={collapsed ? "Buka Sidebar" : "Tutup Sidebar"}
            aria-label={collapsed ? "Buka Sidebar" : "Tutup Sidebar"}
            className="h-8 w-8 shrink-0 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </Button>
        </div>
        {collapsed && (
          <div className="flex justify-center pt-3 pb-1">
            <Link href={user.role === "ADMIN" ? "/dashboard" : "/pos"} title="WGarage">
              <WGarageLogo variant="icon" size="sm" />
            </Link>
          </div>
        )}
        {renderNavLinks(undefined, collapsed)}
        {renderUserFooter(collapsed)}
      </aside>

      {/* Mobile Drawer Overlay dengan animasi slide & fade yang smooth (client-only agar bebas hydration mismatch) */}
      {mounted && (
        <div
          aria-hidden={!mobileOpen}
          className={cn(
            "no-print fixed inset-0 z-50 lg:hidden transition-[visibility] duration-300",
            mobileOpen ? "visible pointer-events-auto" : "invisible pointer-events-none"
          )}
        >
          <div
            className={cn(
              "fixed inset-0 bg-slate-950/50 backdrop-blur-[2px] transition-opacity duration-300 ease-out",
              mobileOpen ? "opacity-100" : "opacity-0"
            )}
            onClick={() => setMobileOpen(false)}
          />
          <aside
            className={cn(
              "fixed inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col bg-white shadow-2xl transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform",
              mobileOpen ? "translate-x-0" : "-translate-x-full"
            )}
          >
            <div className="flex h-16 items-center justify-between border-b border-slate-200 px-4">
              <Link
                href={user.role === "ADMIN" ? "/dashboard" : "/pos"}
                onClick={() => setMobileOpen(false)}
              >
                <WGarageLogo size="sm" subtitle="Onderdil & Bengkel" />
              </Link>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setMobileOpen(false)}
                aria-label="Tutup menu"
                className="transition-transform duration-200 active:scale-90"
              >
                <X className="h-5 w-5" />
              </Button>
            </div>
            {renderNavLinks(() => setMobileOpen(false))}
            {renderUserFooter()}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div
        className={cn(
          "flex flex-1 flex-col min-w-0 transition-all duration-300 ease-in-out",
          collapsed ? "lg:pl-[76px]" : "lg:pl-64"
        )}
      >
        {/* Mobile Top Bar */}
        <header className="no-print sticky top-0 z-20 flex min-h-14 items-center justify-between gap-2 border-b border-slate-200 bg-white/95 px-4 py-1.5 backdrop-blur-sm lg:hidden">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setMobileOpen(true)}
              aria-label="Buka menu navigasi"
              className="shrink-0"
            >
              <Menu className="h-5 w-5" />
            </Button>
            <div className="flex flex-col min-w-0">
              <Link href={user.role === "ADMIN" ? "/dashboard" : "/pos"}>
                <WGarageLogo size="sm" />
              </Link>
              <div
                aria-hidden={!mobileScrollTitle}
                className={cn(
                  "grid transition-[grid-template-rows,opacity,margin] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
                  mobileScrollTitle
                    ? "grid-rows-[1fr] opacity-100 mt-0.5"
                    : "grid-rows-[0fr] opacity-0 mt-0"
                )}
              >
                <div className="overflow-hidden pl-9">
                  <button
                    type="button"
                    onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
                    className="block max-w-full truncate text-left text-[11px] font-semibold text-orange-600 leading-tight cursor-pointer"
                  >
                    {mobileScrollTitle}
                  </button>
                </div>
              </div>
            </div>
          </div>
          <Link href="/pos" className="shrink-0">
            <Button size="sm" className="h-8 gap-1.5">
              <ShoppingCart className="h-3.5 w-3.5" />
              Kasir
            </Button>
          </Link>
        </header>

        <main className="flex-1 p-3.5 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto min-w-0">
          {children}
        </main>
        <ScrollToTopButton />
      </div>
    </div>
  );
}
