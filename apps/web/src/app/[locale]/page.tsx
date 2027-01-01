import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { Homepage } from "../../home/homepage";
import { isLocale } from "../../home/locale";
import { homeContentSource } from "../../home/mock-content";
import { indexingOrigin, siteOrigin } from "../../home/site-origin";
import { catalog } from "../../catalog/api";
import "../../home/editorial.css";

type PageProps = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const origin = siteOrigin();
  const index = Boolean(origin && indexingOrigin((await headers()).get("host"), origin));
  const title = locale === "en" ? "SPARO Travel | Explore Egypt" : "سبارو ترافل | استكشف مصر";
  const description = locale === "en"
    ? "Discover Egypt’s Red Sea coast, Nile Valley, and Western Desert with SPARO Travel."
    : "اكتشف ساحل البحر الأحمر ووادي النيل والصحراء الغربية مع سبارو ترافل.";
  return {
    title, description,
    ...(origin && {
      metadataBase: origin,
      alternates: { canonical: `/${locale}`, languages: { en: "/en", ar: "/ar", "x-default": "/en" } },
    }),
    openGraph: {
      title, description, type: "website", locale: locale === "ar" ? "ar_EG" : "en_EG",
      alternateLocale: [locale === "ar" ? "en_EG" : "ar_EG"],
      ...(origin && { url: `/${locale}`, images: [{ url: "/travel/giza.webp", alt: title }] }),
    },
    robots: { index, follow: index },
  };
}

export default async function Page({ params }: PageProps) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const featured = catalog.destinations({ featured: "true", pageSize: "4" });
  const hotels = catalog.hotels({ pageSize: "3" });
  const search = catalog.destinations({ pageSize: "100" });
  const content = await homeContentSource.getHomepage();
  return <Homepage locale={locale} content={content} featured={featured} hotels={hotels} search={search} />;
}
