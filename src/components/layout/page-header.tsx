"use client";

import React, { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

interface PageHeaderProps {
  title: React.ReactNode;
  description?: React.ReactNode;
  icon?: React.ReactNode;
  leading?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}

export function PageHeader({
  title,
  description,
  icon,
  leading,
  actions,
  className,
}: PageHeaderProps) {
  const headerRef = useRef<HTMLDivElement>(null);
  const [showFloating, setShowFloating] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const el = headerRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        // Munculkan floating card saat header asli sudah ter-scroll keluar ke atas layar
        setShowFloating(!entry.isIntersecting && entry.boundingClientRect.bottom < 80);
      },
      {
        threshold: 0,
        rootMargin: "-60px 0px 0px 0px",
      }
    );

    observer.observe(el);
    return () => {
      observer.disconnect();
      window.dispatchEvent(
        new CustomEvent("wgarage:floating-title", { detail: { title: null } })
      );
    };
  }, []);

  useEffect(() => {
    const resolvedTitle =
      typeof title === "string"
        ? title
        : headerRef.current?.querySelector("h1")?.textContent?.trim() ?? null;

    window.dispatchEvent(
      new CustomEvent("wgarage:floating-title", {
        detail: { title: showFloating ? resolvedTitle : null },
      })
    );
  }, [showFloating, title]);

  return (
    <>
      <div
        ref={headerRef}
        className={cn(
          "min-w-0 rounded-2xl bg-gradient-to-r from-orange-400/70 via-amber-300/55 to-slate-200/90 p-[1px] shadow-2xs",
          className
        )}
      >
        <div className="relative overflow-hidden rounded-[15px] bg-gradient-to-br from-white via-white to-orange-50/45 px-4 py-4 sm:px-6 sm:py-5">
          {/* Aksen glow halus di pojok kanan */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-10 -top-14 h-40 w-40 rounded-full bg-orange-400/10 blur-2xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-b from-orange-500 via-amber-400 to-orange-300/60"
          />

          <div className="relative flex flex-col gap-3.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start sm:items-center gap-3 min-w-0">
              {leading && <div className="shrink-0">{leading}</div>}
              {icon && (
                <div className="flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500 to-amber-500 text-white shadow-sm shadow-orange-500/20">
                  {icon}
                </div>
              )}
              <div className="min-w-0">
                {typeof title === "string" ? (
                  <h1 className="truncate text-lg sm:text-2xl font-bold tracking-tight text-slate-900">
                    {title}
                  </h1>
                ) : (
                  <div className="flex flex-wrap items-center gap-2">{title}</div>
                )}
                {description && (
                  <p className="mt-0.5 text-xs sm:text-sm text-slate-500">
                    {description}
                  </p>
                )}
              </div>
            </div>

            {actions && (
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {actions}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Floating Mini Title Card: khusus desktop di pojok kanan atas */}
      {mounted && (
        <div
          aria-hidden={!showFloating}
          className={cn(
            "no-print hidden lg:block fixed right-6 top-4 z-30 max-w-xs transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
            showFloating
              ? "translate-y-0 opacity-100 scale-100 pointer-events-auto"
              : "-translate-y-2.5 opacity-0 scale-95 pointer-events-none"
          )}
        >
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            title="Kembali ke atas halaman"
            className="group block w-full rounded-xl bg-gradient-to-r from-orange-400/85 via-amber-300/75 to-slate-200 p-[1px] shadow-md transition-shadow hover:shadow-lg cursor-pointer"
          >
            <div className="flex items-center gap-2.5 rounded-[11px] bg-white/95 px-3 py-2 backdrop-blur-md">
              {icon && (
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-orange-500 to-amber-500 text-white shadow-2xs [&>svg]:h-3.5 [&>svg]:w-3.5">
                  {icon}
                </div>
              )}
              <div className="min-w-0 text-left">
                {typeof title === "string" ? (
                  <span className="block truncate text-xs sm:text-sm font-bold text-slate-900 group-hover:text-orange-600 transition-colors">
                    {title}
                  </span>
                ) : (
                  <div className="flex items-center gap-1.5 truncate text-xs sm:text-sm font-bold text-slate-900">
                    {title}
                  </div>
                )}
              </div>
            </div>
          </button>
        </div>
      )}
    </>
  );
}
