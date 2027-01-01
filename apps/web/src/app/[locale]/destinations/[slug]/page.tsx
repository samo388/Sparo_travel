import Link from "next/link";
import { notFound } from "next/navigation";
import { catalog } from "../../../../catalog/api";
import { catalogText } from "../../../../catalog/messages";
import { CatalogDetailsFrame, CatalogUnavailable, Gallery } from "../../../../catalog/views";
import { isLocale } from "../../../../home/locale";
import { PlanningNote } from "../../../../catalog/planning-note";
import type { SearchParams } from "../../../../catalog/query";

type Props = { params: Promise<{ locale: string; slug: string }>; searchParams: Promise<SearchParams> };

export async function generateMetadata({ params }: Props) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) return {};
  const item = await catalog.destination(slug);
  return item.ok ? { title: item.value.name[locale] + " | SPARO Travel", description: item.value.description[locale].slice(0, 155) } : {};
}

export default async function Page({ params, searchParams }: Props) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const t = catalogText[locale];
  const item = await catalog.destination(slug);
  if (!item.ok) {
    if (item.reason === "missing") notFound();
    return <CatalogDetailsFrame locale={locale} kind="destinations" name={t.destinations} description=""><CatalogUnavailable locale={locale} /></CatalogDetailsFrame>;
  }
  const data = item.value;
  const media = data.cover ? [data.cover, ...data.media.filter((asset) => asset.id !== data.cover?.id)] : data.media;
  return <CatalogDetailsFrame locale={locale} kind="destinations" name={data.name[locale]} description={data.description[locale]}>
    <PlanningNote locale={locale} query={await searchParams} />
    <Link className="action action-primary mt-6" href={`/${locale}/hotels?destination=${encodeURIComponent(slug)}`}>{t.hotelsHere}</Link>
    <Gallery locale={locale} media={media} />
    {data.attractions[locale].length > 0 && <section className="mt-9">
      <h2 className="mb-4 text-2xl font-semibold">{t.attractions}</h2>
      <ul className="list-inside list-disc space-y-2">{data.attractions[locale].map((item, index) => <li key={index}>{item}</li>)}</ul>
    </section>}
  </CatalogDetailsFrame>;
}
