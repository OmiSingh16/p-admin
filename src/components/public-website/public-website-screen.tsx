"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Globe, ExternalLink, Copy, CheckCircle2, Rocket } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { getPublishStatus } from "@/lib/publish-utils";
import { useToast } from "@/components/ui/toast";

const PUBLIC_URL =
  process.env.NEXT_PUBLIC_PHARMACY_URL ?? "http://localhost:3001";

export function PublicWebsiteScreen() {
  const t = useTranslations("publicWebsite");
  const qc = useQueryClient();
  const toast = useToast();
  const [publishing, setPublishing] = useState(false);
  const [copied, setCopied] = useState(false);

  const { data: status, isLoading, refetch } = useQuery({
    queryKey: ["publish-status"],
    queryFn: getPublishStatus,
  });

  const { data: settings } = useQuery({
    queryKey: ["website-settings"],
    queryFn: async () => {
      const supabase = createClient();
      const { data } = await supabase
        .from("website_settings")
        .select("*")
        .eq("id", "00000000-0000-0000-0000-000000000002")
        .single();
      return data;
    },
  });

  async function publish() {
    setPublishing(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.rpc("publish_snapshot");
      if (error) throw error;

      try {
        await fetch(`${PUBLIC_URL}/api/revalidate`, {
          method: "POST",
          headers: {
            "x-revalidate-secret": process.env.NEXT_PUBLIC_REVALIDATE_SECRET ?? "",
          },
        });
      } catch {
        // Public site not running — ignore
      }

      await refetch();
      qc.invalidateQueries({ queryKey: ["publish-status"] });
      toast.success(t("published"));
    } catch (err: any) {
      toast.error(t("publishFailed"));
      console.error(err);
    } finally {
      setPublishing(false);
    }
  }

  async function copyUrl() {
    await navigator.clipboard.writeText(PUBLIC_URL);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function toggleAvailability() {
    const supabase = createClient();
    await supabase
      .from("website_settings")
      .update({ show_medicine_availability: !settings?.show_medicine_availability })
      .eq("id", "00000000-0000-0000-0000-000000000002");
    qc.invalidateQueries({ queryKey: ["website-settings"] });
  }

  if (isLoading || !status) {
    return <div className="h-40 bg-slate-100/80 rounded-2xl animate-pulse" />;
  }

  const lastPublished = status.lastPublishedAt
    ? new Date(status.lastPublishedAt).toLocaleString("en-IN")
    : t("neverPublished");

  return (
    <div className="space-y-4 w-full max-w-5xl">
      {/* Status card */}
      <div className="bg-white/80 backdrop-blur rounded-2xl border border-slate-200/80 p-5 shadow-[0_1px_3px_rgba(16,35,31,0.04)]">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <Globe size={20} />
            </div>
            <div>
              <h3 className="text-[16px] font-semibold text-slate-900">
                {t("statusTitle")}
              </h3>
              <p className="text-[13px] text-slate-400">{lastPublished}</p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 h-[24px] px-2.5 rounded-full text-[12px] font-medium bg-emerald-100 text-emerald-700 border border-emerald-200">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            {t("live")}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex-1 min-w-[200px] h-10 px-3.5 rounded-xl border border-slate-200 bg-slate-50 flex items-center gap-2 text-[13px] text-slate-600 truncate">
            {PUBLIC_URL}
          </div>
          <button
            onClick={copyUrl}
            className="h-10 px-3.5 rounded-xl border border-slate-200 bg-white text-[13px] text-slate-700 inline-flex items-center gap-1.5 hover:bg-slate-50 transition-colors"
          >
            {copied ? (
              <CheckCircle2 size={14} className="text-emerald-600" />
            ) : (
              <Copy size={14} />
            )}
            {copied ? t("copied") : t("copy")}
          </button>
          <a
            href={PUBLIC_URL}
            target="_blank"
            rel="noreferrer"
            className="h-10 px-3.5 rounded-xl border border-slate-200 bg-white text-[13px] text-slate-700 inline-flex items-center gap-1.5 hover:bg-slate-50 transition-colors"
          >
            <ExternalLink size={14} />
            {t("open")}
          </a>
        </div>
      </div>

      {/* Unpublished changes + Publish */}
      <div className="bg-white/80 backdrop-blur rounded-2xl border border-slate-200/80 p-5 shadow-[0_1px_3px_rgba(16,35,31,0.04)]">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <h3 className="text-[16px] font-semibold text-slate-900">
              {status.hasChanges ? t("changesTitle") : t("upToDate")}
            </h3>
            {status.hasChanges && (
              <p className="text-[13px] text-slate-400 mt-1">
                {status.changeCount} {t("sectionsChanged")}
              </p>
            )}
          </div>
          <button
            onClick={publish}
            disabled={!status.hasChanges || publishing}
            className="h-10 px-5 rounded-xl bg-[#0e7a53] text-white text-[14px] font-medium hover:bg-[#0c6a48] disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center gap-1.5 shrink-0 shadow-[0_4px_12px_rgba(14,122,83,0.25)] transition-colors"
          >
            <Rocket size={16} />
            {publishing ? t("publishing") : t("publish")}
          </button>
        </div>

        {status.hasChanges && (
          <div className="space-y-2">
            {[
              { key: "profile", label: t("sections.profile") },
              { key: "licences", label: t("sections.licences") },
              { key: "pharmacists", label: t("sections.pharmacists") },
              { key: "medicines", label: t("sections.medicines") },
            ]
              .filter((s) => status.sections[s.key as keyof typeof status.sections])
              .map((s) => (
                <div
                  key={s.key}
                  className="flex items-center gap-2.5 text-[13px] text-amber-800 bg-amber-50 border border-amber-200/80 rounded-xl px-3.5 py-2"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" />
                  {s.label}
                </div>
              ))}
          </div>
        )}
      </div>

      {/* Website options */}
      <div className="bg-white/80 backdrop-blur rounded-2xl border border-slate-200/80 p-5 shadow-[0_1px_3px_rgba(16,35,31,0.04)]">
        <h3 className="text-[16px] font-semibold text-slate-900 mb-4">
          {t("optionsTitle")}
        </h3>
        <label className="flex items-center justify-between py-2">
          <span className="text-[14px] text-slate-700">
            {t("showAvailability")}
          </span>
          <button
            onClick={toggleAvailability}
            className={`relative w-11 h-6 rounded-full transition-colors ${
              settings?.show_medicine_availability
                ? "bg-emerald-600"
                : "bg-slate-200"
            }`}
          >
            <span
              className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${
                settings?.show_medicine_availability ? "left-[22px]" : "left-0.5"
              }`}
            />
          </button>
        </label>
      </div>
    </div>
  );
}