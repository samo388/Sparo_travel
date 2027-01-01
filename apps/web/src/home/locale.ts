export const locales = ["en", "ar"] as const;
export type Locale = (typeof locales)[number];
export type Localized = Record<Locale, string>;

export function isLocale(value: string): value is Locale {
  return value === "en" || value === "ar";
}

export function direction(locale: Locale) {
  return locale === "ar" ? "rtl" : "ltr";
}

export function money(value: number, locale: Locale) {
  return new Intl.NumberFormat(locale === "ar" ? "ar-EG" : "en-EG", {
    style: "currency", currency: "EGP", maximumFractionDigits: 0,
  }).format(value);
}

export function travelDate(value: string, locale: Locale) {
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-EG" : "en-EG", {
    dateStyle: "medium", timeZone: "UTC",
  }).format(new Date(value + "T00:00:00Z"));
}
