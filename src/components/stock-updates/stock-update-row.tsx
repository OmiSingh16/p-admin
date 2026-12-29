"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { X, Save } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useToast } from "@/components/ui/toast";
import type { Batch } from "@/types/inventory";
import { useQueryClient } from "@tanstack/react-query";

type Mode = "add" | "remove" | "set";
type Reason = "purchase" | "sale" | "expired_removed" | "correction" | "other";

export function StockUpdateRow({
  medicine,
  onCancel,
  onSaved,
}: {
  medicine: {
    id: string;
    brand_name: string;
    strength: string | null;
    unit_label: string;
    medicine_batches: Batch[];
  };
  onCancel: () => void;
  onSaved: () => void;
}) {
  const t = useTranslations("stockUpdates");
  const qc = useQueryClient();
  const toast = useToast();
  const [batchId, setBatchId] = useState(medicine.medicine_batches[0]?.id ?? "");
  const [mode, setMode] = useState<Mode>("add");
  const [amount, setAmount] = useState(0);
  const [reason, setReason] = useState<Reason>("purchase");
  const [saving, setSaving] = useState(false);

  const batch = medicine.medicine_batches.find((b) => b.id === batchId);
  const oldQty = batch?.quantity ?? 0;

  let preview = oldQty;
  if (mode === "add") preview = oldQty + Number(amount);
  else if (mode === "remove") preview = Math.max(0, oldQty - Number(amount));
  else preview = Number(amount);

  async function save() {
    if (!batch) return;
    if (mode === "remove" && amount > oldQty) {
      toast.error(t("notEnough"));
      return;
    }
    setSaving(true);
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const newQty = Math.max(0, preview);

    const { error } = await supabase
      .from("medicine_batches")
      .update({ quantity: newQty })
      .eq("id", batch.id);

    if (error) {
      setSaving(false);
      toast.error(t("saveFailed"));
      return;
    }

    await supabase.from("stock_changes").insert({
      medicine_id: medicine.id,
      batch_id: batch.id,
      old_quantity: oldQty,
      new_quantity: newQty,
      reason,
      changed_by: user?.id ?? null,
    });

    setSaving(false);
    await qc.invalidateQueries({ queryKey: ["publish-status"] });
    toast.success(t("saved"));
    onSaved();
  }

  return (
    <div className="bg-white/90 backdrop-blur rounded-2xl border border-emerald-500/40 ring-2 ring-emerald-500/15 shadow-[0_12px_32px_rgba(14,122,83,0.12)] p-4 sm:col-span-2 lg:col-span-3">
      <div className="flex items-start justify-between mb-3">
        <div>
          <div className="text-[15px] font-semibold text-slate-900">
            {medicine.brand_name}
            {medicine.strength ? ` ${medicine.strength}` : ""}
          </div>
          <div className="text-[12px] text-slate-500 mt-0.5">
            {t("current")}: {oldQty} {medicine.unit_label}
          </div>
        </div>
        <button
          onClick={onCancel}
          className="p-1.5 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-600 transition-colors"
        >
          <X size={16} />
        </button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-12 gap-2 items-center">
        <select
          value={batchId}
          onChange={(e) => setBatchId(e.target.value)}
          className="md:col-span-4 h-10 px-3 rounded-xl border border-slate-200 text-[13px] bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/25 focus:border-emerald-500 transition"
        >
          {medicine.medicine_batches.map((b) => (
            <option key={b.id} value={b.id}>
              {b.batch_number || "—"} · {b.expiry_month}/{b.expiry_year} ({b.quantity})
            </option>
          ))}
        </select>

        <select
          value={mode}
          onChange={(e) => setMode(e.target.value as Mode)}
          className="md:col-span-2 h-10 px-3 rounded-xl border border-slate-200 text-[13px] bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/25 focus:border-emerald-500 transition"
        >
          <option value="add">{t("modes.add")}</option>
          <option value="remove">{t("modes.remove")}</option>
          <option value="set">{t("modes.set")}</option>
        </select>

        <input
          type="number"
          min={0}
          value={amount}
          onChange={(e) => setAmount(Number(e.target.value))}
          className="md:col-span-2 h-10 px-3 rounded-xl border border-slate-200 text-[13px] bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/25 focus:border-emerald-500 transition"
        />

        <select
          value={reason}
          onChange={(e) => setReason(e.target.value as Reason)}
          className="md:col-span-2 h-10 px-3 rounded-xl border border-slate-200 text-[13px] bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/25 focus:border-emerald-500 transition"
        >
          <option value="purchase">{t("reasons.purchase")}</option>
          <option value="sale">{t("reasons.sale")}</option>
          <option value="expired_removed">{t("reasons.expired")}</option>
          <option value="correction">{t("reasons.correction")}</option>
          <option value="other">{t("reasons.other")}</option>
        </select>

        <div className="md:col-span-2">
          <div className="h-10 rounded-xl bg-emerald-50 border border-emerald-200/80 flex items-center justify-center text-[13px] text-emerald-700">
            {oldQty} →{" "}
            <span className="font-semibold text-emerald-900 ml-1">{preview}</span>
          </div>
        </div>
      </div>

      <div className="flex justify-end gap-2 mt-3">
        <button
          onClick={onCancel}
          className="h-9 px-4 rounded-xl border border-slate-200 bg-white text-[13px] text-slate-700 hover:bg-slate-50 transition-colors"
        >
          {t("cancel")}
        </button>
        <button
          onClick={save}
          disabled={saving || !batch}
          className="h-9 px-4 rounded-xl bg-[#0e7a53] text-white text-[13px] font-medium hover:bg-[#0c6a48] disabled:opacity-60 inline-flex items-center gap-1.5 shadow-[0_4px_12px_rgba(14,122,83,0.25)] transition-colors"
        >
          <Save size={14} />
          {saving ? t("saving") : t("save")}
        </button>
      </div>
    </div>
  );
}