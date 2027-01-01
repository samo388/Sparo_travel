import type { MetadataRoute } from "next";
import { headers } from "next/headers";
import { indexingOrigin } from "../home/site-origin";

export const dynamic = "force-dynamic";

export default async function robots(): Promise<MetadataRoute.Robots> {
  const origin = indexingOrigin((await headers()).get("host"));
  return origin ? { rules: { userAgent: "*", allow: "/" }, sitemap: new URL("/sitemap.xml", origin).href }
    : { rules: { userAgent: "*", disallow: "/" } };
}
