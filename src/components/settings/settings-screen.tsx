"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { createClient } from "@/lib/supabase/client";
import { Save, ShieldCheck, UserRound } from "lucide-react";
import { useToast } from "@/components/ui/toast";

export function SettingsScreen() {
  const t = useTranslations("settings");
  const toast = useToast();
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<any>({});
  const [newPassword, setNewPassword] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      setUser(user);
      if (user) {
        const { data } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", user.id)
          .single();
        setProfile(data ?? {});
      }
    })();
  }, []);

  async function saveProfile() {
    setSaving(true);
    const supabase = createClient();
    const { error } = await supabase
      .from("profiles")
      .update({
        full_name: profile.full_name,
        preferred_locale: profile.preferred_locale,
      })
      .eq("id", user.id);
    setSaving(false);
    if (error) {
      toast.error(t("saveFailed"));
    } else {
      toast.success(t("saved"));
    }
  }

  async function changePassword() {
    if (newPassword.length < 10) {
      toast.error(t("passwordMin"));
      return;
    }
    const supabase = createClient();
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) {
      toast.error(t("passwordFailed"));
    } else {
      setNewPassword("");
      toast.success(t("passwordChanged"));
    }
  }

  return (
    <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
      {/* Profile card */}
      <div className="bg-white/80 backdrop-blur rounded-2xl border border-slate-200/80 p-5 shadow-[0_1px_3px_rgba(16,35,31,0.04)]">
        <div className="flex items-center gap-2.5 mb-5">
          <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
            <UserRound size={18} />
          </div>
          <h3 className="text-[16px] font-semibold text-slate-900">
            {t("profile")}
          </h3>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-[12px] font-medium text-slate-500 mb-1.5">
              {t("fields.email")}
            </label>
            <input
              value={user?.email ?? ""}
              disabled
              className="w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-slate-50 text-[14px] text-slate-400 cursor-not-allowed"
            />
          </div>

          <div>
            <label className="block text-[12px] font-medium text-slate-500 mb-1.5">
              {t("fields.fullName")}
            </label>
            <input
              value={profile.full_name ?? ""}
              onChange={(e) =>
                setProfile({ ...profile, full_name: e.target.value })
              }
              className="w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-white text-[14px] text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/25 focus:border-emerald-500 transition"
            />
          </div>

          <div>
            <label className="block text-[12px] font-medium text-slate-500 mb-1.5">
              {t("fields.language")}
            </label>
            <select
              value={profile.preferred_locale ?? "en"}
              onChange={(e) =>
                setProfile({ ...profile, preferred_locale: e.target.value })
              }
              className="w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-white text-[14px] text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/25 focus:border-emerald-500 transition"
            >
              <option value="en">English</option>
              <option value="hi">हिंदी</option>
            </select>
          </div>

          <button
            onClick={saveProfile}
            disabled={saving}
            className="h-10 px-4 rounded-xl bg-[#0e7a53] text-white text-[14px] font-medium inline-flex items-center gap-1.5 hover:bg-[#0c6a48] disabled:opacity-60 shadow-[0_4px_12px_rgba(14,122,83,0.25)] transition-colors"
          >
            <Save size={16} />
            {saving ? t("saving") : t("save")}
          </button>
        </div>
      </div>

      {/* Password card */}
       <div className="bg-white/80 backdrop-blur rounded-2xl border border-slate-200/80 p-5 shadow-[0_1px_3px_rgba(16,35,31,0.04)]">
        <div className="flex items-center gap-2.5 mb-5">
          <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center">
            <ShieldCheck size={18} />
          </div>
          <h3 className="text-[16px] font-semibold text-slate-900">
            {t("password")}
          </h3>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-[12px] font-medium text-slate-500 mb-1.5">
              {t("fields.newPassword")}
            </label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-white text-[14px] text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/25 focus:border-emerald-500 transition"
            />
            <p className="text-[12px] text-slate-400 mt-1.5">
              {t("passwordHint")}
            </p>
          </div>

          <button
            onClick={changePassword}
            className="h-10 px-4 rounded-xl bg-slate-900 text-white text-[14px] font-medium hover:bg-slate-800 transition-colors"
          >
            {t("changePassword")}
          </button>
        </div>
      </div>
    </div>
  );
}