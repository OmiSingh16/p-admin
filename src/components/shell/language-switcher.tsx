"use client";

import { useLocale } from "next-intl";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";

export function LanguageSwitcher() {
  const locale = useLocale();
  const router = useRouter();
  const t = useTranslations("common");

  function setLocale(next: "en" | "hi") {
    document.cookie = `NEXT_LOCALE=${next}; path=/; max-age=31536000; samesite=lax`;
    router.refresh();
  }

  return (
    <div
      role="group"
      aria-label={`${t("language")} / भाषा`}
      className="inline-flex items-center rounded-lg border border-white/30 p-[2px] h-9"
    >
      {(["en", "hi"] as const).map((code) => {
        const selected = locale === code;
        return (
          <button
            key={code}
            type="button"
            onClick={() => setLocale(code)}
            aria-pressed={selected}
            lang={code === "hi" ? "hi-IN" : "en-IN"}
            className={`px-3 h-[32px] rounded-md text-[13px] font-medium transition-colors ${
              selected
                ? "bg-[#a3e635] text-green-900"
                : "text-white hover:bg-white/10"
            }`}
          >
            {code === "en" ? "English" : "हिंदी"}
          </button>
        );
      })}
    </div>
  );
}