"use client";

import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import Image from "next/image";
import { LanguageSwitcher } from "@/components/shell/language-switcher";

const TITLE_KEY: Record<string, { title: string; subtitle?: string }> = {
  "/": { title: "overview.title", subtitle: "overview.subtitle" },
  "/profile": { title: "nav.profile" },
  "/licences": { title: "nav.licences" },
  "/pharmacist": { title: "nav.pharmacist" },
  "/inventory": { title: "nav.inventory" },
  "/stock-updates": { title: "nav.stockUpdates" },
  "/public-website": { title: "nav.publicWebsite" },
  "/qr-code": { title: "nav.qrCode" },
  "/settings": { title: "nav.settings" },
};

export function TopBar() {
  const pathname = usePathname();
  const tNav = useTranslations("nav");
  const tOverview = useTranslations("overview");

  const key =
    Object.keys(TITLE_KEY)
      .filter((k) => (k === "/" ? pathname === "/" : pathname.startsWith(k)))
      .sort((a, b) => b.length - a.length)[0] ?? "/";

  const entry = TITLE_KEY[key];
  const title = entry.title.startsWith("overview.")
    ? tOverview(entry.title.replace("overview.", ""))
    : tNav(entry.title.replace("nav.", ""));
  const subtitle = entry.subtitle
    ? tOverview(entry.subtitle.replace("overview.", ""))
    : undefined;

  return (
    <header className="h-16 rounded-2xl flex items-center justify-between px-4 shrink-0 relative overflow-hidden
                       bg-gradient-to-b from-green-900 via-green-950 to-[#032620] 
                       border border-white/10 ring-1 ring-inset ring-white/10
                       shadow-[0_10px_36px_rgba(6,78,59,0.25)]">
      {/* subtle lime glow */}
      <div className="pointer-events-none absolute -top-12 -left-10 h-32 w-32 rounded-full bg-lime-300/10 blur-3xl" />

      <div className="relative flex items-center gap-3 min-w-0">
        {/* Mobile logo + name */}
        <div className="flex md:hidden items-center gap-2.5 shrink-0">
          <div className="w-9 h-9 rounded-xl bg-[#a3e635] flex items-center justify-center overflow-hidden ring-1 ring-white/20">
            <Image
              src="/logo.png"
              alt="Pharmacy Admin Logo"
              width={36}
              height={36}
              className="h-7 w-auto object-contain mix-blend-multiply"
            />
          </div>
          <div className="flex flex-col leading-tight">
            <span className="text-[15px] font-semibold text-white truncate">
              Pharmacy
            </span>
            <span className="text-[11px] text-white/60">Admin</span>
          </div>
        </div>

        {/* Page title (desktop) */}
        <div className="hidden md:block">
          <h1 className="text-[20px] font-semibold text-white leading-tight tracking-tight">
            {title}
          </h1>
          {subtitle && (
            <p className="text-[12px] text-white/70 mt-0.5">{subtitle}</p>
          )}
        </div>
      </div>

      <div className="relative flex items-center gap-3 shrink-0">
        <div className="hidden sm:block w-px h-6 bg-white/20" />
        <LanguageSwitcher />
      </div>
    </header>
  );
}