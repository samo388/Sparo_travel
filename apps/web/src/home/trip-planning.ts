import type { Locale } from "./locale";

const slugs = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function tripPreferences(date: string, type: string): { date: string; type: "" | "coast" | "culture" | "desert" } {
  const parsed = /^\d{4}-\d{2}-\d{2}$/.test(date) ? Date.parse(date + "T00:00:00Z") : NaN;
  return {
    date: Number.isFinite(parsed) && new Date(parsed).toISOString().slice(0, 10) === date ? date : "",
    type: type === "coast" || type === "culture" || type === "desert" ? type : "",
  };
}

export function tripDestination(locale: Locale, destination: string, date: string, type: string, search = "") {
  const isDestination = destination.length <= 160 && slugs.test(destination);
  const path = `/${locale}/destinations${isDestination ? "/" + destination : ""}`;
  const preferences = tripPreferences(date, type);
  const query = new URLSearchParams();
  if (!isDestination && search.trim()) query.set("search", search.trim().slice(0, 100));
  if (preferences.date) query.set("date", preferences.date);
  if (preferences.type) query.set("type", preferences.type);
  return query.size ? `${path}?${query}` : path;
}
