import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth-guard";

type RangeType = "week" | "month" | "year" | "custom";

interface AggRow {
  bucket: string;
  revenue: string | number;
  cnt: bigint | number;
}

function getJakartaDateStr(date: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

function formatShortDateId(dateStr: string): string {
  const d = new Date(`${dateStr}T12:00:00+07:00`);
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    timeZone: "Asia/Jakarta",
  }).format(d);
}

function formatMonthId(yearMonth: string): string {
  const d = new Date(`${yearMonth}-15T12:00:00+07:00`);
  return new Intl.DateTimeFormat("id-ID", {
    month: "short",
    timeZone: "Asia/Jakarta",
  }).format(d);
}

export async function GET(request: NextRequest) {
  const { errorResponse } = await requireApiAuth(["ADMIN"]);
  if (errorResponse) return errorResponse;

  const sp = request.nextUrl.searchParams;
  const rangeParam = (sp.get("range") ?? "week") as RangeType;
  const range: RangeType = ["week", "month", "year", "custom"].includes(rangeParam)
    ? rangeParam
    : "week";
  const startDateParam = sp.get("startDate") ?? "";
  const endDateParam = sp.get("endDate") ?? "";

  const todayDateStr = getJakartaDateStr(new Date());
  const todayEnd = new Date(`${todayDateStr}T23:59:59.999+07:00`);
  let startDate: Date;
  let endDate: Date = todayEnd;

  if (range === "week") {
    startDate = new Date(`${todayDateStr}T00:00:00+07:00`);
    startDate.setUTCDate(startDate.getUTCDate() - 6);
  } else if (range === "month") {
    startDate = new Date(`${todayDateStr}T00:00:00+07:00`);
    startDate.setUTCDate(startDate.getUTCDate() - 29);
  } else if (range === "year") {
    const year = todayDateStr.slice(0, 4);
    startDate = new Date(`${year}-01-01T00:00:00+07:00`);
    endDate = new Date(`${year}-12-31T23:59:59.999+07:00`);
  } else {
    const s =
      startDateParam && /^\d{4}-\d{2}-\d{2}$/.test(startDateParam)
        ? startDateParam
        : todayDateStr;
    const e =
      endDateParam && /^\d{4}-\d{2}-\d{2}$/.test(endDateParam)
        ? endDateParam
        : s;
    startDate = new Date(`${s}T00:00:00+07:00`);
    endDate = new Date(`${e}T23:59:59.999+07:00`);
    if (startDate > endDate) {
      const tmp = startDate;
      startDate = endDate;
      endDate = tmp;
    }
  }

  const points: Array<{ label: string; revenue: number; count: number }> = [];

  if (range === "year") {
    const year = todayDateStr.slice(0, 4);
    const rows = await prisma.$queryRaw<AggRow[]>`
      SELECT
        DATE_FORMAT(DATE_ADD(createdAt, INTERVAL 7 HOUR), '%Y-%m') AS bucket,
        COALESCE(SUM(totalAmount), 0) AS revenue,
        COUNT(*) AS cnt
      FROM Transaction
      WHERE status = 'COMPLETED'
        AND createdAt >= ${startDate}
        AND createdAt <= ${endDate}
      GROUP BY bucket
      ORDER BY bucket ASC
    `;

    const rowMap = new Map(
      rows.map((r) => [r.bucket, { revenue: Number(r.revenue), count: Number(r.cnt) }])
    );

    for (let m = 1; m <= 12; m++) {
      const ym = `${year}-${String(m).padStart(2, "0")}`;
      const val = rowMap.get(ym) ?? { revenue: 0, count: 0 };
      points.push({
        label: formatMonthId(ym),
        revenue: val.revenue,
        count: val.count,
      });
    }
  } else {
    const rows = await prisma.$queryRaw<AggRow[]>`
      SELECT
        DATE_FORMAT(DATE_ADD(createdAt, INTERVAL 7 HOUR), '%Y-%m-%d') AS bucket,
        COALESCE(SUM(totalAmount), 0) AS revenue,
        COUNT(*) AS cnt
      FROM Transaction
      WHERE status = 'COMPLETED'
        AND createdAt >= ${startDate}
        AND createdAt <= ${endDate}
      GROUP BY bucket
      ORDER BY bucket ASC
    `;

    const rowMap = new Map(
      rows.map((r) => [r.bucket, { revenue: Number(r.revenue), count: Number(r.cnt) }])
    );

    const cursor = new Date(startDate);
    let safety = 0;
    while (cursor <= endDate && safety < 366) {
      const dateStr = getJakartaDateStr(cursor);
      const val = rowMap.get(dateStr) ?? { revenue: 0, count: 0 };
      points.push({
        label: formatShortDateId(dateStr),
        revenue: val.revenue,
        count: val.count,
      });
      cursor.setUTCDate(cursor.getUTCDate() + 1);
      safety++;
    }
  }

  const totalRevenue = points.reduce((sum, p) => sum + p.revenue, 0);
  const totalCount = points.reduce((sum, p) => sum + p.count, 0);

  return NextResponse.json({
    data: {
      points,
      totalRevenue,
      totalCount,
    },
  });
}
