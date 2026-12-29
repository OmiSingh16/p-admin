"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Search, Clock, Pencil, ListPlus, ChevronLeft, ChevronRight } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { StockUpdateRow } from "./stock-update-row";
import { StockBulkUpdate } from "./stock-bulk-update";
import { StockHistory } from "./stock-history";
import { getSellableQty, getStockStatus, type Batch } from "@/types/inventory";

type Tab = "update" | "bulk" | "history";

type StockMedicine = {
  id: string;
  brand_name: string;
  strength: string | null;
  unit_label: string;
  reorder_level: number;
  category_id: string | null;
  categories: { name_en: string; name_hi: string | null } | null;
  medicine_batches: Batch[];
};

const PAGE_SIZE = 20;

const STATUS_LABEL_KEY: Record<string, string> = {
  in_stock: "inStock",
  low_stock: "lowStock",
  out_of_stock: "outOfStock",
};

const STATUS_STYLE: Record<string, string> = {
  in_stock: "bg-emerald-50 text-emerald-700 border border-emerald-200/80",
  low_stock: "bg-amber-50 text-amber-700 border border-amber-200/80",
  out_of_stock: "bg-rose-50 text-rose-700 border border-rose-200/80",
};

export function StockUpdatesScreen() {
  const t = useTranslations("stockUpdates");
  const tInv = useTranslations("inventory");
  const qc = useQueryClient();
  const [tab, setTab] = useState<Tab>("update");
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState<string>("all");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [page, setPage] = useState(1);

  const { data: medicines = [], isLoading, refetch } = useQuery({
    queryKey: ["stock-medicines", search],
    queryFn: async () => {
      const supabase = createClient();
      let q = supabase
        .from("medicines")
        .select(
          `id, brand_name, strength, unit_label, reorder_level, category_id,
           categories(name_en, name_hi),
           medicine_batches(id, batch_number, expiry_month, expiry_year, quantity)`
        )
        .order("brand_name");
      if (search.trim()) {
        q = q.or(`brand_name.ilike.%${search}%,generic_name.ilike.%${search}%`);
      }
      const { data, error } = await q;
      if (error) throw error;
      return (data ?? []).map((m: any) => ({
        ...m,
        categories: Array.isArray(m.categories) ? m.categories[0] ?? null : m.categories,
      })) as StockMedicine[];
    },
  });

  // unique categories
  const categories = Array.from(
    new Map(
      medicines
        .filter((m) => m.category_id)
        .map((m) => [m.category_id!, m.categories?.name_en ?? "Uncategorized"])
    ).entries()
  );

  const filtered = medicines.filter(
    (m) => catFilter === "all" || m.category_id === catFilter
  );

  // Reset page on search/category change
  useEffect(() => {
    setPage(1);
  }, [search, catFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  async function handleSaved() {
    setEditingId(null);
    await refetch();
    qc.invalidateQueries({ queryKey: ["publish-status"] });
  }

  return (
    <div className="space-y-3">
      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setTab("update")}
          className={`h-9 px-4 rounded-xl text-[13px] font-medium border transition-colors ${
            tab === "update"
              ? "bg-[#0e7a53] text-white border-[#0e7a53] shadow-[0_4px_12px_rgba(14,122,83,0.25)]"
              : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
          }`}
        >
          {t("tabs.update")}
        </button>
        <button
          onClick={() => setTab("bulk")}
          className={`h-9 px-4 rounded-xl text-[13px] font-medium border inline-flex items-center gap-1.5 transition-colors ${
            tab === "bulk"
              ? "bg-[#0e7a53] text-white border-[#0e7a53] shadow-[0_4px_12px_rgba(14,122,83,0.25)]"
              : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
          }`}
        >
          <ListPlus size={14} />
          {t("tabs.bulk")}
        </button>
        <button
          onClick={() => setTab("history")}
          className={`h-9 px-4 rounded-xl text-[13px] font-medium border inline-flex items-center gap-1.5 transition-colors ${
            tab === "history"
              ? "bg-[#0e7a53] text-white border-[#0e7a53] shadow-[0_4px_12px_rgba(14,122,83,0.25)]"
              : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
          }`}
        >
          <Clock size={14} />
          {t("tabs.history")}
        </button>
      </div>

      {tab === "update" && (
        <>
          <div className="relative">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t("searchPlaceholder")}
              className="w-full h-11 pl-10 pr-3 rounded-xl border border-slate-200 bg-white/80 backdrop-blur text-[14px] text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/25 focus:border-emerald-500 transition"
            />
          </div>

          {/* Category filter chips */}
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setCatFilter("all")}
              className={`h-8 px-3 rounded-xl text-[12px] font-medium border transition-colors ${
                catFilter === "all"
                  ? "bg-[#0e7a53] text-white border-[#0e7a53]"
                  : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
              }`}
            >
              All ({medicines.length})
            </button>
            {categories.map(([id, name]) => {
              const count = medicines.filter((m) => m.category_id === id).length;
              return (
                <button
                  key={id}
                  onClick={() => setCatFilter(id)}
                  className={`h-8 px-3 rounded-xl text-[12px] font-medium border transition-colors ${
                    catFilter === id
                      ? "bg-[#0e7a53] text-white border-[#0e7a53]"
                      : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  {name} ({count})
                </button>
              );
            })}
          </div>

          {isLoading && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="h-28 bg-slate-100/80 rounded-2xl animate-pulse" />
              ))}
            </div>
          )}

          {!isLoading && filtered.length === 0 && (
            <div className="bg-white/80 backdrop-blur rounded-2xl border border-slate-200/80 p-10 text-center">
              <p className="text-[14px] text-slate-400">{t("empty")}</p>
            </div>
          )}

          {!isLoading && filtered.length > 0 && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {paged.map((m) => {
                  if (editingId === m.id) {
                    return (
                      <StockUpdateRow
                        key={m.id}
                        medicine={m}
                        onCancel={() => setEditingId(null)}
                        onSaved={handleSaved}
                      />
                    );
                  }
                  const sellable = getSellableQty(m.medicine_batches);
                  const status = getStockStatus(sellable, m.reorder_level);
                  return (
                    <div
                      key={m.id}
                      className="bg-white/80 backdrop-blur rounded-2xl border border-slate-200/80 p-4 flex flex-col shadow-[0_1px_3px_rgba(16,35,31,0.04)] hover:shadow-[0_8px_24px_rgba(16,35,31,0.08)] hover:-translate-y-0.5 transition-all"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-[14px] font-semibold text-slate-900 truncate">
                            {m.brand_name}
                            {m.strength ? ` ${m.strength}` : ""}
                          </div>
                          <div className="text-[13px] text-slate-500 mt-0.5">
                            {sellable} {m.unit_label}
                          </div>
                        </div>
                        <button
                          onClick={() => setEditingId(m.id)}
                          className="p-1.5 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-600 shrink-0 transition-colors"
                          aria-label="Update stock"
                        >
                          <Pencil size={15} />
                        </button>
                      </div>
                      <div className="mt-3">
                        <span
                          className={`inline-flex items-center h-[22px] px-2.5 rounded-full text-[12px] font-medium ${STATUS_STYLE[status]}`}
                        >
                          {tInv(`status.${STATUS_LABEL_KEY[status]}`)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <p className="text-[13px] text-slate-500">
                    Showing {(safePage - 1) * PAGE_SIZE + 1}–
                    {Math.min(safePage * PAGE_SIZE, filtered.length)} of {filtered.length}
                  </p>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      disabled={safePage === 1}
                      className="h-9 px-3 rounded-xl border border-slate-200 bg-white text-[13px] text-slate-700 inline-flex items-center gap-1 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                    >
                      <ChevronLeft size={15} />
                      Prev
                    </button>

                    {Array.from({ length: totalPages }).map((_, i) => {
                      const p = i + 1;
                      // compact page numbers for many pages
                      if (
                        totalPages > 7 &&
                        p !== 1 &&
                        p !== totalPages &&
                        Math.abs(p - safePage) > 1
                      ) {
                        if (p === 2 || p === totalPages - 1) {
                          return (
                            <span key={p} className="px-1 text-slate-400 text-[13px]">
                              …
                            </span>
                          );
                        }
                        return null;
                      }
                      return (
                        <button
                          key={p}
                          onClick={() => setPage(p)}
                          className={`h-9 w-9 rounded-xl text-[13px] font-medium border transition-colors ${
                            p === safePage
                              ? "bg-[#0e7a53] text-white border-[#0e7a53]"
                              : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                          }`}
                        >
                          {p}
                        </button>
                      );
                    })}

                    <button
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                      disabled={safePage === totalPages}
                      className="h-9 px-3 rounded-xl border border-slate-200 bg-white text-[13px] text-slate-700 inline-flex items-center gap-1 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                    >
                      Next
                      <ChevronRight size={15} />
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </>
      )}

      {tab === "bulk" && <StockBulkUpdate onSaved={handleSaved} />}
      {tab === "history" && <StockHistory />}
    </div>
  );
}