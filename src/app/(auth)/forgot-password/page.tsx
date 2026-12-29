import { getTranslations } from "next-intl/server";
import Image from "next/image";
import { ForgotForm } from "@/components/auth/forgot-form";

export default async function ForgotPasswordPage() {
  const t = await getTranslations("auth");
  return (
    <div className="relative min-h-screen flex items-center justify-center p-4 overflow-hidden">
      {/* Mobile background */}
      <Image
        src="/bg-mobile01.png"
        alt=""
        fill
        priority
        sizes="100vw"
        className="object-cover object-left md:hidden -z-10"
      />

      {/* Desktop background */}
      <Image
        src="/bg-desktop02.png"
        alt=""
        fill
        priority
        sizes="100vw"
        className="object-cover object-left hidden md:block -z-10"
      />

      {/* Card */}
      <div className="relative w-full max-w-[380px] rounded-2xl overflow-hidden shadow-[0_20px_50px_rgba(16,35,31,0.15)] bg-[#f7f8f2]">
        {/* Top cream section — logo */}
        <div className="flex justify-center pt-8 pb-4">
          <Image
            src="/logo.png"
            alt="Pharmacy Admin Logo"
            width={96}
            height={96}
            priority
            className="h-20 w-auto object-contain mix-blend-multiply"
          />
        </div>

        {/* Green rounded panel */}
        <div className="bg-[#0e7a53] rounded-tl-[32px] px-6 pt-7 pb-8">
          <h1 className="text-center text-white text-[22px] font-semibold">
            {t("forgotTitle")}
          </h1>
          <p className="text-center text-[13px] text-white/80 mt-1 mb-6">
            {t("forgotSubtitle")}
          </p>
          <ForgotForm />
        </div>
      </div>
    </div>
  );
}