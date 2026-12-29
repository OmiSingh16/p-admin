"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { X, Upload, FileText, Trash2, FileBadge, CalendarDays } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { uploadLicenceDocument } from "@/lib/upload";
import { useToast } from "@/components/ui/toast";
import { useQueryClient } from "@tanstack/react-query";

const schema = z.object({
  licence_type: z.string().min(2),
  licence_number: z.string().min(2),
  holder_name: z.string().optional(),
  issuing_authority: z.string().optional(),
  issue_date: z.string().optional(),
  date_kind: z.enum(["valid_until", "renewal_due"]).optional(),
  valid_until: z.string().optional(),
  show_on_website: z.boolean(),
  show_document_publicly: z.boolean(),
});

type FormValues = z.input<typeof schema>;
const SINGLETON_ID = "00000000-0000-0000-0000-000000000001";

const inputCls =
  "w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-[14px] text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/25 focus:border-emerald-500 transition";

export function LicenceDrawer({
  open,
  licence,
  onClose,
  onSaved,
}: {
  open: boolean;
  licence: any | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const t = useTranslations("licences");
  const qc = useQueryClient();
  const toast = useToast();
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      licence_type: "",
      licence_number: "",
      show_on_website: true,
      show_document_publicly: false,
    },
  });

  useEffect(() => {
    if (open && licence) {
      reset({
        licence_type: licence.licence_type,
        licence_number: licence.licence_number,
        holder_name: licence.holder_name ?? "",
        issuing_authority: licence.issuing_authority ?? "",
        issue_date: licence.issue_date ?? "",
        date_kind: licence.date_kind ?? "valid_until",
        valid_until: licence.valid_until ?? "",
        show_on_website: licence.show_on_website,
        show_document_publicly: licence.show_document_publicly,
      });
    } else if (open) {
      reset({
        licence_type: "",
        licence_number: "",
        show_on_website: true,
        show_document_publicly: false,
      });
    }
    setFile(null);
  }, [open, licence, reset]);

  async function onSubmit(values: FormValues) {
    const supabase = createClient();
    const payload = {
      pharmacy_id: SINGLETON_ID,
      licence_type: values.licence_type,
      licence_number: values.licence_number,
      holder_name: values.holder_name || null,
      issuing_authority: values.issuing_authority || null,
      issue_date: values.issue_date || null,
      date_kind: values.date_kind || "valid_until",
      valid_until: values.valid_until || null,
      show_on_website: values.show_on_website,
      show_document_publicly: values.show_document_publicly,
    };

    let licenceId: string;

    if (licence) {
      const { error } = await supabase
        .from("licences")
        .update(payload)
        .eq("id", licence.id);
      if (error) {
        toast.error(t("saveFailed"));
        return;
      }
      licenceId = licence.id;
    } else {
      const { data, error } = await supabase
        .from("licences")
        .insert(payload)
        .select("id")
        .single();
      if (error || !data) {
        toast.error(t("saveFailed"));
        return;
      }
      licenceId = data.id;
    }

    if (file) {
      setUploading(true);
      const result = await uploadLicenceDocument(file, licenceId);
      setUploading(false);
      if ("error" in result) {
        toast.error(t(`uploadErrors.${result.error}`));
        return;
      }
      await supabase
        .from("licences")
        .update({ document_path: result.path })
        .eq("id", licenceId);
    }

    await qc.invalidateQueries({ queryKey: ["publish-status"] });

    toast.success(t("saved"));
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
              <FileBadge size={18} />
            </div>
            <h2 className="text-[16px] font-semibold text-slate-900">
              {licence ? t("editLicence") : t("addLicence")}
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
          id="licence-form"
          onSubmit={handleSubmit(onSubmit)}
          className="flex-1 overflow-y-auto px-5 py-4 space-y-4"
        >
          {/* Licence details */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-3 shadow-[0_1px_3px_rgba(16,35,31,0.03)]">
            <div className="flex items-center gap-2 mb-1">
              <span className="w-6 h-6 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
                <FileBadge size={13} />
              </span>
              <h3 className="text-[13px] font-semibold text-slate-700">Licence details</h3>
            </div>

            <div>
              <label className="block text-[12px] font-medium text-slate-500 mb-1.5">
                {t("fields.type")} <span className="text-rose-500">*</span>
              </label>
              <input {...register("licence_type")} className={inputCls} />
            </div>

            <div>
              <label className="block text-[12px] font-medium text-slate-500 mb-1.5">
                {t("fields.number")} <span className="text-rose-500">*</span>
              </label>
              <input {...register("licence_number")} className={inputCls} />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[12px] font-medium text-slate-500 mb-1.5">
                  {t("fields.holder")}
                </label>
                <input {...register("holder_name")} className={inputCls} />
              </div>
              <div>
                <label className="block text-[12px] font-medium text-slate-500 mb-1.5">
                  {t("fields.authority")}
                </label>
                <input {...register("issuing_authority")} className={inputCls} />
              </div>
            </div>
          </div>

          {/* Dates & document */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-3 shadow-[0_1px_3px_rgba(16,35,31,0.03)]">
            <div className="flex items-center gap-2 mb-1">
              <span className="w-6 h-6 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
                <CalendarDays size={13} />
              </span>
              <h3 className="text-[13px] font-semibold text-slate-700">Dates & document</h3>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[12px] font-medium text-slate-500 mb-1.5">
                  {t("fields.issueDate")}
                </label>
                <input type="date" {...register("issue_date")} className={inputCls} />
              </div>
              <div>
                <label className="block text-[12px] font-medium text-slate-500 mb-1.5">
                  {t("fields.dateKind")}
                </label>
                <select {...register("date_kind")} className={inputCls}>
                  <option value="valid_until">{t("dateKinds.validUntil")}</option>
                  <option value="renewal_due">{t("dateKinds.renewalDue")}</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[12px] font-medium text-slate-500 mb-1.5">
                {t("fields.validUntil")}
              </label>
              <input type="date" {...register("valid_until")} className={inputCls} />
            </div>

            {/* File upload */}
            <div>
              <label className="block text-[12px] font-medium text-slate-500 mb-1.5">
                {t("fields.document")}
              </label>

              {licence?.document_path && !file && (
                <div className="flex items-center gap-2 mb-2 px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-[13px] text-slate-600">
                  <FileText size={14} className="text-emerald-700 shrink-0" />
                  <span className="truncate">{licence.document_path.split("/").pop()}</span>
                </div>
              )}

              {file ? (
                <div className="flex items-center justify-between px-3 py-2.5 rounded-xl border border-emerald-200 bg-emerald-50/50 text-[13px] text-slate-700">
                  <div className="flex items-center gap-2 min-w-0">
                    <FileText size={14} className="text-emerald-700 shrink-0" />
                    <span className="truncate">{file.name}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setFile(null)}
                    className="text-rose-500 p-1.5 rounded-lg hover:bg-rose-50 shrink-0 transition-colors"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="w-full h-11 rounded-xl border border-dashed border-emerald-300 bg-emerald-50/40 text-[13px] font-medium text-emerald-700 hover:bg-emerald-50 inline-flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Upload size={14} />
                  {t("fields.chooseFile")}
                </button>
              )}

              <input
                ref={fileRef}
                type="file"
                accept="application/pdf,image/jpeg,image/png"
                className="hidden"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              />
              <p className="text-[12px] text-slate-400 mt-1.5">
                {t("fields.fileHint")}
              </p>
            </div>
          </div>

          {/* Visibility */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-2.5 shadow-[0_1px_3px_rgba(16,35,31,0.03)]">
            <div className="flex items-center gap-2 mb-1">
              <span className="w-6 h-6 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
                <FileBadge size={13} />
              </span>
              <h3 className="text-[13px] font-semibold text-slate-700">Visibility</h3>
            </div>
            <label className="flex items-center gap-2.5 text-[13px] text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                {...register("show_on_website")}
                className="w-4 h-4 rounded accent-[#0e7a53]"
              />
              {t("fields.showOnWebsite")}
            </label>
            <label className="flex items-center gap-2.5 text-[13px] text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                {...register("show_document_publicly")}
                className="w-4 h-4 rounded accent-[#0e7a53]"
              />
              {t("fields.showDocPublicly")}
            </label>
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
            form="licence-form"
            disabled={isSubmitting || uploading}
            className="h-10 px-5 rounded-xl bg-[#0e7a53] text-white text-[14px] font-medium disabled:opacity-60 shadow-[0_4px_12px_rgba(14,122,83,0.25)] transition-colors"
          >
            {isSubmitting || uploading ? t("saving") : t("save")}
          </button>
        </div>
      </aside>
    </div>
  );
}