"use client";

import { useTranslations } from "next-intl";
import { useQuery } from "@tanstack/react-query";
import { Package, CircleCheck, TriangleAlert, CircleX, Store, FileBadge, Clock } from "lucide-react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { getSellableQty, getStockStatus } from "@/types/inventory";

const KPI_STYLES = {
  total: "bg-slate-100 text-slate-600",
  available: "bg-emerald-100 text-emerald-700",
  low: "bg-amber-100 text-amber-700",
  out: "bg-rose-100 text-rose-700",
};

export function OverviewScreen() {
  const t = useTranslations("overview");
  const tStatus = useTranslations("status");

  const { data, isLoading } = useQuery({
    queryKey: ["overview"],
    queryFn: async () => {
      const supabase = createClient();
      const [medRes, licRes, updRes, catRes] = await Promise.all([
        supabase
          .from("medicines")
          .select("id, brand_name, reorder_level, medicine_batches(quantity, expiry_month, expiry_year)")
          .eq("show_on_website", true),
        supabase.from("licences").select("*").order("created_at", { ascending: false }).limit(5),
        supabase.from("stock_changes").select("changed_at, medicine_id, medicines(brand_name)").order("changed_at", { ascending: false }).limit(1),
        supabase.from("categories").select("id, name_en, name_hi, icon").order("sort_order").limit(8),
      ]);

      const medicines = medRes.data ?? [];
      let available = 0, low = 0, out = 0;
      for (const m of medicines) {
        const sellable = getSellableQty(m.medicine_batches as any);
        const st = getStockStatus(sellable, m.reorder_level);
        if (st === "out_of_stock") out++;
        else { available++; if (st === "low_stock") low++; }
      }

      return {
        total: medicines.length,
        available,
        low,
        out,
        licences: licRes.data ?? [],
        lastUpdate: updRes.data?.[0] ?? null,
        categories: catRes.data ?? [],
      };
    },
  });

  if (isLoading || !data) {
    return (
      <div className="space-y-3">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-[92px] bg-white/60 backdrop-blur rounded-2xl animate-pulse border border-slate-200" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* KPI row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Link
          href="/inventory"
          className="group bg-white/80 backdrop-blur rounded-2xl border border-slate-200/80 p-4 shadow-[0_1px_3px_rgba(16,35,31,0.04)] hover:shadow-[0_8px_24px_rgba(16,35,31,0.08)] hover:-translate-y-0.5 transition-all"
        >
          <div className="flex items-center gap-3">
            <div className={`w-11 h-11 rounded-2xl flex items-center justify-center ${KPI_STYLES.total} group-hover:scale-105 transition-transform`}>
              <Package size={20} />
            </div>
            <div>
              <div className="text-[13px] text-slate-500">{t("totalMedicines")}</div>
              <div className="text-[28px] font-semibold text-slate-900 leading-tight">
                {data.total.toLocaleString("en-IN")}
              </div>
            </div>
          </div>
        </Link>

        <Link
          href="/inventory?status=in_stock"
          className="group bg-white/80 backdrop-blur rounded-2xl border border-slate-200/80 p-4 shadow-[0_1px_3px_rgba(16,35,31,0.04)] hover:shadow-[0_8px_24px_rgba(16,35,31,0.08)] hover:-translate-y-0.5 transition-all"
        >
          <div className="flex items-center gap-3">
            <div className={`w-11 h-11 rounded-2xl flex items-center justify-center ${KPI_STYLES.available} group-hover:scale-105 transition-transform`}>
              <CircleCheck size={20} />
            </div>
            <div>
              <div className="text-[13px] text-slate-500">{t("available")}</div>
              <div className="text-[28px] font-semibold text-slate-900 leading-tight">
                {data.available.toLocaleString("en-IN")}
              </div>
            </div>
          </div>
        </Link>

        <Link
          href="/inventory?status=low_stock"
          className="group bg-white/80 backdrop-blur rounded-2xl border border-slate-200/80 p-4 shadow-[0_1px_3px_rgba(16,35,31,0.04)] hover:shadow-[0_8px_24px_rgba(16,35,31,0.08)] hover:-translate-y-0.5 transition-all"
        >
          <div className="flex items-center gap-3">
            <div className={`w-11 h-11 rounded-2xl flex items-center justify-center ${KPI_STYLES.low} group-hover:scale-105 transition-transform`}>
              <TriangleAlert size={20} />
            </div>
            <div>
              <div className="text-[13px] text-slate-500">{t("lowStock")}</div>
              <div className="text-[28px] font-semibold text-slate-900 leading-tight">
                {data.low.toLocaleString("en-IN")}
              </div>
            </div>
          </div>
        </Link>

        <Link
          href="/inventory?status=out_of_stock"
          className="group bg-white/80 backdrop-blur rounded-2xl border border-slate-200/80 p-4 shadow-[0_1px_3px_rgba(16,35,31,0.04)] hover:shadow-[0_8px_24px_rgba(16,35,31,0.08)] hover:-translate-y-0.5 transition-all"
        >
          <div className="flex items-center gap-3">
            <div className={`w-11 h-11 rounded-2xl flex items-center justify-center ${KPI_STYLES.out} group-hover:scale-105 transition-transform`}>
              <CircleX size={20} />
            </div>
            <div>
              <div className="text-[13px] text-slate-500">{t("outOfStock")}</div>
              <div className="text-[28px] font-semibold text-slate-900 leading-tight">
                {data.out.toLocaleString("en-IN")}
              </div>
            </div>
          </div>
        </Link>
      </div>

      {/* Licence status + Last update */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="md:col-span-2 bg-white/80 backdrop-blur rounded-2xl border border-slate-200/80 p-5 shadow-[0_1px_3px_rgba(16,35,31,0.04)]">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
                <FileBadge size={17} />
              </div>
              <h3 className="text-[16px] font-semibold text-slate-900">{t("licenceStatus")}</h3>
            </div>
            <Link href="/licences" className="text-[13px] font-medium text-emerald-700 hover:underline">
              {t("manageLicences")}
            </Link>
          </div>
          {data.licences.length === 0 ? (
            <p className="text-[13px] text-slate-400">No licences added.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {data.licences.map((l: any) => (
                <div key={l.id} className="flex items-center justify-between py-2.5">
                  <div>
                    <div className="text-[14px] font-medium text-slate-800">{l.licence_type}</div>
                    <div className="text-[12px] text-slate-400">{l.licence_number}</div>
                  </div>
                  <span className="text-[12px] text-slate-500 bg-slate-100 rounded-full px-2.5 py-0.5">
                    {l.valid_until ?? "—"}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white/80 backdrop-blur rounded-2xl border border-slate-200/80 p-5 shadow-[0_1px_3px_rgba(16,35,31,0.04)] flex flex-col">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center">
              <Clock size={17} />
            </div>
            <h3 className="text-[16px] font-semibold text-slate-900">{t("lastStockUpdate")}</h3>
          </div>
          {data.lastUpdate ? (
            <div>
              <div className="text-[14px] font-medium text-slate-800">
                {(data.lastUpdate as any).medicines?.brand_name ?? "—"}
              </div>
              <div className="text-[12px] text-slate-400 mt-1">
                {new Date((data.lastUpdate as any).changed_at).toLocaleString("en-IN")}
              </div>
            </div>
          ) : (
            <p className="text-[13px] text-slate-400">No stock updates yet.</p>
          )}
          <Link
            href="/stock-updates"
            className="mt-auto pt-4 w-full h-10 rounded-xl bg-[#0e7a53] text-white text-[13px] font-medium inline-flex items-center justify-center hover:bg-[#0c6a48] transition-colors shadow-[0_4px_12px_rgba(14,122,83,0.25)]"
          >
            {t("updateStock")}
          </Link>
        </div>
      </div>

      {/* Categories */}
      <div className="bg-white/80 backdrop-blur rounded-2xl border border-slate-200/80 p-5 shadow-[0_1px_3px_rgba(16,35,31,0.04)]">
        <h3 className="text-[16px] font-semibold text-slate-900 mb-4">{t("medicineCategories")}</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {data.categories.map((c: any) => (
            <Link
              key={c.id}
              href={`/inventory?category=${c.id}`}
              className="group border border-slate-200/80 rounded-xl p-3.5 bg-slate-50/50 hover:bg-white hover:border-emerald-500 hover:shadow-sm transition-all"
            >
              <div className="text-[13px] font-medium text-slate-700 group-hover:text-emerald-700">
                {c.name_en}
              </div>
              <div className="text-[12px] text-slate-400 mt-1">0 medicines</div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}