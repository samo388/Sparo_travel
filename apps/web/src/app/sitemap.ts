import type { MetadataRoute } from "next";
import { locales } from "../home/locale";
import { siteOrigin } from "../home/site-origin";

export default function sitemap(): MetadataRoute.Sitemap {
  const origin = siteOrigin();
  if (!origin) return [];
  const languages = Object.fromEntries(locales.map((locale) => [locale, new URL(`/${locale}`, origin).href]));
  return locales.map((locale) => ({ url: languages[locale], alternates: { languages } }));
}
