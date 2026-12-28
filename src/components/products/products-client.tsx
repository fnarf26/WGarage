"use client";

import React, { useMemo, useRef, useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import {
  ImagePlus,
  Loader2,
  Package,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { productFormSchema, type ProductFormInput } from "@/lib/validations";
import { CategoryFilterCards } from "@/components/pos/category-filter-cards";
import { formatRupiah } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/layout/page-header";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { DataPagination, PageSizeSelector } from "@/components/ui/data-pagination";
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
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export interface ProductRow {
  id: string;
  name: string;
  sku: string;
  barcode: string | null;
  categoryId: string;
  category: { id: string; name: string };
  brand: string | null;
  variant: string | null;
  costPrice: number;
  sellPrice: number;
  stock: number;
  unit: string;
  minStock: number;
  imageUrl: string | null;
  description: string | null;
  isActive: boolean;
  salesCount: number;
}

interface CategoryOption {
  id: string;
  name: string;
}

export function ProductsClient({
  initialProducts,
  categories,
}: {
  initialProducts: ProductRow[];
  categories: CategoryOption[];
}) {
  const [products, setProducts] = useState<ProductRow[]>(initialProducts);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [stockFilter, setStockFilter] = useState("ALL");
  const [pageSize, setPageSize] = useState<number>(10);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<ProductRow | null>(null);
  const [deleting, setDeleting] = useState<ProductRow | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const {
    register,
    handleSubmit,
    control,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<ProductFormInput>({
    resolver: zodResolver(productFormSchema),
    defaultValues: {
      name: "",
      sku: "",
      barcode: "",
      categoryId: categories[0]?.id ?? "",
      brand: "",
      variant: "",
      costPrice: 0,
      sellPrice: 0,
      stock: 0,
      unit: "pcs",
      minStock: 5,
      imageUrl: "",
      description: "",
      isActive: true,
    },
  });

  const watchedImage = watch("imageUrl");
  const watchedCost = Number(watch("costPrice") || 0);
  const watchedSell = Number(watch("sellPrice") || 0);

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

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryFilter !== "ALL" && p.categoryId !== categoryFilter) return false;
      if (stockFilter === "LOW" && !(p.stock > 0 && p.stock <= p.minStock)) return false;
      if (stockFilter === "OUT" && p.stock !== 0) return false;
      if (stockFilter === "INACTIVE" && p.isActive) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        (p.barcode && p.barcode.toLowerCase().includes(q)) ||
        (p.brand && p.brand.toLowerCase().includes(q)) ||
        (p.variant && p.variant.toLowerCase().includes(q))
      );
    });
  }, [products, search, categoryFilter, stockFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedProducts = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, safePage, pageSize]);

  const refreshProducts = async () => {
    const res = await fetch("/api/products?includeInactive=true");
    if (res.ok) {
      const json = await res.json();
      setProducts(json.data);
    }
  };

  const openCreate = () => {
    setEditing(null);
    reset({
      name: "",
      sku: "",
      barcode: "",
      categoryId: categories[0]?.id ?? "",
      brand: "",
      variant: "",
      costPrice: 0,
      sellPrice: 0,
      stock: 0,
      unit: "pcs",
      minStock: 5,
      imageUrl: "",
      description: "",
      isActive: true,
    });
    setDialogOpen(true);
  };

  const openEdit = (p: ProductRow) => {
    setEditing(p);
    reset({
      name: p.name,
      sku: p.sku,
      barcode: p.barcode ?? "",
      categoryId: p.categoryId,
      brand: p.brand ?? "",
      variant: p.variant ?? "",
      costPrice: p.costPrice,
      sellPrice: p.sellPrice,
      stock: p.stock,
      unit: p.unit,
      minStock: p.minStock,
      imageUrl: p.imageUrl ?? "",
      description: p.description ?? "",
      isActive: p.isActive,
    });
    setDialogOpen(true);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingImage(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error ?? "Gagal mengunggah foto.");
        return;
      }
      setValue("imageUrl", json.url);
      toast.success("Foto produk berhasil diunggah.");
    } catch {
      toast.error("Gagal mengunggah foto.");
    } finally {
      setUploadingImage(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const onSubmit = async (values: ProductFormInput) => {
    try {
      const url = editing ? `/api/products/${editing.id}` : "/api/products";
      const method = editing ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const json = await res.json();

      if (!res.ok) {
        toast.error(json.error ?? "Gagal menyimpan produk.");
        return;
      }

      toast.success(
        editing ? "Data produk berhasil diperbarui." : "Produk baru berhasil ditambahkan."
      );
      setDialogOpen(false);
      await refreshProducts();
    } catch {
      toast.error("Terjadi kesalahan jaringan.");
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/products/${deleting.id}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error ?? "Gagal menghapus produk.");
        return;
      }

      toast.success(`Produk "${deleting.name}" berhasil dihapus.`);
      setDeleting(null);
      await refreshProducts();
    } catch {
      toast.error("Terjadi kesalahan jaringan.");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-5 sm:space-y-6 min-w-0">
      {/* Header */}
      <PageHeader
        title="Manajemen Produk"
        description="Catat setiap varian/ukuran onderdil secara terpisah dengan SKU, harga, dan stok mandiri."
        icon={<Package className="h-5 w-5" />}
        actions={
          <Button onClick={openCreate} size="sm" className="gap-1.5 shadow-xs">
            <Plus className="h-4 w-4" />
            Tambah Produk
          </Button>
        }
      />

      {/* Filters & Table */}
      <Card className="min-w-0 overflow-hidden">
        <CardHeader className="p-4 sm:p-5 pb-4 space-y-3.5">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center flex-1 min-w-0">
              <div className="relative flex-1 sm:max-w-xs">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <Input
                  placeholder="Cari nama, SKU, barcode, merek..."
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="pl-9"
                />
              </div>

              <Select
                value={stockFilter}
                onValueChange={(v) => {
                  setStockFilter(v);
                  setCurrentPage(1);
                }}
              >
                <SelectTrigger className="w-full sm:w-[165px]">
                  <SelectValue placeholder="Status Stok" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">Semua Status</SelectItem>
                  <SelectItem value="LOW">Stok Menipis</SelectItem>
                  <SelectItem value="OUT">Stok Habis</SelectItem>
                  <SelectItem value="INACTIVE">Nonaktif</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-wrap items-center justify-between lg:justify-end gap-3">
              <PageSizeSelector
                pageSize={pageSize}
                onPageSizeChange={(size) => {
                  setPageSize(size);
                  setCurrentPage(1);
                }}
              />
              <p className="text-xs text-slate-500 shrink-0">
                Total <span className="font-semibold text-slate-800">{filtered.length}</span>{" "}
                produk
              </p>
            </div>
          </div>

          {/* Filter Kategori Berbentuk Card dengan Icon & Animasi */}
          <div className="border-t border-slate-100 pt-3">
            <CategoryFilterCards
              categories={categoryOptions}
              selectedValue={categoryFilter}
              totalCount={products.length}
              onSelect={(val) => {
                setCategoryFilter(val);
                setCurrentPage(1);
              }}
            />
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center px-4">
              <Package className="h-9 w-9 text-slate-300 mb-2" />
              <p className="text-sm font-medium text-slate-700">
                Produk tidak ditemukan
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Ubah kata kunci pencarian/filter atau tambahkan produk baru.
              </p>
            </div>
          ) : (
            <>
              {/* Tampilan Mobile: List Card Produk Responsif */}
              <div className="divide-y divide-slate-100 sm:hidden">
                {paginatedProducts.map((p) => {
                  const isOut = p.stock === 0;
                  const isLow = p.stock > 0 && p.stock <= p.minStock;
                  return (
                    <div
                      key={p.id}
                      className={`px-4 py-3.5 space-y-2.5 ${!p.isActive ? "opacity-60" : ""}`}
                    >
                      <div className="flex items-start gap-3">
                        <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-50 flex items-center justify-center">
                          {p.imageUrl ? (
                            <img
                              src={p.imageUrl}
                              alt={p.name}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <Package className="h-5 w-5 text-slate-400" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-sm font-semibold text-slate-900 leading-snug line-clamp-2">
                              {p.name}
                              {p.variant ? (
                                <span className="ml-1 font-normal text-slate-500">
                                  ({p.variant})
                                </span>
                              ) : null}
                            </p>
                            {!p.isActive ? (
                              <Badge variant="outline" className="shrink-0 text-[10px] px-1.5 py-0">
                                Nonaktif
                              </Badge>
                            ) : isOut ? (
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
                          <p className="mt-0.5 truncate text-[11px] text-slate-500">
                            <span className="font-mono font-medium text-slate-700">{p.sku}</span>{" "}
                            · {p.category.name}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 rounded-lg bg-slate-50/90 px-3 py-2">
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs">
                          <div>
                            <span className="text-slate-400">Jual: </span>
                            <span className="font-semibold text-slate-900">
                              {formatRupiah(p.sellPrice)}
                            </span>
                          </div>
                          <div>
                            <span className="text-slate-400">Stok: </span>
                            <span className="font-mono font-semibold text-slate-900">
                              {p.stock} {p.unit}
                            </span>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => openEdit(p)}
                            title="Edit produk"
                          >
                            <Pencil className="h-4 w-4 text-slate-600" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 hover:text-red-600 hover:bg-red-50"
                            onClick={() => setDeleting(p)}
                            title={
                              p.salesCount > 0
                                ? "Memiliki riwayat transaksi (nonaktifkan lewat edit)"
                                : "Hapus produk"
                            }
                          >
                            <Trash2 className="h-4 w-4" />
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
                      <TableHead>Produk & Varian</TableHead>
                      <TableHead>SKU / Kategori</TableHead>
                      <TableHead className="text-right">Harga Modal</TableHead>
                      <TableHead className="text-right">Harga Jual</TableHead>
                      <TableHead className="text-right">Stok</TableHead>
                      <TableHead className="text-center">Status</TableHead>
                      <TableHead className="text-right">Aksi</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paginatedProducts.map((p) => {
                      const isOut = p.stock === 0;
                      const isLow = p.stock > 0 && p.stock <= p.minStock;
                      return (
                        <TableRow key={p.id} className={!p.isActive ? "opacity-60" : undefined}>
                          <TableCell>
                            <div className="flex items-center gap-3">
                              <div className="h-10 w-10 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-50 flex items-center justify-center">
                                {p.imageUrl ? (
                                  <img
                                    src={p.imageUrl}
                                    alt={p.name}
                                    className="h-full w-full object-cover"
                                  />
                                ) : (
                                  <Package className="h-4 w-4 text-slate-400" />
                                )}
                              </div>
                              <div className="min-w-0">
                                <p className="font-semibold text-slate-900 truncate max-w-[230px]">
                                  {p.name}
                                  {p.variant ? (
                                    <span className="ml-1 font-normal text-slate-600">
                                      ({p.variant})
                                    </span>
                                  ) : null}
                                </p>
                                <p className="text-xs text-slate-500">
                                  {p.brand || "Tanpa merek"}
                                  {p.barcode ? ` · ${p.barcode}` : ""}
                                </p>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <p className="font-mono text-xs font-semibold text-slate-800">
                              {p.sku}
                            </p>
                            <p className="text-xs text-slate-500">{p.category.name}</p>
                          </TableCell>
                          <TableCell className="text-right text-xs text-slate-600">
                            {formatRupiah(p.costPrice)}
                          </TableCell>
                          <TableCell className="text-right font-semibold text-slate-900">
                            {formatRupiah(p.sellPrice)}
                          </TableCell>
                          <TableCell className="text-right font-mono text-xs">
                            <span className="font-semibold text-slate-900">{p.stock}</span>{" "}
                            <span className="text-slate-500">{p.unit}</span>
                            <div className="text-[11px] text-slate-400">
                              Min. {p.minStock}
                            </div>
                          </TableCell>
                          <TableCell className="text-center">
                            {!p.isActive ? (
                              <Badge variant="outline">Nonaktif</Badge>
                            ) : isOut ? (
                              <Badge variant="destructive">Habis</Badge>
                            ) : isLow ? (
                              <Badge variant="warning">Menipis</Badge>
                            ) : (
                              <Badge variant="success">Aman</Badge>
                            )}
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="inline-flex items-center gap-1">
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => openEdit(p)}
                                title="Edit produk"
                              >
                                <Pencil className="h-4 w-4 text-slate-600" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => setDeleting(p)}
                                title={
                                  p.salesCount > 0
                                    ? "Memiliki riwayat transaksi (nonaktifkan lewat edit)"
                                    : "Hapus produk"
                                }
                                className="hover:text-red-600 hover:bg-red-50"
                              >
                                <Trash2 className="h-4 w-4" />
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
                currentPage={safePage}
                pageSize={pageSize}
                totalItems={filtered.length}
                itemLabel="produk"
                onPageChange={setCurrentPage}
              />
            </>
          )}
        </CardContent>
      </Card>

      {/* Product Create/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {editing ? "Edit Data Produk" : "Tambah Produk Baru"}
            </DialogTitle>
            <DialogDescription>
              Setiap ukuran atau varian (contoh: 0.8L vs 1L, baut 8 mm vs 10 mm) dicatat sebagai produk terpisah.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="prod-name">Nama Produk *</Label>
                <Input
                  id="prod-name"
                  placeholder="Contoh: Oli Yamalube Matic / Baut Baja"
                  {...register("name")}
                />
                {errors.name && <p className="text-xs text-red-600">{errors.name.message}</p>}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="prod-sku">Kode Produk / SKU *</Label>
                <Input
                  id="prod-sku"
                  placeholder="Contoh: OLI-YML-08L"
                  className="font-mono uppercase"
                  {...register("sku")}
                />
                {errors.sku && <p className="text-xs text-red-600">{errors.sku.message}</p>}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="prod-barcode">Barcode (Opsional)</Label>
                <Input
                  id="prod-barcode"
                  placeholder="Scan atau ketik kode barcode"
                  className="font-mono"
                  {...register("barcode")}
                />
                {errors.barcode && (
                  <p className="text-xs text-red-600">{errors.barcode.message}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label>Kategori *</Label>
                <Controller
                  control={control}
                  name="categoryId"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger>
                        <SelectValue placeholder="Pilih kategori" />
                      </SelectTrigger>
                      <SelectContent>
                        {categories.map((cat) => (
                          <SelectItem key={cat.id} value={cat.id}>
                            {cat.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
                {errors.categoryId && (
                  <p className="text-xs text-red-600">{errors.categoryId.message}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="prod-brand">Merek</Label>
                <Input
                  id="prod-brand"
                  placeholder="Contoh: Yamalube, AHM, Tekiro, FDR"
                  {...register("brand")}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="prod-variant">Varian / Ukuran</Label>
                <Input
                  id="prod-variant"
                  placeholder="Contoh: 0.8L, 1L, 10 mm, 80/90-14"
                  {...register("variant")}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="prod-unit">Satuan Produk *</Label>
                <Input
                  id="prod-unit"
                  placeholder="pcs, botol, set, buah, pasang"
                  {...register("unit")}
                />
                {errors.unit && <p className="text-xs text-red-600">{errors.unit.message}</p>}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="prod-cost">Harga Modal (Rp) *</Label>
                <Input
                  id="prod-cost"
                  type="number"
                  min={0}
                  step="1"
                  {...register("costPrice", { valueAsNumber: true })}
                />
                {errors.costPrice && (
                  <p className="text-xs text-red-600">{errors.costPrice.message}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="prod-sell">Harga Jual (Rp) *</Label>
                  {watchedSell > 0 && watchedSell >= watchedCost && (
                    <span className="text-[11px] font-medium text-emerald-700">
                      Laba: {formatRupiah(watchedSell - watchedCost)}
                    </span>
                  )}
                </div>
                <Input
                  id="prod-sell"
                  type="number"
                  min={1}
                  step="1"
                  {...register("sellPrice", { valueAsNumber: true })}
                />
                {errors.sellPrice && (
                  <p className="text-xs text-red-600">{errors.sellPrice.message}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="prod-stock">
                  {editing ? "Jumlah Stok Saat Ini *" : "Stok Awal *"}
                </Label>
                <Input
                  id="prod-stock"
                  type="number"
                  min={0}
                  step="1"
                  {...register("stock", { valueAsNumber: true })}
                />
                {editing && (
                  <p className="text-[11px] text-slate-500">
                    Perubahan stok di sini otomatis dicatat pada riwayat stok.
                  </p>
                )}
                {errors.stock && <p className="text-xs text-red-600">{errors.stock.message}</p>}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="prod-min">Batas Minimum Stok *</Label>
                <Input
                  id="prod-min"
                  type="number"
                  min={0}
                  step="1"
                  {...register("minStock", { valueAsNumber: true })}
                />
                {errors.minStock && (
                  <p className="text-xs text-red-600">{errors.minStock.message}</p>
                )}
              </div>

              {/* Foto Produk (Opsional) */}
              <div className="space-y-1.5 sm:col-span-2">
                <Label>Foto Produk (Opsional)</Label>
                <div className="flex flex-wrap items-center gap-3">
                  {watchedImage ? (
                    <div className="relative h-16 w-16 overflow-hidden rounded-lg border border-slate-200">
                      <img
                        src={watchedImage}
                        alt="Preview produk"
                        className="h-full w-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => setValue("imageUrl", "")}
                        className="absolute right-0.5 top-0.5 rounded-full bg-slate-900/75 p-0.5 text-white hover:bg-red-600 cursor-pointer"
                        title="Hapus foto"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ) : null}

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleImageUpload}
                    className="hidden"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={uploadingImage}
                    onClick={() => fileInputRef.current?.click()}
                    className="gap-1.5"
                  >
                    {uploadingImage ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <ImagePlus className="h-4 w-4" />
                    )}
                    {watchedImage ? "Ganti Foto" : "Unggah Foto"}
                  </Button>
                  <span className="text-xs text-slate-500">JPG, PNG, WEBP maks. 2 MB</span>
                </div>
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="prod-desc">Deskripsi (Opsional)</Label>
                <Textarea
                  id="prod-desc"
                  rows={2}
                  placeholder="Catatan kecocokan tipe motor, spesifikasi, atau lokasi rak"
                  {...register("description")}
                />
              </div>

              {editing && (
                <div className="sm:col-span-2 flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5">
                  <div>
                    <p className="text-sm font-medium text-slate-800">Status Produk Aktif</p>
                    <p className="text-xs text-slate-500">
                      Produk nonaktif disembunyikan dari halaman kasir tanpa menghapus riwayat penjualan.
                    </p>
                  </div>
                  <Controller
                    control={control}
                    name="isActive"
                    render={({ field }) => (
                      <Switch checked={field.value} onCheckedChange={field.onChange} />
                    )}
                  />
                </div>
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
              <Button type="submit" disabled={isSubmitting || uploadingImage}>
                {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
                {editing ? "Simpan Perubahan" : "Simpan Produk"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={Boolean(deleting)} onOpenChange={(o) => !o && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus Produk?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleting && deleting.salesCount > 0 ? (
                <>
                  Produk <strong>{deleting.name}</strong> sudah tercatat dalam{" "}
                  <strong>{deleting.salesCount}</strong> item transaksi penjualan sehingga
                  tidak dapat dihapus permanen. Gunakan tombol Edit lalu nonaktifkan status
                  produk.
                </>
              ) : (
                <>
                  Produk <strong>{deleting?.name}</strong> ({deleting?.sku}) beserta riwayat
                  stoknya akan dihapus permanen.
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Tutup</AlertDialogCancel>
            {deleting && deleting.salesCount === 0 && (
              <AlertDialogAction onClick={handleDelete} disabled={isDeleting}>
                {isDeleting ? "Menghapus..." : "Ya, Hapus"}
              </AlertDialogAction>
            )}
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
