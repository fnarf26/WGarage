import { z } from "zod";

export const loginFormSchema = z.object({
  email: z.string().trim().email("Masukkan alamat email yang valid"),
  password: z.string().min(1, "Password wajib diisi"),
});

export const categorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Nama kategori minimal 2 karakter")
    .max(100, "Nama kategori maksimal 100 karakter"),
  description: z
    .string()
    .trim()
    .max(255, "Deskripsi maksimal 255 karakter")
    .optional()
    .or(z.literal("")),
});

const productBaseFields = {
  name: z
    .string()
    .trim()
    .min(2, "Nama produk minimal 2 karakter")
    .max(160, "Nama produk maksimal 160 karakter"),
  sku: z
    .string()
    .trim()
    .min(2, "SKU minimal 2 karakter")
    .max(64, "SKU maksimal 64 karakter"),
  barcode: z
    .string()
    .trim()
    .max(64, "Barcode maksimal 64 karakter")
    .optional()
    .or(z.literal("")),
  categoryId: z.string().min(1, "Kategori wajib dipilih"),
  brand: z
    .string()
    .trim()
    .max(100, "Merek maksimal 100 karakter")
    .optional()
    .or(z.literal("")),
  variant: z
    .string()
    .trim()
    .max(100, "Varian/ukuran maksimal 100 karakter")
    .optional()
    .or(z.literal("")),
  unit: z
    .string()
    .trim()
    .min(1, "Satuan wajib diisi")
    .max(32, "Satuan maksimal 32 karakter"),
  imageUrl: z
    .string()
    .trim()
    .max(500, "URL foto terlalu panjang")
    .optional()
    .or(z.literal("")),
  description: z
    .string()
    .trim()
    .max(1000, "Deskripsi maksimal 1000 karakter")
    .optional()
    .or(z.literal("")),
  isActive: z.boolean(),
};

/** Schema untuk React Hook Form client-side (tipe input & output identik) */
export const productFormSchema = z.object({
  ...productBaseFields,
  costPrice: z
    .number({ invalid_type_error: "Harga modal harus berupa angka" })
    .min(0, "Harga modal tidak boleh negatif")
    .max(999999999, "Harga modal terlalu besar"),
  sellPrice: z
    .number({ invalid_type_error: "Harga jual harus berupa angka" })
    .min(1, "Harga jual harus lebih dari 0")
    .max(999999999, "Harga jual terlalu besar"),
  stock: z
    .number({ invalid_type_error: "Stok harus berupa bilangan bulat" })
    .int("Stok harus berupa bilangan bulat")
    .min(0, "Stok tidak boleh negatif")
    .max(1000000, "Stok terlalu besar"),
  minStock: z
    .number({ invalid_type_error: "Batas minimum stok harus berupa bilangan bulat" })
    .int("Batas minimum stok harus bilangan bulat")
    .min(0, "Batas minimum stok tidak boleh negatif")
    .max(100000, "Batas minimum stok terlalu besar"),
});

/** Schema untuk validasi API server-side (mendukung coercion & uppercase SKU) */
export const productSchema = z.object({
  ...productBaseFields,
  sku: productBaseFields.sku.transform((v) => v.toUpperCase()),
  costPrice: z.coerce
    .number({ invalid_type_error: "Harga modal harus berupa angka" })
    .min(0, "Harga modal tidak boleh negatif")
    .max(999999999, "Harga modal terlalu besar"),
  sellPrice: z.coerce
    .number({ invalid_type_error: "Harga jual harus berupa angka" })
    .min(1, "Harga jual harus lebih dari 0")
    .max(999999999, "Harga jual terlalu besar"),
  stock: z.coerce
    .number({ invalid_type_error: "Stok harus berupa bilangan bulat" })
    .int("Stok harus berupa bilangan bulat")
    .min(0, "Stok tidak boleh negatif")
    .max(1000000, "Stok terlalu besar"),
  minStock: z.coerce
    .number({ invalid_type_error: "Batas minimum stok harus berupa bilangan bulat" })
    .int("Batas minimum stok harus bilangan bulat")
    .min(0, "Batas minimum stok tidak boleh negatif")
    .max(100000, "Batas minimum stok terlalu besar"),
  isActive: z.boolean().optional().default(true),
});

