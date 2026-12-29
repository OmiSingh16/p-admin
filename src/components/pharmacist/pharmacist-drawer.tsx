"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { X, Upload, UserRound, BadgeCheck, Eye } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { uploadBrandingAsset } from "@/lib/upload";
import { useToast } from "@/components/ui/toast";

const schema = z.object({
  full_name: z.string().min(2),
  qualification: z.string().optional(),
  registration_number: z.string().min(2),
  registering_council: z.string().optional(),
  registration_valid_until: z.string().optional(),
  duty_hours: z.string().optional(),
  show_on_website: z.boolean(),
  is_active: z.boolean(),
});

type FormValues = z.input<typeof schema>;
const SINGLETON_ID = "00000000-0000-0000-0000-000000000001";

const inputCls =
  "w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-[14px] text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/25 focus:border-emerald-500 transition";

export function PharmacistDrawer({
  open,
  pharmacist,
  onClose,
  onSaved,
}: {
  open: boolean;
  pharmacist: any | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const t = useTranslations("pharmacist");
  const toast = useToast();
  const qc = useQueryClient();

  const [photo, setPhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const photoRef = useRef<HTMLInputElement>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      full_name: "",
      registration_number: "",
      show_on_website: true,
      is_active: true,
    },
  });

  useEffect(() => {
    if (open && pharmacist) {
      reset({
        full_name: pharmacist.full_name,
        qualification: pharmacist.qualification ?? "",
        registration_number: pharmacist.registration_number,
        registering_council: pharmacist.registering_council ?? "",
        registration_valid_until: pharmacist.registration_valid_until ?? "",
        duty_hours: pharmacist.duty_hours ?? "",
        show_on_website: pharmacist.show_on_website,
        is_active: pharmacist.is_active,
      });

      if (pharmacist.photo_path) {
        const supabase = createClient();
        const { data } = supabase.storage
          .from("branding")
          .getPublicUrl(pharmacist.photo_path);
        setPhotoPreview(data.publicUrl);
      } else {
        setPhotoPreview(null);
      }
      setPhoto(null);
    } else if (open) {
      reset({
        full_name: "",
        registration_number: "",
        show_on_website: true,
        is_active: true,
      });
      setPhoto(null);
      setPhotoPreview(null);
    }
  }, [open, pharmacist, reset]);

  async function onSubmit(values: FormValues) {
    const supabase = createClient();

    let photoPath = pharmacist?.photo_path ?? null;
    if (photo) {
      const result = await uploadBrandingAsset(photo, "pharmacists");
      if ("error" in result) {
        toast.error(t(`uploadErrors.${result.error}`));
        return;
      }
      photoPath = result.path;
    }

    const payload = {
      pharmacy_id: SINGLETON_ID,
      full_name: values.full_name,
      qualification: values.qualification || null,
      registration_number: values.registration_number,
      registering_council: values.registering_council || null,
      registration_valid_until: values.registration_valid_until || null,
      duty_hours: values.duty_hours || null,
      show_on_website: values.show_on_website,
      is_active: values.is_active,
      photo_path: photoPath,
    };

    if (pharmacist) {
      const { error } = await supabase.from("pharmacists").update(payload).eq("id", pharmacist.id);
      if (error) { toast.error(t("saveFailed")); return; }
    } else {
      const { error } = await supabase.from("pharmacists").insert(payload);
      if (error) { toast.error(t("saveFailed")); return; }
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
              <UserRound size={18} />
            </div>
            <h2 className="text-[16px] font-semibold text-slate-900">
              {pharmacist ? t("editPharmacist") : t("addPharmacist")}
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
          id="pharmacist-form"
          onSubmit={handleSubmit(onSubmit)}
          className="flex-1 overflow-y-auto px-5 py-4 space-y-4"
        >
          {/* Personal & photo */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-3 shadow-[0_1px_3px_rgba(16,35,31,0.03)]">
            <div className="flex items-center gap-2 mb-1">
              <span className="w-6 h-6 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
                <UserRound size={13} />
              </span>
              <h3 className="text-[13px] font-semibold text-slate-700">Personal & photo</h3>
            </div>

            <div>
              <label className="block text-[12px] font-medium text-slate-500 mb-1.5">
                {t("fields.fullName")} <span className="text-rose-500">*</span>
              </label>
              <input {...register("full_name")} className={inputCls} />
            </div>

            <div>
              <label className="block text-[12px] font-medium text-slate-500 mb-1.5">
                {t("fields.photo")}
              </label>
              <div className="flex items-center gap-4">
                {photoPreview ? (
                  <div className="relative w-18 h-18 shrink-0">
                    <img
                      src={photoPreview}
                      alt="Photo"
                      className="w-18 h-18 rounded-2xl object-cover ring-2 ring-emerald-200/80 shadow-sm"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setPhoto(null);
                        setPhotoPreview(null);
                      }}
                      className="absolute -top-1.5 -right-1.5 w-6 h-6 rounded-full bg-rose-500 hover:bg-rose-600 text-white flex items-center justify-center shadow-md transition-colors"
                    >
                      <X size={12} />
                    </button>
                  </div>
                ) : (
                  <div className="w-18 h-18 rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50 flex items-center justify-center text-slate-400 shrink-0">
                    <UserRound size={24} />
                  </div>
                )}

                <div className="flex flex-col gap-1.5">
                  <button
                    type="button"
                    onClick={() => photoRef.current?.click()}
                    className="h-9 px-3.5 rounded-xl border border-emerald-200 bg-emerald-50/60 text-[13px] font-medium text-emerald-700 hover:bg-emerald-50 inline-flex items-center gap-1.5 transition-colors"
                  >
                    <Upload size={14} />
                    {t("fields.choosePhoto")}
                  </button>
                  <p className="text-[11px] text-slate-400">JPG, PNG or WebP</p>
                </div>

                <input
                  ref={photoRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) {
                      setPhoto(f);
                      setPhotoPreview(URL.createObjectURL(f));
                    }
                  }}
                />
              </div>
            </div>

            <div>
              <label className="block text-[12px] font-medium text-slate-500 mb-1.5">
                {t("fields.qualification")}
              </label>
              <input
                {...register("qualification")}
                className={inputCls}
                placeholder="e.g. B.Pharm, D.Pharm"
              />
            </div>
          </div>

          {/* Registration */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-3 shadow-[0_1px_3px_rgba(16,35,31,0.03)]">
            <div className="flex items-center gap-2 mb-1">
              <span className="w-6 h-6 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
                <BadgeCheck size={13} />
              </span>
              <h3 className="text-[13px] font-semibold text-slate-700">Registration & duty</h3>
            </div>

            <div>
              <label className="block text-[12px] font-medium text-slate-500 mb-1.5">
                {t("fields.regNumber")} <span className="text-rose-500">*</span>
              </label>
              <input {...register("registration_number")} className={inputCls} />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[12px] font-medium text-slate-500 mb-1.5">
                  {t("fields.council")}
                </label>
                <input {...register("registering_council")} className={inputCls} />
              </div>
              <div>
                <label className="block text-[12px] font-medium text-slate-500 mb-1.5">
                  {t("fields.validUntil")}
                </label>
                <input
                  type="date"
                  {...register("registration_valid_until")}
                  className={inputCls}
                />
              </div>
            </div>

            <div>
              <label className="block text-[12px] font-medium text-slate-500 mb-1.5">
                {t("fields.dutyHours")}
              </label>
              <input
                {...register("duty_hours")}
                className={inputCls}
                placeholder="e.g. 10 AM – 6 PM"
              />
            </div>
          </div>

          {/* Visibility */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-2.5 shadow-[0_1px_3px_rgba(16,35,31,0.03)]">
            <div className="flex items-center gap-2 mb-1">
              <span className="w-6 h-6 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
                <Eye size={13} />
              </span>
              <h3 className="text-[13px] font-semibold text-slate-700">Visibility & status</h3>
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
                {...register("is_active")}
                className="w-4 h-4 rounded accent-[#0e7a53]"
              />
              {t("fields.active")}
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
            form="pharmacist-form"
            disabled={isSubmitting}
            className="h-10 px-5 rounded-xl bg-[#0e7a53] text-white text-[14px] font-medium disabled:opacity-60 shadow-[0_4px_12px_rgba(14,122,83,0.25)] transition-colors"
          >
            {isSubmitting ? "Saving…" : "Save"}
          </button>
        </div>
      </aside>
    </div>
  );
}