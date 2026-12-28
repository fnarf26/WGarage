"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Calendar, Loader2, TrendingUp } from "lucide-react";
import { formatNumber, formatRupiah } from "@/lib/format";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export interface RevenuePoint {
  label: string;
  revenue: number;
  count: number;
}

type RangeType = "week" | "month" | "year" | "custom";

const RANGE_OPTIONS: Array<{ value: RangeType; label: string }> = [
  { value: "week", label: "Minggu" },
  { value: "month", label: "Bulan" },
  { value: "year", label: "Tahun" },
  { value: "custom", label: "Rentang" },
];

interface RevenueChartCardProps {
  initialPoints: RevenuePoint[];
  initialTotalRevenue: number;
  initialTotalCount: number;
  todayDateStr: string;
  showHistoryLink?: boolean;
}

export function RevenueChartCard({
  initialPoints,
  initialTotalRevenue,
  initialTotalCount,
  todayDateStr,
  showHistoryLink = true,
}: RevenueChartCardProps) {
  const [range, setRange] = useState<RangeType>("week");
  const [startDate, setStartDate] = useState(todayDateStr);
  const [endDate, setEndDate] = useState(todayDateStr);

  const [points, setPoints] = useState<RevenuePoint[]>(initialPoints);
  const [totalRevenue, setTotalRevenue] = useState(initialTotalRevenue);
  const [totalCount, setTotalCount] = useState(initialTotalCount);
  const [isLoading, setIsLoading] = useState(false);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [animateKey, setAnimateKey] = useState(0);
  const isFirstMount = useRef(true);

  useEffect(() => {
    // Hindari fetch duplikat saat mount pertama karena server sudah mengirim data awal 7 hari
    if (isFirstMount.current) {
      isFirstMount.current = false;
      return;
    }

    let ignore = false;
    const controller = new AbortController();

    async function load() {
      setIsLoading(true);
      try {
        const params = new URLSearchParams({ range });
        if (range === "custom") {
          params.set("startDate", startDate);
          params.set("endDate", endDate);
        }
        const res = await fetch(`/api/dashboard/revenue?${params.toString()}`, {
          signal: controller.signal,
        });
        if (!res.ok) return;
        const json = await res.json();
        if (!ignore && json?.data) {
          setPoints(json.data.points);
          setTotalRevenue(json.data.totalRevenue);
          setTotalCount(json.data.totalCount);
          setHoveredIdx(null);
          setAnimateKey((k) => k + 1);
        }
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          console.error("Failed to fetch revenue chart:", err);
        }
      } finally {
        if (!ignore) setIsLoading(false);
      }
    }

    load();
    return () => {
      ignore = true;
      controller.abort();
    };
  }, [range, startDate, endDate]);

  const maxRevenue = useMemo(() => {
    const maxVal = Math.max(...points.map((p) => p.revenue), 0);
    return maxVal > 0 ? maxVal : 100000;
  }, [points]);

  // Dimensi SVG responsif
  const SVG_W = 760;
  const SVG_H = 230;
  const PAD_L = 18;
  const PAD_R = 18;
  const PAD_T = 28;
  const PAD_B = 34;
  const CHART_W = SVG_W - PAD_L - PAD_R;
  const CHART_H = SVG_H - PAD_T - PAD_B;

  const coords = useMemo(() => {
    const n = points.length;
    if (n === 0) return [];
    return points.map((p, idx) => {
      const x =
        n === 1 ? PAD_L + CHART_W / 2 : PAD_L + (idx / (n - 1)) * CHART_W;
      const ratio = p.revenue / maxRevenue;
      const y = PAD_T + CHART_H - ratio * CHART_H;
      return { x, y, ...p };
    });
  }, [points, maxRevenue, CHART_W, CHART_H]);

  const linePath = useMemo(() => {
    if (coords.length === 0) return "";
    if (coords.length === 1) return `M ${coords[0].x} ${coords[0].y}`;
    let d = `M ${coords[0].x} ${coords[0].y}`;
    for (let i = 1; i < coords.length; i++) {
      const prev = coords[i - 1];
      const curr = coords[i];
      const cx = (prev.x + curr.x) / 2;
      d += ` C ${cx} ${prev.y}, ${cx} ${curr.y}, ${curr.x} ${curr.y}`;
    }
    return d;
  }, [coords]);

  const areaPath = useMemo(() => {
    if (coords.length === 0) return "";
    const baseline = PAD_T + CHART_H;
    const first = coords[0];
    const last = coords[coords.length - 1];
    return `${linePath} L ${last.x} ${baseline} L ${first.x} ${baseline} Z`;
  }, [linePath, coords, CHART_H]);

  const activePoint = hoveredIdx !== null ? coords[hoveredIdx] : null;
  const labelStep = points.length > 14 ? Math.ceil(points.length / 8) : points.length > 8 ? 2 : 1;

  return (
    <div className="min-w-0 rounded-xl bg-gradient-to-br from-orange-300/75 via-slate-200/80 to-amber-200/75 p-[1px] shadow-2xs transition-all duration-300 ease-out hover:from-orange-400 hover:via-amber-300 hover:to-orange-300 hover:shadow-[0_10px_24px_-8px_rgba(234,88,12,0.16)]">
      <Card className="group min-w-0 rounded-[11px] border-0 bg-white/95 shadow-none">
        <CardHeader className="p-4 sm:p-5 pb-3">
          <div className="flex flex-col gap-3 sm:gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-lg bg-orange-50 text-orange-600 transition-transform duration-300 group-hover:scale-105">
                <TrendingUp className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <CardTitle className="text-sm sm:text-base">Grafik Pendapatan</CardTitle>
                <CardDescription className="truncate text-xs sm:text-sm">
                  Total{" "}
                  <span className="font-semibold text-slate-900">
                    {formatRupiah(totalRevenue)}
                  </span>{" "}
                  ({formatNumber(totalCount)} transaksi)
                </CardDescription>
              </div>
            </div>

            {/* Kontrol Filter Rentang & Link Riwayat Pendapatan */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
                {RANGE_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setRange(opt.value)}
                    className={`rounded-md px-2 sm:px-2.5 py-1 text-[11px] sm:text-xs font-semibold transition-colors cursor-pointer ${
                      range === opt.value
                        ? "bg-white text-orange-600 shadow-2xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {range === "custom" && (
                <div className="flex w-full sm:w-auto items-center gap-1.5">
                  <div className="relative flex-1 sm:flex-none">
                    <Calendar className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                    <Input
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="h-8 w-full sm:w-[138px] pl-8 text-xs"
                      aria-label="Tanggal mulai"
                    />
                  </div>
                  <span className="text-xs text-slate-400 shrink-0">s/d</span>
                  <Input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="h-8 flex-1 sm:flex-none sm:w-[130px] text-xs"
                    aria-label="Tanggal akhir"
                  />
                </div>
              )}

              {showHistoryLink && (
                <Link href="/revenue" className="ml-auto sm:ml-0">
                  <Button variant="ghost" size="sm" className="h-8 px-2.5 text-xs gap-1 text-slate-600 hover:text-orange-600">
                    Riwayat Pendapatan
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </Link>
              )}
            </div>
          </div>
        </CardHeader>

        <CardContent className="px-3 sm:px-5 pb-4 sm:pb-5 pt-1">
          {/* Container statis dengan tinggi tetap agar grafik tidak pernah loncat/kedut saat hover */}
          <div className="relative w-full">
            {isLoading && (
              <div className="pointer-events-none absolute right-2 top-1 z-20 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-medium text-slate-500 shadow-xs border border-slate-200">
                <Loader2 className="h-3 w-3 animate-spin text-orange-600" />
                Memuat...
              </div>
            )}

            {/* Floating Tooltip (posisi absolut di atas SVG, tidak menggeser layout sama sekali) */}
            <div
              className={`pointer-events-none absolute left-2 sm:left-3 top-0 z-10 flex flex-wrap items-center gap-1.5 sm:gap-3 rounded-lg border border-orange-200/90 bg-white/95 px-2.5 sm:px-3 py-1 sm:py-1.5 text-[11px] sm:text-xs shadow-sm backdrop-blur-xs transition-opacity duration-150 ${
                activePoint ? "opacity-100" : "opacity-0"
              }`}
            >
              <span className="font-semibold text-slate-700">
                {activePoint?.label ?? "-"}
              </span>
              <span className="text-slate-400">·</span>
              <span className="text-slate-500">
                {formatNumber(activePoint?.count ?? 0)} trx
              </span>
              <span className="font-mono font-bold text-orange-600">
                {formatRupiah(activePoint?.revenue ?? 0)}
              </span>
            </div>

            {points.length === 0 ? (
              <div className="flex h-[200px] sm:h-[220px] items-center justify-center rounded-xl border border-dashed border-slate-200 text-sm text-slate-400">
                Tidak ada data untuk rentang yang dipilih.
              </div>
            ) : (
              <div
                key={animateKey}
                className="w-full overflow-hidden pt-2"
                onMouseLeave={() => setHoveredIdx(null)}
              >
                <svg
                  viewBox={`0 0 ${SVG_W} ${SVG_H}`}
                  className="w-full h-[185px] sm:h-[240px] overflow-visible select-none"
                  role="img"
                  aria-label="Grafik pendapatan WGarage"
                >
                  <defs>
                    <linearGradient id="wg-rev-area" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#EA580C" stopOpacity="0.26" />
                      <stop offset="100%" stopColor="#EA580C" stopOpacity="0.01" />
                    </linearGradient>
                  </defs>

                  {/* Grid Garis Horizontal Halus */}
                  {[0, 0.25, 0.5, 0.75, 1].map((t) => {
                    const y = PAD_T + CHART_H * (1 - t);
                    return (
                      <line
                        key={t}
                        x1={PAD_L}
                        y1={y}
                        x2={SVG_W - PAD_R}
                        y2={y}
                        stroke="#E2E8F0"
                        strokeDasharray={t === 0 ? undefined : "4 4"}
                        strokeWidth={1}
                      />
                    );
                  })}

                  {/* Area Gradient */}
                  <path d={areaPath} fill="url(#wg-rev-area)" />

                  {/* Garis Grafik Smooth dengan Animasi Draw */}
                  <path
                    d={linePath}
                    fill="none"
                    stroke="#EA580C"
                    strokeWidth="2.75"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    pathLength={1}
                    style={{
                      strokeDasharray: 1,
                      strokeDashoffset: 0,
                      animation: "wg-draw-line 0.85s ease-out forwards",
                    }}
                  />

                  {/* Garis Panduan Vertikal saat Hover */}
                  {activePoint && (
                    <line
                      x1={activePoint.x}
                      y1={PAD_T}
                      x2={activePoint.x}
                      y2={PAD_T + CHART_H}
                      stroke="#F97316"
                      strokeDasharray="3 3"
                      strokeWidth={1.25}
                    />
                  )}

                  {/* Titik Data & Label Sumbu X */}
                  {coords.map((pt, idx) => {
                    const isHovered = hoveredIdx === idx;
                    const showLabel = idx % labelStep === 0 || idx === coords.length - 1;

                    return (
                      <g key={`${pt.label}-${idx}`} className="pointer-events-none">
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r={isHovered ? 6 : pt.revenue > 0 ? 3.8 : 2.5}
                          fill={isHovered ? "#EA580C" : "#FFFFFF"}
                          stroke="#EA580C"
                          strokeWidth={isHovered ? 2.5 : 2}
                          style={{ transition: "r 120ms ease, fill 120ms ease" }}
                        />

                        {showLabel && (
                          <text
                            x={pt.x}
                            y={SVG_H - 10}
                            textAnchor="middle"
                            className={`text-[11px] font-medium ${
                              isHovered ? "fill-orange-600 font-bold" : "fill-slate-400"
                            }`}
                          >
                            {pt.label}
                          </text>
                        )}
                      </g>
                    );
                  })}

                  {/* Zona Hover Kontinu (tanpa celah) agar tidak pernah flicker saat kursor digeser */}
                  {coords.map((pt, idx) => {
                    const prevX = idx === 0 ? 0 : (coords[idx - 1].x + pt.x) / 2;
                    const nextX =
                      idx === coords.length - 1
                        ? SVG_W
                        : (pt.x + coords[idx + 1].x) / 2;

                    return (
                      <rect
                        key={`hit-${idx}`}
                        x={prevX}
                        y={0}
                        width={Math.max(1, nextX - prevX)}
                        height={SVG_H}
                        fill="transparent"
                        className="cursor-pointer"
                        onMouseEnter={() => setHoveredIdx(idx)}
                        onClick={() => setHoveredIdx(idx)}
                      />
                    );
                  })}
                </svg>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
