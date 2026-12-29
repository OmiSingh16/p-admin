"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useQuery } from "@tanstack/react-query";
import { Plus, FileBadge, Pencil, Trash2, Eye, EyeOff } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { LicenceDrawer } from "./licence-drawer";

export function LicencesScreen() {
  const t = useTranslations("licences");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);

  const { data: licences = [], isLoading, refetch } = useQuery({
    queryKey: ["licences"],
    queryFn: async () => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("licences")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });

  async function handleDelete(l: any) {
    if (!confirm(t("deleteConfirm", { name: l.licence_number }))) return;
    const supabase = createClient();
    await supabase.from("licences").delete().eq("id", l.id);
    refetch();
  }

  function getStatus(l: any): string {
    if (!l.valid_until) return "noDate";
    const expiry = new Date(l.valid_until);
    const now = new Date();
    const diffDays = Math.floor((expiry.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays < 0) return "expired";
    if (diffDays <= 60) return "dueSoon";
    return "valid";
  }

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {Array.from({ length: 2 }).map((_, i) => (
          <div key={i} className="h-44 bg-slate-100/80 rounded-2xl animate-pulse" />
        ))}
      </div>
    );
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
          {t("addLicence")}
        </button>
      </div>

      {licences.length === 0 ? (
        <div className="bg-white/80 backdrop-blur rounded-2xl border border-slate-200/80 p-10 text-center">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center mb-3">
            <FileBadge size={22} />
          </div>
          <p className="text-[16px] font-semibold text-slate-900">{t("empty.title")}</p>
          <p className="text-[13px] text-slate-400 mt-1">{t("empty.subtitle")}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {licences.map((l) => {
            const status = getStatus(l);
            const statusStyles: Record<string, string> = {
              expired: "bg-rose-50 text-rose-700 border border-rose-200/80",
              dueSoon: "bg-amber-50 text-amber-700 border border-amber-200/80",
              valid: "bg-emerald-50 text-emerald-700 border border-emerald-200/80",
              noDate: "bg-slate-50 text-slate-500 border border-slate-200",
            };
            return (
              <div
                key={l.id}
                className="bg-white/80 backdrop-blur rounded-2xl border border-slate-200/80 p-4 shadow-[0_1px_3px_rgba(16,35,31,0.04)] hover:shadow-[0_8px_24px_rgba(16,35,31,0.08)] hover:-translate-y-0.5 transition-all"
              >
                <div className="flex items-start justify-between mb-2">
                  <div className="min-w-0">
                    <div className="text-[15px] font-semibold text-slate-900 truncate">
                      {l.licence_type}
                    </div>
                    <div className="text-[13px] text-slate-500">{l.licence_number}</div>
                  </div>
                  <span
                    className={`inline-flex items-center h-[22px] px-2.5 rounded-full text-[12px] font-medium shrink-0 ${statusStyles[status]}`}
                  >
                    {t(`status.${status}`)}
                  </span>
                </div>

                <div className="text-[13px] text-slate-500 mt-3 space-y-1.5">
                  {l.issuing_authority && (
                    <div>
                      <span className="text-slate-400">{t("fields.authority")}:</span>{" "}
                      <span className="text-slate-700">{l.issuing_authority}</span>
                    </div>
                  )}
                  {l.valid_until && (
                    <div>
                      <span className="text-slate-400">{t("fields.validUntil")}:</span>{" "}
                      <span className="text-slate-700">{l.valid_until}</span>
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between mt-3 pt-3 border-t border-slate-100">
                  <div className="flex items-center gap-1.5 text-[12px] text-slate-500">
                    {l.show_on_website ? (
                      <span className="inline-flex w-6 h-6 rounded-lg bg-emerald-50 items-center justify-center">
                        <Eye size={13} className="text-emerald-600" />
                      </span>
                    ) : (
                      <span className="inline-flex w-6 h-6 rounded-lg bg-slate-100 items-center justify-center">
                        <EyeOff size={13} className="text-slate-400" />
                      </span>
                    )}
                    {l.show_on_website ? t("visible") : t("hidden")}
                  </div>

                  <div className="flex gap-1.5">
                    <button
                      onClick={() => {
                        setEditing(l);
                        setDrawerOpen(true);
                      }}
                      className="p-1.5 rounded-xl bg-slate-50 hover:bg-emerald-50 text-slate-600 hover:text-emerald-700 transition-colors"
                    >
                      <Pencil size={15} />
                    </button>
                    <button
                      onClick={() => handleDelete(l)}
                      className="p-1.5 rounded-xl bg-slate-50 hover:bg-rose-50 text-rose-500 transition-colors"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <LicenceDrawer
        open={drawerOpen}
        licence={editing}
        onClose={() => {
          setDrawerOpen(false);
          setEditing(null);
        }}
        onSaved={() => refetch()}
      />
    </div>
  );
}