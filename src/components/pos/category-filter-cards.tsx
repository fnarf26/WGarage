"use client";

import React, { useState } from "react";
import { ChevronDown } from "lucide-react";
import { CategoryIcon } from "@/components/pos/category-icon";

export interface CategoryFilterOption {
  id: string;
  name: string;
  count: number;
}

interface CategoryFilterCardsProps {
  categories: CategoryFilterOption[];
  selectedValue: string;
  totalCount: number;
  onSelect: (value: string) => void;
  collapsedLimit?: number;
}

export function CategoryFilterCards({
  categories,
  selectedValue,
  totalCount,
  onSelect,
  collapsedLimit = 5,
}: CategoryFilterCardsProps) {
  const [showAll, setShowAll] = useState(false);

  const hasMore = categories.length > collapsedLimit;
  const primaryCategories = hasMore
    ? categories.slice(0, collapsedLimit)
    : categories;
  const extraCategories = hasMore ? categories.slice(collapsedLimit) : [];

  const renderCategoryButton = (cat: CategoryFilterOption) => {
    const isSelected = selectedValue === cat.id;
    return (
      <button
        key={cat.id}
        type="button"
        onClick={() => onSelect(cat.id)}
        title={cat.name}
        className={`group flex items-center gap-2.5 rounded-xl border p-2.5 text-left transition-all cursor-pointer ${
          isSelected
            ? "border-orange-600 bg-orange-600 text-white shadow-xs"
            : "border-slate-200 bg-slate-50/70 text-slate-700 hover:border-orange-300 hover:bg-white"
        }`}
      >
        <div
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors ${
            isSelected
              ? "bg-white/20 text-white"
              : "bg-white text-orange-600 border border-slate-200/80 group-hover:bg-orange-50"
          }`}
        >
          <CategoryIcon name={cat.name} className="h-4 w-4" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-semibold leading-tight">{cat.name}</p>
          <p
            className={`mt-0.5 text-[11px] leading-none ${
              isSelected ? "text-orange-100" : "text-slate-400"
            }`}
          >
            {cat.count} item
          </p>
        </div>
      </button>
    );
  };

  return (
    <div>
      {/* Baris Utama: Semua + 5 Kategori Pertama */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6">
        <button
          type="button"
          onClick={() => onSelect("ALL")}
          className={`group flex items-center gap-2.5 rounded-xl border p-2.5 text-left transition-all cursor-pointer ${
            selectedValue === "ALL"
              ? "border-slate-900 bg-slate-900 text-white shadow-xs"
              : "border-slate-200 bg-slate-50/70 text-slate-700 hover:border-slate-300 hover:bg-white"
          }`}
        >
          <div
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors ${
              selectedValue === "ALL"
                ? "bg-white/15 text-white"
                : "bg-white text-slate-600 border border-slate-200/80"
            }`}
          >
            <CategoryIcon name="Semua" className="h-4 w-4" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold leading-tight">Semua</p>
            <p
              className={`mt-0.5 text-[11px] leading-none ${
                selectedValue === "ALL" ? "text-slate-300" : "text-slate-400"
              }`}
            >
              {totalCount} item
            </p>
          </div>
        </button>

        {primaryCategories.map(renderCategoryButton)}
      </div>

      {/* Kategori Tambahan dengan Animasi Buka-Tutup Halus */}
      {hasMore && (
        <>
          <div
            aria-hidden={!showAll}
            className={`grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              showAll
                ? "grid-rows-[1fr] opacity-100"
                : "grid-rows-[0fr] opacity-0 pointer-events-none"
            }`}
          >
            <div className="overflow-hidden">
              <div className="grid grid-cols-2 gap-2 pt-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6">
                {extraCategories.map(renderCategoryButton)}
              </div>
            </div>
          </div>

          <div className="flex justify-center pt-2">
            <button
              type="button"
              onClick={() => setShowAll((prev) => !prev)}
              aria-expanded={showAll}
              title={
                showAll
                  ? "Tampilkan lebih sedikit kategori"
                  : "Tampilkan lebih banyak kategori"
              }
              className="inline-flex h-6 items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 text-[11px] font-medium text-slate-500 transition-colors hover:border-slate-300 hover:bg-slate-100 hover:text-slate-800 cursor-pointer"
            >
              <span>
                {showAll
                  ? "Lebih sedikit"
                  : `Lainnya (${categories.length - collapsedLimit})`}
              </span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform duration-300 ${
                  showAll ? "rotate-180" : "rotate-0"
                }`}
              />
            </button>
          </div>
        </>
      )}
    </div>
  );
}
