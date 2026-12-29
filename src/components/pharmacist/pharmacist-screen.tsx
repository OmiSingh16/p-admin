"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useQuery } from "@tanstack/react-query";
import { Plus, UserRound, Pencil, Trash2, Eye, EyeOff } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { PharmacistDrawer } from "./pharmacist-drawer";

export function PharmacistScreen() {
  const t = useTranslations("pharmacist");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);

  const { data: pharmacists = [], isLoading, refetch } = useQuery({
    queryKey: ["pharmacists"],
    queryFn: async () => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("pharmacists")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });

  async function handleDelete(p: any) {
    if (!confirm(t("deleteConfirm", { name: p.full_name }))) return;
    const supabase = createClient();
    await supabase.from("pharmacists").delete().eq("id", p.id);
    refetch();
  }

  if (isLoading) {
    return <div className="h-44 bg-slate-100/80 rounded-2xl animate-pulse" />;
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <button
          onClick={() => {
            setEditing(null);
            setDrawerOpen(true);
          }}
          className="h-10 px-4 rounded-xl bg-[#0e7a53] text-white text-[14px] font-medium hover:bg-[#0c6a48] inline-flex items-center gap-1.5 shadow-[0_4px_12px_rgba(14,122,83,0.25)] transition-colors"
        >
          <Plus size={16} />
          {t("addPharmacist")}
        </button>
      </div>

      {pharmacists.length === 0 ? (
        <div className="bg-white/80 backdrop-blur rounded-2xl border border-slate-200/80 p-10 text-center">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center mb-3">
            <UserRound size={22} />
          </div>
          <p className="text-[16px] font-semibold text-slate-900">{t("empty.title")}</p>
          <p className="text-[13px] text-slate-400 mt-1">{t("empty.subtitle")}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {pharmacists.map((p) => (
            <div
              key={p.id}
              className="bg-white/80 backdrop-blur rounded-2xl border border-slate-200/80 p-4 shadow-[0_1px_3px_rgba(16,35,31,0.04)] hover:shadow-[0_8px_24px_rgba(16,35,31,0.08)] hover:-translate-y-0.5 transition-all"
            >
              <div className="flex items-start gap-3">
                {p.photo_path ? (
                  <img
                    src={
                      createClient()
                        .storage.from("branding")
                        .getPublicUrl(p.photo_path).data.publicUrl
                    }
                    alt={p.full_name}
                    className="w-12 h-12 rounded-2xl object-cover shrink-0 ring-2 ring-emerald-200/80"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#0e7a53] to-emerald-800 text-lime-300 flex items-center justify-center text-[15px] font-semibold shrink-0 shadow-sm">
                    {p.full_name
                      .split(" ")
                      .map((s: string) => s[0])
                      .slice(0, 2)
                      .join("")}
                  </div>
                )}

                <div className="flex-1 min-w-0">
                  <div className="text-[15px] font-semibold text-slate-900 truncate">
                    {p.full_name}
                  </div>
                  <div className="text-[13px] text-slate-500">{p.qualification}</div>
                  <div className="text-[12px] text-slate-400 mt-1 truncate">
                    Reg: {p.registration_number}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between mt-3 pt-3 border-t border-slate-100">
                <div className="flex items-center gap-1.5 text-[12px] text-slate-500">
                  {p.show_on_website ? (
                    <span className="inline-flex w-6 h-6 rounded-lg bg-emerald-50 items-center justify-center">
                      <Eye size={13} className="text-emerald-600" />
                    </span>
                  ) : (
                    <span className="inline-flex w-6 h-6 rounded-lg bg-slate-100 items-center justify-center">
                      <EyeOff size={13} className="text-slate-400" />
                    </span>
                  )}
                  {p.show_on_website ? t("visible") : t("hidden")}
                </div>

                <div className="flex gap-1.5">
                  <button
                    onClick={() => {
                      setEditing(p);
                      setDrawerOpen(true);
                    }}
                    className="p-1.5 rounded-xl bg-slate-50 hover:bg-emerald-50 text-slate-600 hover:text-emerald-700 transition-colors"
                  >
                    <Pencil size={15} />
                  </button>
                  <button
                    onClick={() => handleDelete(p)}
                    className="p-1.5 rounded-xl bg-slate-50 hover:bg-rose-50 text-rose-500 transition-colors"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <PharmacistDrawer
        open={drawerOpen}
        pharmacist={editing}
        onClose={() => {
          setDrawerOpen(false);
          setEditing(null);
        }}
        onSaved={() => refetch()}
      />
    </div>
  );
}