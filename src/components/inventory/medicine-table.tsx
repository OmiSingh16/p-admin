"use client";

import { useTranslations } from "next-intl";
import { Eye, EyeOff, Pencil, Trash2 } from "lucide-react";
import {
  getSellableQty,
  getStockStatus,
  type InventoryMedicine,
} from "@/types/inventory";

type Props = {
  medicines: InventoryMedicine[];
  loading: boolean;
  onEdit: (m: InventoryMedicine) => void;
  onDelete: (m: InventoryMedicine) => void;
};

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

const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

function formatExpiry(m: InventoryMedicine): string {
  const unexpired = m.medicine_batches.filter((b) => {
    const now = new Date();
    const key = now.getFullYear() * 12 + (now.getMonth() + 1);
    return b.expiry_year * 12 + b.expiry_month >= key;
  });
  if (unexpired.length === 0) return "—";
  const earliest = unexpired.reduce((a, b) =>
    a.expiry_year * 12 + a.expiry_month < b.expiry_year * 12 + b.expiry_month ? a : b
  );
  return `${MONTHS[earliest.expiry_month - 1]} ${earliest.expiry_year}`;
}

export function MedicineTable({ medicines, loading, onEdit, onDelete }: Props) {
  const t = useTranslations("inventory");

  if (loading) {
    return (
      <div className="bg-white/80 backdrop-blur rounded-2xl border border-slate-200/80 overflow-hidden shadow-[0_1px_3px_rgba(16,35,31,0.04)]">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-[56px] border-b border-slate-100 bg-slate-100/60 animate-pulse" />
        ))}
      </div>
    );
  }

  if (medicines.length === 0) {
    return (
      <div className="bg-white/80 backdrop-blur rounded-2xl border border-slate-200/80 p-10 text-center">
        <p className="text-[16px] font-semibold text-slate-900">{t("empty.title")}</p>
        <p className="text-[13px] text-slate-400 mt-1">{t("empty.subtitle")}</p>
      </div>
    );
  }

  return (
    <div className="bg-white/80 backdrop-blur rounded-2xl border border-slate-200/80 overflow-x-auto shadow-[0_1px_3px_rgba(16,35,31,0.04)]">
      <table className="w-full text-[14px]">
        <thead>
          <tr className="bg-slate-50/80 text-left">
            <th className="px-4 py-3 font-semibold text-[11px] uppercase tracking-wide text-slate-500">{t("columns.medicine")}</th>
            <th className="px-4 py-3 font-semibold text-[11px] uppercase tracking-wide text-slate-500">{t("columns.category")}</th>
            <th className="px-4 py-3 font-semibold text-[11px] uppercase tracking-wide text-slate-500 text-right">{t("columns.quantity")}</th>
            <th className="px-4 py-3 font-semibold text-[11px] uppercase tracking-wide text-slate-500 text-right">{t("columns.mrp")}</th>
            <th className="px-4 py-3 font-semibold text-[11px] uppercase tracking-wide text-slate-500">{t("columns.expiry")}</th>
            <th className="px-4 py-3 font-semibold text-[11px] uppercase tracking-wide text-slate-500">{t("columns.status")}</th>
            <th className="px-4 py-3 font-semibold text-[11px] uppercase tracking-wide text-slate-500">{t("columns.website")}</th>
            <th className="px-4 py-3 font-semibold text-[11px] uppercase tracking-wide text-slate-500 text-right">{t("columns.actions")}</th>
          </tr>
        </thead>
        <tbody>
          {medicines.map((m) => {
            const sellable = getSellableQty(m.medicine_batches);
            const status = getStockStatus(sellable, m.reorder_level);
            return (
              <tr key={m.id} className="border-t border-slate-100 hover:bg-emerald-50/40 transition-colors">
                <td className="px-4 py-3">
                  <div className="font-medium text-slate-900">
                    {m.brand_name}{m.strength ? ` ${m.strength}` : ""}
                  </div>
                  {m.generic_name && (
                    <div className="text-[12px] text-slate-400">{m.generic_name}</div>
                  )}
                </td>
                <td className="px-4 py-3 text-slate-500 text-[13px]">
                  {m.categories?.name_en ?? "—"}
                </td>
                <td className="px-4 py-3 text-right">
                  <span className={`font-medium ${sellable === 0 ? "text-rose-600" : "text-slate-800"}`}>
                    {sellable}
                  </span>{" "}
                  <span className="text-slate-400 text-[13px]">{m.unit_label}</span>
                </td>
                <td className="px-4 py-3 text-right text-slate-600">
                  {m.mrp != null ? `₹${Number(m.mrp).toFixed(2)}` : "—"}
                </td>
                <td className="px-4 py-3 text-slate-500 text-[13px] whitespace-nowrap">
                  {formatExpiry(m)}
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`inline-flex items-center h-[22px] px-2.5 rounded-full text-[12px] font-medium ${STATUS_STYLE[status]}`}
                  >
                    {t(`status.${STATUS_LABEL_KEY[status]}`)}
                  </span>
                </td>
                <td className="px-4 py-3">
                  {m.show_on_website ? (
                    <span className="inline-flex w-7 h-7 rounded-lg bg-emerald-50 items-center justify-center">
                      <Eye size={15} className="text-emerald-600" aria-label="Shown" />
                    </span>
                  ) : (
                    <span className="inline-flex w-7 h-7 rounded-lg bg-slate-100 items-center justify-center">
                      <EyeOff size={15} className="text-slate-400" aria-label="Hidden" />
                    </span>
                  )}
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center justify-end gap-1.5">
                    <button
                      onClick={() => onEdit(m)}
                      className="p-1.5 rounded-xl bg-slate-50 hover:bg-emerald-50 text-slate-600 hover:text-emerald-700 transition-colors"
                      aria-label="Edit"
                    >
                      <Pencil size={15} />
                    </button>
                    <button
                      onClick={() => onDelete(m)}
                      className="p-1.5 rounded-xl bg-slate-50 hover:bg-rose-50 text-rose-500 transition-colors"
                      aria-label="Delete"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}