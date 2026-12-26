import React from "react";
import {
  Cigarette,
  LayoutGrid,
  Lightbulb,
  Package,
  Sparkles,
  Tag,
  Wrench,
} from "lucide-react";

interface CategoryIconProps {
  name: string;
  className?: string;
}

export function CategoryIcon({ name, className = "h-4 w-4" }: CategoryIconProps) {
  const lower = name.toLowerCase();

  if (lower === "semua" || lower === "all") {
    return <LayoutGrid className={className} />;
  }

  // Ban Luar: Ban dengan alur tapak (tread)
  if (lower.includes("ban luar")) {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className}>
        <circle cx="12" cy="12" r="9.5" />
        <circle cx="12" cy="12" r="4.2" />
        <path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M18.7 5.3l-1.6 1.6M6.9 17.1l-1.6 1.6" />
      </svg>
    );
  }

  // Ban Dalam: Ban dalam bulat polos dengan pentil (valve stem)
  if (lower.includes("ban dalam")) {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className}>
        <circle cx="12" cy="12" r="8.5" />
        <circle cx="12" cy="12" r="3.8" />
        <path d="M12 8.2V5.5" />
        <path d="M10.8 5.5h2.4" />
      </svg>
    );
  }

  // Ban umum (fallback)
  if (lower.includes("ban")) {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className}>
        <circle cx="12" cy="12" r="9" />
        <circle cx="12" cy="12" r="4" />
      </svg>
    );
  }

  // Busi: Spark plug khas motor
  if (lower.includes("busi")) {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className}>
        <path d="M10 2.5h4v2.5h-4z" />
        <path d="M9 5h6v5H9z" />
        <path d="M7.5 10h9v3h-9z" />
        <path d="M10 13h4v4.5l-2 2-2-2V13z" />
        <path d="M12 19.5v2" />
      </svg>
    );
  }

  // Oli: Botol oli & tetesan pelumas
  if (lower.includes("oli")) {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className}>
        <path d="M9 3h5v3l3 3.5V19a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V9.5L9 6V3z" />
        <path d="M9 3h5" />
        <path d="M12 11.5c1.4 1.6 2.2 2.7 2.2 3.8a2.2 2.2 0 1 1-4.4 0c0-1.1.8-2.2 2.2-3.8z" />
      </svg>
    );
  }

  // Baut dan Mur: Mur heksagonal + baut
  if (lower.includes("baut") || lower.includes("mur")) {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className}>
        <path d="M12 2.5l7.8 4.5v9L12 20.5 4.2 16V7L12 2.5z" />
        <circle cx="12" cy="11.5" r="3.2" />
      </svg>
    );
  }

  // Aki: Kotak aki dengan terminal + / -
  if (lower.includes("aki")) {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className}>
        <rect x="3" y="7" width="18" height="13" rx="2" />
        <path d="M7 7V5h2v2M15 7V5h2v2" />
        <path d="M8 13.5h3M9.5 12v3M14 13.5h3" />
      </svg>
    );
  }

  // Kampas Rem: Cakram rem & kaliper
  if (lower.includes("kampas") || lower.includes("rem")) {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className}>
        <circle cx="12" cy="12" r="8.5" />
        <circle cx="12" cy="12" r="3" />
        <path d="M15.5 4.5a8.5 8.5 0 0 1 4 4" />
        <path d="M12 6.5v.01M17.5 12h.01M12 17.5v.01M6.5 12h.01" />
      </svg>
    );
  }

  if (lower.includes("obeng") || lower.includes("peralatan") || lower.includes("bengkel")) {
    return <Wrench className={className} />;
  }
  if (lower.includes("lampu")) {
    return <Lightbulb className={className} />;
  }
  if (lower.includes("aksesoris")) {
    return <Sparkles className={className} />;
  }
  if (lower.includes("rokok")) {
    return <Cigarette className={className} />;
  }
  if (lower.includes("lainnya")) {
    return <Package className={className} />;
  }

  return <Tag className={className} />;
}
