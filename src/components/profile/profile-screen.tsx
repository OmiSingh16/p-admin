"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Save, Upload, Image as ImageIcon, Store, Phone, MapPin } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { uploadBrandingAsset } from "@/lib/upload";
import { useToast } from "@/components/ui/toast";

const SINGLETON_ID = "00000000-0000-0000-0000-000000000001";

const inputCls =
  "w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-[14px] text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/25 focus:border-emerald-500 transition";

const textareaCls =
  "w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-[14px] text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/25 focus:border-emerald-500 transition resize-y";

export function ProfileScreen() {
  const t = useTranslations("profile");
  const toast = useToast();
  const qc = useQueryClient();
  const [form, setForm] = useState<any>({});
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const logoRef = useRef<HTMLInputElement>(null);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ["profile"],
    queryFn: async () => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("pharmacy_profile")
        .select("*")
        .eq("id", SINGLETON_ID)
        .single();
      if (error) throw error;
      return data;
    },
  });

  useEffect(() => {
    if (data) setForm(data);
  }, [data]);

  async function uploadLogo(file: File) {
    setUploadingLogo(true);
    const result = await uploadBrandingAsset(file, "logos");
    setUploadingLogo(false);
    if ("error" in result) {
      toast.error(t(`uploadErrors.${result.error}`));
      return;
    }
    setForm({ ...form, logo_path: result.path });
    toast.success(t("logoUploaded"));
  }

  async function save() {
    setSaving(true);
    const supabase = createClient();
    const { error } = await supabase
      .from("pharmacy_profile")
      .update({
        name_en: form.name_en,
        name_hi: form.name_hi,
        tagline_en: form.tagline_en,
        tagline_hi: form.tagline_hi,
        about_en: form.about_en,
        about_hi: form.about_hi,
        phone: form.phone,
        whatsapp: form.whatsapp,
        email: form.email,
        address_en: form.address_en,
        address_hi: form.address_hi,
        locality: form.locality,
        district: form.district,
        state: form.state,
        pincode: form.pincode,
        map_link: form.map_link,
        default_locale: form.default_locale,
        logo_path: form.logo_path ?? null,
      })
      .eq("id", SINGLETON_ID);
    setSaving(false);
    if (error) {
      toast.error(t("saveFailed"));
    } else {
      toast.success(t("saved"));
      await qc.invalidateQueries({ queryKey: ["publish-status"] });
      refetch();
    }
  }

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 max-w-6xl">
        <div className="h-64 bg-slate-100/80 rounded-2xl animate-pulse" />
        <div className="h-64 bg-slate-100/80 rounded-2xl animate-pulse" />
      </div>
    );
  }

  const field = (label: string, key: string, textarea = false) => (
    <div>
      <label className="block text-[12px] font-medium text-slate-500 mb-1.5">
        {label}
      </label>
      {textarea ? (
        <textarea
          rows={3}
          value={form[key] ?? ""}
          onChange={(e) => setForm({ ...form, [key]: e.target.value })}
          className={textareaCls}
        />
      ) : (
        <input
          value={form[key] ?? ""}
          onChange={(e) => setForm({ ...form, [key]: e.target.value })}
          className={inputCls}
        />
      )}
    </div>
  );

  return (
    <div className="space-y-4 w-full max-w-6xl">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
        {/* Logo */}
        <div className="bg-white/80 backdrop-blur rounded-2xl border border-slate-200/80 p-5 shadow-[0_1px_3px_rgba(16,35,31,0.04)]">
          <div className="flex items-center gap-2.5 mb-4">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <ImageIcon size={18} />
            </div>
            <h3 className="text-[16px] font-semibold text-slate-900">
              {t("cards.logo")}
            </h3>
          </div>

          <div className="flex items-center gap-4">
            {form.logo_path ? (
              <div className="relative w-20 h-20 rounded-2xl border border-slate-200 overflow-hidden bg-slate-50 shrink-0 ring-2 ring-emerald-200/60">
                <img
                  src={
                    createClient()
                      .storage.from("branding")
                      .getPublicUrl(form.logo_path).data.publicUrl
                  }
                  alt="Logo"
                  className="w-full h-full object-contain"
                />
              </div>
            ) : (
              <div className="w-20 h-20 rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50 flex items-center justify-center text-slate-400 shrink-0">
                <ImageIcon size={24} />
              </div>
            )}

            <div>
              <button
                onClick={() => logoRef.current?.click()}
                disabled={uploadingLogo}
                className="h-9 px-3.5 rounded-xl border border-emerald-200 bg-emerald-50/60 text-[13px] font-medium text-emerald-700 hover:bg-emerald-50 inline-flex items-center gap-1.5 disabled:opacity-60 transition-colors"
              >
                <Upload size={14} />
                {uploadingLogo ? t("uploading") : t("chooseLogo")}
              </button>
              <p className="text-[12px] text-slate-400 mt-1.5">
                {t("logoHint")}
              </p>
              <input
                ref={logoRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) uploadLogo(f);
                }}
              />
            </div>
          </div>
        </div>

        {/* Contact */}
        <div className="bg-white/80 backdrop-blur rounded-2xl border border-slate-200/80 p-5 shadow-[0_1px_3px_rgba(16,35,31,0.04)]">
          <div className="flex items-center gap-2.5 mb-4">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <Phone size={18} />
            </div>
            <h3 className="text-[16px] font-semibold text-slate-900">
              {t("cards.contact")}
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {field(t("fields.phone"), "phone")}
            {field(t("fields.whatsapp"), "whatsapp")}
            {field(t("fields.email"), "email")}
          </div>
        </div>
      </div>

      {/* Identity */}
      <div className="bg-white/80 backdrop-blur rounded-2xl border border-slate-200/80 p-5 shadow-[0_1px_3px_rgba(16,35,31,0.04)]">
        <div className="flex items-center gap-2.5 mb-4">
          <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
            <Store size={18} />
          </div>
          <h3 className="text-[16px] font-semibold text-slate-900">
            {t("cards.identity")}
          </h3>
        </div>

        <div className="space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {field(t("fields.nameEn"), "name_en")}
            {field(t("fields.nameHi"), "name_hi")}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {field(t("fields.taglineEn"), "tagline_en")}
            {field(t("fields.taglineHi"), "tagline_hi")}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {field(t("fields.aboutEn"), "about_en", true)}
            {field(t("fields.aboutHi"), "about_hi", true)}
          </div>
        </div>
      </div>

      {/* Address */}
      <div className="bg-white/80 backdrop-blur rounded-2xl border border-slate-200/80 p-5 shadow-[0_1px_3px_rgba(16,35,31,0.04)]">
        <div className="flex items-center gap-2.5 mb-4">
          <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
            <MapPin size={18} />
          </div>
          <h3 className="text-[16px] font-semibold text-slate-900">
            {t("cards.address")}
          </h3>
        </div>

        <div className="space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {field(t("fields.addressEn"), "address_en")}
            {field(t("fields.addressHi"), "address_hi")}
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {field(t("fields.locality"), "locality")}
            {field(t("fields.district"), "district")}
            {field(t("fields.state"), "state")}
            {field(t("fields.pincode"), "pincode")}
          </div>
          {field(t("fields.mapLink"), "map_link")}
        </div>
      </div>

      {/* Save bar */}
<div className="sticky bottom-4 ml-auto w-fit bg-white/95 backdrop-blur rounded-2xl border border-slate-200/80 p-2 shadow-[0_8px_24px_rgba(16,35,31,0.12)]">
  <button
    onClick={save}
    disabled={saving}
    className="h-10 px-5 rounded-xl bg-[#0e7a53] text-white text-[14px] font-medium hover:bg-[#0c6a48] disabled:opacity-60 inline-flex items-center gap-1.5 shadow-[0_4px_12px_rgba(14,122,83,0.25)] transition-colors"
  >
    <Save size={16} />
    {saving ? t("saving") : t("save")}
  </button>
</div>
    </div>
  );
}