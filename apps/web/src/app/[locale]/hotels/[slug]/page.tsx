import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, EmptyState } from "@sparo/ui/components/travel";
import { catalog } from "../../../../catalog/api";
import { catalogText } from "../../../../catalog/messages";
import { pageValue, queryValue, type SearchParams } from "../../../../catalog/query";
import { RoomCard } from "../../../../catalog/room-card";
import { CatalogDetailsFrame, CatalogUnavailable, Gallery, Pagination } from "../../../../catalog/views";
import { isLocale } from "../../../../home/locale";

type Props = { params: Promise<{ locale: string; slug: string }>; searchParams: Promise<SearchParams> };

export async function generateMetadata({ params }: Props) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) return {};
  const item = await catalog.hotel(slug);
  return item.ok ? { title: item.value.name[locale] + " | SPARO Travel", description: item.value.description[locale].slice(0, 155) } : {};
}

export default async function Page({ params, searchParams }: Props) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const t = catalogText[locale];
  const inputs = await searchParams;
  const page = pageValue(inputs);
  const [item, rooms] = await Promise.all([catalog.hotel(slug), catalog.rooms(slug, { page: String(page), pageSize: "10" })]);
  if (!item.ok) {
    if (item.reason === "missing") notFound();
    return <CatalogDetailsFrame locale={locale} kind="hotels" name={t.hotels} description=""><CatalogUnavailable locale={locale} /></CatalogDetailsFrame>;
  }
  const data = item.value;
  const roomCode = queryValue(inputs, "room", 80);
  const startsOn = queryValue(inputs, "startsOn", 10);
  const endsBefore = queryValue(inputs, "endsBefore", 10);
  const selected = rooms.ok && rooms.value.items.find(({ code }) => code === roomCode);
  const dates = selected && startsOn && endsBefore ? { startsOn, endsBefore } : undefined;
  const quote = dates && selected ? await catalog.pricing(slug, selected.code, startsOn, endsBefore) : undefined;
  const base = `/${locale}/hotels/${slug}`;
  return <CatalogDetailsFrame locale={locale} kind="hotels" name={data.name[locale]} description={data.description[locale]}>
    <div className="mt-5 flex flex-wrap items-center gap-3">
      <Badge>{data.bookingOpen ? t.availabilityOpen : t.availabilityClosed}</Badge>
      {data.destinations.map((item) => <Link className="package-link" key={item.slug} href={`/${locale}/destinations/${item.slug}`}>{item.name[locale]}</Link>)}
    </div>
    <Gallery locale={locale} media={data.media} />
    {data.facilities[locale].length > 0 && <section className="mt-9">
      <h2 className="mb-4 text-2xl font-semibold">{t.facilities}</h2>
      <ul className="list-inside list-disc space-y-2">{data.facilities[locale].map((item, index) => <li key={index}>{item}</li>)}</ul>
    </section>}
    <section className="mt-12">
      <h2 className="mb-4 text-3xl font-semibold">{t.rooms}</h2>
      {rooms.ok ? <>
        {rooms.value.items.length ? <div className="grid gap-5">
          {rooms.value.items.map((room) => <RoomCard key={room.code} locale={locale} room={room} base={base} page={page}
            dates={room.code === roomCode ? dates : undefined} quote={room.code === roomCode ? quote : undefined} />)}
        </div> : <EmptyState>{t.noRooms}</EmptyState>}
        <Pagination locale={locale} base={base} {...rooms.value} query={{}} />
      </> : <EmptyState>{t.roomsUnavailable}</EmptyState>}
    </section>
  </CatalogDetailsFrame>;
}
