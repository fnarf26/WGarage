"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Cog, Eye, EyeOff, Loader2, Lock, Mail, ShieldCheck } from "lucide-react";
import { WGarageLogo } from "@/components/brand/wgarage-logo";
import { CategoryIcon } from "@/components/pos/category-icon";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { loginFormSchema, type LoginFormInput } from "@/lib/validations";

export default function LoginPage() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [parallax, setParallax] = useState({ x: 0, y: 0 });

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormInput>({
    resolver: zodResolver(loginFormSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const handleHeroMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / rect.width - 0.5;
    const relY = (e.clientY - rect.top) / rect.height - 0.5;
    setParallax({ x: relX * 14, y: relY * 14 });
  };

  const handleHeroMouseLeave = () => {
    setParallax({ x: 0, y: 0 });
  };

  const onSubmit = async (data: LoginFormInput) => {
    setErrorMessage(null);
    try {
      const result = await signIn("credentials", {
        email: data.email,
        password: data.password,
        redirect: false,
      });

      if (result?.error) {
        setErrorMessage("Email atau password salah, atau akun Anda tidak aktif.");
        return;
      }

      router.push("/");
      router.refresh();
    } catch {
      setErrorMessage("Terjadi kesalahan saat menghubungi server. Coba lagi.");
    }
  };

  return (
    <div className="min-h-[100dvh] overflow-x-hidden bg-slate-50 flex flex-col lg:flex-row">
      {/* Panel Brand Kiri (Desktop) dengan Animasi Mekanikal Halus & Interaktif */}
      <div
        onMouseMove={handleHeroMouseMove}
        onMouseLeave={handleHeroMouseLeave}
        className="hidden lg:flex lg:w-[48%] xl:w-[50%] bg-slate-950 text-white relative overflow-hidden flex-col justify-between p-12 select-none"
      >
        {/* Pola grid teknis bengkel minimalis */}
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              "linear-gradient(to right, #94a3b8 1px, transparent 1px), linear-gradient(to bottom, #94a3b8 1px, transparent 1px)",
            backgroundSize: "36px 36px",
          }}
        />
        <div className="pointer-events-none absolute -bottom-32 -right-32 h-96 w-96 rounded-full bg-orange-600/20 blur-3xl" />
        <div className="pointer-events-none absolute -top-24 -left-24 h-72 w-72 rounded-full bg-slate-700/20 blur-3xl" />

        {/* Animasi Gear Saling Bertautan (Halus & Elegan) */}
        <div
          className="pointer-events-none absolute right-[-44px] top-[-36px] transition-transform duration-500 ease-out"
          style={{
            transform: `translate3d(${parallax.x * -0.8}px, ${parallax.y * -0.8}px, 0)`,
          }}
        >
          <div className="relative h-64 w-64">
            <Cog
              className="h-44 w-44 text-slate-700/35 animate-wg-spin-slow"
              strokeWidth={1.15}
            />
            <Cog
              className="absolute right-4 bottom-2 h-24 w-24 text-orange-500/25 animate-wg-spin-reverse"
              strokeWidth={1.3}
            />
          </div>
        </div>

        {/* Gear Halus di Kiri Bawah */}
        <div
          className="pointer-events-none absolute left-[-32px] bottom-20 transition-transform duration-500 ease-out"
          style={{
            transform: `translate3d(${parallax.x * 0.5}px, ${parallax.y * 0.5}px, 0)`,
          }}
        >
          <Cog
            className="h-32 w-32 text-slate-800/45 animate-wg-spin-reverse"
            strokeWidth={1.1}
          />
        </div>

        {/* Floating Spareparts Motor Halus */}
        <div
          className="pointer-events-none absolute right-12 bottom-28 hidden xl:flex flex-col gap-3 transition-transform duration-500 ease-out"
          style={{
            transform: `translate3d(${parallax.x * 0.7}px, ${parallax.y * 0.7}px, 0)`,
          }}
        >
          <div className="flex items-center gap-3">
            <div className="animate-wg-float flex h-11 w-11 items-center justify-center rounded-xl border border-slate-800/80 bg-slate-900/70 text-orange-400/70 backdrop-blur-xs">
              <CategoryIcon name="Busi" className="h-5 w-5" />
            </div>
            <div className="animate-wg-float-delayed flex h-11 w-11 items-center justify-center rounded-xl border border-slate-800/80 bg-slate-900/70 text-slate-400/75 backdrop-blur-xs">
              <CategoryIcon name="Kampas Rem" className="h-5 w-5" />
            </div>
          </div>
          <div className="flex items-center gap-3 pl-5">
            <div className="animate-wg-float-delayed flex h-11 w-11 items-center justify-center rounded-xl border border-slate-800/80 bg-slate-900/70 text-slate-400/75 backdrop-blur-xs">
              <CategoryIcon name="Oli" className="h-5 w-5" />
            </div>
            <div className="animate-wg-float flex h-11 w-11 items-center justify-center rounded-xl border border-slate-800/80 bg-slate-900/70 text-orange-400/70 backdrop-blur-xs">
              <CategoryIcon name="Ban Luar" className="h-5 w-5" />
            </div>
          </div>
        </div>

        {/* Konten Utama Hero: Fokus pada Logo & Judul WGarage yang Besar dan Bersih */}
        <div className="relative z-10 flex-1 flex flex-col items-start justify-center max-w-lg space-y-6">
          <WGarageLogo
            size="xl"
            theme="dark"
            subtitle="Sistem Manajemen Stok & Kasir"
            className="gap-4"
          />
          <p className="text-slate-400 text-sm tracking-wide">
            Toko Perlengkapan Motor, Onderdil &amp; Kebutuhan Bengkel
          </p>
        </div>

        <div className="relative z-10 flex items-center gap-2 text-xs text-slate-500">
          <ShieldCheck className="h-4 w-4 text-slate-400" />
          <span>Akses internal khusus Admin &amp; Kasir terdaftar.</span>
        </div>
      </div>

      {/* Panel Form Login Kanan */}
      <div className="flex-1 flex flex-col items-center justify-center p-4 sm:p-10 relative overflow-hidden">
        {/* Aksen gear super samar di sudut kanan atas panel form (desktop/tablet) */}
        <Cog
          className="pointer-events-none hidden sm:block absolute -right-12 -top-12 h-40 w-40 text-slate-200/60 animate-wg-spin-slow will-change-transform"
          strokeWidth={1}
        />

        <div className="relative z-10 w-full max-w-[410px] space-y-5 sm:space-y-6">
          {/* Logo & Judul Aplikasi tampil jelas di atas form login */}
          <div className="flex flex-col items-center text-center space-y-2">
            <WGarageLogo
              size="lg"
              subtitle="Toko Onderdil & Perlengkapan Motor"
              className="scale-95 sm:scale-100"
            />
          </div>

          <Card className="border-slate-200/90 shadow-sm bg-white">
            <CardHeader className="space-y-1.5 pb-4 text-center">
              <CardTitle className="text-xl font-bold text-slate-900">
                Masuk ke Akun Anda
              </CardTitle>
              <CardDescription>
                Gunakan email dan password akun Admin atau Kasir WGarage.
              </CardDescription>
            </CardHeader>

            <CardContent>
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
                {errorMessage && (
                  <div
                    role="alert"
                    className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
                  >
                    {errorMessage}
                  </div>
                )}

                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <Input
                      id="email"
                      type="email"
                      placeholder="nama@wgarage.id"
                      autoComplete="email"
                      className="pl-9"
                      disabled={isSubmitting}
                      {...register("email")}
                    />
                  </div>
                  {errors.email && (
                    <p className="text-xs text-red-600">{errors.email.message}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="password">Password</Label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <Input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      placeholder="Masukkan password"
                      autoComplete="current-password"
                      className="pl-9 pr-10"
                      disabled={isSubmitting}
                      {...register("password")}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                      aria-label={showPassword ? "Sembunyikan password" : "Lihat password"}
                      tabIndex={-1}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  {errors.password && (
                    <p className="text-xs text-red-600">{errors.password.message}</p>
                  )}
                </div>

                <Button
                  type="submit"
                  className="w-full h-10 font-semibold"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Memverifikasi...
                    </>
                  ) : (
                    "Masuk"
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>

          <p className="text-center text-xs text-slate-500">
            Hubungi Pemilik / Admin toko jika Anda belum memiliki akun atau lupa password.
          </p>
        </div>
      </div>
    </div>
  );
}
