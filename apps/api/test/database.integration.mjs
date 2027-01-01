
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { PrismaClient } from "@prisma/client";

const date = (value) => new Date(value + "T00:00:00.000Z");

async function rejected(tx, operation, reason) {
  await tx.$executeRawUnsafe("SAVEPOINT constraint_test");
  try {
    await assert.rejects(operation, reason);
  } finally {
    await tx.$executeRawUnsafe("ROLLBACK TO SAVEPOINT constraint_test");
    await tx.$executeRawUnsafe("RELEASE SAVEPOINT constraint_test");
  }
}

test("PostgreSQL enforces catalog, RBAC, and booking-history constraints", async () => {
  const url = process.env.TEST_DATABASE_URL;
  assert.ok(url, "Set TEST_DATABASE_URL to a migrated, dedicated development database");
  const parsed = new URL(url);
  assert.ok(["127.0.0.1", "localhost"].includes(parsed.hostname) && /_dev$/.test(parsed.pathname));
  const prisma = new PrismaClient({ datasourceUrl: url });
  const rollback = new Error("Rollback integration fixtures");
  const key = randomUUID();
  const labels = { nameAr: "اسم", nameEn: "Name" };
  const descriptions = { descriptionAr: "وصف", descriptionEn: "Description" };

  try {
    await assert.rejects(prisma.$transaction(async (tx) => {
      const role = await tx.role.findUniqueOrThrow({ where: { code: "SUPER_ADMIN" } });
      assert.equal(role.isSystem, true);
      const user = await tx.user.create({ data: { email: key + "@example.test", displayName: "Customer" } });
      assert.equal(user.kind, "CUSTOMER");
      const customer = await tx.customer.create({ data: { userId: user.id } });
      await rejected(tx, () => tx.userRole.create({ data: { userId: user.id, roleId: role.id } }),
        { code: "P2003" });
      await rejected(tx, () => tx.userRole.create({ data: { userId: user.id, userKind: "CUSTOMER", roleId: role.id } }),
        /UserRole_admin_only/);

      const destination = await tx.destination.create({ data: { slug: key, ...labels, ...descriptions } });
      const otherDestination = await tx.destination.create({ data: { slug: key + "-other", ...labels, ...descriptions } });
      const hotel = await tx.hotel.create({ data: { slug: key, ...labels, ...descriptions } });
      const otherHotel = await tx.hotel.create({ data: { slug: key + "-other", ...labels, ...descriptions } });
      await tx.destinationHotel.createMany({ data: [
        { destinationId: destination.id, hotelId: hotel.id },
        { destinationId: otherDestination.id, hotelId: hotel.id },
      ] });
      const room = await tx.roomType.create({ data: { hotelId: hotel.id, code: "double", maxOccupancy: 2, ...labels } });
      const otherRoom = await tx.roomType.create({ data: { hotelId: otherHotel.id, code: "double", maxOccupancy: 2, ...labels } });
      const season = { roomTypeId: room.id, pricePerNight: "900.50" };
      await tx.roomSeasonalPrice.create({ data: { ...season, startsOn: date("2030-01-01"), endsBefore: date("2030-01-10") } });
      await tx.roomSeasonalPrice.create({ data: { ...season, startsOn: date("2030-01-10"), endsBefore: date("2030-01-15") } });
      await rejected(tx, () => tx.roomSeasonalPrice.create({
        data: { ...season, startsOn: date("2030-01-09"), endsBefore: date("2030-01-12") },
      }), /RoomSeasonalPrice_no_overlap/);

      const trip = await tx.travelPackage.create({ data: {
        destinationId: destination.id, slug: key, titleAr: "رحلة", titleEn: "Trip",
        ...descriptions, itineraryAr: [], itineraryEn: [], durationDays: 2,
        tripType: "FIXED_DATE", basePricePerPerson: "1000.00", availability: "OPEN",
      } });
      await rejected(tx, () => tx.packageHotel.create({
        data: { packageId: trip.id, hotelId: hotel.id, destinationId: otherDestination.id },
      }), { code: "P2003" });
      await tx.packageHotel.create({ data: { packageId: trip.id, hotelId: hotel.id, destinationId: destination.id } });
      const dateRange = { startsOn: date("2030-01-20"), endsOn: date("2030-01-21") };
      const schedule = await tx.tripSchedule.create({
        data: { packageId: trip.id, ...dateRange, capacity: 1, bookingsOpen: true },
      });
      const addOn = await tx.packageAddOn.create({ data: { packageId: trip.id, code: "guide", unitPrice: "30.00", ...labels } });
      const offerData = {
        slug: key, titleAr: "عرض", titleEn: "Offer", ...descriptions, status: "PUBLISHED",
        discountType: "PERCENTAGE", discountValue: "5",
        startsAt: new Date(Date.now() - 3_600_000), endsAt: new Date(Date.now() + 3_600_000),
      };
      await rejected(tx, () => tx.offer.create({ data: { ...offerData, discountValue: "101" } }), /Offer_valid/);
      const offer = await tx.offer.create({ data: offerData });
      const expired = await tx.offer.create({ data: {
        ...offerData, slug: key + "-expired", endsAt: new Date(Date.now() - 1_800_000),
      } });
      await tx.offerPackage.createMany({ data: [offer.id, expired.id].map(
        (offerId) => ({ offerId, packageId: trip.id }),
      ) });

      const guestSnapshot = { version: 1, selection: { package: "Trip" }, includedServices: [], addOns: [], offer: null };
      const guestData = {
        destinationId: destination.id, hotelId: hotel.id, packageId: trip.id, roomTypeId: room.id,
        scheduleId: schedule.id, ...dateRange, travelerCount: 2, contactName: "Guest",
        contactEmail: "guest@example.test", contactPhone: "01000000000", pricePerPerson: "1000.00",
        estimatedTotal: "2000.00", pricingSnapshot: guestSnapshot,
      };
      await rejected(tx, () => tx.bookingRequest.create({
        data: { ...guestData, roomTypeId: otherRoom.id },
      }), { code: "P2003" });
      await rejected(tx, () => tx.bookingRequest.create({
        data: { ...guestData, offerId: expired.id, pricingSnapshot: { ...guestSnapshot, offer: { id: expired.id } } },
      }), /Offer is outside its published validity window/);
      const guest = await tx.bookingRequest.create({ data: guestData });
      assert.equal(guest.customerId, null);

      const snapshotAddOn = { addOnId: addOn.id, ...labels, unitPrice: "30.00", quantity: 2 };
      const pricingSnapshot = { ...guestSnapshot, addOns: [snapshotAddOn], offer: { id: offer.id, value: "5.00" } };
      const booked = await tx.bookingRequest.create({ data: {
        ...guestData, customerId: customer.id, offerId: offer.id, pricingSnapshot,
        discountAmount: "100.00", estimatedTotal: "1960.00",
      } });
      await tx.bookingAddOn.create({ data: { bookingId: booked.id, packageId: trip.id, ...snapshotAddOn } });
      await tx.$executeRawUnsafe("SET CONSTRAINTS ALL IMMEDIATE");
      assert.equal((await tx.tripSchedule.findUnique({ where: { id: schedule.id } })).bookingsOpen, true);

      await rejected(tx, () => tx.bookingAddOn.create({
        data: { bookingId: guest.id, packageId: trip.id, ...snapshotAddOn },
      }), /Booked add-ons must match the pricing snapshot/);
      await rejected(tx, () => tx.bookingRequest.update({
        where: { id: booked.id }, data: { estimatedTotal: "1.00" },
      }), /Booking selections and pricing history are immutable/);
      await rejected(tx, () => tx.hotel.delete({ where: { id: hotel.id } }), { code: "P2003" });

      await tx.packageAddOn.update({ where: { id: addOn.id }, data: { unitPrice: "60.00" } });
      await tx.travelPackage.update({ where: { id: trip.id }, data: { basePricePerPerson: "1500.00" } });
      const history = await tx.bookingRequest.update({
        where: { id: booked.id }, data: { status: "CONTACTED" }, include: { addOns: true },
      });
      assert.equal(history.status, "CONTACTED");
      assert.equal(history.estimatedTotal.toFixed(2), "1960.00");
      assert.deepEqual(history.pricingSnapshot, pricingSnapshot);
      assert.equal(history.addOns[0].unitPrice.toFixed(2), "30.00");

      await tx.tripSchedule.update({ where: { id: schedule.id }, data: { bookingsOpen: false } });
      await rejected(tx, () => tx.bookingRequest.create({ data: guestData }), /An open schedule/);
      throw rollback;
    }, { timeout: 20_000 }), (error) => error === rollback);
  } finally {
    await prisma.$disconnect();
  }
});
