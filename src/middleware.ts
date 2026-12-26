import NextAuth from "next-auth";
import { NextResponse } from "next/server";
import { authConfig } from "@/lib/auth.config";

const { auth } = NextAuth(authConfig);

const ADMIN_ONLY_PATHS = [
  "/dashboard",
  "/revenue",
  "/categories",
  "/products",
  "/stock",
  "/settings",
];

function isAdminOnlyPath(pathname: string): boolean {
  return ADMIN_ONLY_PATHS.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

export default auth((req) => {
  const { pathname } = req.nextUrl;
  const session = req.auth;
  const isLoggedIn = Boolean(session?.user);
  const role = session?.user?.role;

  // Izinkan endpoint Auth.js
  if (pathname.startsWith("/api/auth")) {
    return NextResponse.next();
  }

  // Proteksi API secara umum (proteksi role spesifik diperketat lagi di masing-masing route handler)
  if (pathname.startsWith("/api/")) {
    if (!isLoggedIn) {
      return NextResponse.json(
        { error: "Unauthorized. Silakan login terlebih dahulu." },
        { status: 401 }
      );
    }
    return NextResponse.next();
  }

  // Halaman login
  if (pathname === "/login") {
    if (isLoggedIn && req.nextUrl.searchParams.get("expired") !== "1") {
      const target = role === "ADMIN" ? "/dashboard" : "/pos";
      return NextResponse.redirect(new URL(target, req.url));
    }
    return NextResponse.next();
  }

  // Semua halaman lain wajib login
  if (!isLoggedIn) {
    const loginUrl = new URL("/login", req.url);
    if (pathname !== "/") {
      loginUrl.searchParams.set("callbackUrl", pathname);
    }
    return NextResponse.redirect(loginUrl);
  }

  // Root redirect sesuai role
  if (pathname === "/") {
    const target = role === "ADMIN" ? "/dashboard" : "/pos";
    return NextResponse.redirect(new URL(target, req.url));
  }

  // Blokir kasir mengakses halaman khusus Admin
  if (isAdminOnlyPath(pathname) && role !== "ADMIN") {
    return NextResponse.redirect(new URL("/pos", req.url));
  }

  return NextResponse.next();
});

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|uploads/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
