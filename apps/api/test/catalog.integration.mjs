import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { mkdtemp, readdir, rm, rmdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { PrismaClient } from "@prisma/client";
import sharp from "sharp";
import { createApplication } from "../dist/bootstrap.js";
import { csrfToken, digest } from "../dist/auth/session-cookie.js";

const origin = "http://localhost:3000";

test("catalog management isolates published data and preserves historical associations", async () => {
  const databaseUrl = process.env.CATALOG_TEST_DATABASE_URL;
  assert.ok(databaseUrl, "Set CATALOG_TEST_DATABASE_URL to migrated sparo_phase4_test_dev");
  const parsed = new URL(databaseUrl);
  assert.ok(["127.0.0.1", "localhost"].includes(parsed.hostname) && parsed.pathname === "/sparo_phase4_test_dev");
  const db = new PrismaClient({ datasourceUrl: databaseUrl });
  const storage = await mkdtemp(join(tmpdir(), "sparo-catalog-test-"));
  const key = randomUUID();
  const original = {
    DATABASE_URL: process.env.DATABASE_URL,
    NODE_ENV: process.env.NODE_ENV,
    AUTH_ALLOWED_ORIGINS: process.env.AUTH_ALLOWED_ORIGINS,
    CATALOG_MEDIA_DIR: process.env.CATALOG_MEDIA_DIR,
  };
  const labels = { nameAr: "الأقصر", nameEn: "Luxor", descriptionAr: "وجهة في صعيد مصر", descriptionEn: "A destination in Upper Egypt" };
  const fixture = { users: [], destinations: [], hotels: [], rooms: [], packages: [], media: [], role: undefined };
  let app;
  try {
    process.env.DATABASE_URL = databaseUrl;
    process.env.NODE_ENV = "test";
    process.env.AUTH_ALLOWED_ORIGINS = origin;
    process.env.CATALOG_MEDIA_DIR = storage;

    const superRole = await db.role.findUniqueOrThrow({ where: { code: "SUPER_ADMIN" } });
    const reader = await db.role.create({ data: {
      code: key.toUpperCase(), name: "Catalog reader",
      permissions: { create: { permission: { connect: { code: "destinations.read" } } } },
    } });
    fixture.role = reader.id;
    async function session(roleId) {
      const user = await db.user.create({ data: {
        kind: "ADMIN", displayName: "Disposable catalog fixture", email: randomUUID() + "@example.test",
        roles: { create: { roleId } },
      } });
      fixture.users.push(user.id);
      const token = randomBytes(32).toString("base64url");
      await db.authSession.create({ data: {
        userId: user.id, tokenHash: digest(token), expiresAt: new Date(Date.now() + 120_000),
      } });
      return { cookie: "sparo_session=" + token, "x-csrf-token": csrfToken(token) };
    }
    const credentials = await session(superRole.id);
    const viewer = await session(reader.id);
    app = await createApplication();
    await app.listen(0, "127.0.0.1");
    const base = (await app.getUrl()) + "/api/v1";
    async function request(method, path, expected, { body, form, auth = credentials, headers = {} } = {}) {
      const response = await fetch(base + path, {
        method, headers: { origin, ...auth, ...headers, ...(body && { "Content-Type": "application/json" }) },
        body: form ?? (body && JSON.stringify(body)),
      });
      const actual = response.status;
      if (actual !== expected) {
        const detail = (await response.json().catch(() => null))?.error?.message;
        assert.fail(method + " " + path + ": expected " + expected + ", received " + actual + " " + (detail ?? ""));
      }
      if (actual === 204 || actual === 206 || method === "HEAD") return response;
      if (response.headers.get("content-type")?.includes("application/json")) return response.json();
      return response;
    }
    const pub = (path, status = 200) => request("GET", "/catalog" + path, status, { auth: {} });
    const create = (path, body) => request("POST", "/admin" + path, 201, { body });
    const publication = (path, status) => request("PUT", "/admin" + path + "/publication", 200, { body: { status } });

    await request("POST", "/admin/destinations", 401, { auth: {}, body: { ...labels, slug: key } });
    await request("POST", "/admin/destinations", 403, { auth: viewer, body: { ...labels, slug: key } });
    const destination = await create("/destinations", { ...labels, slug: key, isFeatured: true, attractionsAr: ["الكرنك"] });
    fixture.destinations.push(destination.id);
    const other = await create("/destinations", { ...labels, nameEn: "Aswan", slug: key + "-other" });
    fixture.destinations.push(other.id);
    await request("POST", "/admin/destinations", 409, { body: { ...labels, slug: key } });
    await request("PATCH", "/admin/destinations/" + destination.id, 400, { body: { isFeatured: null } });
    await request("PATCH", "/admin/destinations/" + destination.id, 200, { body: { descriptionEn: "Updated destination" } });
    const drafts = await request("GET", "/admin/destinations?status=DRAFT&search=الأقصر&pageSize=1", 200, { auth: viewer });
    assert.equal(drafts.items.length, 1);
    assert.equal(drafts.total, 2);
    await pub("/destinations/" + key, 404);

    function upload(data, name, mime, cover = false) {
      const form = new FormData();
      form.set("file", new Blob([data], { type: mime }), name);
      if (cover) form.set("cover", "true");
      return form;
    }
    const destinationMedia = "/admin/destinations/" + destination.id + "/media";
    const png = await sharp({ create: { width: 8, height: 8, channels: 3, background: "#ff8a00" } }).png().toBuffer();
    await request("POST", destinationMedia, 403, { auth: viewer, form: upload(png, "image.png", "image/png") });
    await request("POST", destinationMedia, 415, { form: upload("<svg></svg>", "bad.png", "image/png") });
    await request("POST", destinationMedia, 415, { form: upload(png, "wrong.jpg", "image/jpeg") });
    await request("POST", destinationMedia, 413, {
      form: upload(Buffer.alloc(20 * 1024 * 1024 + 1), "large.png", "image/png"),
    });
    const cover = await request("POST", destinationMedia, 201, { form: upload(png, "../../untrusted.png", "image/png", true) });
    fixture.media.push(cover.id);
    assert.equal(cover.mimeType, "image/webp");
    assert.equal(cover.storageKey, undefined);
    await pub("/media/" + cover.id, 404);
    await publication("/destinations/" + destination.id, "PUBLISHED");
    const live = await pub("/destinations/" + key);
    assert.equal(live.name.ar, labels.nameAr);
    assert.equal(live.description.en, "Updated destination");
    assert.equal(live.cover.id, cover.id);
    const media = await pub("/media/" + cover.id);
    assert.equal(media.headers.get("x-content-type-options"), "nosniff");
    assert.equal(media.headers.get("content-type"), "image/webp");
    const encoded = Buffer.from(await media.arrayBuffer());
    assert.equal((await sharp(encoded).metadata()).format, "webp");
    const range = await request("GET", "/catalog/media/" + cover.id, 206, { auth: {}, headers: { range: "bytes=0-4" } });
    assert.equal((await range.arrayBuffer()).byteLength, 5);
    assert.equal(range.headers.get("content-range"), "bytes 0-4/" + encoded.length);
    const featured = await pub("/destinations?featured=true&search=Luxor");
    assert.equal(featured.total, 1);
    await publication("/destinations/" + destination.id, "DRAFT");
    await pub("/media/" + cover.id, 404);
    await publication("/destinations/" + destination.id, "PUBLISHED");
    await publication("/destinations/" + other.id, "PUBLISHED");

    const hotel = await create("/hotels", { ...labels, nameAr: "فندق النيل", nameEn: "Nile Hotel", slug: key, facilitiesEn: ["Pool"] });
    fixture.hotels.push(hotel.id);
    await request("PATCH", "/admin/hotels/" + hotel.id, 200, { body: { facilitiesAr: ["مسبح"] } });
    await publication("/hotels/" + hotel.id, "PUBLISHED");
    await pub("/hotels/" + key, 404);
    const hotelRoute = "/admin/hotels/" + hotel.id;
    for (const place of [destination, other]) await request("PUT", hotelRoute + "/destinations/" + place.id, 200);
    const hotelDetail = await pub("/hotels/" + key);
    assert.deepEqual(hotelDetail.facilities.ar, ["مسبح"]);
    assert.equal(hotelDetail.destinations.length, 2);
    assert.equal(hotelDetail.bookingOpen, false);
    await request("PUT", hotelRoute + "/availability", 200, { body: { availability: "OPEN" } });

    const room = await create("/hotels/" + hotel.id + "/rooms", { ...labels, code: "double", maxOccupancy: 2, inventory: 12 });
    fixture.rooms.push(room.id);
    assert.equal((await pub("/hotels/" + key + "/rooms")).total, 0);
    await request("PATCH", "/admin/rooms/" + room.id, 200, { body: { inventory: 15 } });
    await publication("/rooms/" + room.id, "PUBLISHED");
    await request("PUT", "/admin/rooms/" + room.id + "/availability", 200, { body: { availability: "OPEN" } });
    const roomAsset = await request("POST", "/admin/rooms/" + room.id + "/media", 201, { form: upload(png, "room.png", "image/png") });
    fixture.media.push(roomAsset.id);
    const publicRoom = (await pub("/hotels/" + key + "/rooms")).items[0];
    assert.equal(publicRoom.bookingOpen, true);
    assert.equal(publicRoom.inventory, undefined);
    assert.equal(publicRoom.id, undefined);
    assert.equal(publicRoom.media[0].id, roomAsset.id);

    const prices = "/rooms/" + room.id + "/prices";
    await request("POST", "/admin" + prices, 400, { body: { startsOn: "2028-02-30", endsBefore: "2028-03-01", pricePerNight: "100.10" } });
    await create(prices, { startsOn: "2028-03-01", endsBefore: "2028-03-07", pricePerNight: "100.10" });
    const second = await create(prices, { startsOn: "2028-03-07", endsBefore: "2028-03-15", pricePerNight: "125.25" });
    await request("POST", "/admin" + prices, 409, { body: { startsOn: "2028-03-05", endsBefore: "2028-03-10", pricePerNight: "1.00" } });
    const quote = "/hotels/" + key + "/rooms/double/pricing?startsOn=2028-03-05&endsBefore=";
    assert.equal((await pub(quote + "2028-03-08")).total, "325.45");
    assert.equal((await pub(quote + "2028-03-17")).total, null);
    await request("PUT", "/admin" + prices + "/" + second.id, 200, {
      body: { startsOn: "2028-03-07", endsBefore: "2028-03-15", pricePerNight: "126.25" },
    });
    assert.equal((await pub(quote + "2028-03-08")).total, "326.45");
    await request("DELETE", "/admin" + prices + "/" + second.id, 204);
    assert.equal((await pub(quote + "2028-03-08")).firstUnpricedNight, "2028-03-07");

    const trip = await db.travelPackage.create({ data: {
      destinationId: destination.id, slug: key, titleAr: labels.nameAr, titleEn: labels.nameEn,
      descriptionAr: labels.descriptionAr, descriptionEn: labels.descriptionEn,
      itineraryAr: [], itineraryEn: [], durationDays: 2, tripType: "ON_DEMAND", basePricePerPerson: "100",
    } });
    fixture.packages.push(trip.id);
    await db.packageHotel.create({ data: { packageId: trip.id, hotelId: hotel.id, destinationId: destination.id } });
    await request("DELETE", hotelRoute + "/destinations/" + destination.id, 200);
    assert.equal((await db.destinationHotel.findUnique({ where: { destinationId_hotelId: { destinationId: destination.id, hotelId: hotel.id } } })).isActive, false);
    assert.equal(await db.packageHotel.count({ where: { packageId: trip.id } }), 1);
    assert.equal((await pub("/hotels?destination=" + key)).total, 0);
    assert.deepEqual((await pub("/hotels/" + key)).destinations.map(({ slug }) => slug), [other.slug]);
    await request("PUT", hotelRoute + "/destinations/" + destination.id, 200);
    assert.equal((await pub("/hotels?destination=" + key)).total, 1);

    await request("DELETE", "/admin/rooms/" + room.id, 200);
    await pub(quote + "2028-03-08", 404);
    await pub("/media/" + roomAsset.id, 404);
    await request("DELETE", hotelRoute, 200);
    await pub("/hotels/" + key, 404);
    await request("DELETE", "/admin/destinations/" + destination.id, 200);
    await pub("/destinations/" + key, 404);
    assert.equal((await db.destination.findUnique({ where: { id: destination.id } })).status, "ARCHIVED");
    assert.ok(await db.auditLog.count({ where: { actorId: { in: fixture.users } } }) > 10);
  } finally {
    try {
      if (app) await app.close();
      await db.$transaction([
        db.auditLog.deleteMany({ where: { actorId: { in: fixture.users } } }),
        db.roomSeasonalPrice.deleteMany({ where: { roomTypeId: { in: fixture.rooms } } }),
        db.packageHotel.deleteMany({ where: { packageId: { in: fixture.packages } } }),
        db.travelPackage.deleteMany({ where: { id: { in: fixture.packages } } }),
        db.roomType.deleteMany({ where: { id: { in: fixture.rooms } } }),
        db.destinationHotel.deleteMany({ where: { hotelId: { in: fixture.hotels } } }),
        db.hotel.deleteMany({ where: { id: { in: fixture.hotels } } }),
        db.destination.deleteMany({ where: { id: { in: fixture.destinations } } }),
        db.mediaAsset.deleteMany({ where: { uploadedById: { in: fixture.users } } }),
        db.user.deleteMany({ where: { id: { in: fixture.users } } }),
        db.role.deleteMany({ where: { id: { in: fixture.role ? [fixture.role] : [] } } }),
      ]);
    } finally {
      await db.$disconnect();
      for (const file of await readdir(storage)) await rm(join(storage, file));
      await rmdir(storage);
      for (const [key, value] of Object.entries(original)) {
        if (value === undefined) delete process.env[key];
        else process.env[key] = value;
      }
    }
  }
});
