"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { X, Plus, Trash2, Pill, Layers, IndianRupee, PackagePlus } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { InventoryMedicine } from "@/types/inventory";
import { useToast } from "@/components/ui/toast";
import { useQueryClient } from "@tanstack/react-query";

const batchSchema = z.object({
  batch_number: z.string().optional(),
  expiry_month: z.coerce.number().min(1).max(12),
  expiry_year: z.coerce.number().min(2000).max(2100),
  quantity: z.coerce.number().int().min(0),
});

const schema = z.object({
  brand_name: z.string().min(2).max(120),
  generic_name: z.string().optional(),
  strength: z.string().optional(),
  form: z.enum(["tablet","capsule","syrup","injection","ointment","drops","other"]),
  manufacturer: z.string().optional(),
  unit_label: z.enum(["strip","bottle","tube","piece","other"]),
  reorder_level: z.coerce.number().int().min(0),
  mrp: z.union([z.coerce.number().min(0), z.literal("")]).optional(),
  show_on_website: z.boolean(),
  show_mrp: z.boolean(),
  category_id: z.string().optional(),
  batches: z.array(batchSchema).min(1),
});

type FormValues = z.input<typeof schema>;

type Props = {
  open: boolean;
  medicine: InventoryMedicine | null;
  onClose: () => void;
  onSaved: () => void;
};

const MONTHS = [
  { v: 1, label: "Jan" }, { v: 2, label: "Feb" }, { v: 3, label: "Mar" },
  { v: 4, label: "Apr" }, { v: 5, label: "May" }, { v: 6, label: "Jun" },
  { v: 7, label: "Jul" }, { v: 8, label: "Aug" }, { v: 9, label: "Sep" },
  { v: 10, label: "Oct" }, { v: 11, label: "Nov" }, { v: 12, label: "Dec" },
];

const inputCls =
  "w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-[14px] text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/25 focus:border-emerald-500 transition";

