"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { useQuery } from "@tanstack/react-query";
import QRCode from "qrcode";
import { Download, Copy, Printer, CheckCircle2, TriangleAlert } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useToast } from "@/components/ui/toast";

const PUBLIC_URL = process.env.NEXT_PUBLIC_PHARMACY_URL ?? "http://localhost:3001";

type Layout = "a6" | "a4";
type Lang = "en" | "hi";

export function QrCodeScreen() {
  const t = useTranslations("qr");
  const toast = useToast();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [layout, setLayout] = useState<Layout>("a6");
  const [lang, setLang] = useState<Lang>("en");
  const [copied, setCopied] = useState(false);

  const { data: profile } = useQuery({
    queryKey: ["qr-profile"],
    queryFn: async () => {
      const supabase = createClient();
      const { data } = await supabase
        .from("pharmacy_profile")
        .select("name_en, name_hi")
        .eq("id", "00000000-0000-0000-0000-000000000001")
        .single();
      return data;
    },
  });

  const { data: published } = useQuery({
    queryKey: ["qr-published"],
    queryFn: async () => {
      const supabase = createClient();
      const { data } = await supabase
        .from("publish_records")
        .select("published_at")
        .eq("result", "success")
        .order("published_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      return data;
    },
  });

  const canDownload = !!published;

  useEffect(() => {
    if (!canvasRef.current) return;
    QRCode.toCanvas(canvasRef.current, PUBLIC_URL, {
      width: 256,
      margin: 4,
      color: {
        dark: "#0D2B23",
        light: "#FFFFFF",
      },
    });
  }, []);

  const storeName =
    lang === "hi" ? profile?.name_hi || profile?.name_en : profile?.name_en;

  function downloadPNG() {
    if (!canvasRef.current) return;
    const link = document.createElement("a");
    link.download = `pharmacy-qr-${layout}-${lang}.png`;
    link.href = canvasRef.current.toDataURL("image/png");
    link.click();
    toast.success(t("downloaded"));
  }

  async function downloadSVG() {
    const svg = await QRCode.toString(PUBLIC_URL, {
      type: "svg",
      margin: 4,
      color: {
        dark: "#0D2B23",
        light: "#FFFFFF",
      },
    });
    const blob = new Blob([svg], { type: "image/svg+xml" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.download = `pharmacy-qr-${layout}-${lang}.svg`;
    link.href = url;
    link.click();
    URL.revokeObjectURL(url);
    toast.success(t("downloaded"));
  }

  async function downloadPDF() {
    const svg = await QRCode.toString(PUBLIC_URL, {
      type: "svg",
      margin: 4,
      color: { dark: "#0D2B23", light: "#FFFFFF" },
    });

    const printWindow = window.open("", "_blank");
    if (!printWindow) return;

    printWindow.document.write(`
      <!doctype html>
      <html>
        <head>
          <meta charset="utf-8" />
          <title>QR Poster</title>
          <style>
            @page { size: ${layout === "a4" ? "A4" : "A6"}; margin: 12mm; }
            body {
              font-family: "Poppins", "Noto Sans Devanagari", system-ui, sans-serif;
              display: flex; flex-direction: column; align-items: center; justify-content: center;
              min-height: 90vh; text-align: center; color: #10231F;
            }
            .qr { width: 60%; max-width: 400px; }
            .qr svg { width: 100%; height: auto; }
            h1 { font-size: 28px; margin: 24px 0 8px; }
            p { font-size: 16px; color: #4B5C57; margin: 0; }
          </style>
        </head>
        <body>
          <div class="qr">${svg}</div>
          <h1>${storeName ?? ""}</h1>
          <p>${lang === "hi" ? "स्कैन करें और फ़ार्मेसी की जानकारी देखें" : "Scan to see our pharmacy information"}</p>
        </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => {
      printWindow.print();
    }, 500);
  }

  async function copyUrl() {
    await navigator.clipboard.writeText(PUBLIC_URL);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast.success(t("copied"));
  }

  function print() {
    window.print();
  }

  return (
    <div className="space-y-4 w-full max-w-5xl">
      {/* Not published banner */}
      {!canDownload && (
        <div className="bg-amber-50/80 backdrop-blur rounded-2xl border border-amber-200/80 shadow-[0_1px_3px_rgba(16,35,31,0.04)] px-4 py-3 flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
            <TriangleAlert size={16} />
          </div>
          <p className="text-[13px] text-amber-800 font-medium">
            {t("notPublished")}
          </p>
        </div>
      )}

      {/* Preview card */}
      <div className="bg-white/80 backdrop-blur rounded-2xl border border-slate-200/80 p-5 shadow-[0_1px_3px_rgba(16,35,31,0.04)]">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* QR preview */}
          <div className="flex flex-col items-center justify-center bg-white rounded-2xl border border-slate-200/80 p-6 shadow-[inset_0_1px_2px_rgba(16,35,31,0.03)]">
            <canvas ref={canvasRef} className="w-[256px] h-[256px]" />
            <div className="mt-4 text-center">
              <p className="text-[16px] font-semibold text-slate-900">
                {storeName ?? t("storeFallback")}
              </p>
              <p className="text-[13px] text-slate-400 mt-1">
                {lang === "hi"
                  ? "स्कैन करें और फ़ार्मेसी की जानकारी देखें"
                  : "Scan to see our pharmacy information"}
              </p>
            </div>
          </div>

          {/* Options */}
          <div className="space-y-4">
            <div>
              <label className="block text-[12px] font-medium text-slate-500 mb-1.5">
                {t("layout")}
              </label>
              <div className="flex gap-2">
                {(["a6", "a4"] as Layout[]).map((l) => (
                  <button
                    key={l}
                    onClick={() => setLayout(l)}
                    className={`h-9 px-4 rounded-xl text-[13px] font-medium border transition-colors ${
                      layout === l
                        ? "bg-[#0e7a53] text-white border-[#0e7a53] shadow-[0_4px_12px_rgba(14,122,83,0.25)]"
                        : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    {l === "a6" ? t("layoutA6") : t("layoutA4")}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-[12px] font-medium text-slate-500 mb-1.5">
                {t("language")}
              </label>
              <div className="flex gap-2">
                {(["en", "hi"] as Lang[]).map((l) => (
                  <button
                    key={l}
                    onClick={() => setLang(l)}
                    className={`h-9 px-4 rounded-xl text-[13px] font-medium border transition-colors ${
                      lang === l
                        ? "bg-[#0e7a53] text-white border-[#0e7a53] shadow-[0_4px_12px_rgba(14,122,83,0.25)]"
                        : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    {l === "en" ? "English" : "हिंदी"}
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-2">
              <p className="text-[12px] font-medium text-slate-500 mb-1.5">
                {t("url")}
              </p>
              <div className="flex items-center gap-2">
                <div className="flex-1 h-10 px-3.5 rounded-xl border border-slate-200 bg-slate-50 text-[13px] text-slate-600 truncate flex items-center">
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
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="bg-white/80 backdrop-blur rounded-2xl border border-slate-200/80 p-5 shadow-[0_1px_3px_rgba(16,35,31,0.04)]">
        <h3 className="text-[16px] font-semibold text-slate-900 mb-3">
          {t("download")}
        </h3>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={downloadPNG}
            disabled={!canDownload}
            className="h-10 px-4 rounded-xl bg-[#0e7a53] text-white text-[14px] font-medium hover:bg-[#0c6a48] disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center gap-1.5 shadow-[0_4px_12px_rgba(14,122,83,0.25)] transition-colors"
          >
            <Download size={16} />
            PNG (1024px)
          </button>
          <button
            onClick={downloadSVG}
            disabled={!canDownload}
            className="h-10 px-4 rounded-xl border border-slate-200 bg-white text-slate-700 text-[14px] font-medium hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center gap-1.5 transition-colors"
          >
            <Download size={16} />
            SVG
          </button>
          <button
            onClick={downloadPDF}
            disabled={!canDownload}
            className="h-10 px-4 rounded-xl border border-slate-200 bg-white text-slate-700 text-[14px] font-medium hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center gap-1.5 transition-colors"
          >
            <Printer size={16} />
            {t("downloadPoster")}
          </button>
          <button
            onClick={print}
            disabled={!canDownload}
            className="h-10 px-4 rounded-xl border border-slate-200 bg-white text-slate-700 text-[14px] font-medium hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center gap-1.5 transition-colors"
          >
            <Printer size={16} />
            {t("print")}
          </button>
        </div>
        <p className="text-[12px] text-slate-400 mt-3">
          {t("testScanHint")}
        </p>
      </div>
    </div>
  );
}