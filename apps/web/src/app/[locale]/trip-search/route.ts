import { isLocale } from "../../../home/locale";
import { tripDestination } from "../../../home/trip-planning";
import { catalog } from "../../../catalog/api";

export async function GET(request: Request, { params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) return new Response(null, { status: 404 });
  const { searchParams } = new URL(request.url);
  const search = (searchParams.get("destination") ?? "").trim().slice(0, 100);
  const results = search ? await catalog.destinations({ search, pageSize: "20" }) : undefined;
  const lookup = search.toLowerCase();
  const destination = results?.ok ? results.value.items.find(({ slug, name }) =>
    [slug, name[locale]].some((value) => value.toLowerCase() === lookup)) : undefined;
  const location = tripDestination(locale, destination?.slug ?? "", searchParams.get("date") ?? "", searchParams.get("type") ?? "", search);
  return new Response(null, { status: 303, headers: { Location: location, "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });
}
