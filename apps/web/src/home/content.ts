import type { Localized } from "./locale";

export type SamplePackagePlace = { id: string; name: Localized; image: string; alt: Localized };
export type TravelPackage = { id: string; destination: string; name: Localized; days: Localized; price: number; services: Localized };
export type Offer = { name: Localized; detail: Localized; ends: string };
export type HomeContent = {
  heroImage: string; heroAlt: Localized;
  samplePackagePlaces: SamplePackagePlace[];
  packages: TravelPackage[];
  offers: Offer[];
  testimonial: Localized;
  sections: readonly HomeSection[];
};

export const homeSections = ["destinations", "packages", "offers", "stays", "about", "testimonials", "contact"] as const;
export type HomeSection = (typeof homeSections)[number];
export interface HomeContentSource { getHomepage(): Promise<HomeContent> }
