import React from "react";

export default function PosLoading() {
  return (
    <div className="grid gap-4 lg:grid-cols-12 animate-pulse">
      <div className="lg:col-span-8 space-y-4">
        <div className="h-24 rounded-xl border border-slate-200 bg-white" />
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-32 rounded-xl border border-slate-200 bg-white" />
          ))}
        </div>
      </div>
      <div className="lg:col-span-4 h-[520px] rounded-xl border border-slate-200 bg-white" />
    </div>
  );
}
