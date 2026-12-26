import {
  PrismaClient,
  UserRole,
  PaperSize,
  StockMovementType,
  PaymentMethod,
  TransactionStatus,
  Prisma,
} from "@prisma/client";
import bcrypt from "bcrypt";

const prisma = new PrismaClient();

async function main() {
  console.log("Memulai seed database WGarage...");

  // 1. Seed akun Admin & Kasir
  const adminPasswordHash = await bcrypt.hash("AdminWGarage123!", 12);
  const cashierPasswordHash = await bcrypt.hash("KasirWGarage123!", 12);

  const admin = await prisma.user.upsert({
    where: { email: "admin@wgarage.id" },
    update: {},
    create: {
      name: "Pemilik WGarage",
      email: "admin@wgarage.id",
      passwordHash: adminPasswordHash,
      role: UserRole.ADMIN,
      isActive: true,
    },
  });

  const cashier = await prisma.user.upsert({
    where: { email: "kasir@wgarage.id" },
    update: {},
    create: {
      name: "Budi Santoso",
      email: "kasir@wgarage.id",
      passwordHash: cashierPasswordHash,
      role: UserRole.CASHIER,
      isActive: true,
    },
  });

  console.log(`Akun siap: ${admin.email} (ADMIN), ${cashier.email} (CASHIER)`);

  // 2. Seed Pengaturan Toko (StoreSetting)
  await prisma.storeSetting.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      storeName: "WGarage",
      storeTagline: "Toko Onderdil & Perlengkapan Motor",
      address: "Jl. Raya Bengkel Otomotif No. 28, Kota Anda",
      phone: "0812-3456-7890",
      receiptFooter: "Terima kasih telah berbelanja di WGarage. Semoga perjalanan Anda aman & nyaman!",
      defaultPaperSize: PaperSize.MM_58,
    },
  });

  // 3. Seed Kategori Produk
  const categoryData = [
    { name: "Oli", description: "Oli mesin, oli gardan, dan pelumas motor" },
    { name: "Baut dan Mur", description: "Berbagai ukuran baut, mur, dan ring bengkel" },
    { name: "Obeng dan Peralatan Bengkel", description: "Kunci pas, obeng, tang, dan perkakas servis" },
    { name: "Ban Luar", description: "Ban luar tubeless dan ban luar standar motor" },
    { name: "Ban Dalam", description: "Ban dalam berbagai ukuran ring motor" },
    { name: "Busi", description: "Busi standar dan iridium berbagai merek" },
    { name: "Lampu", description: "Bohlam lampu depan, lampu rem, LED, dan sein" },
    { name: "Aki", description: "Aki kering (MF) dan aki basah sepeda motor" },
    { name: "Kampas Rem", description: "Kampas rem cakram (discpad) dan tromol" },
    { name: "Aksesoris Motor", description: "Spion, handgrip, sarung jok, dan aksesoris" },
    { name: "Rokok", description: "Kebutuhan ritel harian untuk pelanggan bengkel" },
    { name: "Produk Lainnya", description: "Rantai, minyak rem, dan kebutuhan lain" },
  ];

  const categoryMap = new Map<string, string>();
  for (const cat of categoryData) {
    const record = await prisma.category.upsert({
      where: { name: cat.name },
      update: {},
      create: cat,
    });
    categoryMap.set(record.name, record.id);
  }

  // 4. Seed Produk Awal (setiap ukuran/varian sebagai produk terpisah)
  const initialProducts = [
    // Oli
    {
      name: "Oli Yamalube Matic",
      sku: "OLI-YML-08L",
      barcode: "8990001000011",
      category: "Oli",
      brand: "Yamalube",
      variant: "0.8L",
      costPrice: 36000,
      sellPrice: 45000,
      stock: 24,
      unit: "botol",
      minStock: 6,
      description: "Oli mesin Yamalube khusus motor matic kemasan 0.8 liter.",
    },
    {
      name: "Oli Yamalube Super Sport",
      sku: "OLI-YML-1L",
      barcode: "8990001000028",
      category: "Oli",
      brand: "Yamalube",
      variant: "1L",
      costPrice: 52000,
      sellPrice: 65000,
      stock: 15,
      unit: "botol",
      minStock: 5,
      description: "Oli mesin Yamalube untuk motor bebek & sport kemasan 1 liter.",
    },
    {
      name: "Oli AHM MPX 1",
      sku: "OLI-MPX1-08L",
      barcode: "8990001000035",
      category: "Oli",
      brand: "AHM Oil",
      variant: "0.8L",
      costPrice: 41000,
      sellPrice: 52000,
      stock: 20,
      unit: "botol",
      minStock: 6,
      description: "Oli mesin Honda AHM MPX 1 10W-30 untuk motor bebek/kopling basah.",
    },
    {
      name: "Oli AHM MPX 2",
      sku: "OLI-MPX2-08L",
      barcode: "8990001000042",
      category: "Oli",
      brand: "AHM Oil",
      variant: "0.8L",
      costPrice: 42000,
      sellPrice: 53000,
      stock: 4,
      unit: "botol",
      minStock: 6,
      description: "Oli mesin Honda AHM MPX 2 10W-30 khusus motor matic.",
    },
    // Baut dan Mur
    {
      name: "Baut Baja",
      sku: "BTM-BAUT-08",
      barcode: "8990002000018",
      category: "Baut dan Mur",
      brand: "Lokal Pro",
      variant: "8 mm",
      costPrice: 800,
      sellPrice: 1500,
      stock: 120,
      unit: "pcs",
      minStock: 25,
      description: "Baut kepala kunci 8 mm serbaguna untuk bodi dan dudukan motor.",
    },
    {
      name: "Baut Baja",
      sku: "BTM-BAUT-10",
      barcode: "8990002000025",
      category: "Baut dan Mur",
      brand: "Lokal Pro",
      variant: "10 mm",
      costPrice: 1000,
      sellPrice: 2000,
      stock: 150,
      unit: "pcs",
      minStock: 30,
      description: "Baut kepala kunci 10 mm standar bengkel motor.",
    },
    {
      name: "Mur Baja",
      sku: "BTM-MUR-08",
      barcode: "8990002000032",
      category: "Baut dan Mur",
      brand: "Lokal Pro",
      variant: "8 mm",
      costPrice: 500,
      sellPrice: 1000,
      stock: 140,
      unit: "pcs",
      minStock: 25,
      description: "Mur ukuran 8 mm berulir presisi.",
    },
    {
      name: "Mur Baja",
      sku: "BTM-MUR-10",
      barcode: "BTM-MUR-10",
      category: "Baut dan Mur",
      brand: "Lokal Pro",
      variant: "10 mm",
      costPrice: 600,
      sellPrice: 1500,
      stock: 18,
      unit: "pcs",
      minStock: 25,
      description: "Mur ukuran 10 mm standar rangka & knalpot.",
    },
    // Kampas Rem
    {
      name: "Kampas Rem Depan Discpad",
      sku: "KMP-DSP-BEAT",
      barcode: "8990007000013",
      category: "Kampas Rem",
      brand: "Federal Parts",
      variant: "Beat / Vario",
      costPrice: 24000,
      sellPrice: 35000,
      stock: 14,
      unit: "set",
      minStock: 5,
      description: "Kampas rem cakram depan cocok untuk Honda Beat, Vario, Scoopy.",
    },
    {
      name: "Kampas Rem Belakang Tromol",
      sku: "KMP-TRM-MIO",
      barcode: "8990007000020",
      category: "Kampas Rem",
      brand: "Aspira",
      variant: "Mio / Jupiter",
      costPrice: 28000,
      sellPrice: 40000,
      stock: 3,
      unit: "set",
      minStock: 5,
      description: "Kampas rem tromol belakang untuk Yamaha Mio dan Jupiter.",
    },
    // Lampu
    {
      name: "Lampu Depan LED Motor",
      sku: "LMP-LED-H6",
      barcode: "8990005000019",
      category: "Lampu",
      brand: "Osram",
      variant: "Socket H6 AC/DC",
      costPrice: 32000,
      sellPrice: 48000,
      stock: 12,
      unit: "pcs",
      minStock: 4,
      description: "Bohlam LED hemat daya cahaya putih terang untuk bebek & matic.",
    },
    // Aki
    {
      name: "Aki Kering MF GTZ5S",
      sku: "AKI-GS-GTZ5S",
      barcode: "8990006000016",
      category: "Aki",
      brand: "GS Astra",
      variant: "12V 3.5Ah",
      costPrice: 165000,
      sellPrice: 215000,
      stock: 5,
      unit: "unit",
      minStock: 3,
      description: "Aki bebas perawatan untuk Beat, Vario 110, Mio M3, Supra X 125.",
    },
    // Ban Luar & Ban Dalam
    {
      name: "Ban Luar Tubeless",
      sku: "BAN-FDR-8090-14",
      barcode: "8990004000012",
      category: "Ban Luar",
      brand: "FDR",
      variant: "80/90-14",
      costPrice: 155000,
      sellPrice: 195000,
      stock: 6,
      unit: "pcs",
      minStock: 3,
      description: "Ban luar tubeless ring 14 ukuran depan motor matic.",
    },
    {
      name: "Ban Dalam Motor",
      sku: "BND-IRC-7090-14",
      barcode: "8990004000029",
      category: "Ban Dalam",
      brand: "IRC",
      variant: "70/90-14",
      costPrice: 28000,
      sellPrice: 40000,
      stock: 12,
      unit: "pcs",
      minStock: 4,
      description: "Ban dalam karet tebal ukuran 70/90 ring 14.",
    },
    // Obeng dan Peralatan Bengkel
    {
      name: "Obeng Plus Minus Bolak-Balik",
      sku: "PRK-OBG-2WAY",
      barcode: "8990003000015",
      category: "Obeng dan Peralatan Bengkel",
      brand: "Tekiro",
      variant: "PH2 / 6mm",
      costPrice: 22000,
      sellPrice: 32000,
      stock: 9,
      unit: "pcs",
      minStock: 3,
      description: "Obeng 2 arah gagang karet anti slip kualitas bengkel.",
    },
    // Aksesoris Motor
    {
      name: "Spion Standar Drat 14",
      sku: "AKS-SPN-D14",
      barcode: "8990008000010",
      category: "Aksesoris Motor",
      brand: "EMGI",
      variant: "Honda Drat 14",
      costPrice: 27000,
      sellPrice: 40000,
      stock: 8,
      unit: "pasang",
      minStock: 3,
      description: "Sepasang kaca spion standar tangkai hitam drat Honda.",
    },
    // Busi
    {
      name: "Busi Standard",
      sku: "BSI-NGK-C7HSA",
      barcode: "8990010000013",
      category: "Busi",
      brand: "NGK",
      variant: "C7HSA",
      costPrice: 13000,
      sellPrice: 20000,
      stock: 30,
      unit: "pcs",
      minStock: 10,
      description: "Busi NGK C7HSA untuk motor bebek & matic standar.",
    },
    {
      name: "Busi Standard",
      sku: "BSI-DNS-U22FSU",
      barcode: "8990010000020",
      category: "Busi",
      brand: "Denso",
      variant: "U22FS-U",
      costPrice: 12500,
      sellPrice: 19000,
      stock: 25,
      unit: "pcs",
      minStock: 8,
      description: "Busi Denso U22FS-U cocok untuk motor bebek & matic.",
    },
  ];

  for (const item of initialProducts) {
    const categoryId = categoryMap.get(item.category);
    if (!categoryId) continue;

    const existing = await prisma.product.findUnique({ where: { sku: item.sku } });
    if (!existing) {
      const created = await prisma.product.create({
        data: {
          name: item.name,
          sku: item.sku,
          barcode: item.barcode,
          categoryId,
          brand: item.brand,
          variant: item.variant,
          costPrice: item.costPrice,
          sellPrice: item.sellPrice,
          stock: item.stock,
          unit: item.unit,
          minStock: item.minStock,
          description: item.description,
          isActive: true,
        },
      });

      await prisma.stockMovement.create({
        data: {
          productId: created.id,
          userId: admin.id,
          type: StockMovementType.INITIAL,
          quantityChange: item.stock,
          stockBefore: 0,
          stockAfter: item.stock,
          notes: "Stok awal inisialisasi WGarage",
        },
      });
    }
  }

  // 5. Seed Transaksi Penjualan Awal (berbagai hari & metode bayar agar grafik & riwayat langsung hidup)
  const existingTrxCount = await prisma.transaction.count();
  if (existingTrxCount === 0) {
    const allProducts = await prisma.product.findMany();
    const bySku = new Map(allProducts.map((p) => [p.sku, p]));

    const sampleOrders: Array<{
      daysAgo: number;
      hour: number;
      minute: number;
      cashierId: string;
      method: PaymentMethod;
      notes?: string;
      items: Array<{ sku: string; qty: number }>;
    }> = [
      {
        daysAgo: 0,
        hour: 9,
        minute: 15,
        cashierId: cashier.id,
        method: PaymentMethod.CASH,
        notes: "Servis ringan Beat",
        items: [
          { sku: "OLI-YML-08L", qty: 2 },
          { sku: "BTM-BAUT-10", qty: 5 },
        ],
      },
      {
        daysAgo: 0,
        hour: 13,
        minute: 40,
        cashierId: cashier.id,
        method: PaymentMethod.QRIS,
        items: [
          { sku: "AKI-GS-GTZ5S", qty: 1 },
          { sku: "BSI-NGK-C7HSA", qty: 2 },
        ],
      },
      {
        daysAgo: 1,
        hour: 11,
        minute: 20,
        cashierId: cashier.id,
        method: PaymentMethod.CASH,
        items: [
          { sku: "BAN-FDR-8090-14", qty: 1 },
          { sku: "BND-IRC-7090-14", qty: 1 },
        ],
      },
      {
        daysAgo: 2,
        hour: 15,
        minute: 5,
        cashierId: admin.id,
        method: PaymentMethod.TRANSFER,
        items: [
          { sku: "OLI-MPX1-08L", qty: 3 },
          { sku: "KMP-DSP-BEAT", qty: 2 },
        ],
      },
      {
        daysAgo: 3,
        hour: 10,
        minute: 30,
        cashierId: cashier.id,
        method: PaymentMethod.CASH,
        items: [
          { sku: "LMP-LED-H6", qty: 2 },
          { sku: "BSI-DNS-U22FSU", qty: 2 },
        ],
      },
      {
        daysAgo: 4,
        hour: 16,
        minute: 10,
        cashierId: cashier.id,
        method: PaymentMethod.QRIS,
        items: [
          { sku: "OLI-YML-1L", qty: 2 },
          { sku: "AKS-SPN-D14", qty: 1 },
        ],
      },
      {
        daysAgo: 5,
        hour: 14,
        minute: 45,
        cashierId: cashier.id,
        method: PaymentMethod.CASH,
        items: [
          { sku: "PRK-OBG-2WAY", qty: 1 },
          { sku: "BTM-BAUT-08", qty: 10 },
          { sku: "BTM-MUR-08", qty: 10 },
        ],
      },
      {
        daysAgo: 6,
        hour: 11,
        minute: 50,
        cashierId: admin.id,
        method: PaymentMethod.CASH,
        items: [
          { sku: "OLI-YML-08L", qty: 3 },
          { sku: "BSI-NGK-C7HSA", qty: 3 },
        ],
      },
      {
        daysAgo: 10,
        hour: 10,
        minute: 15,
        cashierId: cashier.id,
        method: PaymentMethod.TRANSFER,
        items: [
          { sku: "BAN-FDR-8090-14", qty: 1 },
          { sku: "OLI-MPX1-08L", qty: 2 },
        ],
      },
      {
        daysAgo: 14,
        hour: 15,
        minute: 25,
        cashierId: cashier.id,
        method: PaymentMethod.CASH,
        items: [
          { sku: "AKI-GS-GTZ5S", qty: 1 },
          { sku: "LMP-LED-H6", qty: 1 },
        ],
      },
      {
        daysAgo: 20,
        hour: 12,
        minute: 5,
        cashierId: cashier.id,
        method: PaymentMethod.QRIS,
        items: [
          { sku: "KMP-DSP-BEAT", qty: 3 },
          { sku: "BTM-BAUT-10", qty: 8 },
        ],
      },
    ];

    const dayCounter = new Map<string, number>();

    for (const order of sampleOrders) {
      const target = new Date();
      target.setDate(target.getDate() - order.daysAgo);
      target.setHours(order.hour, order.minute, 0, 0);

      const dateCode = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Jakarta",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      })
        .format(target)
        .replace(/-/g, "");

      const seq = (dayCounter.get(dateCode) ?? 0) + 1;
      dayCounter.set(dateCode, seq);
      const trxNumber = `WG-${dateCode}-${String(seq).padStart(4, "0")}`;

      let total = new Prisma.Decimal(0);
      const preparedItems: Array<{
        productId: string;
        productName: string;
        productSku: string;
        productVariant: string | null;
        productUnit: string;
        quantity: number;
        unitPrice: Prisma.Decimal;
        costPrice: Prisma.Decimal;
        subtotal: Prisma.Decimal;
      }> = [];

      for (const reqItem of order.items) {
        const prod = bySku.get(reqItem.sku);
        if (!prod) continue;
        const sub = prod.sellPrice.mul(reqItem.qty);
        total = total.add(sub);
        preparedItems.push({
          productId: prod.id,
          productName: prod.name,
          productSku: prod.sku,
          productVariant: prod.variant,
          productUnit: prod.unit,
          quantity: reqItem.qty,
          unitPrice: prod.sellPrice,
          costPrice: prod.costPrice,
          subtotal: sub,
        });
      }

      if (preparedItems.length === 0) continue;

      const paid =
        order.method === PaymentMethod.CASH
          ? total.add(new Prisma.Decimal(10000))
          : total;
      const change = paid.sub(total);

      await prisma.transaction.create({
        data: {
          transactionNumber: trxNumber,
          cashierId: order.cashierId,
          totalAmount: total,
          paidAmount: paid,
          changeAmount: change,
          paymentMethod: order.method,
          status: TransactionStatus.COMPLETED,
          notes: order.notes ?? null,
          createdAt: target,
          updatedAt: target,
          items: {
            create: preparedItems,
          },
        },
      });
    }

    console.log(`Seed ${sampleOrders.length} transaksi sampel berhasil ditambahkan!`);
  }

  console.log("Seed database WGarage selesai!");
}

main()
  .catch((e) => {
    console.error("Gagal melakukan seed database:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
