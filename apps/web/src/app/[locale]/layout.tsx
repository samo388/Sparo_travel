import { notFound } from "next/navigation";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { direction, isLocale, locales } from "../../home/locale";
import { SiteFooter, SiteHeader } from "../../home/site-chrome";
import "../globals.css";

export const metadata: Metadata = {
  icons: { icon: "/favicon.ico" },
  robots: { index: false, follow: false },
};

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({ children, params }: { children: ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return <html lang={locale} dir={direction(locale)}><body><SiteHeader locale={locale} />{children}<SiteFooter locale={locale} /></body></html>;
}
