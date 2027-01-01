import { Injectable, NotFoundException } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import type { CatalogDestination, CatalogDestinationDetail, CatalogHotel, CatalogHotelDetail, CatalogMedia, CatalogPage, CatalogRoom } from "@sparo/types";
import { type ListQuery, pagination, textFilter } from "../common/http/list-query";
import { PrismaService } from "../database/prisma.service";
import type { DestinationQuery, HotelQuery, StayInput } from "./catalog.dto";
import { priceRange, stayPrice } from "./catalog-pricing";

export const publishedDestination = { status: "PUBLISHED" } satisfies Prisma.DestinationWhereInput;
export const publishedHotel = {
  status: "PUBLISHED",
  destinations: { some: { isActive: true, destination: publishedDestination } },
} satisfies Prisma.HotelWhereInput;
export const publishedRoom = { status: "PUBLISHED", hotel: publishedHotel } satisfies Prisma.RoomTypeWhereInput;

export const mediaFields = { id: true, type: true, mimeType: true, altAr: true, altEn: true } satisfies Prisma.MediaAssetSelect;
type MediaRow = Prisma.MediaAssetGetPayload<{ select: typeof mediaFields }>;
const mediaSelect = { select: mediaFields, orderBy: { id: "asc" as const } };
const names = { slug: true, nameAr: true, nameEn: true } as const;
const summary = { ...names, descriptionAr: true, descriptionEn: true } as const;
const destinationSummary = { ...summary, isFeatured: true, coverMedia: { select: mediaFields } };
const hotelSummary = {
  ...summary, availability: true,
  destinations: {
    where: { isActive: true, destination: publishedDestination }, orderBy: { destinationId: "asc" as const },
    select: { destination: { select: names } },
  },
  media: { ...mediaSelect, where: { type: "IMAGE" as const }, take: 1 },
} satisfies Prisma.HotelSelect;
const roomView = {
  code: true, nameAr: true, nameEn: true, descriptionAr: true, descriptionEn: true,
  maxOccupancy: true, availability: true, media: mediaSelect, hotel: { select: { availability: true } },
} satisfies Prisma.RoomTypeSelect;

export function nameSearch(search?: string) {
  const filter = textFilter(search);
  return filter ? { OR: [{ nameAr: filter }, { nameEn: filter }, { slug: filter }] } : {};
}

export function hotelDestination(slug?: string, onlyPublished = false) {
  return slug ? { destinations: { some: {
    isActive: true, destination: { slug, ...(onlyPublished ? publishedDestination : {}) },
  } } } : {};
}

function media(row: MediaRow): CatalogMedia {
  return {
    id: row.id, type: row.type, mimeType: row.mimeType, alt: { ar: row.altAr ?? "", en: row.altEn ?? "" },
    url: `/api/v1/catalog/media/${row.id}`,
  };
}

function destination(row: Prisma.DestinationGetPayload<{ select: typeof destinationSummary }>): CatalogDestination {
  return {
    slug: row.slug, name: { ar: row.nameAr, en: row.nameEn }, description: { ar: row.descriptionAr, en: row.descriptionEn },
    featured: row.isFeatured, cover: row.coverMedia ? media(row.coverMedia) : null,
  };
}

function hotel(row: Prisma.HotelGetPayload<{ select: typeof hotelSummary }>): CatalogHotel {
  return {
    slug: row.slug, name: { ar: row.nameAr, en: row.nameEn }, description: { ar: row.descriptionAr, en: row.descriptionEn },
    bookingOpen: row.availability === "OPEN", cover: row.media[0] ? media(row.media[0]) : null,
    destinations: row.destinations.map(({ destination: item }) => ({
      slug: item.slug, name: { ar: item.nameAr, en: item.nameEn },
    })),
  };
}

function room(row: Prisma.RoomTypeGetPayload<{ select: typeof roomView }>): CatalogRoom {
  return {
    code: row.code, name: { ar: row.nameAr, en: row.nameEn },
    description: { ar: row.descriptionAr ?? "", en: row.descriptionEn ?? "" },
    maxOccupancy: row.maxOccupancy, bookingOpen: row.availability === "OPEN" && row.hotel.availability === "OPEN",
    media: row.media.map(media),
  };
}

