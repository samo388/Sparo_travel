import { BadRequestException } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import type { CatalogStayPrice } from "@sparo/types";
import type { StayInput } from "./catalog.dto";

const dayMs = 86_400_000;
const dateString = (date: Date) => date.toISOString().slice(0, 10);

function calendarDate(value: string) {
  const date = new Date(value + "T00:00:00.000Z");
  if (!Number.isFinite(date.valueOf()) || dateString(date) !== value || date.getUTCFullYear() < 1) {
    throw new BadRequestException("Invalid calendar date");
  }
  return date;
}

export function priceRange(input: StayInput, maxNights?: number) {
  const startsOn = calendarDate(input.startsOn);
  const endsBefore = calendarDate(input.endsBefore);
  const nights = (endsBefore.valueOf() - startsOn.valueOf()) / dayMs;
  if (nights <= 0 || (maxNights !== undefined && nights > maxNights)) {
    throw new BadRequestException(maxNights ? `Stay must be between 1 and ${maxNights} nights` : "End date must be after start date");
  }
  return { startsOn, endsBefore, nights };
}

type Rate = { startsOn: Date; endsBefore: Date; pricePerNight: Prisma.Decimal };

export function stayPrice(range: ReturnType<typeof priceRange>, rates: Rate[]): CatalogStayPrice {
  let total = new Prisma.Decimal(0);
  let cursor = range.startsOn.valueOf();
  let firstUnpricedNight: string | null = null;
  const periods: CatalogStayPrice["periods"] = [];
  for (const rate of rates) {
    const start = Math.max(range.startsOn.valueOf(), rate.startsOn.valueOf());
    const end = Math.min(range.endsBefore.valueOf(), rate.endsBefore.valueOf());
    if (start >= end) continue;
    if (start > cursor) firstUnpricedNight ??= dateString(new Date(cursor));
    cursor = end;
    const nights = (end - start) / dayMs;
    total = total.plus(rate.pricePerNight.mul(nights));
    periods.push({ startsOn: dateString(new Date(start)), endsBefore: dateString(new Date(end)), nights, pricePerNight: rate.pricePerNight.toFixed(2) });
  }
  if (cursor < range.endsBefore.valueOf()) firstUnpricedNight ??= dateString(new Date(cursor));
  return {
    currency: "EGP", startsOn: dateString(range.startsOn), endsBefore: dateString(range.endsBefore),
    nights: range.nights, total: firstUnpricedNight ? null : total.toFixed(2), firstUnpricedNight, periods,
  };
}
