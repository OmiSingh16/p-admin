"use client";

import { useTranslations } from "next-intl";
import { useQuery } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";

const REASON_LABEL: Record<string, string> = {
  purchase: "purchase",
  sale: "sale",
  expired_removed: "expired",
  correction: "correction",
  other: "other",
};

const REASON_STYLE: Record<string, string> = {
  purchase: "bg-emerald-50 text-emerald-700 border-emerald-200/80",
  sale: "bg-slate-50 text-slate-600 border-slate-200",
  expired_removed: "bg-rose-50 text-rose-700 border-rose-200/80",
  correction: "bg-amber-50 text-amber-700 border-amber-200/80",
  other: "bg-slate-50 text-slate-500 border-slate-200",
};

export function StockHistory() {
  const t = useTranslations("stockUpdates");

  const { data = [], isLoading } = useQuery({
    queryKey: ["stock-history"],
    queryFn: async () => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("stock_changes")
        .select("id, old_quantity, new_quantity, reason, changed_at, medicines(brand_name, strength, unit_label)")
        .order("changed_at", { ascending: false })
        .limit(100);
      if (error) throw error;
      return data ?? [];
    },
  });

  if (isLoading) {
    return (
      <div className="bg-white/80 backdrop-blur rounded-2xl border border-slate-200/80 overflow-hidden shadow-[0_1px_3px_rgba(16,35,31,0.04)]">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="h-[48px] border-b border-slate-100 bg-slate-100/60 animate-pulse" />
        ))}
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div className="bg-white/80 backdrop-blur rounded-2xl border border-slate-200/80 p-10 text-center">
        <p className="text-[14px] text-slate-400">{t("history.empty")}</p>
      </div>
    );
  }

  return (
    <div className="bg-white/80 backdrop-blur rounded-2xl border border-slate-200/80 overflow-x-auto shadow-[0_1px_3px_rgba(16,35,31,0.04)]">
      <table className="w-full text-[14px]">
        <thead>
          <tr className="bg-slate-50/80 text-left">
            <th className="px-4 py-3 font-semibold text-[11px] uppercase tracking-wide text-slate-500">
              {t("history.columns.date")}
            </th>
            <th className="px-4 py-3 font-semibold text-[11px] uppercase tracking-wide text-slate-500">
              {t("history.columns.medicine")}
            </th>
            <th className="px-4 py-3 font-semibold text-[11px] uppercase tracking-wide text-slate-500 text-right">
              {t("history.columns.old")}
            </th>
            <th className="px-4 py-3 font-semibold text-[11px] uppercase tracking-wide text-slate-500 text-right">
              {t("history.columns.new")}
            </th>
            <th className="px-4 py-3 font-semibold text-[11px] uppercase tracking-wide text-slate-500">
              {t("history.columns.reason")}
            </th>
          </tr>
        </thead>
        <tbody>
          {data.map((row: any) => {
            const diff = (row.new_quantity ?? 0) - (row.old_quantity ?? 0);
            return (
              <tr
                key={row.id}
                className="border-t border-slate-100 hover:bg-emerald-50/40 transition-colors"
              >
                <td className="px-4 py-3 text-slate-500 text-[13px] whitespace-nowrap">
                  {new Date(row.changed_at).toLocaleString("en-IN")}
                </td>
                <td className="px-4 py-3 text-slate-800 font-medium">
                  {row.medicines?.brand_name} {row.medicines?.strength ?? ""}
                </td>
                <td className="px-4 py-3 text-right text-slate-400">
                  {row.old_quantity}
                </td>
                <td className="px-4 py-3 text-right">
                  <span className="font-semibold text-slate-900">
                    {row.new_quantity}
                  </span>
                  {diff !== 0 && (
                    <span
                      className={`ml-2 text-[11px] font-medium ${
                        diff > 0 ? "text-emerald-600" : "text-rose-500"
                      }`}
                    >
                      {diff > 0 ? `+${diff}` : diff}
                    </span>
                  )}
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`inline-flex items-center h-[22px] px-2.5 rounded-full text-[12px] font-medium border ${
                      REASON_STYLE[row.reason] ?? REASON_STYLE.other
                    }`}
                  >
                    {t(`reasons.${REASON_LABEL[row.reason]}`)}
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}