import type { CatalogRoom, CatalogStayPrice } from "@sparo/types";
import { Badge, Card, Input } from "@sparo/ui/components/travel";
import type { CatalogResult } from "./api";
import { Gallery } from "./views";
import { catalogText } from "./messages";
import { travelDate, type Locale } from "../home/locale";

function quoteAmount(value: string, locale: Locale) {
  return new Intl.NumberFormat(locale === "ar" ? "ar-EG" : "en-EG", {
    style: "currency", currency: "EGP", minimumFractionDigits: 2,
  }).format(value as `${number}`);
}

export function RoomCard({ locale, room, base, page, dates, quote }: {
  locale: Locale; room: CatalogRoom; base: string; page: number; dates?: { startsOn: string; endsBefore: string };
  quote?: CatalogResult<CatalogStayPrice>;
}) {
  const t = catalogText[locale];
  return <Card className="package-copy" id={`room-${room.code}`}>
    <header className="flex flex-wrap items-center justify-between gap-2">
      <h3>{room.name[locale]}</h3><Badge>{room.bookingOpen ? t.availabilityOpen : t.availabilityClosed}</Badge>
    </header>
    <p className="whitespace-pre-line">{room.description[locale]}</p>
    <p>{t.occupancy} · {new Intl.NumberFormat(locale).format(room.maxOccupancy)}</p>
    <Gallery locale={locale} media={room.media} />
    <form action={base + "#room-" + room.code} className="flex flex-wrap items-end gap-3 py-2">
      <input type="hidden" name="room" value={room.code} />
      <input type="hidden" name="page" value={page} />
      <label className="grid min-w-0 gap-1">{t.checkIn}<Input type="date" name="startsOn" required defaultValue={dates?.startsOn} /></label>
      <label className="grid min-w-0 gap-1">{t.checkOut}<Input type="date" name="endsBefore" required defaultValue={dates?.endsBefore} /></label>
      <button type="submit" className="action action-outline">{t.viewPricing}</button>
    </form>
    {quote && <div className="rounded-lg bg-background p-4">
      {quote.ok ? <>
        <h4 className="font-semibold">{t.estimate}</h4>
        <p><time dateTime={quote.value.startsOn}>{travelDate(quote.value.startsOn, locale)}</time>
          {" – "}<time dateTime={quote.value.endsBefore}>{travelDate(quote.value.endsBefore, locale)}</time></p>
        {quote.value.total === null ? <p>{t.noPrice}</p> : <strong className="text-accent">{quoteAmount(quote.value.total, locale)}</strong>}
        <p className="mt-2">{t.priceNote}</p>
      </> : <p>{quote.reason === "invalid" ? t.invalidDates : t.unavailable}</p>}
    </div>}
  </Card>;
}