export function page<T>(items: T[], total: number, query: ListQuery): CatalogPage<T> {
  return { items, total, page: query.page, pageSize: query.pageSize };
}

@Injectable()
export class PublicCatalogService {
  constructor(private readonly prisma: PrismaService) {}

  async destinations(query: DestinationQuery) {
    const where = {
      ...publishedDestination, ...nameSearch(query.search),
      isFeatured: query.featured === undefined ? undefined : query.featured === "true",
    };
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.destination.findMany({ where, select: destinationSummary, orderBy: [{ isFeatured: "desc" }, { slug: "asc" }], ...pagination(query) }),
      this.prisma.destination.count({ where }),
    ], { isolationLevel: "RepeatableRead" });
    return page(rows.map(destination), total, query);
  }

  async destination(slug: string): Promise<CatalogDestinationDetail> {
    const row = await this.prisma.destination.findFirst({
      where: { slug, ...publishedDestination },
      select: { ...destinationSummary, attractionsAr: true, attractionsEn: true, gallery: mediaSelect },
    });
    if (!row) throw new NotFoundException();
    return { ...destination(row), attractions: { ar: row.attractionsAr, en: row.attractionsEn }, media: row.gallery.map(media) };
  }

  async hotels(query: HotelQuery) {
    const where = { ...nameSearch(query.search), AND: [publishedHotel, hotelDestination(query.destination, true)] };
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.hotel.findMany({ where, select: hotelSummary, orderBy: { slug: "asc" }, ...pagination(query) }),
      this.prisma.hotel.count({ where }),
    ], { isolationLevel: "RepeatableRead" });
    return page(rows.map(hotel), total, query);
  }

  async hotel(slug: string): Promise<CatalogHotelDetail> {
    const row = await this.prisma.hotel.findFirst({
      where: { slug, ...publishedHotel },
      select: { ...hotelSummary, facilitiesAr: true, facilitiesEn: true, media: mediaSelect },
    });
    if (!row) throw new NotFoundException();
    return {
      ...hotel({ ...row, media: row.media.filter(({ type }) => type === "IMAGE").slice(0, 1) }),
      facilities: { ar: row.facilitiesAr, en: row.facilitiesEn }, media: row.media.map(media),
    };
  }

  async rooms(hotelSlug: string, query: ListQuery) {
    return this.prisma.$transaction(async (tx) => {
      const hotel = await tx.hotel.findFirst({ where: { slug: hotelSlug, ...publishedHotel }, select: { id: true } });
      if (!hotel) throw new NotFoundException();
      const filter = textFilter(query.search);
      const where = {
        hotelId: hotel.id, status: "PUBLISHED" as const,
        OR: filter ? [{ code: filter }, { nameAr: filter }, { nameEn: filter }] : undefined,
      };
      const rows = await tx.roomType.findMany({ where, select: roomView, orderBy: { code: "asc" }, ...pagination(query) });
      return page(rows.map(room), await tx.roomType.count({ where }), query);
    }, { isolationLevel: "RepeatableRead" });
  }

  async price(hotelSlug: string, code: string, input: StayInput) {
    const range = priceRange(input, 366);
    return this.prisma.$transaction(async (tx) => {
      const room = await tx.roomType.findFirst({
        where: { code, status: "PUBLISHED", hotel: { ...publishedHotel, slug: hotelSlug } },
        select: { id: true },
      });
      if (!room) throw new NotFoundException();
      const rates = await tx.roomSeasonalPrice.findMany({
        where: { roomTypeId: room.id, startsOn: { lt: range.endsBefore }, endsBefore: { gt: range.startsOn } },
        orderBy: { startsOn: "asc" }, select: { startsOn: true, endsBefore: true, pricePerNight: true },
      });
      return stayPrice(range, rates);
    }, { isolationLevel: "RepeatableRead" });
  }
}
