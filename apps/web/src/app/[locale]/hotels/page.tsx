import { notFound } from "next/navigation";
import { catalog } from "../../../catalog/api";
import { catalogText } from "../../../catalog/messages";
import { pageValue, queryValue, type SearchParams } from "../../../catalog/query";
import { CatalogCards, CatalogListFrame, CatalogUnavailable, Pagination } from "../../../catalog/views";
import { isLocale } from "../../../home/locale";

type Props = { params: Promise<{ locale: string }>; searchParams: Promise<SearchParams> };

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  return isLocale(locale) ? { title: catalogText[locale].hotels + " | SPARO Travel" } : {};
}

export default async function Page({ params, searchParams }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const inputs = await searchParams;
  const page = pageValue(inputs);
  const search = queryValue(inputs, "search", 100);
  const slug = queryValue(inputs, "destination", 160);
  const destination = /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) ? slug : "";
  const query = { ...(search && { search }), ...(destination && { destination }) };
  const result = await catalog.hotels({ ...query, page: String(page) });
  return <CatalogListFrame locale={locale} kind="hotels" search={search} destination={destination}>
    {result.ok ? <>
      <CatalogCards locale={locale} kind="hotels" items={result.value.items} />
      <Pagination locale={locale} base={`/${locale}/hotels`} {...result.value} query={query} />
    </> : <CatalogUnavailable locale={locale} />}
  </CatalogListFrame>;
}
