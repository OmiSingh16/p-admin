"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { createClient } from "@/lib/supabase/client";

export function ResetForm() {
  const t = useTranslations("auth");
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (password.length < 10) {
      setError(t("passwordMin"));
      return;
    }
    if (password !== confirm) {
      setError(t("passwordMismatch"));
      return;
    }
    setLoading(true);
    const supabase = createClient();
    const { error } = await supabase.auth.updateUser({ password });
    setLoading(false);
    if (error) {
      setError(error.message);
    } else {
      router.push("/");
      router.refresh();
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div>
        <label className="block text-[13px] font-medium text-text-secondary mb-1">
          {t("newPassword")}
        </label>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          className="w-full h-10 px-3 rounded-md border border-border-input bg-surface text-[14px]"
        />
      </div>
      <div>
        <label className="block text-[13px] font-medium text-text-secondary mb-1">
          {t("confirmPassword")}
        </label>
        <input
          type="password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          required
          className="w-full h-10 px-3 rounded-md border border-border-input bg-surface text-[14px]"
        />
      </div>
      {error && (
        <p className="text-[13px] text-error bg-error-bg rounded-md px-3 py-2">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={loading}
        className="w-full h-10 rounded-md bg-lime-300 text-green-900 text-[14px] font-medium hover:bg-lime-400 disabled:opacity-60"
      >
        {loading ? t("signingIn") : t("updatePassword")}
      </button>
    </form>
  );
}