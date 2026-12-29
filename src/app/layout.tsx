import type { Metadata } from "next";
import { Poppins, Noto_Sans_Devanagari } from "next/font/google";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages } from "next-intl/server";
import "./globals.css";
import { Providers } from "./providers";
import { ToastProvider } from "@/components/ui/toast";

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-poppins",
  display: "swap",
});

const devanagari = Noto_Sans_Devanagari({
  subsets: ["devanagari"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-devanagari",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Pharmacy Admin",
  robots: { index: false, follow: false },
};

export const instant = false;

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const locale = await getLocale();
  const messages = await getMessages();

  return (
    <html
      lang={locale === "hi" ? "hi-IN" : "en-IN"}
      className={`${poppins.variable} ${devanagari.variable}`}
    >
      <body className="font-sans">
  <NextIntlClientProvider messages={messages}>
    <Providers>
            <ToastProvider>{children}</ToastProvider>
          </Providers>
  </NextIntlClientProvider>
</body>
    </html>
  );
}