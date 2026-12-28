"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import {
  AlertTriangle,
  ArrowDownCircle,
  ArrowLeftRight,
  ArrowUpCircle,
  History,
  Loader2,
  Package,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import { CategoryFilterCards } from "@/components/pos/category-filter-cards";
import {
  stockAdjustmentFormSchema,
  type StockAdjustmentFormInput,
} from "@/lib/validations";
import { formatDateTime, formatStockMovementTypeLabel } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/layout/page-header";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { DataPagination, PageSizeSelector } from "@/components/ui/data-pagination";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export interface StockProductRow {
  id: string;
  name: string;
  sku: string;
  variant: string | null;
  stock: number;
  minStock: number;
  unit: string;
  category: { name: string };
}

export interface StockMovementRow {
  id: string;
  type: "INITIAL" | "IN" | "OUT" | "ADJUSTMENT" | "SALE";
  quantityChange: number;
  stockBefore: number;
  stockAfter: number;
  notes: string | null;
  createdAt: string;
  product: {
    id: string;
    name: string;
    sku: string;
    variant: string | null;
    unit: string;
  };
  user: {
    id: string;
    name: string;
    role: string;
  };
  transaction: {
    id: string;
    transactionNumber: string;
  } | null;
}

export function StockClient({
  initialProducts,
  initialMovements,
}: {
  initialProducts: StockProductRow[];
  initialMovements: StockMovementRow[];
}) {
  const [products, setProducts] = useState<StockProductRow[]>(initialProducts);
  const [movements, setMovements] = useState<StockMovementRow[]>(initialMovements);
  const [productSearch, setProductSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [stockFilter, setStockFilter] = useState("ALL");
  const [prodPageSize, setProdPageSize] = useState<number>(10);
  const [prodPage, setProdPage] = useState<number>(1);
  const [movementSearch, setMovementSearch] = useState("");
  const [movementType, setMovementType] = useState("ALL");
  const [movPageSize, setMovPageSize] = useState<number>(10);
  const [movPage, setMovPage] = useState<number>(1);
  const [dialogOpen, setDialogOpen] = useState(false);

  const {
    register,
    handleSubmit,
    control,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<StockAdjustmentFormInput>({
    resolver: zodResolver(stockAdjustmentFormSchema),
    defaultValues: {
      productId: initialProducts[0]?.id ?? "",
      action: "IN",
      quantity: 1,
      notes: "",
    },
  });

  const selectedProductId = watch("productId");
  const selectedAction = watch("action");
  const inputQty = Number(watch("quantity") || 0);

  const selectedProduct = useMemo(
    () => products.find((p) => p.id === selectedProductId) ?? null,
    [products, selectedProductId]
  );

  const previewStockAfter = useMemo(() => {
    if (!selectedProduct) return null;
    if (selectedAction === "IN") return selectedProduct.stock + inputQty;
    if (selectedAction === "OUT") return selectedProduct.stock - inputQty;
    return inputQty;
  }, [selectedProduct, selectedAction, inputQty]);

  const lowStockCount = useMemo(
    () => products.filter((p) => p.stock > 0 && p.stock <= p.minStock).length,
    [products]
  );
  const outOfStockCount = useMemo(
    () => products.filter((p) => p.stock === 0).length,
    [products]
  );

  const categoryOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of products) {
      const catName = p.category.name;
      counts.set(catName, (counts.get(catName) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([name, count]) => ({ id: name, name, count }))
      .sort((a, b) => a.name.localeCompare(b.name, "id"));
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryFilter !== "ALL" && p.category.name !== categoryFilter) return false;
      if (stockFilter === "LOW" && !(p.stock > 0 && p.stock <= p.minStock)) return false;
      if (stockFilter === "OUT" && p.stock !== 0) return false;
      if (stockFilter === "CRITICAL" && p.stock > p.minStock) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        (p.variant && p.variant.toLowerCase().includes(q)) ||
        p.category.name.toLowerCase().includes(q)
      );
    });
  }, [products, productSearch, categoryFilter, stockFilter]);

  const filteredMovements = useMemo(() => {
    const q = movementSearch.trim().toLowerCase();
    return movements.filter((m) => {
      if (movementType !== "ALL" && m.type !== movementType) return false;
      if (!q) return true;
      return (
        m.product.name.toLowerCase().includes(q) ||
        m.product.sku.toLowerCase().includes(q) ||
        (m.notes && m.notes.toLowerCase().includes(q)) ||
        (m.transaction && m.transaction.transactionNumber.toLowerCase().includes(q))
      );
    });
  }, [movements, movementSearch, movementType]);

  const safeProdPage = Math.min(
    prodPage,
    Math.max(1, Math.ceil(filteredProducts.length / prodPageSize))
  );
  const paginatedProducts = useMemo(() => {
    const start = (safeProdPage - 1) * prodPageSize;
    return filteredProducts.slice(start, start + prodPageSize);
  }, [filteredProducts, safeProdPage, prodPageSize]);

  const safeMovPage = Math.min(
    movPage,
    Math.max(1, Math.ceil(filteredMovements.length / movPageSize))
  );
  const paginatedMovements = useMemo(() => {
    const start = (safeMovPage - 1) * movPageSize;
    return filteredMovements.slice(start, start + movPageSize);
  }, [filteredMovements, safeMovPage, movPageSize]);

  const refreshAll = async () => {
    const [prodRes, movRes] = await Promise.all([
      fetch("/api/products"),
      fetch("/api/stock"),
    ]);
    if (prodRes.ok) {
      const pj = await prodRes.json();
      setProducts(pj.data);
    }
    if (movRes.ok) {
      const mj = await movRes.json();
      setMovements(mj.data);
    }
  };

  const openModal = (
    productId?: string,
    action: "IN" | "OUT" | "ADJUSTMENT" = "IN"
  ) => {
    const target = productId ?? products[0]?.id ?? "";
    const prod = products.find((p) => p.id === target);
    reset({
      productId: target,
      action,
      quantity: action === "ADJUSTMENT" ? prod?.stock ?? 0 : 1,
      notes: "",
    });
    setDialogOpen(true);
  };

  const onSubmit = async (values: StockAdjustmentFormInput) => {
    try {
      const res = await fetch("/api/stock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error ?? "Gagal mencatat perubahan stok.");
        return;
      }

      toast.success("Perubahan stok berhasil disimpan dan dicatat ke riwayat.");
      setDialogOpen(false);
      await refreshAll();
    } catch {
      toast.error("Terjadi kesalahan jaringan.");
    }
  };

  const getMovementBadgeVariant = (type: StockMovementRow["type"]) => {
    switch (type) {
      case "IN":
      case "INITIAL":
        return "success" as const;
      case "SALE":
        return "secondary" as const;
      case "OUT":
        return "destructive" as const;
      case "ADJUSTMENT":
        return "warning" as const;
    }
  };

  return (
    <div className="space-y-5 sm:space-y-6 min-w-0">
      {/* Header */}
      <PageHeader
        title="Manajemen Stok & Riwayat"
        description="Catat restock barang masuk, pengurangan stok, penyesuaian opname, dan telusuri seluruh histori perubahan stok."
        icon={<ArrowLeftRight className="h-5 w-5" />}
        actions={
          <Button onClick={() => openModal(undefined, "IN")} size="sm" className="gap-1.5 shadow-xs">
            <ArrowLeftRight className="h-4 w-4" />
            Catat Perubahan Stok
          </Button>
        }
      />

      {/* Summary Strip (Kompak kesamping di mobile) */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
        <Card className="min-w-0">
          <CardContent className="flex items-center justify-between gap-2 p-3 sm:p-4">
            <div className="min-w-0">
              <p className="truncate text-[11px] sm:text-xs font-medium text-slate-500">
                Stok Menipis
              </p>
              <p className="mt-0.5 sm:mt-1 text-lg sm:text-2xl font-bold text-amber-700">
                {lowStockCount}
              </p>
            </div>
            <div className="flex h-8 w-8 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
              <AlertTriangle className="h-4 w-4 sm:h-5 sm:w-5" />
            </div>
          </CardContent>
        </Card>
        <Card className="min-w-0">
          <CardContent className="flex items-center justify-between gap-2 p-3 sm:p-4">
            <div className="min-w-0">
              <p className="truncate text-[11px] sm:text-xs font-medium text-slate-500">
                Stok Habis
              </p>
              <p className="mt-0.5 sm:mt-1 text-lg sm:text-2xl font-bold text-red-600">
                {outOfStockCount}
              </p>
            </div>
            <div className="flex h-8 w-8 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-lg bg-red-50 text-red-600">
              <Package className="h-4 w-4 sm:h-5 sm:w-5" />
            </div>
          </CardContent>
        </Card>
        <Card className="min-w-0">
          <CardContent className="flex items-center justify-between gap-2 p-3 sm:p-4">
            <div className="min-w-0">
              <p className="truncate text-[11px] sm:text-xs font-medium text-slate-500">
                Mutasi
              </p>
              <p className="mt-0.5 sm:mt-1 text-lg sm:text-2xl font-bold text-slate-900">
                {movements.length}
              </p>
            </div>
            <div className="flex h-8 w-8 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
              <History className="h-4 w-4 sm:h-5 sm:w-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="inventory" className="min-w-0">
        <TabsList className="w-full sm:w-auto grid grid-cols-2 sm:inline-flex">
          <TabsTrigger value="inventory" className="gap-1.5 text-xs sm:text-sm">
            <Package className="h-4 w-4 shrink-0" />
            <span className="truncate">Stok Saat Ini</span>
          </TabsTrigger>
          <TabsTrigger value="history" className="gap-1.5 text-xs sm:text-sm">
            <History className="h-4 w-4 shrink-0" />
            <span className="truncate">Riwayat Stok</span>
          </TabsTrigger>
        </TabsList>

        {/* Tab 1: Current Stock */}
        <TabsContent value="inventory">
          <Card className="min-w-0 overflow-hidden">
            <CardHeader className="p-4 sm:p-5 pb-4 space-y-3.5">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center flex-1">
                  <div className="relative flex-1 sm:max-w-xs">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <Input
                      placeholder="Cari nama produk atau SKU..."
                      value={productSearch}
                      onChange={(e) => {
                        setProductSearch(e.target.value);
                        setProdPage(1);
                      }}
                      className="pl-9"
                    />
                  </div>
                  <Select
                    value={stockFilter}
                    onValueChange={(v) => {
                      setStockFilter(v);
                      setProdPage(1);
                    }}
                  >
                    <SelectTrigger className="w-full sm:w-[190px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ALL">Semua Produk</SelectItem>
                      <SelectItem value="CRITICAL">Perlu Restock (Habis &amp; Menipis)</SelectItem>
                      <SelectItem value="LOW">Stok Menipis</SelectItem>
                      <SelectItem value="OUT">Stok Habis</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex flex-wrap items-center justify-between lg:justify-end gap-3">
                  <PageSizeSelector
                    pageSize={prodPageSize}
                    onPageSizeChange={(size) => {
                      setProdPageSize(size);
                      setProdPage(1);
                    }}
                  />
                  <p className="text-xs text-slate-500">
                    Total{" "}
                    <span className="font-semibold text-slate-800">
                      {filteredProducts.length}
                    </span>{" "}
                    produk
                  </p>
                </div>
              </div>

              {/* Filter Kategori Berbentuk Card dengan Icon & Animasi */}
              {categoryOptions.length > 0 && (
                <div className="border-t border-slate-100 pt-3">
                  <CategoryFilterCards
                    categories={categoryOptions}
                    selectedValue={categoryFilter}
                    totalCount={products.length}
                    onSelect={(val) => {
                      setCategoryFilter(val);
                      setProdPage(1);
                    }}
                  />
                </div>
              )}
            </CardHeader>
            <CardContent className="p-0">
              {filteredProducts.length === 0 ? (
                <div className="py-12 text-center text-sm text-slate-500">
                  Tidak ada produk yang cocok dengan filter.
                </div>
              ) : (
                <>
                  {/* Tampilan Mobile: List Card Stok */}
                  <div className="divide-y divide-slate-100 sm:hidden">
                    {paginatedProducts.map((p) => {
                      const isOut = p.stock === 0;
                      const isLow = p.stock > 0 && p.stock <= p.minStock;
                      return (
                        <div key={p.id} className="px-4 py-3.5 space-y-2.5">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0 flex-1">
                              <p className="text-sm font-semibold text-slate-900 leading-snug">
                                {p.name}
                                {p.variant ? (
                                  <span className="ml-1 font-normal text-slate-500">
                                    ({p.variant})
                                  </span>
                                ) : null}
                              </p>
                              <p className="mt-0.5 truncate text-[11px] text-slate-500">
                                <span className="font-mono font-medium text-slate-700">
                                  {p.sku}
                                </span>{" "}
                                · {p.category.name}
                              </p>
                            </div>
                            {isOut ? (
                              <Badge variant="destructive" className="shrink-0 text-[10px] px-1.5 py-0">
                                Habis
                              </Badge>
                            ) : isLow ? (
                              <Badge variant="warning" className="shrink-0 text-[10px] px-1.5 py-0">
                                Menipis
                              </Badge>
                            ) : (
                              <Badge variant="success" className="shrink-0 text-[10px] px-1.5 py-0">
                                Aman
                              </Badge>
                            )}
                          </div>

                          <div className="flex items-center justify-between gap-2 rounded-lg bg-slate-50/90 px-3 py-2">
                            <div className="text-xs">
                              <span className="text-slate-400">Stok: </span>
                              <span className="font-mono font-bold text-slate-900">
                                {p.stock} {p.unit}
                              </span>
                              <span className="ml-1.5 text-[11px] text-slate-400">
                                (Min. {p.minStock})
                              </span>
                            </div>

                            <div className="flex shrink-0 items-center gap-1">
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-7 px-2 gap-1 text-[11px] bg-white"
                                onClick={() => openModal(p.id, "IN")}
                              >
                                <ArrowUpCircle className="h-3.5 w-3.5 text-emerald-600" />
                                Restock
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-7 px-2 text-[11px]"
                                onClick={() => openModal(p.id, "ADJUSTMENT")}
                                title="Sesuaikan stok"
                              >
                                <SlidersHorizontal className="h-3.5 w-3.5 text-slate-500" />
                              </Button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Tampilan Tablet & Desktop: Tabel */}
                  <div className="hidden sm:block">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Produk</TableHead>
                          <TableHead>Kategori</TableHead>
                          <TableHead className="text-right">Stok Tersedia</TableHead>
                          <TableHead className="text-right">Min. Stok</TableHead>
                          <TableHead className="text-center">Status</TableHead>
                          <TableHead className="text-right">Aksi Cepat</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {paginatedProducts.map((p) => {
                          const isOut = p.stock === 0;
                          const isLow = p.stock > 0 && p.stock <= p.minStock;
                          return (
                            <TableRow key={p.id}>
                              <TableCell>
                                <p className="font-semibold text-slate-900">
                                  {p.name}
                                  {p.variant ? (
                                    <span className="ml-1 font-normal text-slate-600">
                                      ({p.variant})
                                    </span>
                                  ) : null}
                                </p>
                                <p className="font-mono text-xs text-slate-500">{p.sku}</p>
                              </TableCell>
                              <TableCell className="text-sm text-slate-600">
                                {p.category.name}
                              </TableCell>
                              <TableCell className="text-right font-mono font-semibold text-slate-900">
                                {p.stock} {p.unit}
                              </TableCell>
                              <TableCell className="text-right font-mono text-xs text-slate-500">
                                {p.minStock} {p.unit}
                              </TableCell>
                              <TableCell className="text-center">
                                {isOut ? (
                                  <Badge variant="destructive">Habis</Badge>
                                ) : isLow ? (
                                  <Badge variant="warning">Menipis</Badge>
                                ) : (
                                  <Badge variant="success">Aman</Badge>
                                )}
                              </TableCell>
                              <TableCell className="text-right">
                                <div className="inline-flex items-center gap-1.5">
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    className="h-8 gap-1 text-xs"
                                    onClick={() => openModal(p.id, "IN")}
                                  >
                                    <ArrowUpCircle className="h-3.5 w-3.5 text-emerald-600" />
                                    Restock
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    className="h-8 gap-1 text-xs"
                                    onClick={() => openModal(p.id, "ADJUSTMENT")}
                                  >
                                    <SlidersHorizontal className="h-3.5 w-3.5 text-slate-500" />
                                    Sesuaikan
                                  </Button>
                                </div>
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </div>

                  <DataPagination
                    currentPage={safeProdPage}
                    pageSize={prodPageSize}
                    totalItems={filteredProducts.length}
                    itemLabel="produk"
                    onPageChange={setProdPage}
                  />
                </>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 2: Stock Movement History */}
        <TabsContent value="history">
          <Card className="min-w-0 overflow-hidden">
            <CardHeader className="p-4 sm:p-5 pb-4">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center flex-1">
                  <div className="relative flex-1 sm:max-w-xs">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <Input
                      placeholder="Cari produk, SKU, catatan, no. struk..."
                      value={movementSearch}
                      onChange={(e) => {
                        setMovementSearch(e.target.value);
                        setMovPage(1);
                      }}
                      className="pl-9"
                    />
                  </div>
                  <Select
                    value={movementType}
                    onValueChange={(v) => {
                      setMovementType(v);
                      setMovPage(1);
                    }}
                  >
                    <SelectTrigger className="w-full sm:w-[180px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ALL">Semua Jenis</SelectItem>
                      <SelectItem value="IN">Stok Masuk</SelectItem>
                      <SelectItem value="SALE">Penjualan</SelectItem>
                      <SelectItem value="OUT">Stok Keluar</SelectItem>
                      <SelectItem value="ADJUSTMENT">Penyesuaian</SelectItem>
                      <SelectItem value="INITIAL">Stok Awal</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex flex-wrap items-center justify-between lg:justify-end gap-3">
                  <PageSizeSelector
                    pageSize={movPageSize}
                    onPageSizeChange={(size) => {
                      setMovPageSize(size);
                      setMovPage(1);
                    }}
                  />
                  <p className="text-xs text-slate-500">
                    Total{" "}
                    <span className="font-semibold text-slate-800">
                      {filteredMovements.length}
                    </span>{" "}
                    mutasi
                  </p>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {filteredMovements.length === 0 ? (
                <div className="py-12 text-center text-sm text-slate-500">
                  Belum ada catatan mutasi stok yang cocok dengan filter.
                </div>
              ) : (
                <>
                  {/* Tampilan Mobile: List Card Riwayat Mutasi */}
                  <div className="divide-y divide-slate-100 sm:hidden">
                    {paginatedMovements.map((m) => (
                      <div key={m.id} className="px-4 py-3.5 space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-semibold text-slate-900 leading-snug">
                              {m.product.name}
                              {m.product.variant ? ` (${m.product.variant})` : ""}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              <span className="font-mono">{m.product.sku}</span> ·{" "}
                              {formatDateTime(m.createdAt)}
                            </p>
                          </div>
                          <Badge
                            variant={getMovementBadgeVariant(m.type)}
                            className="shrink-0 text-[10px] px-1.5 py-0"
                          >
                            {formatStockMovementTypeLabel(m.type)}
                          </Badge>
                        </div>

                        <div className="flex items-center justify-between gap-2 rounded-lg bg-slate-50/90 px-3 py-2 text-xs">
                          <span
                            className={`font-mono font-bold ${
                              m.quantityChange > 0
                                ? "text-emerald-700"
                                : m.quantityChange < 0
                                  ? "text-red-600"
                                  : "text-slate-600"
                            }`}
                          >
                            {m.quantityChange > 0
                              ? `+${m.quantityChange}`
                              : m.quantityChange}{" "}
                            {m.product.unit}
                          </span>
                          <span className="font-mono text-slate-500">
                            {m.stockBefore} →{" "}
                            <strong className="text-slate-900">{m.stockAfter}</strong>
                          </span>
                          <span className="truncate text-[11px] text-slate-500 max-w-[110px]">
                            {m.user.name}
                          </span>
                        </div>

                        {(m.notes || m.transaction) && (
                          <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                            {m.notes && <span>{m.notes}</span>}
                            {m.transaction && (
                              <Link
                                href={`/transactions/${m.transaction.id}`}
                                className="font-mono font-semibold text-orange-600 hover:underline"
                              >
                                {m.transaction.transactionNumber}
                              </Link>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  {/* Tampilan Tablet & Desktop: Tabel */}
                  <div className="hidden sm:block">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Waktu</TableHead>
                          <TableHead>Produk</TableHead>
                          <TableHead>Jenis</TableHead>
                          <TableHead className="text-right">Perubahan</TableHead>
                          <TableHead className="text-right">Sebelum → Sesudah</TableHead>
                          <TableHead>Catatan / Referensi</TableHead>
                          <TableHead>Petugas</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {paginatedMovements.map((m) => (
                          <TableRow key={m.id}>
                            <TableCell className="whitespace-nowrap text-xs text-slate-500">
                              {formatDateTime(m.createdAt)}
                            </TableCell>
                            <TableCell>
                              <p className="font-medium text-slate-900">
                                {m.product.name}
                                {m.product.variant ? ` (${m.product.variant})` : ""}
                              </p>
                              <p className="font-mono text-[11px] text-slate-500">
                                {m.product.sku}
                              </p>
                            </TableCell>
                            <TableCell>
                              <Badge variant={getMovementBadgeVariant(m.type)}>
                                {formatStockMovementTypeLabel(m.type)}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-right font-mono text-xs font-bold">
                              <span
                                className={
                                  m.quantityChange > 0
                                    ? "text-emerald-700"
                                    : m.quantityChange < 0
                                      ? "text-red-600"
                                      : "text-slate-600"
                                }
                              >
                                {m.quantityChange > 0
                                  ? `+${m.quantityChange}`
                                  : m.quantityChange}{" "}
                                {m.product.unit}
                              </span>
                            </TableCell>
                            <TableCell className="text-right font-mono text-xs text-slate-600 whitespace-nowrap">
                              {m.stockBefore} →{" "}
                              <span className="font-semibold text-slate-900">
                                {m.stockAfter}
                              </span>
                            </TableCell>
                            <TableCell className="text-xs text-slate-600 max-w-xs">
                              <p>{m.notes || "-"}</p>
                              {m.transaction && (
                                <Link
                                  href={`/transactions/${m.transaction.id}`}
                                  className="font-mono text-[11px] font-semibold text-orange-600 hover:underline"
                                >
                                  {m.transaction.transactionNumber}
                                </Link>
                              )}
                            </TableCell>
                            <TableCell className="text-xs text-slate-600 whitespace-nowrap">
                              {m.user.name}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>

                  <DataPagination
                    currentPage={safeMovPage}
                    pageSize={movPageSize}
                    totalItems={filteredMovements.length}
                    itemLabel="catatan mutasi"
                    onPageChange={setMovPage}
                  />
                </>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Stock Adjustment Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Catat Perubahan Stok</DialogTitle>
            <DialogDescription>
              Setiap penambahan, pengurangan, atau penyesuaian opname otomatis tercatat pada riwayat stok.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Pilih Produk *</Label>
              <Controller
                control={control}
                name="productId"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger>
                      <SelectValue placeholder="Pilih produk" />
                    </SelectTrigger>
                    <SelectContent>
                      {products.map((p) => (
                        <SelectItem key={p.id} value={p.id}>
                          {p.name}
                          {p.variant ? ` (${p.variant})` : ""} — Stok: {p.stock} {p.unit}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              {errors.productId && (
                <p className="text-xs text-red-600">{errors.productId.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label>Jenis Perubahan *</Label>
              <Controller
                control={control}
                name="action"
                render={({ field }) => (
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => field.onChange("IN")}
                      className={`flex flex-col items-center gap-1 rounded-lg border p-2.5 text-xs font-medium transition-colors cursor-pointer ${
                        field.value === "IN"
                          ? "border-emerald-500 bg-emerald-50 text-emerald-800"
                          : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      <ArrowUpCircle className="h-4 w-4" />
                      Tambah Stok
                    </button>
                    <button
                      type="button"
                      onClick={() => field.onChange("OUT")}
                      className={`flex flex-col items-center gap-1 rounded-lg border p-2.5 text-xs font-medium transition-colors cursor-pointer ${
                        field.value === "OUT"
                          ? "border-red-500 bg-red-50 text-red-800"
                          : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      <ArrowDownCircle className="h-4 w-4" />
                      Kurangi Stok
                    </button>
                    <button
                      type="button"
                      onClick={() => field.onChange("ADJUSTMENT")}
                      className={`flex flex-col items-center gap-1 rounded-lg border p-2.5 text-xs font-medium transition-colors cursor-pointer ${
                        field.value === "ADJUSTMENT"
                          ? "border-amber-500 bg-amber-50 text-amber-800"
                          : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      <SlidersHorizontal className="h-4 w-4" />
                      Opname (Set)
                    </button>
                  </div>
                )}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="stock-qty">
                {selectedAction === "IN"
                  ? "Jumlah Barang Masuk *"
                  : selectedAction === "OUT"
                    ? "Jumlah Barang Keluar *"
                    : "Stok Fisik Aktual (Setelah Opname) *"}
              </Label>
              <Input
                id="stock-qty"
                type="number"
                min={selectedAction === "ADJUSTMENT" ? 0 : 1}
                step="1"
                {...register("quantity", { valueAsNumber: true })}
              />
              {errors.quantity && (
                <p className="text-xs text-red-600">{errors.quantity.message}</p>
              )}
            </div>

            {selectedProduct && previewStockAfter !== null && (
              <div
                className={`rounded-lg border px-3.5 py-2.5 text-xs flex items-center justify-between ${
                  previewStockAfter < 0
                    ? "border-red-200 bg-red-50 text-red-700"
                    : "border-slate-200 bg-slate-50 text-slate-700"
                }`}
              >
                <span>Estimasi perubahan stok:</span>
                <span className="font-mono font-semibold">
                  {selectedProduct.stock} {selectedProduct.unit} → {previewStockAfter}{" "}
                  {selectedProduct.unit}
                </span>
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="stock-notes">Alasan / Catatan *</Label>
              <Textarea
                id="stock-notes"
                rows={2}
                placeholder={
                  selectedAction === "IN"
                    ? "Contoh: Restock dari distributor PT Sumber Motor"
                    : selectedAction === "OUT"
                      ? "Contoh: Kemasan bocor / barang rusak di rak"
                      : "Contoh: Koreksi hasil stok opname bulanan"
                }
                {...register("notes")}
              />
              {errors.notes && (
                <p className="text-xs text-red-600">{errors.notes.message}</p>
              )}
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
                disabled={isSubmitting}
              >
                Batal
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting || (previewStockAfter !== null && previewStockAfter < 0)}
              >
                {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
                Simpan Perubahan
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
