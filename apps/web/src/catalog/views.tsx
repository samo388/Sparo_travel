import Image from "next/image";
import Link from "next/link";
import type { CatalogMedia, CatalogSummary } from "@sparo/types";
import { Card, EmptyState, Input, SectionHeading } from "@sparo/ui/components/travel";
import type { Locale } from "../home/locale";
import { catalogText } from "./messages";

export const mediaPath = (id: string) => "/catalog-media/" + encodeURIComponent(id);

export function CatalogCards({ locale, kind, items }: { locale: Locale; kind: "destinations" | "hotels"; items: CatalogSummary[] }) {
  const t = catalogText[locale];
  if (!items.length) return <EmptyState>{kind === "destinations" ? t.emptyDestinations : t.emptyHotels}</EmptyState>;
  return <div className="package-grid">{items.map((item) =>
    <Card key={item.slug} className="package-card">
      {item.cover && <div className="package-image">
        <Image unoptimized fill src={mediaPath(item.cover.id)} alt={item.cover.alt[locale]} />
      </div>}
      <div className="package-copy"><h3>{item.name[locale]}</h3>
        <p className="line-clamp-3 whitespace-pre-line">{item.description[locale]}</p>
        <Link className="package-link mt-auto" href={`/${locale}/${kind}/${item.slug}`}>
          {t.explore}<span className="sr-only"> {item.name[locale]}</span><span aria-hidden="true">↗</span>
        </Link>
      </div>
    </Card>)}</div>;
}

export function Gallery({ locale, media }: { locale: Locale; media: CatalogMedia[] }) {
  if (!media.length) return null;
  const t = catalogText[locale];
  return <section className="mt-9"><h2 className="mb-4 text-2xl font-semibold">{t.gallery}</h2>
    <div className="stay-grid">{media.map((asset) => asset.type === "VIDEO"
      ? <video className="aspect-video w-full rounded-xl bg-black" key={asset.id} controls preload="metadata" aria-label={asset.alt[locale] || t.video}>
          <source src={mediaPath(asset.id)} type={asset.mimeType} />
        </video>
      : <div className="package-image overflow-hidden rounded-xl" key={asset.id}>
          <Image src={mediaPath(asset.id)} unoptimized fill alt={asset.alt[locale] || t.photo} />
        </div>)}</div>
  </section>;
}

export function CatalogUnavailable({ locale }: { locale: Locale }) {
  return <EmptyState>{catalogText[locale].unavailable}</EmptyState>;
}

export function CatalogListFrame({
  kind, locale, search, destination, featured, children,
}: {
  kind: "destinations" | "hotels"; locale: Locale; search: string; destination?: string; featured?: boolean; children: React.ReactNode;
}) {
  const t = catalogText[locale];
  return <main id="main" className="wrap page-section">
    <div className="mb-8"><Link className="package-link" href={`/${locale}/${kind === "destinations" ? "hotels" : "destinations"}`}>
      {kind === "destinations" ? t.allHotels : t.allDestinations}
    </Link></div>
    <SectionHeading title={t[kind]} />
    <form className="trip-search mb-9 flex flex-wrap items-end gap-4" action={`/${locale}/${kind}`}>
      <label className="grid min-w-0 flex-1 gap-2">{t.search}<Input type="search" name="search" maxLength={100} defaultValue={search} /></label>
      {destination && <input type="hidden" name="destination" value={destination} />}
      {kind === "destinations" && <label className="flex min-h-12 items-center gap-2"><input type="checkbox" name="featured" value="true" defaultChecked={featured} />{t.featured}</label>}
      <button className="action action-primary" type="submit">{t.search}</button>
    </form>
    {children}
  </main>;
}

export function Pagination({ locale, base, page, total, pageSize, query, pageParam = "page" }: {
  locale: Locale; base: string; page: number; total: number; pageSize: number; query: Record<string, string>; pageParam?: string;
}) {
  const last = Math.max(1, Math.ceil(total / pageSize));
  if (last <= 1 && page <= 1) return null;
  const t = catalogText[locale];
  const link = (target: number) => `${base}?${new URLSearchParams({ ...query, [pageParam]: String(target) })}`;
  return <nav aria-label={t.pagination} className="mt-7 flex flex-wrap items-center gap-4">
    {page > 1 && <Link className="action action-outline" href={link(Math.min(page - 1, last))}>{t.previous}</Link>}
    <span>{t.page} {new Intl.NumberFormat(locale).format(page)}</span>
    {page < last && <Link className="action action-outline" href={link(page + 1)}>{t.next}</Link>}
  </nav>;
}

export function CatalogDetailsFrame({ locale, kind, name, description, children }: {
  locale: Locale; kind: "destinations" | "hotels"; name: string; description: string; children: React.ReactNode;
}) {
  return <main id="main" className="wrap page-section">
    <Link className="package-link mb-6" href={`/${locale}/${kind}`}>{catalogText[locale].back}</Link>
    <h1 className="text-balance text-4xl font-semibold md:text-6xl">{name}</h1>
    <p className="mt-5 max-w-3xl whitespace-pre-line text-lg leading-relaxed text-sparo-gray">{description}</p>
    {children}
  </main>;
}
