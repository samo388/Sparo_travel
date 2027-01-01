import type { CatalogDestination, CatalogDestinationDetail, CatalogHotel, CatalogHotelDetail, CatalogPage, CatalogRoom, CatalogStayPrice } from "@sparo/types";

export type CatalogResult<T> = { ok: true; value: T } | { ok: false; reason: "missing" | "unavailable" | "invalid" };

export function catalogEndpoint(path: string): URL {
  const raw = process.env.SPARO_CATALOG_API_URL ?? "http://127.0.0.1:4000";
  const base = new URL(raw);
  if (!["http:", "https:"].includes(base.protocol) || base.href !== base.origin + "/") {
    throw new Error("SPARO_CATALOG_API_URL must be an HTTP origin");
  }
  return new URL("/api/v1/catalog/" + path, base);
}

async function get<T>(path: string, params?: Record<string, string>): Promise<CatalogResult<T>> {
  try {
    const url = catalogEndpoint(path);
    url.search = new URLSearchParams(params).toString();
    const response = await fetch(url, { cache: "no-store", redirect: "error", signal: AbortSignal.timeout(4500) });
    if (!response.ok) {
      return { ok: false, reason: response.status === 404 ? "missing" : response.status === 400 ? "invalid" : "unavailable" };
    }
    return { ok: true, value: await response.json() as T };
  } catch {
    return { ok: false, reason: "unavailable" };
  }
}

const segment = encodeURIComponent;
export const catalog = {
  destinations: (params?: Record<string, string>) => get<CatalogPage<CatalogDestination>>("destinations", params),
  destination: (slug: string) => get<CatalogDestinationDetail>("destinations/" + segment(slug)),
  hotels: (params?: Record<string, string>) => get<CatalogPage<CatalogHotel>>("hotels", params),
  hotel: (slug: string) => get<CatalogHotelDetail>("hotels/" + segment(slug)),
  rooms: (slug: string, params?: Record<string, string>) => get<CatalogPage<CatalogRoom>>("hotels/" + segment(slug) + "/rooms", params),
  pricing: (slug: string, code: string, startsOn: string, endsBefore: string) =>
    get<CatalogStayPrice>("hotels/" + segment(slug) + "/rooms/" + segment(code) + "/pricing", { startsOn, endsBefore }),
};
