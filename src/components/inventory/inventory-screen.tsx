"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { useQuery } from "@tanstack/react-query";
import { Plus, Search, TriangleAlert, ChevronLeft, ChevronRight } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { MedicineDrawer } from "./medicine-drawer";
import { MedicineTable } from "./medicine-table";
import { StatusChips } from "./status-chips";
import { getSellableQty, getStockStatus, type InventoryMedicine } from "@/types/inventory";

const PAGE_SIZE = 20;

export function InventoryScreen() {
  const t = useTranslations("inventory");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<InventoryMedicine | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<InventoryMedicine | null>(null);
  const [page, setPage] = useState(1);

  async function handleDelete() {
    if (!deleteTarget) return;
    const supabase = createClient();
    await supabase.from("medicines").delete().eq("id", deleteTarget.id);
    setDeleteTarget(null);
    refetch();
  }

  const { data: medicines = [], isLoading, error, refetch } = useQuery({
    queryKey: ["inventory", search, statusFilter],
    queryFn: async () => {
      const supabase = createClient();
      let query = supabase
        .from("medicines")
        .select(
          `id, brand_name, generic_name, strength, form, manufacturer,
           unit_label, reorder_level, mrp, show_on_website, show_mrp,
           category_id, categories(name_en, name_hi),
           medicine_batches(id, batch_number, expiry_month, expiry_year, quantity)`
        )
        .order("brand_name", { ascending: true });

      if (search.trim()) {
        query = query.or(
          `brand_name.ilike.%${search}%,generic_name.ilike.%${search}%,manufacturer.ilike.%${search}%`
        );
      }
      const { data, error } = await query;
      if (error) throw error;
      const normalized = (data ?? []).map((m: any) => ({
        ...m,
        categories: Array.isArray(m.categories) ? m.categories[0] ?? null : m.categories,
      }));

      return normalized as InventoryMedicine[];
    },
  });

  const filteredMedicines = medicines.filter((m) => {
    if (statusFilter === "all") return true;
    const sellable = getSellableQty(m.medicine_batches);
    const status = getStockStatus(sellable, m.reorder_level);
    return status === statusFilter;
  });

  // Reset page on search/status change
  useEffect(() => {
    setPage(1);
  }, [search, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredMedicines.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedMedicines = filteredMedicines.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  if (error) {
    return (
      <div className="bg-white/80 backdrop-blur rounded-2xl border border-slate-200/80 p-8 text-center">
        <div className="w-11 h-11 mx-auto rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mb-3">
          <TriangleAlert size={20} />
        </div>
        <p className="text-[14px] text-rose-600">{t("loadFailed")}</p>
        <button
          onClick={() => refetch()}
          className="mt-4 px-4 h-9 rounded-xl bg-[#0e7a53] text-white text-[13px] font-medium hover:bg-[#0c6a48] shadow-[0_4px_12px_rgba(14,122,83,0.25)] transition-colors"
        >
          {t("retry")}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[240px]">
          <Search
            size={16}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t("searchPlaceholder")}
            className="w-full h-10 pl-10 pr-3 rounded-xl border border-slate-200 bg-white/80 backdrop-blur text-[14px] text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/25 focus:border-emerald-500 transition"
          />
        </div>
        <button
          onClick={() => {
            setEditing(null);
            setDrawerOpen(true);
          }}
          className="h-10 px-4 rounded-xl bg-[#0e7a53] text-white text-[14px] font-medium hover:bg-[#0c6a48] inline-flex items-center gap-1.5 shadow-[0_4px_12px_rgba(14,122,83,0.25)] transition-colors"
        >
          <Plus size={16} />
          {t("addMedicine")}
        </button>
      </div>

      <StatusChips
        medicines={medicines}
        value={statusFilter}
        onChange={setStatusFilter}
      />

      <MedicineTable
        medicines={pagedMedicines}
        loading={isLoading}
        onEdit={(m) => {
          setEditing(m);
          setDrawerOpen(true);
        }}
        onDelete={(m) => setDeleteTarget(m)}
      />

      {/* Pagination */}
      {!isLoading && filteredMedicines.length > PAGE_SIZE && (
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <p className="text-[13px] text-slate-500">
            Showing {(safePage - 1) * PAGE_SIZE + 1}–
            {Math.min(safePage * PAGE_SIZE, filteredMedicines.length)} of{" "}
            {filteredMedicines.length}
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

      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-[rgba(2,50,52,0.45)] backdrop-blur-sm"
            onClick={() => setDeleteTarget(null)}
          />
          <div className="relative bg-white rounded-2xl p-5 w-full max-w-[400px] shadow-[0_20px_48px_rgba(16,35,31,0.20)] border border-slate-200/80">
            <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center mb-3">
              <TriangleAlert size={18} />
            </div>
            <h3 className="text-[16px] font-semibold text-slate-900">
              Delete medicine?
            </h3>
            <p className="text-[13px] text-slate-500 mt-2">
              <span className="font-medium text-slate-700">
                {deleteTarget.brand_name}
              </span>{" "}
              — its batches and stock will be removed. This cannot be undone.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                onClick={() => setDeleteTarget(null)}
                className="h-9 px-3.5 rounded-xl border border-slate-200 bg-white text-[13px] text-slate-700 hover:bg-slate-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                className="h-9 px-3.5 rounded-xl bg-rose-600 text-white text-[13px] font-medium hover:bg-rose-700 transition-colors"
              >
                Delete medicine
              </button>
            </div>
          </div>
        </div>
      )}

      <MedicineDrawer
        open={drawerOpen}
        medicine={editing}
        onClose={() => {
          setDrawerOpen(false);
          setEditing(null);
        }}
        onSaved={() => refetch()}
      />
    </div>
  );
}