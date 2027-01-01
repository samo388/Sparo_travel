import type { MetadataRoute } from "next";
import { headers } from "next/headers";
import { locales } from "../home/locale";
import { indexingOrigin } from "../home/site-origin";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const origin = indexingOrigin((await headers()).get("host"));
  if (!origin) return [];
  const languages = Object.fromEntries(locales.map((locale) => [locale, new URL(`/${locale}`, origin).href]));
  return locales.map((locale) => ({ url: languages[locale], alternates: { languages: { ...languages, "x-default": languages.en } } }));
}
