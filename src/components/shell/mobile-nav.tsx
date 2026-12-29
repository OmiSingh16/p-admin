"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import {
  LayoutGrid, Package, ArrowUpDown, Globe, MoreHorizontal,
  Store, FileBadge, UserRound, QrCode, Settings, LogOut, X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

const PRIMARY = [
  { key: "overview", href: "/", icon: LayoutGrid },
  { key: "inventory", href: "/inventory", icon: Package },
  { key: "stockUpdates", href: "/stock-updates", icon: ArrowUpDown },
  { key: "publicWebsite", href: "/public-website", icon: Globe },
] as const;

const MORE = [
  { key: "profile", href: "/profile", icon: Store },
  { key: "licences", href: "/licences", icon: FileBadge },
  { key: "pharmacist", href: "/pharmacist", icon: UserRound },
  { key: "qrCode", href: "/qr-code", icon: QrCode },
  { key: "settings", href: "/settings", icon: Settings },
] as const;

export function MobileNav() {
  const t = useTranslations("nav");
  const pathname = usePathname();
  const router = useRouter();
  const [moreOpen, setMoreOpen] = useState(false);

  function isActive(href: string) {
    return href === "/" ? pathname === "/" : pathname.startsWith(href);
  }

  async function handleLogout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <>
      {/* iPhone-style floating bottom nav */}
      <nav
        className="fixed bottom-4 left-4 right-4 z-40 md:hidden
                   bg-gradient-to-b from-green-900 via-green-950 to-[#032620] 
                   rounded-[28px] border border-white/10
                   shadow-[0_8px_32px_rgba(2,50,52,0.35)]"
      >
        <div className="grid grid-cols-5 h-[64px] px-2">
          {PRIMARY.map(({ key, href, icon: Icon }) => {
            const active = isActive(href);
            return (
              <Link
                key={key}
                href={href}
                className={`flex flex-col items-center justify-center gap-0.5 rounded-2xl transition-colors ${
                  active ? "text-lime-400" : "text-text-on-dark-muted"
                }`}
              >
                <Icon size={20} />
                <span className="text-[10px] font-medium truncate max-w-[56px]">
                  {t(key)}
                </span>
              </Link>
            );
          })}
          <button
            onClick={() => setMoreOpen(true)}
            className="flex flex-col items-center justify-center gap-0.5 text-text-on-dark-muted"
          >
            <MoreHorizontal size={20} />
            <span className="text-[10px] font-medium">{t("more")}</span>
          </button>
        </div>
      </nav>

      {/* More sheet — same as before */}
      {moreOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div
            className="absolute inset-0 bg-[rgba(2,50,52,0.45)]"
            onClick={() => setMoreOpen(false)}
          />
          <div className="absolute bottom-0 left-0 right-0 bg-surface rounded-t-2xl p-4 pb-8">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-[16px] font-semibold text-text-primary">
                {t("more")}
              </h3>
              <button
                onClick={() => setMoreOpen(false)}
                className="p-1.5 rounded-md hover:bg-surface-muted"
              >
                <X size={18} />
              </button>
            </div>
            <div className="space-y-1">
              {MORE.map(({ key, href, icon: Icon }) => (
                <Link
                  key={key}
                  href={href}
                  onClick={() => setMoreOpen(false)}
                  className={`flex items-center gap-3 h-12 px-3 rounded-md text-[14px] font-medium ${
                    isActive(href)
                      ? "bg-lime-100 text-green-900"
                      : "text-text-primary hover:bg-surface-muted"
                  }`}
                >
                  <Icon size={18} />
                  <span>{t(key)}</span>
                </Link>
              ))}
              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-3 h-12 px-3 rounded-md text-[14px] font-medium text-error hover:bg-error-bg"
              >
                <LogOut size={18} />
                <span>{t("logout")}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}