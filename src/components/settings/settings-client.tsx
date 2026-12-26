"use client";

import React, { useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Loader2, Printer, Save, Settings, Store, UserPlus, Users } from "lucide-react";
import {
  createUserSchema,
  storeSettingSchema,
  type CreateUserInput,
  type StoreSettingInput,
} from "@/lib/validations";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/layout/page-header";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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

interface UserRow {
  id: string;
  name: string;
  email: string;
  role: "ADMIN" | "CASHIER";
  isActive: boolean;
  transactionCount: number;
  createdAt: string;
}

export function SettingsClient({
  currentUserId,
  initialSetting,
  initialUsers,
}: {
  currentUserId: string;
  initialSetting: StoreSettingInput;
  initialUsers: UserRow[];
}) {
  const [users, setUsers] = useState<UserRow[]>(initialUsers);
  const [userPageSize, setUserPageSize] = useState<number>(10);
  const [userPage, setUserPage] = useState<number>(1);
  const [userDialogOpen, setUserDialogOpen] = useState(false);

  const safeUserPage = Math.min(
    userPage,
    Math.max(1, Math.ceil(users.length / userPageSize))
  );
  const paginatedUsers = users.slice(
    (safeUserPage - 1) * userPageSize,
    safeUserPage * userPageSize
  );

  const storeForm = useForm<StoreSettingInput>({
    resolver: zodResolver(storeSettingSchema),
    defaultValues: initialSetting,
  });

  const userForm = useForm<CreateUserInput>({
    resolver: zodResolver(createUserSchema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
      role: "CASHIER",
    },
  });

  const onSaveStore = async (values: StoreSettingInput) => {
    try {
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error ?? "Gagal menyimpan pengaturan toko.");
        return;
      }
      toast.success("Pengaturan toko & struk berhasil disimpan.");
    } catch {
      toast.error("Terjadi kesalahan jaringan.");
    }
  };

  const refreshUsers = async () => {
    const res = await fetch("/api/users");
    if (res.ok) {
      const json = await res.json();
      setUsers(
        json.data.map(
          (u: {
            id: string;
            name: string;
            email: string;
            role: "ADMIN" | "CASHIER";
            isActive: boolean;
            _count: { transactions: number };
            createdAt: string;
          }) => ({
            id: u.id,
            name: u.name,
            email: u.email,
            role: u.role,
            isActive: u.isActive,
            transactionCount: u._count.transactions,
            createdAt: u.createdAt,
          })
        )
      );
    }
  };

  const onCreateUser = async (values: CreateUserInput) => {
    try {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error ?? "Gagal membuat akun pengguna.");
        return;
      }
      toast.success(`Akun ${values.name} berhasil ditambahkan.`);
      userForm.reset({ name: "", email: "", password: "", role: "CASHIER" });
      setUserDialogOpen(false);
      await refreshUsers();
    } catch {
      toast.error("Terjadi kesalahan jaringan.");
    }
  };

  const handleToggleUser = async (target: UserRow, checked: boolean) => {
    try {
      const res = await fetch(`/api/users/${target.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: checked }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error ?? "Gagal mengubah status akun.");
        return;
      }
      setUsers((prev) =>
        prev.map((u) => (u.id === target.id ? { ...u, isActive: checked } : u))
      );
      toast.success(
        checked ? `Akun ${target.name} diaktifkan.` : `Akun ${target.name} dinonaktifkan.`
      );
    } catch {
      toast.error("Terjadi kesalahan jaringan.");
    }
  };

  return (
    <div className="space-y-5 sm:space-y-6 min-w-0">
      <PageHeader
        title="Pengaturan Toko"
        description="Atur identitas toko untuk struk thermal (58mm / 80mm) dan kelola akun internal pegawai."
        icon={<Settings className="h-5 w-5" />}
      />

      <Tabs defaultValue="store" className="min-w-0">
        <TabsList className="w-full sm:w-auto grid grid-cols-2 sm:inline-flex">
          <TabsTrigger value="store" className="gap-1.5 text-xs sm:text-sm">
            <Store className="h-4 w-4 shrink-0" />
            <span className="truncate">Profil Toko</span>
          </TabsTrigger>
          <TabsTrigger value="users" className="gap-1.5 text-xs sm:text-sm">
            <Users className="h-4 w-4 shrink-0" />
            <span className="truncate">Akun Pegawai</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="store">
          <Card className="max-w-2xl">
            <CardHeader>
              <CardTitle>Informasi Toko & Konfigurasi Thermal Print</CardTitle>
              <CardDescription>
                Data ini akan tampil otomatis pada header dan footer setiap struk transaksi.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={storeForm.handleSubmit(onSaveStore)}
                className="space-y-4"
              >
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="store-name">Nama Toko *</Label>
                    <Input id="store-name" {...storeForm.register("storeName")} />
                    {storeForm.formState.errors.storeName && (
                      <p className="text-xs text-red-600">
                        {storeForm.formState.errors.storeName.message}
                      </p>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="store-phone">Nomor Telepon / WhatsApp</Label>
                    <Input
                      id="store-phone"
                      placeholder="0812-3456-7890"
                      {...storeForm.register("phone")}
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="store-tagline">Tagline Toko</Label>
                  <Input
                    id="store-tagline"
                    placeholder="Toko Onderdil & Perlengkapan Motor"
                    {...storeForm.register("storeTagline")}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="store-address">Alamat Lengkap Toko *</Label>
                  <Textarea
                    id="store-address"
                    rows={2}
                    {...storeForm.register("address")}
                  />
                  {storeForm.formState.errors.address && (
                    <p className="text-xs text-red-600">
                      {storeForm.formState.errors.address.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="store-footer">Ucapan Terima Kasih (Footer Struk) *</Label>
                  <Textarea
                    id="store-footer"
                    rows={2}
                    {...storeForm.register("receiptFooter")}
                  />
                  {storeForm.formState.errors.receiptFooter && (
                    <p className="text-xs text-red-600">
                      {storeForm.formState.errors.receiptFooter.message}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label className="flex items-center gap-1.5">
                    <Printer className="h-4 w-4 text-slate-500" />
                    Ukuran Kertas Printer Thermal Default *
                  </Label>
                  <Controller
                    control={storeForm.control}
                    name="defaultPaperSize"
                    render={({ field }) => (
                      <div className="grid grid-cols-2 gap-3">
                        <button
                          type="button"
                          onClick={() => field.onChange("MM_58")}
                          className={`rounded-lg border p-3 text-left transition-colors cursor-pointer ${
                            field.value === "MM_58"
                              ? "border-orange-500 bg-orange-50/70"
                              : "border-slate-200 hover:bg-slate-50"
                          }`}
                        >
                          <p className="text-sm font-semibold text-slate-900">
                            Thermal 58 mm
                          </p>
                          <p className="text-xs text-slate-500">
                            Ringkas — cocok untuk printer kasir portable / mini
                          </p>
                        </button>
                        <button
                          type="button"
                          onClick={() => field.onChange("MM_80")}
                          className={`rounded-lg border p-3 text-left transition-colors cursor-pointer ${
                            field.value === "MM_80"
                              ? "border-orange-500 bg-orange-50/70"
                              : "border-slate-200 hover:bg-slate-50"
                          }`}
                        >
                          <p className="text-sm font-semibold text-slate-900">
                            Thermal 80 mm
                          </p>
                          <p className="text-xs text-slate-500">
                            Lebar standar — ruang nama onderdil lebih lega
                          </p>
                        </button>
                      </div>
                    )}
                  />
                </div>

                <div className="pt-2">
                  <Button
                    type="submit"
                    disabled={storeForm.formState.isSubmitting}
                    className="gap-1.5"
                  >
                    {storeForm.formState.isSubmitting ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Save className="h-4 w-4" />
                    )}
                    Simpan Pengaturan
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="users">
          <Card className="min-w-0 overflow-hidden">
            <CardHeader className="p-4 sm:p-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle>Daftar Akun Internal</CardTitle>
                <CardDescription>
                  Aplikasi tidak menyediakan registrasi publik. Admin mengelola akses akun di sini.
                </CardDescription>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
                <PageSizeSelector
                  pageSize={userPageSize}
                  onPageSizeChange={(size) => {
                    setUserPageSize(size);
                    setUserPage(1);
                  }}
                />
                <Button
                  size="sm"
                  onClick={() => setUserDialogOpen(true)}
                  className="gap-1.5"
                >
                  <UserPlus className="h-4 w-4" />
                  Tambah Pegawai
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {/* Tampilan Mobile: List Card Akun */}
              <div className="divide-y divide-slate-100 sm:hidden">
                {paginatedUsers.map((u) => (
                  <div
                    key={u.id}
                    className="flex items-center justify-between gap-3 px-4 py-3.5"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="truncate text-sm font-semibold text-slate-900">
                          {u.name}
                        </p>
                        {u.id === currentUserId && (
                          <span className="text-[11px] text-slate-400">(Anda)</span>
                        )}
                        <Badge
                          variant={u.role === "ADMIN" ? "default" : "secondary"}
                          className="text-[10px] px-1.5 py-0"
                        >
                          {u.role === "ADMIN" ? "Admin" : "Kasir"}
                        </Badge>
                      </div>
                      <p className="truncate text-xs text-slate-500">{u.email}</p>
                      <p className="text-[11px] text-slate-400">
                        {u.transactionCount} transaksi
                      </p>
                    </div>
                    <div className="shrink-0">
                      <Switch
                        checked={u.isActive}
                        disabled={u.id === currentUserId}
                        onCheckedChange={(checked) => handleToggleUser(u, checked)}
                      />
                    </div>
                  </div>
                ))}
              </div>

              {/* Tampilan Tablet & Desktop: Tabel */}
              <div className="hidden sm:block">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Nama</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Role</TableHead>
                      <TableHead className="text-center">Total Transaksi</TableHead>
                      <TableHead className="text-right">Status Aktif</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paginatedUsers.map((u) => (
                      <TableRow key={u.id}>
                        <TableCell className="font-semibold text-slate-900">
                          {u.name}
                          {u.id === currentUserId && (
                            <span className="ml-1.5 text-xs font-normal text-slate-400">
                              (Anda)
                            </span>
                          )}
                        </TableCell>
                        <TableCell className="text-sm text-slate-600">{u.email}</TableCell>
                        <TableCell>
                          <Badge variant={u.role === "ADMIN" ? "default" : "secondary"}>
                            {u.role === "ADMIN" ? "Admin" : "Kasir"}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-center font-mono text-xs">
                          {u.transactionCount}
                        </TableCell>
                        <TableCell className="text-right">
                          <Switch
                            checked={u.isActive}
                            disabled={u.id === currentUserId}
                            onCheckedChange={(checked) => handleToggleUser(u, checked)}
                          />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              <DataPagination
                currentPage={safeUserPage}
                pageSize={userPageSize}
                totalItems={users.length}
                itemLabel="akun"
                onPageChange={setUserPage}
              />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Add User Dialog */}
      <Dialog open={userDialogOpen} onOpenChange={setUserDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Tambah Akun Pegawai / Admin</DialogTitle>
            <DialogDescription>
              Buat kredensial login baru untuk kasir atau pemilik toko.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={userForm.handleSubmit(onCreateUser)} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="usr-name">Nama Lengkap *</Label>
              <Input
                id="usr-name"
                placeholder="Contoh: Andi Wijaya"
                {...userForm.register("name")}
              />
              {userForm.formState.errors.name && (
                <p className="text-xs text-red-600">
                  {userForm.formState.errors.name.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="usr-email">Email Login *</Label>
              <Input
                id="usr-email"
                type="email"
                placeholder="andi@wgarage.id"
                {...userForm.register("email")}
              />
              {userForm.formState.errors.email && (
                <p className="text-xs text-red-600">
                  {userForm.formState.errors.email.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="usr-pass">Password (Minimal 8 Karakter) *</Label>
              <Input
                id="usr-pass"
                type="password"
                placeholder="Minimal 8 karakter"
                {...userForm.register("password")}
              />
              {userForm.formState.errors.password && (
                <p className="text-xs text-red-600">
                  {userForm.formState.errors.password.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label>Role Akses *</Label>
              <Controller
                control={userForm.control}
                name="role"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="CASHIER">Kasir / Pegawai</SelectItem>
                      <SelectItem value="ADMIN">Admin / Pemilik</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setUserDialogOpen(false)}
              >
                Batal
              </Button>
              <Button type="submit" disabled={userForm.formState.isSubmitting}>
                {userForm.formState.isSubmitting && (
                  <Loader2 className="h-4 w-4 animate-spin" />
                )}
                Buat Akun
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
