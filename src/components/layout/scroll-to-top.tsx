"use client";

import React, { useEffect, useState } from "react";
import { ArrowUp } from "lucide-react";
import { cn } from "@/lib/utils";

export function ScrollToTopButton({ className }: { className?: string }) {
  const [mounted, setMounted] = useState(false);
  const [visible, setVisible] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    setMounted(true);
    const handleScroll = () => {
      const scrollTop = window.scrollY;
      const docHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      const pct = docHeight > 0 ? Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)) : 0;

      setProgress(pct);
      setVisible(scrollTop > 180);
    };

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  if (!mounted) return null;

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <button
      type="button"
      onClick={scrollToTop}
      aria-label="Kembali ke atas"
      title="Kembali ke atas"
      aria-hidden={!visible}
      className={cn(
        "no-print fixed right-4 bottom-5 sm:right-6 sm:bottom-6 z-30 flex h-11 w-11 items-center justify-center rounded-full p-[2px] shadow-lg transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer hover:scale-105 active:scale-95",
        visible
          ? "translate-y-0 opacity-100 scale-100 pointer-events-auto"
          : "translate-y-4 opacity-0 scale-90 pointer-events-none",
        className
      )}
      style={{
        background: `conic-gradient(#ea580c ${progress * 3.6}deg, rgba(226, 232, 240, 0.9) 0deg)`,
      }}
    >
      <span className="flex h-full w-full items-center justify-center rounded-full bg-white/95 text-slate-700 backdrop-blur-sm transition-colors hover:bg-orange-50 hover:text-orange-600">
        <ArrowUp className="h-4 w-4 stroke-[2.25]" />
      </span>
    </button>
  );
}
