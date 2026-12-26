import React from "react";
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
  return (
    <div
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
  );
}
