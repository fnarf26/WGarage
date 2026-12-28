"use client";

import React, { useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import {
  ArrowLeft,
  ArrowRight,
  Banknote,
  Building2,
  CheckCircle2,
  ChevronUp,
  Loader2,
  Minus,
  Package,
  Plus,
  QrCode,
  Search,
  ShoppingCart,
  Trash2,
  X,
} from "lucide-react";
import { CategoryFilterCards } from "@/components/pos/category-filter-cards";
import { formatRupiah } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { ReceiptModal } from "@/components/receipt/receipt-modal";
import type {
  ReceiptStoreSetting,
  ReceiptTransactionData,
} from "@/components/receipt/thermal-receipt";

export interface PosProduct {
  id: string;
  name: string;
  sku: string;
  barcode: string | null;
  categoryId: string;
  categoryName: string;
  brand: string | null;
  variant: string | null;
  sellPrice: number;
  stock: number;
  unit: string;
  minStock: number;
  imageUrl: string | null;
}

interface CartItem {
  product: PosProduct;
  quantity: number;
}

interface PosClientProps {
  userRole: "ADMIN" | "CASHIER";
  initialProducts: PosProduct[];
  categories: { id: string; name: string }[];
  storeSetting: ReceiptStoreSetting;
}

export function PosClient({
  userRole,
  initialProducts,
  categories,
  storeSetting,
}: PosClientProps) {
  const [products, setProducts] = useState<PosProduct[]>(initialProducts);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [paymentMethod, setPaymentMethod] = useState<"CASH" | "QRIS" | "TRANSFER">("CASH");
  const [paidInput, setPaidInput] = useState("");
  const [notes, setNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [completedReceipt, setCompletedReceipt] = useState<ReceiptTransactionData | null>(null);
  const [activeStoreSetting, setActiveStoreSetting] =
    useState<ReceiptStoreSetting>(storeSetting);
  const [receiptOpen, setReceiptOpen] = useState(false);
  const [mobileCheckoutOpen, setMobileCheckoutOpen] = useState(false);
  const [mobileCartExpanded, setMobileCartExpanded] = useState(false);

  const searchInputRef = useRef<HTMLInputElement>(null);

  const cartMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of cart) {
      map.set(item.product.id, item.quantity);
    }
    return map;
  }, [cart]);

  const categoryCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of products) {
      counts.set(p.categoryId, (counts.get(p.categoryId) ?? 0) + 1);
    }
    return counts;
  }, [products]);

  const categoryOptions = useMemo(
    () =>
      categories.map((cat) => ({
        id: cat.id,
        name: cat.name,
        count: categoryCounts.get(cat.id) ?? 0,
      })),
    [categories, categoryCounts]
  );

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (selectedCategory !== "ALL" && p.categoryId !== selectedCategory) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        (p.barcode && p.barcode.toLowerCase().includes(q)) ||
        (p.brand && p.brand.toLowerCase().includes(q)) ||
        (p.variant && p.variant.toLowerCase().includes(q))
      );
    });
  }, [products, search, selectedCategory]);

  const totalItemsCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const totalAmount = useMemo(
    () => cart.reduce((sum, item) => sum + item.product.sellPrice * item.quantity, 0),
    [cart]
  );

  const paidNumeric = useMemo(() => {
    const cleaned = paidInput.replace(/[^\d]/g, "");
    return cleaned ? Number(cleaned) : 0;
  }, [paidInput]);

  const isCash = paymentMethod === "CASH";
  const effectivePaidAmount = isCash ? paidNumeric : totalAmount;
  const changeAmount = effectivePaidAmount - totalAmount;
  const isPaymentSufficient =
    totalAmount > 0 && (isCash ? paidNumeric >= totalAmount : true);

  const refreshProducts = async () => {
    try {
      const res = await fetch("/api/products");
      if (res.ok) {
        const json = await res.json();
        setProducts(
          json.data.map(
            (p: {
              id: string;
              name: string;
              sku: string;
              barcode: string | null;
              categoryId: string;
              category: { name: string };
              brand: string | null;
              variant: string | null;
              sellPrice: number;
              stock: number;
              unit: string;
              minStock: number;
              imageUrl: string | null;
            }) => ({
              id: p.id,
              name: p.name,
              sku: p.sku,
              barcode: p.barcode,
              categoryId: p.categoryId,
              categoryName: p.category.name,
              brand: p.brand,
              variant: p.variant,
              sellPrice: p.sellPrice,
              stock: p.stock,
              unit: p.unit,
              minStock: p.minStock,
              imageUrl: p.imageUrl,
            })
          )
        );
      }
    } catch {
      // Abaikan jika gagal refresh latar belakang
    }
  };

  const addToCart = (product: PosProduct) => {
    if (product.stock <= 0) {
      toast.error(`Stok "${product.name}" sedang habis.`);
      return;
    }

    setCart((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      if (existing) {
        if (existing.quantity >= product.stock) {
          toast.warning(
            `Stok maksimal untuk ${product.name} hanya ${product.stock} ${product.unit}.`
          );
          return prev;
        }
        return prev.map((item) =>
          item.product.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
  };

  const updateCartQty = (productId: string, newQty: number) => {
    if (Number.isNaN(newQty)) return;
    if (newQty <= 0) {
      removeFromCart(productId);
      return;
    }

    setCart((prev) =>
      prev.map((item) => {
        if (item.product.id !== productId) return item;
        if (newQty > item.product.stock) {
          toast.warning(
            `Stok tersedia untuk ${item.product.name} hanya ${item.product.stock} ${item.product.unit}.`
          );
          return { ...item, quantity: item.product.stock };
        }
        return { ...item, quantity: newQty };
      })
    );
  };

  const removeFromCart = (productId: string) => {
    setCart((prev) => prev.filter((item) => item.product.id !== productId));
  };

  const resetCart = () => {
    setCart([]);
    setPaidInput("");
    setNotes("");
    setPaymentMethod("CASH");
    setMobileCartExpanded(false);
    searchInputRef.current?.focus();
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && search.trim()) {
      const q = search.trim().toLowerCase();
      // Tambah otomatis bila barcode/SKU cocok persis atau hasil pencarian tepat 1 produk
      const exactMatch = products.find(
        (p) =>
          p.sku.toLowerCase() === q ||
          (p.barcode && p.barcode.toLowerCase() === q)
      );
      if (exactMatch) {
        e.preventDefault();
        addToCart(exactMatch);
        setSearch("");
        return;
      }
      if (filteredProducts.length === 1) {
        e.preventDefault();
        addToCart(filteredProducts[0]);
        setSearch("");
      }
    }
  };

  const handlePaymentMethodChange = (method: "CASH" | "QRIS" | "TRANSFER") => {
    setPaymentMethod(method);
  };

  const handleCheckout = async () => {
    if (cart.length === 0) {
      toast.error("Keranjang belanja masih kosong.");
      return;
    }

    if (isCash && paidNumeric < totalAmount) {
      toast.error("Nominal pembayaran kurang dari total belanja.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/transactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: cart.map((item) => ({
            productId: item.product.id,
            quantity: item.quantity,
          })),
          paymentMethod,
          paidAmount: effectivePaidAmount,
          notes: notes.trim() || undefined,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error ?? "Transaksi gagal diproses.");
        await refreshProducts();
        return;
      }

      toast.success(`Transaksi ${json.data.transactionNumber} berhasil disimpan!`);
      setCompletedReceipt(json.data);
      if (json.storeSetting) {
        setActiveStoreSetting(json.storeSetting);
      }
      setReceiptOpen(true);
      setMobileCheckoutOpen(false);
      resetCart();
      await refreshProducts();
    } catch {
      toast.error("Gagal terhubung ke server. Periksa koneksi lalu coba lagi.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const quickAmounts = useMemo(() => {
    const presets = [20000, 50000, 100000, 150000, 200000];
    return presets.filter((val) => val >= totalAmount).slice(0, 3);
  }, [totalAmount]);

  const renderCartCard = (isMobileSheet = false) => (
    <div
      className={
        isMobileSheet
          ? "flex flex-1 flex-col overflow-hidden bg-white"
          : "rounded-xl border border-slate-200/90 bg-white shadow-sm flex flex-col overflow-hidden"
      }
    >
      {/* Cart Header */}
      <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3.5 shrink-0">
        <div className="flex items-center gap-2">
          {isMobileSheet ? (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setMobileCheckoutOpen(false)}
              className="h-8 w-8 -ml-1 text-slate-600"
              aria-label="Kembali ke daftar produk"
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
          ) : (
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-orange-50 text-orange-600">
              <ShoppingCart className="h-4 w-4" />
            </div>
          )}
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              {isMobileSheet ? "Detail Checkout" : "Keranjang Belanja"}
            </h2>
            <p className="text-[11px] text-slate-500">
              {totalItemsCount} item dipilih
            </p>
          </div>
        </div>
        {cart.length > 0 && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              resetCart();
              if (isMobileSheet) setMobileCheckoutOpen(false);
            }}
            className="h-8 text-xs text-slate-500 hover:text-red-600 hover:bg-red-50"
          >
            Kosongkan
          </Button>
        )}
      </div>

      {/* Cart Items */}
      <div
        className={
          isMobileSheet
            ? "flex-1 overflow-y-auto divide-y divide-slate-100 px-4"
            : "max-h-[320px] overflow-y-auto divide-y divide-slate-100 px-4"
        }
      >
        {cart.length === 0 ? (
          <div className="py-10 text-center">
            <ShoppingCart className="mx-auto h-8 w-8 text-slate-200" />
            <p className="mt-2 text-sm font-medium text-slate-500">
              Keranjang masih kosong
            </p>
            <p className="mt-0.5 text-xs text-slate-400">
              Pilih produk terlebih dahulu untuk mulai transaksi.
            </p>
          </div>
        ) : (
          cart.map((item) => {
            const subtotal = item.product.sellPrice * item.quantity;
            return (
              <div key={item.product.id} className="py-3 space-y-2">
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <div className="h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-slate-200/80 bg-slate-50 flex items-center justify-center">
                      {item.product.imageUrl ? (
                        <img
                          src={item.product.imageUrl}
                          alt={item.product.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <Package className="h-4 w-4 text-slate-400" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 leading-snug">
                        {item.product.name}
                        {item.product.variant ? ` (${item.product.variant})` : ""}
                      </p>
                      <p className="text-xs text-slate-500">
                        {formatRupiah(item.product.sellPrice)} / {item.product.unit}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeFromCart(item.product.id)}
                    className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600 cursor-pointer shrink-0"
                    aria-label={`Hapus ${item.product.name}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <div className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50">
                    <button
                      type="button"
                      onClick={() => updateCartQty(item.product.id, item.quantity - 1)}
                      className="flex h-7 w-7 items-center justify-center text-slate-600 hover:bg-slate-200/70 rounded-l-lg cursor-pointer"
                      aria-label="Kurangi jumlah"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <input
                      type="number"
                      min={1}
                      max={item.product.stock}
                      value={item.quantity}
                      onChange={(e) =>
                        updateCartQty(item.product.id, parseInt(e.target.value, 10))
                      }
                      className="h-7 w-12 bg-white text-center font-mono text-xs font-semibold text-slate-900 focus:outline-none"
                      aria-label="Jumlah beli"
                    />
                    <button
                      type="button"
                      onClick={() => updateCartQty(item.product.id, item.quantity + 1)}
                      disabled={item.quantity >= item.product.stock}
                      className="flex h-7 w-7 items-center justify-center text-slate-600 hover:bg-slate-200/70 rounded-r-lg disabled:opacity-40 cursor-pointer"
                      aria-label="Tambah jumlah"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <p className="font-mono text-sm font-bold text-slate-900">
                    {formatRupiah(subtotal)}
                  </p>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Checkout Summary & Payment */}
      <div className="border-t border-slate-200 bg-slate-50/70 p-4 space-y-3.5 shrink-0">
        {/* Total */}
        <div className="flex items-baseline justify-between">
          <span className="text-sm font-semibold text-slate-700">Total Belanja</span>
          <span className="text-2xl font-extrabold tracking-tight text-slate-900 font-mono">
            {formatRupiah(totalAmount)}
          </span>
        </div>

        <Separator />

        {/* Metode Pembayaran */}
        <div className="space-y-1.5">
          <p className="text-xs font-semibold text-slate-600">Metode Pembayaran</p>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { value: "CASH", label: "Tunai", icon: Banknote },
                { value: "QRIS", label: "QRIS", icon: QrCode },
                { value: "TRANSFER", label: "Transfer", icon: Building2 },
              ] as const
            ).map((m) => {
              const Icon = m.icon;
              const active = paymentMethod === m.value;
              return (
                <button
                  key={m.value}
                  type="button"
                  onClick={() => handlePaymentMethodChange(m.value)}
                  className={`flex items-center justify-center gap-1.5 rounded-lg border py-2 text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? "border-slate-900 bg-slate-900 text-white"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {m.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Nominal Uang Pembayaran & Kembalian (Hanya untuk Tunai) */}
        {isCash ? (
          <>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label
                  htmlFor={isMobileSheet ? "pos-paid-amount-mobile" : "pos-paid-amount"}
                  className="text-xs font-semibold text-slate-600"
                >
                  Nominal Pembayaran (Rp)
                </label>
                {totalAmount > 0 && (
                  <button
                    type="button"
                    onClick={() => setPaidInput(String(totalAmount))}
                    className="text-xs font-semibold text-orange-600 hover:underline cursor-pointer"
                  >
                    Uang Pas
                  </button>
                )}
              </div>

              <div className="relative">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 font-mono text-sm font-semibold text-slate-400">
                  Rp
                </span>
                <Input
                  id={isMobileSheet ? "pos-paid-amount-mobile" : "pos-paid-amount"}
                  type="text"
                  inputMode="numeric"
                  placeholder="0"
                  value={paidNumeric > 0 ? paidNumeric.toLocaleString("id-ID") : ""}
                  onChange={(e) => {
                    const digits = e.target.value.replace(/[^\d]/g, "");
                    setPaidInput(digits);
                  }}
                  className="h-11 pl-9 font-mono text-base font-bold text-slate-900 bg-white"
                  disabled={cart.length === 0}
                />
              </div>

              {/* Quick Denominations */}
              {totalAmount > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setPaidInput(String(totalAmount))}
                    className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:border-orange-400 hover:text-orange-700 cursor-pointer"
                  >
                    Pas ({formatRupiah(totalAmount)})
                  </button>
                  {quickAmounts.map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setPaidInput(String(val))}
                      className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:border-orange-400 hover:text-orange-700 cursor-pointer"
                    >
                      {formatRupiah(val)}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Kembalian / Kurang Bayar */}
            {totalAmount > 0 && (
              <div
                className={`flex items-center justify-between rounded-lg border px-3.5 py-2.5 ${
                  paidNumeric === 0
                    ? "border-slate-200 bg-white text-slate-500"
                    : changeAmount >= 0
                      ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                      : "border-red-200 bg-red-50 text-red-700"
                }`}
              >
                <span className="text-xs font-semibold">
                  {changeAmount >= 0 ? "Kembalian" : "Pembayaran Kurang"}
                </span>
                <span className="font-mono text-base font-bold">
                  {paidNumeric === 0
                    ? "Rp0"
                    : changeAmount >= 0
                      ? formatRupiah(changeAmount)
                      : formatRupiah(Math.abs(changeAmount))}
                </span>
              </div>
            )}
          </>
        ) : (
          totalAmount > 0 && (
            <div className="flex items-center justify-between rounded-lg border border-orange-200/80 bg-orange-50/70 px-3.5 py-2.5 text-xs text-slate-700">
              <span>
                Nominal {paymentMethod === "QRIS" ? "QRIS" : "Transfer"} otomatis pas
              </span>
              <span className="font-mono text-sm font-bold text-orange-700">
                {formatRupiah(totalAmount)}
              </span>
            </div>
          )
        )}

        {/* Catatan Opsional */}
        <Input
          placeholder="Catatan transaksi opsional (mis. plat motor / servis)"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          className="h-9 text-xs bg-white"
          disabled={cart.length === 0}
        />

        {/* Tombol Bayar */}
        <Button
          type="button"
          size="lg"
          className="w-full h-12 text-base font-bold gap-2"
          disabled={!isPaymentSufficient || isSubmitting}
          onClick={handleCheckout}
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin" />
              Menyimpan Transaksi...
            </>
          ) : (
            <>
              <CheckCircle2 className="h-5 w-5" />
              Bayar &amp; Cetak Struk
            </>
          )}
        </Button>
      </div>
    </div>
  );

  return (
    <div className="grid gap-4 lg:grid-cols-12 items-start">
      {/* PANEL KIRI: Pencarian & Katalog Produk */}
      <div className="no-print lg:col-span-7 xl:col-span-8 space-y-3.5 pb-24 lg:pb-0">
        {/* Search & Category Filter */}
        <div className="rounded-xl border border-slate-200/90 bg-white p-3.5 shadow-2xs space-y-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              ref={searchInputRef}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={handleSearchKeyDown}
              placeholder="Cari nama produk, SKU, barcode, atau ukuran... (Tekan Enter untuk cepat)"
              className="h-11 pl-10 pr-10 text-sm"
              autoFocus
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                aria-label="Hapus pencarian"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Filter Kategori Berbentuk Card dengan Icon & Animasi */}
          <CategoryFilterCards
            categories={categoryOptions}
            selectedValue={selectedCategory}
            totalCount={products.length}
            onSelect={setSelectedCategory}
          />
        </div>

        {/* Grid Produk */}
        {filteredProducts.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white py-16 text-center px-4">
            <Package className="mx-auto h-10 w-10 text-slate-300" />
            <p className="mt-2 text-sm font-medium text-slate-700">
              Produk tidak ditemukan
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Coba kata kunci lain atau pilih kategori &quot;Semua&quot;.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2.5 sm:gap-3 sm:grid-cols-3 xl:grid-cols-4">
            {filteredProducts.map((product) => {
              const qtyInCart = cartMap.get(product.id) ?? 0;
              const isOut = product.stock <= 0;
              const isLow = product.stock > 0 && product.stock <= product.minStock;
              const isMaxReached = qtyInCart >= product.stock && product.stock > 0;

              return (
                <button
                  key={product.id}
                  type="button"
                  disabled={isOut}
                  onClick={() => addToCart(product)}
                  title={`${product.name}${product.variant ? ` (${product.variant})` : ""} — ${product.sku}`}
                  className={`group relative flex aspect-square flex-col justify-between rounded-xl border p-2.5 sm:p-3 text-left transition-all duration-200 ${
                    isOut
                      ? "cursor-not-allowed border-slate-200 bg-slate-50 opacity-60"
                      : qtyInCart > 0
                        ? "cursor-pointer border-orange-500 bg-orange-50/35 shadow-xs ring-1 ring-orange-500/20"
                        : "cursor-pointer border-slate-200/90 bg-white hover:-translate-y-0.5 hover:border-orange-300 hover:shadow-md"
                  }`}
                >
                  {qtyInCart > 0 && (
                    <span className="absolute -right-1.5 -top-1.5 z-10 flex h-6 min-w-6 items-center justify-center rounded-full bg-orange-600 px-1.5 text-xs font-bold text-white shadow-sm">
                      {qtyInCart}
                    </span>
                  )}

                  {/* Tengah: Gambar Produk */}
                  <div className="relative flex min-h-0 flex-1 w-full items-center justify-center overflow-hidden rounded-lg border border-slate-100 bg-slate-50/80 p-2">
                    {product.imageUrl ? (
                      <img
                        src={product.imageUrl}
                        alt={product.name}
                        className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-105"
                      />
                    ) : (
                      <Package className="h-9 w-9 sm:h-11 sm:w-11 text-slate-300 transition-colors group-hover:text-orange-500" />
                    )}
                    <span className="pointer-events-none absolute left-1.5 top-1.5 max-w-[85%] truncate rounded-md bg-white/90 px-1.5 py-0.5 text-[9px] font-medium text-slate-500 shadow-2xs backdrop-blur-[2px]">
                      {product.categoryName}
                    </span>
                  </div>

                  {/* Bawah: Nama, Harga & Stok */}
                  <div className="mt-2 shrink-0 space-y-1">
                    <h3 className="truncate text-xs sm:text-[13px] font-semibold text-slate-900 leading-tight">
                      {product.name}
                      {product.variant ? (
                        <span className="ml-1 font-medium text-orange-700">
                          {product.variant}
                        </span>
                      ) : null}
                    </h3>

                    <div className="flex items-center justify-between gap-1.5">
                      <p className="truncate font-mono text-xs sm:text-sm font-bold tracking-tight text-slate-900">
                        {formatRupiah(product.sellPrice)}
                      </p>

                      {isOut ? (
                        <Badge variant="destructive" className="shrink-0 px-1.5 py-0 text-[10px]">
                          Habis
                        </Badge>
                      ) : isMaxReached ? (
                        <Badge variant="warning" className="shrink-0 px-1.5 py-0 text-[10px]">
                          Maks
                        </Badge>
                      ) : isLow ? (
                        <Badge variant="warning" className="shrink-0 px-1.5 py-0 text-[10px]">
                          Sisa {product.stock}
                        </Badge>
                      ) : (
                        <Badge variant="secondary" className="shrink-0 px-1.5 py-0 text-[10px]">
                          Stok {product.stock}
                        </Badge>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* PANEL KANAN (Desktop saja): Keranjang & Pembayaran */}
      <div className="no-print hidden lg:block lg:col-span-5 xl:col-span-4 lg:sticky lg:top-[76px]">
        {renderCartCard(false)}
      </div>

      {/* FLOATING BOTTOM BAR & EXPANDABLE MINI CART (Mobile saja) */}
      {cart.length > 0 && !mobileCheckoutOpen && (
        <div className="no-print lg:hidden fixed inset-x-0 bottom-0 z-40 p-3 pointer-events-none">
          <div className="pointer-events-auto mx-auto max-w-xl overflow-hidden rounded-2xl border border-slate-800/80 bg-slate-900/95 text-white shadow-2xl backdrop-blur-md">
            {/* Tombol Panah Handle Minimalis di Tengah Atas Card Pop-Up */}
            <button
              type="button"
              onClick={() => setMobileCartExpanded((prev) => !prev)}
              aria-expanded={mobileCartExpanded}
              aria-label={
                mobileCartExpanded
                  ? "Perkecil daftar keranjang"
                  : "Perbesar untuk ubah isi keranjang"
              }
              className="flex w-full items-center justify-center border-b border-slate-800/70 bg-slate-900/80 py-1.5 text-slate-300 transition-colors hover:bg-slate-800/90 hover:text-white cursor-pointer"
            >
              <span className="inline-flex h-5 w-10 items-center justify-center rounded-full bg-slate-800/90 text-slate-300">
                <ChevronUp
                  className={`h-3.5 w-3.5 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    mobileCartExpanded ? "rotate-180" : "rotate-0"
                  }`}
                />
              </span>
            </button>

            {/* Panel List Keranjang dengan Animasi Expand/Collapse Smooth */}
            <div
              aria-hidden={!mobileCartExpanded}
              className={`grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                mobileCartExpanded
                  ? "grid-rows-[1fr] opacity-100"
                  : "grid-rows-[0fr] opacity-0 pointer-events-none"
              }`}
            >
              <div className="overflow-hidden">
                <div className="border-b border-slate-800 bg-white text-slate-900">
                  <div className="flex items-center justify-between border-b border-slate-100 px-3.5 py-2">
                    <span className="text-xs font-bold text-slate-900">
                      Keranjang ({cart.length} produk · {totalItemsCount} barang)
                    </span>
                    <button
                      type="button"
                      onClick={resetCart}
                      className="text-[11px] font-semibold text-slate-400 hover:text-red-600 cursor-pointer"
                    >
                      Kosongkan
                    </button>
                  </div>

                  <div className="max-h-[42vh] divide-y divide-slate-100 overflow-y-auto px-3.5 py-1">
                    {cart.map((item) => {
                      const subtotal = item.product.sellPrice * item.quantity;
                      return (
                        <div
                          key={item.product.id}
                          className="flex items-stretch gap-3 py-2.5"
                        >
                          {/* Sisi Kiri: Gambar Produk */}
                          <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-slate-200/80 bg-slate-50 flex items-center justify-center self-center">
                            {item.product.imageUrl ? (
                              <img
                                src={item.product.imageUrl}
                                alt={item.product.name}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <Package className="h-5 w-5 text-slate-400" />
                            )}
                          </div>

                          {/* Sisi Kanan: Nama, Harga/unit & Edit Jumlah + Subtotal */}
                          <div className="min-w-0 flex-1 space-y-1.5">
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-xs font-semibold text-slate-900 leading-snug">
                                  {item.product.name}
                                  {item.product.variant ? ` (${item.product.variant})` : ""}
                                </p>
                                <p className="text-[11px] text-slate-500">
                                  {formatRupiah(item.product.sellPrice)} / {item.product.unit}
                                </p>
                              </div>

                              <button
                                type="button"
                                onClick={() => removeFromCart(item.product.id)}
                                className="shrink-0 rounded-md p-1 text-red-500 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                                aria-label="Hapus item"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>

                            <div className="flex items-center justify-between gap-2">
                              <div className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50/70">
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateCartQty(item.product.id, item.quantity - 1)
                                  }
                                  className="flex h-7 w-7 items-center justify-center text-slate-600 hover:bg-slate-100 rounded-l-lg cursor-pointer"
                                  aria-label="Kurangi jumlah"
                                >
                                  <Minus className="h-3 w-3" />
                                </button>
                                <span className="w-8 text-center font-mono text-xs font-bold text-slate-900">
                                  {item.quantity}
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateCartQty(item.product.id, item.quantity + 1)
                                  }
                                  className="flex h-7 w-7 items-center justify-center text-slate-600 hover:bg-slate-100 rounded-r-lg cursor-pointer"
                                  aria-label="Tambah jumlah"
                                >
                                  <Plus className="h-3 w-3" />
                                </button>
                              </div>

                              <p className="font-mono text-xs font-bold text-slate-900">
                                {formatRupiah(subtotal)}
                              </p>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            {/* Bar Ringkasan Bawah */}
            <div className="p-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-600 text-white">
                  <ShoppingCart className="h-5 w-5" />
                  <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-white px-1 text-[10px] font-bold text-slate-900 shadow-xs">
                    {totalItemsCount}
                  </span>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[11px] font-medium text-slate-300">
                    {cart.length} produk · {totalItemsCount} barang
                  </p>
                  <p className="font-mono text-base font-extrabold tracking-tight text-white">
                    {formatRupiah(totalAmount)}
                  </p>
                </div>
              </div>

              <Button
                type="button"
                onClick={() => {
                  setMobileCartExpanded(false);
                  setMobileCheckoutOpen(true);
                }}
                className="shrink-0 h-10 rounded-xl px-4 font-bold gap-1.5 shadow-sm"
              >
                Checkout
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* HALAMAN DETAIL CHECKOUT (Mobile saja) */}
      {mobileCheckoutOpen && (
        <div className="no-print lg:hidden fixed inset-0 z-50 bg-white flex flex-col">
          {renderCartCard(true)}
        </div>
      )}

      {/* Modal Struk setelah transaksi berhasil */}
      <ReceiptModal
        open={receiptOpen}
        onOpenChange={setReceiptOpen}
        transaction={completedReceipt}
        store={activeStoreSetting}
        userRole={userRole}
        onNewTransaction={() => {
          setReceiptOpen(false);
          setCompletedReceipt(null);
          searchInputRef.current?.focus();
        }}
      />
    </div>
  );
}
