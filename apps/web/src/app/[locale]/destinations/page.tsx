import { notFound } from "next/navigation";
import { catalog } from "../../../catalog/api";
import { catalogText } from "../../../catalog/messages";
import { pageValue, queryValue, type SearchParams } from "../../../catalog/query";
import { CatalogCards, CatalogListFrame, CatalogUnavailable, Pagination } from "../../../catalog/views";
import { isLocale } from "../../../home/locale";
import { PlanningNote } from "../../../catalog/planning-note";

type Props = { params: Promise<{ locale: string }>; searchParams: Promise<SearchParams> };

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  return isLocale(locale) ? { title: catalogText[locale].destinations + " | SPARO Travel" } : {};
}

export default async function Page({ params, searchParams }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const inputs = await searchParams;
  const page = pageValue(inputs);
  const search = queryValue(inputs, "search", 100);
  const featured = queryValue(inputs, "featured", 5) === "true";
  const query = { ...(search && { search }), ...(featured && { featured: "true" }) };
  const result = await catalog.destinations({ ...query, page: String(page) });
  return <CatalogListFrame locale={locale} kind="destinations" search={search} featured={featured}>
    <PlanningNote locale={locale} query={inputs} />
    {result.ok ? <>
      <CatalogCards locale={locale} kind="destinations" items={result.value.items} />
      <Pagination locale={locale} base={`/${locale}/destinations`} {...result.value} query={query} />
    </> : <CatalogUnavailable locale={locale} />}
  </CatalogListFrame>;
}
