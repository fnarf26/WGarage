import React, { useId } from "react";
import { cn } from "@/lib/utils";

interface WGarageLogoProps {
  variant?: "full" | "icon";
  size?: "sm" | "md" | "lg" | "xl";
  theme?: "light" | "dark";
  subtitle?: string;
  className?: string;
}

const iconSizes = {
  sm: "h-8 w-8",
  md: "h-10 w-10",
  lg: "h-13 w-13",
  xl: "h-20 w-20",
};

const wordmarkHeights = {
  sm: "h-[20px]",
  md: "h-[24px]",
  lg: "h-[32px]",
  xl: "h-[46px]",
};

const subtitleSizes = {
  sm: "text-[9px]",
  md: "text-[10px]",
  lg: "text-[11px]",
  xl: "text-xs",
};

export function WGarageIcon({
  className,
  theme = "light",
}: {
  className?: string;
  theme?: "light" | "dark";
}) {
  return (
    <img
      src="/logo-wgarage.png"
      alt="Logo WGarage"
      className={cn(
        "h-9 w-9 shrink-0 object-contain",
        theme === "dark" &&
          "[filter:drop-shadow(0_0_1.2px_rgba(255,255,255,0.95))_drop-shadow(0_0_3px_rgba(255,255,255,0.5))]",
        className
      )}
    />
  );
}

function WGarageWordmark({
  theme,
  className,
}: {
  theme: "light" | "dark";
  className?: string;
}) {
  const uid = useId().replace(/:/g, "");
  const orangeGradId = `wg-racing-orange-${uid}`;
  const wgColor = theme === "dark" ? "#F8FAFC" : "#0F172A";

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 220 38"
      fill="none"
      className={cn("w-auto shrink-0", className)}
      role="img"
      aria-label="WGarage"
    >
      <defs>
        <linearGradient
          id={orangeGradId}
          x1="78"
          y1="10"
          x2="212"
          y2="30"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#FF6B1A" />
          <stop offset="55%" stopColor="#EA580C" />
          <stop offset="100%" stopColor="#D9480F" />
        </linearGradient>
      </defs>

      {/* Gaya Racing Bold Extended Italic (-12°) sesuai referensi: WG (navy/putih) + arage (oranye) */}
      <g transform="translate(8, 0) skewX(-12)">
        {/* W Kapital Bold */}
        <path
          d="M0 6L6.6 29H14.2L20.5 15.2L26.8 29H34.4L41 6H33.8L29.8 20.6L24.2 9.2H16.8L11.2 20.6L7.2 6H0Z"
          fill={wgColor}
        />

        {/* G Kapital Bold (senada dengan W) */}
        <path
          d="M71.5 11.4V9.4C71.5 8.7 70.2 8.7 67.5 8.7H52.5C48.8 8.7 47 10.4 47 14V21C47 24.6 48.8 26.3 52.5 26.3H67.2C70.2 26.3 71.5 24.9 71.5 22.2V18.2H59.2"
          stroke={wgColor}
          strokeWidth="5.4"
          strokeLinecap="butt"
          strokeLinejoin="round"
        />

        {/* arage Huruf Kecil Bold Wide Oranye */}
        <g
          stroke={`url(#${orangeGradId})`}
          strokeWidth="5.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {/* a */}
          <path d="M82.5 14C84 13.4 86.2 13.2 89.5 13.2H95.2C98.8 13.2 100.4 14.5 100.4 17.4V26.4" />
          <path d="M100.4 19.6H87C83.5 19.6 81.8 20.8 81.8 23C81.8 25.2 83.5 26.4 87 26.4H96C98.8 26.4 100.4 25.2 100.4 23.2" />

          {/* r */}
          <path d="M110.5 26.4V17.4C110.5 14.5 112.2 13.2 116 13.2H124" />

          {/* a */}
          <path d="M129.5 14C131 13.4 133.2 13.2 136.5 13.2H142.2C145.8 13.2 147.4 14.5 147.4 17.4V26.4" />
          <path d="M147.4 19.6H134C130.5 19.6 128.8 20.8 128.8 23C128.8 25.2 130.5 26.4 134 26.4H143C145.8 26.4 147.4 25.2 147.4 23.2" />

          {/* g */}
          <path d="M176.2 17.4C176.2 14.5 174.5 13.2 171 13.2H162.8C159.2 13.2 157.5 14.7 157.5 17.6V21.8C157.5 24.8 159.2 26.3 162.8 26.3H171C174.5 26.3 176.2 24.8 176.2 22" />
          <path d="M176.2 13.4V27.6C176.2 30.8 174.2 32.4 170.2 32.4H160" />

          {/* e */}
          <path d="M186.8 19.8H205.2V17.4C205.2 14.5 203.5 13.2 199.8 13.2H192.2C188.4 13.2 186.6 14.7 186.6 17.6V21.8C186.6 24.8 188.4 26.3 192.2 26.3H204.2" />
        </g>
      </g>
    </svg>
  );
}

export function WGarageLogo({
  variant = "full",
  size = "md",
  theme = "light",
  subtitle,
  className,
}: WGarageLogoProps) {
  if (variant === "icon") {
    return <WGarageIcon theme={theme} className={cn(iconSizes[size], className)} />;
  }

  return (
    <div className={cn("inline-flex max-w-full items-center gap-2.5 select-none", className)}>
      <WGarageIcon theme={theme} className={iconSizes[size]} />
      <div className="flex min-w-0 flex-col leading-none">
        <WGarageWordmark theme={theme} className={cn("max-w-full", wordmarkHeights[size])} />
        {subtitle && (
          <span
            className={cn(
              "mt-1 truncate font-semibold uppercase tracking-[0.1em] sm:tracking-[0.15em]",
              subtitleSizes[size],
              theme === "dark" ? "text-slate-400" : "text-slate-500"
            )}
          >
            {subtitle}
          </span>
        )}
      </div>
    </div>
  );
}
