"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import {
  LayoutGrid, Store, FileBadge, UserRound, Package,
  ArrowUpDown, Globe, QrCode, Settings, LogOut,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

const NAV = [
  { key: "overview", href: "/", icon: LayoutGrid },
  { key: "profile", href: "/profile", icon: Store },
  { key: "licences", href: "/licences", icon: FileBadge },
  { key: "pharmacist", href: "/pharmacist", icon: UserRound },
  { key: "inventory", href: "/inventory", icon: Package },
  { key: "stockUpdates", href: "/stock-updates", icon: ArrowUpDown },
  { key: "publicWebsite", href: "/public-website", icon: Globe },
  { key: "qrCode", href: "/qr-code", icon: QrCode },
] as const;

export function Sidebar() {
  const t = useTranslations("nav");
  const pathname = usePathname();
  const router = useRouter();

  async function handleLogout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <aside className="w-60 shrink-0 h-full bg-gradient-to-b from-green-900 via-green-950 to-[#032620] rounded-2xl border border-white/5 ring-1 ring-inset ring-white/5 flex flex-col p-3 text-text-on-dark-muted shadow-[0_8px_32px_rgba(2,50,52,0.35)]">
      {/* Logo */}
      <div className="flex items-center gap-2.5 px-2 py-2 mb-2">
        <div className="w-10 h-10 rounded-xl bg-[#a3e635] flex items-center justify-center overflow-hidden shrink-0">
          <Image
            src="/logo.png"
            alt="Pharmacy Admin Logo"
            width={40}
            height={40}
            className="h-8 w-auto object-contain mix-blend-multiply"
          />
        </div>
        <div className="flex flex-col leading-tight">
          <span className="text-[16px] font-semibold text-white">Pharmacy</span>
          <span className="text-[11px] text-white/50">Admin Panel</span>
        </div>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto no-scrollbar">
        {NAV.map(({ key, href, icon: Icon }) => {
          const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
          return (
            <Link
              key={key}
              href={href}
              className={`relative flex items-center gap-3 h-10 px-3 rounded-xl text-[14px] font-medium transition-all ${
                active
                  ? "bg-green-900/80 text-lime-400 shadow-[inset_0_1px_0_rgba(163,230,53,0.15)]"
                  : "text-white/60 hover:text-white hover:bg-white/10"
              }`}
            >
              {active && (
                <span className="absolute left-0 top-1/2 -translate-y-1/2 h-5 w-1 rounded-r-full bg-lime-400 shadow-[0_0_8px_rgba(163,230,53,0.8)]" />
              )}
              <Icon size={18} className={active ? "text-lime-400" : ""} />
              <span>{t(key)}</span>
            </Link>
          );
        })}
      </nav>

      <div className="space-y-1 pt-2 border-t border-white/10">
        <Link
          href="/settings"
          className={`relative flex items-center gap-3 h-10 px-3 rounded-xl text-[14px] font-medium transition-all ${
            pathname.startsWith("/settings")
              ? "bg-green-900/80 text-lime-400"
              : "text-white/60 hover:text-white hover:bg-white/10"
          }`}
        >
          <Settings size={18} />
          <span>{t("settings")}</span>
        </Link>
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 h-10 px-3 rounded-xl text-[14px] font-medium text-white/60 hover:text-red-300 hover:bg-red-500/10 transition-all"
        >
          <LogOut size={18} />
          <span>{t("logout")}</span>
        </button>
      </div>
    </aside>
  );
}