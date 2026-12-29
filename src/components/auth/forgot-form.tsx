"use client";

import { useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { createClient } from "@/lib/supabase/client";

export function ForgotForm() {
  const t = useTranslations("auth");
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const supabase = createClient();
    await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setLoading(false);
    setSent(true);
  }

  if (sent) {
    return (
      <div className="space-y-4">
        <p className="text-[13px] text-lime-200 bg-white/15 border border-white/20 rounded-md px-3 py-2">
          {t("resetSent")}
        </p>
        <Link
          href="/login"
          className="text-[13px] text-lime-300 hover:underline block text-center"
        >
          {t("backToSignIn")}
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="rounded-lg bg-[#f5f7f0] px-3 py-2">
        <label className="block text-[11px] font-semibold text-gray-800">
          {t("email")}
        </label>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          placeholder="your@gmail.com"
          className="w-full bg-transparent text-[13px] text-gray-700 placeholder:text-gray-400 focus:outline-none"
        />
      </div>

      <button
        type="submit"
        disabled={loading}
        className="w-full h-11 rounded-lg bg-black text-white text-[14px] font-medium hover:bg-neutral-800 disabled:opacity-60"
      >
        {loading ? t("signingIn") : t("sendResetLink")}
      </button>

      <Link
        href="/login"
        className="text-[13px] text-lime-300 hover:underline block text-center"
      >
        {t("backToSignIn")}
      </Link>
    </form>
  );
}