export const stockAdjustmentFormSchema = z.object({
  productId: z.string().min(1, "Produk wajib dipilih"),
  action: z.enum(["IN", "OUT", "ADJUSTMENT"], {
    required_error: "Jenis perubahan stok wajib dipilih",
  }),
  quantity: z
    .number({ invalid_type_error: "Jumlah harus berupa angka" })
    .int("Jumlah harus bilangan bulat")
    .min(0, "Jumlah tidak boleh negatif"),
  notes: z
    .string()
    .trim()
    .min(2, "Alasan/catatan penyesuaian wajib diisi")
    .max(255, "Catatan maksimal 255 karakter"),
});

export const stockAdjustmentSchema = stockAdjustmentFormSchema.extend({
  quantity: z.coerce
    .number({ invalid_type_error: "Jumlah harus berupa angka" })
    .int("Jumlah harus bilangan bulat")
    .min(0, "Jumlah tidak boleh negatif"),
});

export const createTransactionSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.string().min(1, "ID produk tidak valid"),
        quantity: z
          .number()
          .int("Kuantitas harus bilangan bulat")
          .min(1, "Kuantitas minimal 1")
          .max(10000, "Kuantitas terlalu besar"),
      })
    )
    .min(1, "Keranjang belanja tidak boleh kosong"),
  paymentMethod: z.enum(["CASH", "QRIS", "TRANSFER"]).default("CASH"),
  paidAmount: z.coerce
    .number({ invalid_type_error: "Nominal pembayaran tidak valid" })
    .min(0, "Nominal pembayaran tidak boleh negatif"),
  notes: z
    .string()
    .trim()
    .max(255, "Catatan maksimal 255 karakter")
    .optional()
    .or(z.literal("")),
});

export const storeSettingSchema = z.object({
  storeName: z
    .string()
    .trim()
    .min(2, "Nama toko minimal 2 karakter")
    .max(120, "Nama toko maksimal 120 karakter"),
  storeTagline: z
    .string()
    .trim()
    .max(160, "Tagline maksimal 160 karakter")
    .optional()
    .or(z.literal("")),
  address: z
    .string()
    .trim()
    .min(4, "Alamat toko wajib diisi")
    .max(300, "Alamat toko maksimal 300 karakter"),
  phone: z
    .string()
    .trim()
    .max(40, "Nomor telepon maksimal 40 karakter")
    .optional()
    .or(z.literal("")),
  receiptFooter: z
    .string()
    .trim()
    .min(2, "Ucapan terima kasih wajib diisi")
    .max(255, "Footer struk maksimal 255 karakter"),
  defaultPaperSize: z.enum(["MM_58", "MM_80"]),
});

export const createUserSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Nama minimal 2 karakter")
    .max(120, "Nama maksimal 120 karakter"),
  email: z
    .string()
    .trim()
    .email("Format email tidak valid")
    .toLowerCase(),
  password: z
    .string()
    .min(8, "Password minimal 8 karakter")
    .max(100, "Password maksimal 100 karakter"),
  role: z.enum(["ADMIN", "CASHIER"]),
});

export type LoginFormInput = z.infer<typeof loginFormSchema>;
export type CategoryInput = z.infer<typeof categorySchema>;
export type ProductFormInput = z.infer<typeof productFormSchema>;
export type StockAdjustmentFormInput = z.infer<typeof stockAdjustmentFormSchema>;
export type CreateTransactionInput = z.infer<typeof createTransactionSchema>;
export type StoreSettingInput = z.infer<typeof storeSettingSchema>;
export type CreateUserInput = z.infer<typeof createUserSchema>;
