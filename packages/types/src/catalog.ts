export type CatalogText = { ar: string; en: string };

export interface CatalogMedia {
  id: string;
  type: "IMAGE" | "VIDEO";
  mimeType: string;
  alt: CatalogText;
  url: string;
}

export interface CatalogSummary {
  slug: string;
  name: CatalogText;
  description: CatalogText;
  cover: CatalogMedia | null;
}

export interface CatalogDestination extends CatalogSummary {
  featured: boolean;
}

export interface CatalogDestinationDetail extends CatalogDestination {
  attractions: { ar: string[]; en: string[] };
  media: CatalogMedia[];
}

export interface CatalogHotel extends CatalogSummary {
  bookingOpen: boolean;
  destinations: { slug: string; name: CatalogText }[];
}

export interface CatalogHotelDetail extends CatalogHotel {
  facilities: { ar: string[]; en: string[] };
  media: CatalogMedia[];
}

export interface CatalogRoom {
  code: string;
  name: CatalogText;
  description: CatalogText;
  maxOccupancy: number;
  bookingOpen: boolean;
  media: CatalogMedia[];
}

export interface CatalogPage<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
}

export interface CatalogStayPrice {
  currency: "EGP";
  startsOn: string;
  endsBefore: string;
  nights: number;
  total: string | null;
  firstUnpricedNight: string | null;
  periods: { startsOn: string; endsBefore: string; pricePerNight: string; nights: number }[];
}
