import assert from "node:assert/strict";
import { test } from "node:test";
import { direction, isLocale, money, travelDate } from "../src/home/locale.ts";
import { offerExpired } from "../src/home/filters.ts";
import { pageValue, queryValue } from "../src/catalog/query.ts";
import { indexingOrigin, siteOrigin } from "../src/home/site-origin.ts";
import { tripDestination } from "../src/home/trip-planning.ts";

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

test("indexing requires production, explicit opt-in, and a public HTTPS origin", () => {
  const publicOrigin = siteOrigin("https://travel.sparo-tourism.com");
  assert.equal(indexingOrigin(publicOrigin.host, publicOrigin, "true", "production"), publicOrigin);
  assert.equal(indexingOrigin(publicOrigin.host, publicOrigin, "false", "production"), undefined);
  assert.equal(indexingOrigin(publicOrigin.host, publicOrigin, "true", "development"), undefined);
  assert.equal(indexingOrigin("localhost:3000", publicOrigin, "true", "production"), undefined);
  for (const origin of ["https://127.0.0.1", "https://preview.localhost", "https://example.com", "http://travel.sparo-tourism.com"]) {
    const local = siteOrigin(origin);
    assert.equal(indexingOrigin(local.host, local, "true", "production"), undefined);
  }
});

test("the native trip form keeps valid planning preferences and cannot redirect off site", () => {
  assert.equal(tripDestination("ar", "luxor", "2028-02-29", "culture"), "/ar/destinations/luxor?date=2028-02-29&type=culture");
  assert.equal(tripDestination("en", "//untrusted.test", "2027-02-29", "unknown"), "/en/destinations");
  assert.equal(tripDestination("en", "", "", "", "New Valley"), "/en/destinations?search=New+Valley");
});
