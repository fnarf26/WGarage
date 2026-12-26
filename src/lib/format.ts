export function formatRupiah(value: number | string | { toString(): string }): string {
  const numeric = typeof value === "number" ? value : Number(value.toString());
  const safeValue = Number.isFinite(numeric) ? numeric : 0;
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  })
    .format(safeValue)
    .replace(/\u00A0/g, "");
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat("id-ID").format(value);
}

export function formatDateTime(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Asia/Jakarta",
  }).format(d);
}

export function formatDateOnly(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(d);
}

export function formatReceiptDateTime(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
    timeZone: "Asia/Jakarta",
  }).format(d);
}

export function formatPaymentMethodLabel(method: string): string {
  switch (method) {
    case "CASH":
      return "Tunai";
    case "QRIS":
      return "QRIS";
    case "TRANSFER":
      return "Transfer";
    default:
      return method;
  }
}

export function formatStockMovementTypeLabel(type: string): string {
  switch (type) {
    case "INITIAL":
      return "Stok Awal";
    case "IN":
      return "Stok Masuk";
    case "OUT":
      return "Stok Keluar";
    case "ADJUSTMENT":
      return "Penyesuaian";
    case "SALE":
      return "Penjualan";
    default:
      return type;
  }
}

export function getStartOfTodayJakarta(): Date {
  const now = new Date();
  const jakartaFormatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const dateStr = jakartaFormatter.format(now); // YYYY-MM-DD
  return new Date(`${dateStr}T00:00:00+07:00`);
}

export function getEndOfTodayJakarta(): Date {
  const now = new Date();
  const jakartaFormatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const dateStr = jakartaFormatter.format(now);
  return new Date(`${dateStr}T23:59:59.999+07:00`);
}
