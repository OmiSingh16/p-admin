"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Eye, EyeOff } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import Link from "next/link";

const schema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

type FormValues = z.infer<typeof schema>;

export function LoginForm() {
  const t = useTranslations("auth");
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  async function onSubmit(values: FormValues) {
    setServerError(null);
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({
      email: values.email,
      password: values.password,
    });
    if (error) {
      setServerError(t("invalidCredentials"));
      return;
    }
    router.push("/");
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      {/* Email field */}
<div className="rounded-lg bg-[#f5f7f0] px-3 py-2">
  <label className="block text-[11px] font-semibold text-gray-800">
    {t("email")}
  </label>
  <input
    type="email"
    autoComplete="email"
    {...register("email")}
    placeholder="@gmail.com"
    className="w-full bg-transparent text-[13px] text-gray-700 placeholder:text-gray-400 focus:outline-none"
  />
  {errors.email && (
    <p className="text-[11px] text-red-600 mt-1">{t("invalidCredentials")}</p>
  )}
</div>

      <div className="rounded-lg bg-[#f5f7f0] px-3 py-2">
  <label className="block text-[11px] font-semibold text-gray-800">
    {t("password")}
  </label>
  <div className="relative">
    <input
      type={showPassword ? "text" : "password"}
      autoComplete="current-password"
      placeholder="••••••••••••"
      {...register("password")}
      className="w-full bg-transparent pr-8 text-[13px] text-gray-700 placeholder:text-gray-400 focus:outline-none"
    />
    <button
      type="button"
      onClick={() => setShowPassword((v) => !v)}
      className="absolute right-0 top-1/2 -translate-y-1/2 p-1 text-gray-500 hover:text-gray-700"
      aria-label={showPassword ? t("hidePassword") : t("showPassword")}
    >
      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
    </button>
  </div>
</div>

      <div className="flex justify-end">
  <div className="flex items-center justify-between text-[12px]">
  
  <Link href="/forgot-password" className="text-lime-300 hover:underline">
    {t("forgotPassword")}
  </Link>
</div>
</div>

      {serverError && (
        <p className="text-[13px] text-error bg-error-bg rounded-md px-3 py-2">
          {serverError}
        </p>
      )}

      <button
  type="submit"
  disabled={isSubmitting}
  className="w-full h-11 rounded-lg bg-black text-white text-[14px] font-medium hover:bg-neutral-800 disabled:opacity-60"
>
  {isSubmitting ? t("signingIn") : t("signIn")}
</button>
    </form>
  );
}