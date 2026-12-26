"use client";

import React, { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import {
  ChevronLeft,
  ChevronRight,
  Loader2,
  Pencil,
  Plus,
  Search,
  Tags,
  Trash2,
} from "lucide-react";
import { categorySchema, type CategoryInput } from "@/lib/validations";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/layout/page-header";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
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

export interface CategoryRow {
  id: string;
  name: string;
  description: string | null;
  productCount: number;
  createdAt: string;
}

const PAGE_SIZE_OPTIONS = [5, 10, 25, 50] as const;

function getPageNumbers(current: number, total: number): Array<number | "ellipsis"> {
  if (total <= 5) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages: Array<number | "ellipsis"> = [1];
  if (current > 3) pages.push("ellipsis");
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  for (let p = start; p <= end; p++) pages.push(p);
  if (current < total - 2) pages.push("ellipsis");
  pages.push(total);
  return pages;
}

export function CategoriesClient({
  initialCategories,
}: {
  initialCategories: CategoryRow[];
}) {
  const [categories, setCategories] = useState<CategoryRow[]>(initialCategories);
  const [search, setSearch] = useState("");
  const [pageSize, setPageSize] = useState<number>(10);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<CategoryRow | null>(null);
  const [deleting, setDeleting] = useState<CategoryRow | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CategoryInput>({
    resolver: zodResolver(categorySchema),
    defaultValues: { name: "", description: "" },
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return categories;
    return categories.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        (c.description && c.description.toLowerCase().includes(q))
    );
  }, [categories, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * pageSize;
  const paginated = useMemo(
    () => filtered.slice(startIndex, startIndex + pageSize),
    [filtered, startIndex, pageSize]
  );
  const pageNumbers = useMemo(
    () => getPageNumbers(safePage, totalPages),
    [safePage, totalPages]
  );

  const refreshCategories = async () => {
    const res = await fetch("/api/categories");
    if (res.ok) {
      const json = await res.json();
      setCategories(
        json.data.map(
          (c: {
            id: string;
            name: string;
            description: string | null;
            _count: { products: number };
            createdAt: string;
          }) => ({
            id: c.id,
            name: c.name,
            description: c.description,
            productCount: c._count.products,
            createdAt: c.createdAt,
          })
        )
      );
    }
  };

  const openCreate = () => {
    setEditing(null);
    reset({ name: "", description: "" });
    setDialogOpen(true);
  };

  const openEdit = (cat: CategoryRow) => {
    setEditing(cat);
    reset({ name: cat.name, description: cat.description ?? "" });
    setDialogOpen(true);
  };

  const onSubmit = async (values: CategoryInput) => {
    try {
      const url = editing ? `/api/categories/${editing.id}` : "/api/categories";
      const method = editing ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const json = await res.json();

      if (!res.ok) {
        toast.error(json.error ?? "Gagal menyimpan kategori.");
        return;
      }

      toast.success(
        editing ? "Kategori berhasil diperbarui." : "Kategori baru berhasil ditambahkan."
      );
      setDialogOpen(false);
      await refreshCategories();
    } catch {
      toast.error("Terjadi kesalahan jaringan.");
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/categories/${deleting.id}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error ?? "Gagal menghapus kategori.");
        return;
      }

      toast.success(`Kategori "${deleting.name}" berhasil dihapus.`);
      setDeleting(null);
      await refreshCategories();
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
        title="Manajemen Kategori"
        description="Kelompokkan onderdil motor dan kebutuhan bengkel agar pencarian lebih cepat."
        icon={<Tags className="h-5 w-5" />}
        actions={
          <Button onClick={openCreate} size="sm" className="gap-1.5 shadow-xs">
            <Plus className="h-4 w-4" />
            Tambah Kategori
          </Button>
        }
      />

      {/* Table Card */}
      <Card className="min-w-0 overflow-hidden">
        <CardHeader className="p-4 sm:p-5 pb-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full sm:max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                placeholder="Cari nama kategori..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setCurrentPage(1);
                }}
                className="pl-9"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between sm:justify-end gap-3">
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500 whitespace-nowrap">
                  Tampilkan
                </span>
                <Select
                  value={String(pageSize)}
                  onValueChange={(val) => {
                    setPageSize(Number(val));
                    setCurrentPage(1);
                  }}
                >
                  <SelectTrigger className="h-8 w-[74px] text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PAGE_SIZE_OPTIONS.map((size) => (
                      <SelectItem key={size} value={String(size)}>
                        {size}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <span className="text-xs text-slate-500 whitespace-nowrap">
                  data
                </span>
              </div>

              <p className="text-xs text-slate-500">
                Total{" "}
                <span className="font-semibold text-slate-800">{filtered.length}</span>{" "}
                kategori
              </p>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center px-4">
              <Tags className="h-9 w-9 text-slate-300 mb-2" />
              <p className="text-sm font-medium text-slate-700">
                Kategori tidak ditemukan
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Coba kata kunci lain atau tambahkan kategori baru.
              </p>
            </div>
          ) : (
            <>
              {/* Tampilan Mobile: List Card Responsif */}
              <div className="divide-y divide-slate-100 sm:hidden">
                {paginated.map((cat, idx) => (
                  <div
                    key={cat.id}
                    className="flex items-start justify-between gap-3 px-4 py-3.5"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[11px] font-medium text-slate-400">
                          #{startIndex + idx + 1}
                        </span>
                        <p className="truncate text-sm font-semibold text-slate-900">
                          {cat.name}
                        </p>
                        <Badge
                          variant={cat.productCount > 0 ? "secondary" : "outline"}
                          className="text-[10px] px-1.5 py-0"
                        >
                          {cat.productCount} produk
                        </Badge>
                      </div>
                      <p className="line-clamp-2 text-xs text-slate-500">
                        {cat.description || (
                          <span className="italic text-slate-400">Tanpa deskripsi</span>
                        )}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => openEdit(cat)}
                        title="Edit kategori"
                      >
                        <Pencil className="h-4 w-4 text-slate-600" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 hover:text-red-600 hover:bg-red-50 disabled:opacity-40"
                        onClick={() => setDeleting(cat)}
                        disabled={cat.productCount > 0}
                        title={
                          cat.productCount > 0
                            ? "Kategori masih digunakan produk"
                            : "Hapus kategori"
                        }
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Tampilan Tablet & Desktop: Tabel */}
              <div className="hidden sm:block">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-12 text-center">No</TableHead>
                      <TableHead>Nama Kategori</TableHead>
                      <TableHead>Deskripsi</TableHead>
                      <TableHead className="text-center">Jumlah Produk</TableHead>
                      <TableHead className="text-right">Aksi</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paginated.map((cat, idx) => (
                      <TableRow key={cat.id}>
                        <TableCell className="text-center font-mono text-xs text-slate-400">
                          {startIndex + idx + 1}
                        </TableCell>
                        <TableCell className="font-semibold text-slate-900">
                          {cat.name}
                        </TableCell>
                        <TableCell className="text-sm text-slate-500 max-w-md">
                          {cat.description || (
                            <span className="italic text-slate-400">-</span>
                          )}
                        </TableCell>
                        <TableCell className="text-center">
                          <Badge variant={cat.productCount > 0 ? "secondary" : "outline"}>
                            {cat.productCount} produk
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="inline-flex items-center gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => openEdit(cat)}
                              title="Edit kategori"
                            >
                              <Pencil className="h-4 w-4 text-slate-600" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => setDeleting(cat)}
                              disabled={cat.productCount > 0}
                              title={
                                cat.productCount > 0
                                  ? "Kategori masih digunakan produk"
                                  : "Hapus kategori"
                              }
                              className="hover:text-red-600 hover:bg-red-50 disabled:opacity-40"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Footer Pagination */}
              <div className="flex flex-col gap-3 border-t border-slate-100 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                <p className="text-xs text-slate-500 text-center sm:text-left">
                  Menampilkan{" "}
                  <span className="font-semibold text-slate-800">
                    {startIndex + 1}–{Math.min(startIndex + pageSize, filtered.length)}
                  </span>{" "}
                  dari{" "}
                  <span className="font-semibold text-slate-800">
                    {filtered.length}
                  </span>{" "}
                  kategori
                </p>

                <div className="flex items-center justify-center gap-1">
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="h-8 w-8"
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    disabled={safePage <= 1}
                    aria-label="Halaman sebelumnya"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </Button>

                  {pageNumbers.map((item, i) =>
                    item === "ellipsis" ? (
                      <span
                        key={`ellipsis-${i}`}
                        className="px-1.5 text-xs text-slate-400 select-none"
                      >
                        …
                      </span>
                    ) : (
                      <button
                        key={item}
                        type="button"
                        onClick={() => setCurrentPage(item)}
                        aria-current={item === safePage ? "page" : undefined}
                        className={`h-8 min-w-8 rounded-md border px-2 text-xs font-semibold transition-colors cursor-pointer ${
                          item === safePage
                            ? "border-orange-600 bg-orange-600 text-white shadow-2xs"
                            : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        {item}
                      </button>
                    )
                  )}

                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="h-8 w-8"
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    disabled={safePage >= totalPages}
                    aria-label="Halaman berikutnya"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Form Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editing ? "Edit Kategori" : "Tambah Kategori Baru"}
            </DialogTitle>
            <DialogDescription>
              Masukkan nama kategori produk bengkel/onderdil.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="cat-name">Nama Kategori *</Label>
              <Input
                id="cat-name"
                placeholder="Contoh: Oli, Kampas Rem, Baut dan Mur"
                {...register("name")}
              />
              {errors.name && (
                <p className="text-xs text-red-600">{errors.name.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="cat-desc">Deskripsi (Opsional)</Label>
              <Textarea
                id="cat-desc"
                placeholder="Keterangan singkat jenis barang dalam kategori ini"
                rows={3}
                {...register("description")}
              />
              {errors.description && (
                <p className="text-xs text-red-600">{errors.description.message}</p>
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
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
                {editing ? "Simpan Perubahan" : "Simpan Kategori"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={Boolean(deleting)} onOpenChange={(o) => !o && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus Kategori?</AlertDialogTitle>
            <AlertDialogDescription>
              Kategori <strong>{deleting?.name}</strong> akan dihapus permanen. Tindakan ini
              hanya dapat dilakukan jika kategori tidak digunakan oleh produk mana pun.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Batal</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} disabled={isDeleting}>
              {isDeleting ? "Menghapus..." : "Ya, Hapus"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
