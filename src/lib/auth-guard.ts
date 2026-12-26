import { cache } from "react";
import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import type { UserRole } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export interface AuthenticatedUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

/**
 * Deduplikasi pemeriksaan auth() + database user dalam 1 request render yang sama
 * (agar layout + page tidak melakukan query User dua kali).
 */
const getVerifiedRequestUser = cache(async (): Promise<AuthenticatedUser | null> => {
  const session = await auth();
  if (!session?.user?.id) {
    return null;
  }

  const dbUser = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { id: true, name: true, email: true, role: true, isActive: true },
  });

  if (!dbUser || !dbUser.isActive) {
    return null;
  }

  return {
    id: dbUser.id,
    name: dbUser.name,
    email: dbUser.email,
    role: dbUser.role,
  };
});

/**
 * Guard untuk Server Components / Pages.
 * Memverifikasi sesi serta memastikan akun masih aktif di database.
 */
export async function requirePageAuth(allowedRoles?: UserRole[]): Promise<AuthenticatedUser> {
  const user = await getVerifiedRequestUser();
  if (!user) {
    redirect("/login?expired=1");
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    redirect(user.role === "ADMIN" ? "/dashboard" : "/pos");
  }

  return user;
}

/**
 * Guard untuk API Route Handlers.
 * Mengembalikan { user } atau { errorResponse } agar tidak bocor data/akses antar role.
 */
export async function requireApiAuth(
  allowedRoles?: UserRole[]
): Promise<
  | { user: AuthenticatedUser; errorResponse?: never }
  | { user?: never; errorResponse: NextResponse }
> {
  const session = await auth();
  if (!session?.user?.id) {
    return {
      errorResponse: NextResponse.json(
        { error: "Sesi tidak valid. Silakan login kembali." },
        { status: 401 }
      ),
    };
  }

  const dbUser = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { id: true, name: true, email: true, role: true, isActive: true },
  });

  if (!dbUser || !dbUser.isActive) {
    return {
      errorResponse: NextResponse.json(
        { error: "Akun tidak aktif atau tidak ditemukan." },
        { status: 401 }
      ),
    };
  }

  if (allowedRoles && !allowedRoles.includes(dbUser.role)) {
    return {
      errorResponse: NextResponse.json(
        { error: "Akses ditolak. Anda tidak memiliki izin untuk fitur ini." },
        { status: 403 }
      ),
    };
  }

  return {
    user: {
      id: dbUser.id,
      name: dbUser.name,
      email: dbUser.email,
      role: dbUser.role,
    },
  };
}