export function MedicineDrawer({ open, medicine, onClose, onSaved }: Props) {
  const t = useTranslations("inventory");
  const [categories, setCategories] = useState<{ id: string; name_en: string }[]>([]);
  const [duplicate, setDuplicate] = useState<{ id: string; brand_name: string } | null>(null);
  const qc = useQueryClient();
  const toast = useToast();

  const {
    register, handleSubmit, control, reset, watch,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      brand_name: "",
      form: "tablet",
      unit_label: "strip",
      reorder_level: 10,
      show_on_website: true,
      show_mrp: false,
      batches: [{ batch_number: "", expiry_month: 1, expiry_year: new Date().getFullYear(), quantity: 0 }],
    },
  });

  const { fields, append, remove } = useFieldArray({ control, name: "batches" });

  useEffect(() => {
    if (!open) return;
    (async () => {
      const supabase = createClient();
      const { data } = await supabase
        .from("categories")
        .select("id, name_en")
        .order("sort_order");
      setCategories(data ?? []);
    })();
  }, [open]);

  useEffect(() => {
    if (open && medicine) {
      reset({
        brand_name: medicine.brand_name,
        generic_name: medicine.generic_name ?? "",
        strength: medicine.strength ?? "",
        form: medicine.form as FormValues["form"],
        manufacturer: medicine.manufacturer ?? "",
        unit_label: medicine.unit_label as FormValues["unit_label"],
        reorder_level: medicine.reorder_level,
        mrp: medicine.mrp ?? "",
        show_on_website: medicine.show_on_website,
        show_mrp: medicine.show_mrp,
        category_id: medicine.category_id ?? "",
        batches: medicine.medicine_batches.length > 0
          ? medicine.medicine_batches.map((b) => ({
              batch_number: b.batch_number ?? "",
              expiry_month: b.expiry_month,
              expiry_year: b.expiry_year,
              quantity: b.quantity,
            }))
          : [{ batch_number: "", expiry_month: 1, expiry_year: new Date().getFullYear(), quantity: 0 }],
      });
    } else if (open && !medicine) {
      reset({
        brand_name: "",
        form: "tablet",
        unit_label: "strip",
        reorder_level: 10,
        show_on_website: true,
        show_mrp: false,
        batches: [{ batch_number: "", expiry_month: 1, expiry_year: new Date().getFullYear(), quantity: 0 }],
      });
    }
    setDuplicate(null);
  }, [open, medicine, reset]);

  async function checkDuplicate() {
    if (medicine) return;
    const brand = watch("brand_name");
    const form = watch("form");
    if (!brand || brand.length < 2) return;

    const supabase = createClient();
    const { data } = await supabase
      .from("medicines")
      .select("id, brand_name")
      .ilike("brand_name", brand)
      .eq("form", form)
      .limit(1);

    if (data && data.length > 0) {
      setDuplicate(data[0]);
    } else {
      setDuplicate(null);
    }
  }

  async function onSubmit(values: FormValues) {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const payload = {
      brand_name: values.brand_name,
      generic_name: values.generic_name || null,
      strength: values.strength || null,
      form: values.form,
      manufacturer: values.manufacturer || null,
      unit_label: values.unit_label,
      reorder_level: values.reorder_level,
      mrp: values.mrp === "" || values.mrp == null ? null : Number(values.mrp),
      show_on_website: values.show_on_website,
      show_mrp: values.show_mrp,
      category_id: values.category_id || null,
    };

    if (medicine) {
      const { error } = await supabase.from("medicines").update(payload).eq("id", medicine.id);
      if (error) { toast.error(t("saveFailed")); return; }

      const oldBatches = medicine.medicine_batches;
      const newBatches = values.batches;

      await supabase.from("medicine_batches").delete().eq("medicine_id", medicine.id);
      const { data: inserted } = await supabase
        .from("medicine_batches")
        .insert(
          newBatches.map((b) => ({
            medicine_id: medicine.id,
            batch_number: b.batch_number || null,
            expiry_month: b.expiry_month,
            expiry_year: b.expiry_year,
            quantity: b.quantity,
          }))
        )
        .select();

      const logs: any[] = [];
      inserted?.forEach((ins, idx) => {
        const old = oldBatches[idx];
        if (!old || old.quantity !== ins.quantity) {
          logs.push({
            medicine_id: medicine.id,
            batch_id: ins.id,
            old_quantity: old?.quantity ?? 0,
            new_quantity: ins.quantity,
            reason: "correction",
            changed_by: user?.id ?? null,
          });
        }
      });
      if (logs.length > 0) {
        await supabase.from("stock_changes").insert(logs);
      }
    } else {
      const { data: created, error } = await supabase
        .from("medicines")
        .insert(payload)
        .select("id")
        .single();
      if (error || !created) { toast.error(t("saveFailed")); return; }

      const { data: inserted } = await supabase
        .from("medicine_batches")
        .insert(
          values.batches.map((b) => ({
            medicine_id: created.id,
            batch_number: b.batch_number || null,
            expiry_month: b.expiry_month,
            expiry_year: b.expiry_year,
            quantity: b.quantity,
          }))
        )
        .select();

      if (inserted && inserted.length > 0) {
        await supabase.from("stock_changes").insert(
          inserted.map((ins) => ({
            medicine_id: created.id,
            batch_id: ins.id,
            old_quantity: 0,
            new_quantity: ins.quantity,
            reason: "purchase",
            changed_by: user?.id ?? null,
          }))
        );
      }
    }
    await qc.invalidateQueries({ queryKey: ["publish-status"] });
    onSaved();
    onClose();
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50">
      <div
        className="absolute inset-0 bg-[rgba(2,50,52,0.45)] backdrop-blur-sm"
        onClick={onClose}
      />

      <aside className="absolute right-0 top-0 h-full w-full max-w-[560px] bg-[#f8faf7] shadow-[0_20px_48px_rgba(16,35,31,0.25)] flex flex-col border-l border-slate-200/80">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200/80 bg-white/90 backdrop-blur">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <Pill size={18} />
            </div>
            <h2 className="text-[16px] font-semibold text-slate-900">
              {medicine ? t("editMedicine") : t("addMedicine")}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 transition-colors"
          >
            <X size={17} />
          </button>
        </div>

        {/* Body */}
        <form
          id="medicine-form"
          onSubmit={handleSubmit(onSubmit)}
          className="flex-1 overflow-y-auto px-5 py-4 space-y-4"
        >
          {/* Basic info */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-3 shadow-[0_1px_3px_rgba(16,35,31,0.03)]">
            <div className="flex items-center gap-2 mb-1">
              <span className="w-6 h-6 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
                <Pill size={13} />
              </span>
              <h3 className="text-[13px] font-semibold text-slate-700">Basic information</h3>
            </div>

            <div>
              <label className="block text-[12px] font-medium text-slate-500 mb-1.5">
                {t("fields.brandName")} <span className="text-rose-500">*</span>
              </label>
              <input
                {...register("brand_name", { onBlur: checkDuplicate })}
                className={inputCls}
              />
              {errors.brand_name && (
                <p className="text-[12px] text-rose-600 mt-1">Required</p>
              )}
              {duplicate && (
                <p className="text-[12px] text-amber-700 bg-amber-50 border border-amber-200/80 rounded-lg px-2.5 py-1.5 mt-2">
                  {duplicate.brand_name} already exists. Edit that one instead?
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[12px] font-medium text-slate-500 mb-1.5">
                  {t("fields.genericName")}
                </label>
                <input {...register("generic_name")} className={inputCls} />
              </div>
              <div>
                <label className="block text-[12px] font-medium text-slate-500 mb-1.5">
                  {t("fields.strength")}
                </label>
                <input {...register("strength")} className={inputCls} />
              </div>
            </div>

            <div>
              <label className="block text-[12px] font-medium text-slate-500 mb-1.5">
                {t("fields.manufacturer")}
              </label>
              <input {...register("manufacturer")} className={inputCls} />
            </div>
          </div>

          {/* Classification */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-3 shadow-[0_1px_3px_rgba(16,35,31,0.03)]">
            <div className="flex items-center gap-2 mb-1">
              <span className="w-6 h-6 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
                <Layers size={13} />
              </span>
              <h3 className="text-[13px] font-semibold text-slate-700">Classification</h3>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[12px] font-medium text-slate-500 mb-1.5">
                  {t("fields.form")} <span className="text-rose-500">*</span>
                </label>
                <select {...register("form")} className={inputCls}>
                  <option value="tablet">Tablet</option>
                  <option value="capsule">Capsule</option>
                  <option value="syrup">Syrup</option>
                  <option value="injection">Injection</option>
                  <option value="ointment">Ointment</option>
                  <option value="drops">Drops</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div>
                <label className="block text-[12px] font-medium text-slate-500 mb-1.5">
                  {t("fields.unit")} <span className="text-rose-500">*</span>
                </label>
                <select {...register("unit_label")} className={inputCls}>
                  <option value="strip">Strip</option>
                  <option value="bottle">Bottle</option>
                  <option value="tube">Tube</option>
                  <option value="piece">Piece</option>
                  <option value="other">Other</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[12px] font-medium text-slate-500 mb-1.5">
                Category
              </label>
              <select {...register("category_id")} className={inputCls}>
                <option value="">— Select —</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name_en}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Pricing & Settings */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-3 shadow-[0_1px_3px_rgba(16,35,31,0.03)]">
            <div className="flex items-center gap-2 mb-1">
              <span className="w-6 h-6 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
                <IndianRupee size={13} />
              </span>
              <h3 className="text-[13px] font-semibold text-slate-700">Pricing & visibility</h3>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[12px] font-medium text-slate-500 mb-1.5">
                  {t("fields.reorderLevel")}
                </label>
                <input type="number" {...register("reorder_level")} className={inputCls} />
              </div>
              <div>
                <label className="block text-[12px] font-medium text-slate-500 mb-1.5">
                  {t("fields.mrp")}
                </label>
                <input type="number" step="0.01" {...register("mrp")} className={inputCls} />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-1">
              <label className="inline-flex items-center gap-2 text-[13px] text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  {...register("show_on_website")}
                  className="w-4 h-4 rounded accent-[#0e7a53]"
                />
                {t("fields.showOnWebsite")}
              </label>
              <label className="inline-flex items-center gap-2 text-[13px] text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  {...register("show_mrp")}
                  className="w-4 h-4 rounded accent-[#0e7a53]"
                />
                {t("fields.showMrp")}
              </label>
            </div>
          </div>

          {/* Batches */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-3 shadow-[0_1px_3px_rgba(16,35,31,0.03)]">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
                  <PackagePlus size={13} />
                </span>
                <h3 className="text-[13px] font-semibold text-slate-700">
                  {t("batches.title")}
                </h3>
              </div>
              <button
                type="button"
                onClick={() =>
                  append({
                    batch_number: "",
                    expiry_month: 1,
                    expiry_year: new Date().getFullYear(),
                    quantity: 0,
                  })
                }
                className="text-[12px] font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg px-2.5 py-1 inline-flex items-center gap-1 transition-colors"
              >
                <Plus size={13} /> {t("batches.add")}
              </button>
            </div>

            <div className="space-y-2">
              {fields.map((field, idx) => (
                <div
                  key={field.id}
                  className="grid grid-cols-12 gap-2 items-center bg-slate-50/70 border border-slate-200/70 rounded-xl p-2"
                >
                  <input
                    placeholder={t("batches.batchNo")}
                    {...register(`batches.${idx}.batch_number`)}
                    className="col-span-4 h-9 px-2.5 rounded-lg border border-slate-200 bg-white text-[13px] text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/25 focus:border-emerald-500"
                  />
                  <select
                    {...register(`batches.${idx}.expiry_month`)}
                    className="col-span-3 h-9 px-2 rounded-lg border border-slate-200 bg-white text-[13px] text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/25 focus:border-emerald-500"
                  >
                    {MONTHS.map((m) => (
                      <option key={m.v} value={m.v}>{m.label}</option>
                    ))}
                  </select>
                  <input
                    type="number"
                    placeholder="Year"
                    {...register(`batches.${idx}.expiry_year`)}
                    className="col-span-2 h-9 px-2 rounded-lg border border-slate-200 bg-white text-[13px] text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/25 focus:border-emerald-500"
                  />
                  <input
                    type="number"
                    placeholder={t("batches.quantity")}
                    {...register(`batches.${idx}.quantity`)}
                    className="col-span-2 h-9 px-2 rounded-lg border border-slate-200 bg-white text-[13px] text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/25 focus:border-emerald-500"
                  />
                  <button
                    type="button"
                    onClick={() => remove(idx)}
                    disabled={fields.length === 1}
                    className="col-span-1 p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 disabled:opacity-30 transition-colors"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </form>

        {/* Footer */}
        <div className="px-5 py-4 border-t border-slate-200/80 bg-white/90 backdrop-blur flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="h-10 px-4 rounded-xl border border-slate-200 bg-white text-[14px] text-slate-700 hover:bg-slate-50 transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="medicine-form"
            disabled={isSubmitting}
            className="h-10 px-5 rounded-xl bg-[#0e7a53] text-white text-[14px] font-medium hover:bg-[#0c6a48] disabled:opacity-60 shadow-[0_4px_12px_rgba(14,122,83,0.25)] transition-colors"
          >
            {isSubmitting ? "Saving…" : "Save"}
          </button>
        </div>
      </aside>
    </div>
  );
}