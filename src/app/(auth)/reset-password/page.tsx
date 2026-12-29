import { getTranslations } from "next-intl/server";
import { ResetForm } from "@/components/auth/reset-form";

export default async function ResetPasswordPage() {
  const t = await getTranslations("auth");
  return (
    <div className="min-h-screen flex items-center justify-center bg-canvas p-4">
      <div className="w-full max-w-[400px] bg-surface rounded-xl border border-border p-6 shadow-[0_1px_2px_rgba(16,35,31,0.05)]">
        <h1 className="text-[20px] font-semibold text-text-primary">
          {t("resetTitle")}
        </h1>
        <div className="mt-6">
          <ResetForm />
        </div>
      </div>
    </div>
  );
}