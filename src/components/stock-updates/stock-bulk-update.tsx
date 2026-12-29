"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useQuery } from "@tanstack/react-query";
import { Search, Save, Plus, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useToast } from "@/components/ui/toast";
import { useQueryClient } from "@tanstack/react-query";

type Mode = "add" | "remove" | "set";
type Reason = "purchase" | "sale" | "expired_removed" | "correction" | "other";

type Row = {
  medicine: any;
  mode: Mode;
  amount: number;
  batchId: string | null;
  reason: Reason;
};

export function StockBulkUpdate({ onSaved }: { onSaved: () => void }) {
  const t = useTranslations("stockUpdates");
  const qc = useQueryClient();
  const toast = useToast();
  const [search, setSearch] = useState("");
  const [rows, setRows] = useState<Row[]>([]);
  const [saving, setSaving] = useState(false);

  const { data: medicines = [] } = useQuery({
    queryKey: ["bulk-search", search],
    queryFn: async () => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("medicines")
        .select(
          `id, brand_name, strength, unit_label,
           medicine_batches(id, batch_number, expiry_month, expiry_year, quantity)`
        )
        .ilike("brand_name", `%${search}%`)
        .order("brand_name")
        .limit(20);
      if (error) throw error;
      return data ?? [];
    },
    enabled: search.trim().length >= 2,
  });

  function addMedicine(m: any) {
    if (rows.some((r) => r.medicine.id === m.id)) return;
    setRows((prev) => [
      ...prev,
      {
        medicine: m,
        mode: "add",
        amount: 0,
        batchId: m.medicine_batches?.[0]?.id ?? null,
        reason: "purchase",
      },
    ]);
    setSearch("");
  }

  function update(idx: number, patch: Partial<Row>) {
    setRows((prev) => {
      const next = [...prev];
      next[idx] = { ...next[idx], ...patch };
      return next;
    });
  }

  async function saveAll() {
    setSaving(true);
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    for (const row of rows) {
      const batch = row.medicine.medicine_batches.find(
        (b: any) => b.id === row.batchId
      );
      if (!batch) continue;
      const oldQty = batch.quantity;
      let newQty = oldQty;
      if (row.mode === "add") newQty = oldQty + Number(row.amount);
      else if (row.mode === "remove")
        newQty = Math.max(0, oldQty - Number(row.amount));
      else newQty = Number(row.amount);

      await supabase
        .from("medicine_batches")
        .update({ quantity: newQty })
        .eq("id", batch.id);

      await supabase.from("stock_changes").insert({
        medicine_id: row.medicine.id,
        batch_id: batch.id,
        old_quantity: oldQty,
        new_quantity: newQty,
        reason: row.reason,
        changed_by: user?.id ?? null,
      });
    }

    setSaving(false);
    setRows([]);

    await qc.invalidateQueries({ queryKey: ["publish-status"] });
    toast.success(t("saved"));
    onSaved();
  }

  return (
    <div className="space-y-3">
      {/* Search */}
      <div className="relative">
        <Search
          size={16}
          className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
        />
        <input
          type="search"
          autoFocus
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t("searchPlaceholder")}
          className="w-full h-11 pl-10 pr-3 rounded-xl border border-slate-200 bg-white/80 backdrop-blur text-[14px] text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/25 focus:border-emerald-500 transition"
        />
      </div>

      {/* Search results dropdown */}
      {search.trim().length >= 2 && medicines.length > 0 && (
        <div className="bg-white/95 backdrop-blur rounded-2xl border border-slate-200/80 shadow-[0_8px_24px_rgba(16,35,31,0.08)] divide-y divide-slate-100 max-h-[280px] overflow-auto">
          {medicines.map((m: any) => (
            <button
              key={m.id}
              onClick={() => addMedicine(m)}
              className="w-full text-left px-4 py-3 hover:bg-emerald-50/60 flex items-center justify-between transition-colors"
            >
              <div>
                <div className="text-[14px] font-medium text-slate-800">
                  {m.brand_name} {m.strength ?? ""}
                </div>
                <div className="text-[12px] text-slate-400">
                  {m.medicine_batches.reduce(
                    (s: number, b: any) => s + b.quantity,
                    0
                  )}{" "}
                  {m.unit_label}
                </div>
              </div>
              <span className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
                <Plus size={15} />
              </span>
            </button>
          ))}
        </div>
      )}

      {/* Update list */}
      {rows.length === 0 ? (
        <div className="bg-white/80 backdrop-blur rounded-2xl border border-slate-200/80 p-10 text-center">
          <p className="text-[14px] text-slate-400">{t("bulkEmpty")}</p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {rows.map((row, idx) => {
            const batch = row.medicine.medicine_batches.find(
              (b: any) => b.id === row.batchId
            );
            const oldQty = batch?.quantity ?? 0;
            let preview = oldQty;
            if (row.mode === "add") preview = oldQty + Number(row.amount);
            else if (row.mode === "remove")
              preview = Math.max(0, oldQty - Number(row.amount));
            else preview = Number(row.amount);

            return (
              <div
                key={row.medicine.id}
                className="bg-white/80 backdrop-blur rounded-2xl border border-slate-200/80 p-4 shadow-[0_1px_3px_rgba(16,35,31,0.04)]"
              >
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <div className="text-[14px] font-semibold text-slate-900">
                      {row.medicine.brand_name} {row.medicine.strength ?? ""}
                    </div>
                    <div className="text-[12px] text-slate-500 mt-0.5">
                      {t("current")}: {oldQty} {row.medicine.unit_label}
                    </div>
                  </div>
                  <button
                    onClick={() => setRows(rows.filter((_, i) => i !== idx))}
                    className="p-1.5 rounded-xl text-rose-500 hover:bg-rose-50 transition-colors"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>

                <div className="grid grid-cols-12 gap-2 items-center">
                  <select
                    value={row.batchId ?? ""}
                    onChange={(e) => update(idx, { batchId: e.target.value })}
                    className="col-span-4 h-10 px-3 rounded-xl border border-slate-200 text-[13px] bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/25 focus:border-emerald-500 transition"
                  >
                    {row.medicine.medicine_batches.map((b: any) => (
                      <option key={b.id} value={b.id}>
                        {b.batch_number || "—"} · {b.expiry_month}/{b.expiry_year}
                      </option>
                    ))}
                  </select>
                  <select
                    value={row.mode}
                    onChange={(e) =>
                      update(idx, { mode: e.target.value as Mode })
                    }
                    className="col-span-2 h-10 px-2.5 rounded-xl border border-slate-200 text-[13px] bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/25 focus:border-emerald-500 transition"
                  >
                    <option value="add">{t("modes.add")}</option>
                    <option value="remove">{t("modes.remove")}</option>
                    <option value="set">{t("modes.set")}</option>
                  </select>
                  <input
                    type="number"
                    min={0}
                    value={row.amount}
                    onChange={(e) =>
                      update(idx, { amount: Number(e.target.value) })
                    }
                    className="col-span-2 h-10 px-3 rounded-xl border border-slate-200 text-[13px] bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/25 focus:border-emerald-500 transition"
                  />
                  <select
                    value={row.reason}
                    onChange={(e) =>
                      update(idx, { reason: e.target.value as Reason })
                    }
                    className="col-span-4 h-10 px-3 rounded-xl border border-slate-200 text-[13px] bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/25 focus:border-emerald-500 transition"
                  >
                    <option value="purchase">{t("reasons.purchase")}</option>
                    <option value="sale">{t("reasons.sale")}</option>
                    <option value="expired_removed">{t("reasons.expired")}</option>
                    <option value="correction">{t("reasons.correction")}</option>
                    <option value="other">{t("reasons.other")}</option>
                  </select>
                </div>

                <div className="mt-3">
                  <span className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-emerald-50 border border-emerald-200/80 text-[13px] text-emerald-700">
                    {oldQty} →
                    <span className="font-semibold text-emerald-900">{preview}</span>
                  </span>
                </div>
              </div>
            );
          })}

          {/* Sticky save bar */}
          <div className="sticky bottom-4 bg-white/95 backdrop-blur rounded-2xl border border-slate-200/80 p-3 flex items-center justify-between shadow-[0_12px_32px_rgba(16,35,31,0.12)]">
            <span className="text-[14px] text-slate-600">
              {t("itemsChanged", { count: rows.length })}
            </span>
            <button
              onClick={saveAll}
              disabled={saving}
              className="h-10 px-5 rounded-xl bg-[#0e7a53] text-white text-[14px] font-medium hover:bg-[#0c6a48] disabled:opacity-60 inline-flex items-center gap-1.5 shadow-[0_4px_12px_rgba(14,122,83,0.25)] transition-colors"
            >
              <Save size={16} />
              {saving ? t("saving") : t("saveChanges")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}