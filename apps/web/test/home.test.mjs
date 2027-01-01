import assert from "node:assert/strict";
import { test } from "node:test";
import { direction, isLocale, money, travelDate } from "../src/home/locale.ts";
import { offerExpired } from "../src/home/filters.ts";
import { pageValue, queryValue } from "../src/catalog/query.ts";
import { siteOrigin } from "../src/home/site-origin.ts";

test("supported locales have the correct direction and localized travel values", () => {
  assert.equal(direction("ar"), "rtl");
  assert.equal(direction("en"), "ltr");
  assert.equal(isLocale("fr"), false);
  assert.match(money(3900, "en"), /EGP/);
  assert.match(money(3900, "ar"), /٣/);
  assert.notEqual(travelDate("2027-01-01", "en"), travelDate("2027-01-01", "ar"));
});

test("catalog search normalizes bounded parameters and rejects malformed page numbers", () => {
  assert.equal(queryValue({ search: "  الأقصر  " }, "search", 100), "الأقصر");
  assert.equal(queryValue({ search: ["Luxor", "Aswan"] }, "search", 100), "");
  assert.equal(pageValue({ page: "3" }), 3);
  assert.equal(pageValue({ page: "2e3" }), 1);
});

test("offers remain active through their example end date and SEO requires a configured origin", () => {
  assert.equal(offerExpired("2027-01-01", new Date("2027-01-01T23:59:59Z")), false);
  assert.equal(offerExpired("2027-01-01", new Date("2027-01-02T00:00:00Z")), true);
  assert.equal(siteOrigin("https://example.test")?.origin, "https://example.test");
  assert.equal(siteOrigin("https://example.test/incorrect"), undefined);
  assert.equal(siteOrigin("invalid"), undefined);
});
