import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { Prisma, type BookingAvailability } from "@prisma/client";
import type { AuthRequest } from "../auth/access";
import { type ListQuery, pagination, textFilter } from "../common/http/list-query";
import { PrismaService } from "../database/prisma.service";
import type { AdminDestinationQuery, AdminHotelQuery, CreateDestination, CreateHotel, CreateRoom, EditDestination, EditHotel, EditRoom, PriceInput } from "./catalog.dto";
import { priceRange } from "./catalog-pricing";
import { hotelDestination, mediaFields, nameSearch, page } from "./catalog-public.service";

export function auditCatalog(tx: Prisma.TransactionClient, request: AuthRequest, action: string, entityType: string, entityId: string) {
  return tx.auditLog.create({ data: {
    actorId: request.principal.id, requestId: request.res?.get("X-Request-Id"), action, entityType, entityId,
  }, select: { id: true } });
}

const availableForEditing = { not: "ARCHIVED" as const };
const mediaSelect = { select: mediaFields, orderBy: { id: "asc" as const } };

@Injectable()
export class CatalogAdminService {
  constructor(private readonly prisma: PrismaService) {}

  async destinations(query: AdminDestinationQuery) {
    const where = {
      ...nameSearch(query.search), status: query.status,
      isFeatured: query.featured === undefined ? undefined : query.featured === "true",
    };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.destination.findMany({
        where, include: { coverMedia: { select: mediaFields }, gallery: mediaSelect },
        orderBy: { slug: "asc" }, ...pagination(query),
      }),
      this.prisma.destination.count({ where }),
    ], { isolationLevel: "RepeatableRead" });
    return page(items, total, query);
  }

  async hotels(query: AdminHotelQuery) {
    const where = { ...nameSearch(query.search), ...hotelDestination(query.destination), status: query.status, availability: query.availability };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.hotel.findMany({
        where, include: { destinations: { orderBy: { destinationId: "asc" } }, media: mediaSelect },
        orderBy: { slug: "asc" }, ...pagination(query),
      }),
      this.prisma.hotel.count({ where }),
    ], { isolationLevel: "RepeatableRead" });
    return page(items, total, query);
  }

  async rooms(hotelId: string, query: ListQuery) {
    const filter = textFilter(query.search);
    const where = { hotelId, OR: filter ? [{ code: filter }, { nameEn: filter }, { nameAr: filter }] : undefined };
    return this.prisma.$transaction(async (tx) => {
      if (!(await tx.hotel.findUnique({ where: { id: hotelId }, select: { id: true } }))) throw new NotFoundException();
      const rows = await tx.roomType.findMany({ where, include: { media: mediaSelect }, orderBy: { code: "asc" }, ...pagination(query) });
      return page(rows, await tx.roomType.count({ where }), query);
    }, { isolationLevel: "RepeatableRead" });
  }

  createDestination(request: AuthRequest, data: CreateDestination) {
    return this.change(request, "catalog.destination_created", "Destination", (tx) => tx.destination.create({ data }));
  }

  updateDestination(request: AuthRequest, id: string, data: EditDestination | { status: "DRAFT" | "PUBLISHED" }) {
    return this.change(request, "catalog.destination_updated", "Destination",
      (tx) => tx.destination.update({ where: { id, status: availableForEditing }, data }));
  }

  archiveDestination(request: AuthRequest, id: string) {
    return this.change(request, "catalog.destination_archived", "Destination",
      (tx) => tx.destination.update({ where: { id }, data: { status: "ARCHIVED", isFeatured: false } }));
  }

  createHotel(request: AuthRequest, data: CreateHotel) {
    return this.change(request, "catalog.hotel_created", "Hotel", (tx) => tx.hotel.create({ data }));
  }

  updateHotel(request: AuthRequest, id: string, data: EditHotel | { status: "DRAFT" | "PUBLISHED" } | { availability: BookingAvailability }) {
    return this.change(request, "catalog.hotel_updated", "Hotel",
      (tx) => tx.hotel.update({ where: { id, status: availableForEditing }, data }));
  }

  archiveHotel(request: AuthRequest, id: string) {
    return this.change(request, "catalog.hotel_archived", "Hotel",
      (tx) => tx.hotel.update({ where: { id }, data: { status: "ARCHIVED", availability: "CLOSED" } }));
  }

  async setHotelDestination(request: AuthRequest, hotelId: string, destinationId: string, isActive: boolean) {
    return this.change(request, isActive ? "catalog.hotel_linked" : "catalog.hotel_unlinked", "Hotel", async (tx) => {
      const key = { hotelId, destinationId };
      if (isActive) {
        const [hotel, destination] = await Promise.all([
          tx.hotel.findUnique({ where: { id: hotelId, status: availableForEditing }, select: { id: true } }),
          tx.destination.findUnique({ where: { id: destinationId, status: availableForEditing }, select: { id: true } }),
        ]);
        if (!hotel || !destination) throw new NotFoundException();
        await tx.destinationHotel.upsert({
          where: { destinationId_hotelId: key }, create: key, update: { isActive: true },
        });
      } else {
        await tx.destinationHotel.update({ where: { destinationId_hotelId: key }, data: { isActive: false } });
      }
      return { id: hotelId, hotelId, destinationId, isActive };
    });
  }

  createRoom(request: AuthRequest, hotelId: string, data: CreateRoom) {
    return this.change(request, "catalog.room_created", "RoomType", (tx) => tx.roomType.create({ data: {
      ...data, hotel: { connect: { id: hotelId, status: availableForEditing } },
    } }));
  }

  updateRoom(request: AuthRequest, id: string, data: EditRoom | { status: "DRAFT" | "PUBLISHED" } | { availability: BookingAvailability }) {
    return this.change(request, "catalog.room_updated", "RoomType", (tx) => tx.roomType.update({
      where: { id, status: availableForEditing, hotel: { status: availableForEditing } }, data,
    }));
  }

  archiveRoom(request: AuthRequest, id: string) {
    return this.change(request, "catalog.room_archived", "RoomType", (tx) => tx.roomType.update({
      where: { id }, data: { status: "ARCHIVED", availability: "CLOSED" },
    }));
  }

  async prices(roomId: string, query: ListQuery) {
    return this.prisma.$transaction(async (tx) => {
      if (!(await tx.roomType.findUnique({ where: { id: roomId }, select: { id: true } }))) throw new NotFoundException();
      const where = { roomTypeId: roomId };
      const rows = await tx.roomSeasonalPrice.findMany({ where, orderBy: [{ startsOn: "asc" }, { id: "asc" }], ...pagination(query) });
      return page(rows, await tx.roomSeasonalPrice.count({ where }), query);
    }, { isolationLevel: "RepeatableRead" });
  }

  createPrice(request: AuthRequest, roomId: string, input: PriceInput) {
    const { startsOn, endsBefore } = priceRange(input);
    return this.change(request, "catalog.price_created", "RoomSeasonalPrice", (tx) => tx.roomSeasonalPrice.create({ data: {
      startsOn, endsBefore, pricePerNight: new Prisma.Decimal(input.pricePerNight),
      roomType: { connect: { id: roomId, status: availableForEditing, hotel: { status: availableForEditing } } },
    } }));
  }

  updatePrice(request: AuthRequest, roomId: string, priceId: string, input: PriceInput) {
    const { startsOn, endsBefore } = priceRange(input);
    return this.change(request, "catalog.price_updated", "RoomSeasonalPrice", (tx) => tx.roomSeasonalPrice.update({
      where: { id: priceId, roomTypeId: roomId, roomType: { status: availableForEditing, hotel: { status: availableForEditing } } },
      data: { startsOn, endsBefore, pricePerNight: new Prisma.Decimal(input.pricePerNight) },
    }));
  }

  removePrice(request: AuthRequest, roomId: string, priceId: string) {
    return this.change(request, "catalog.price_removed", "RoomSeasonalPrice", (tx) => tx.roomSeasonalPrice.delete({
      where: { id: priceId, roomTypeId: roomId },
    }));
  }

  private async change<T extends { id: string }>(
    request: AuthRequest, action: string, entityType: string, apply: (tx: Prisma.TransactionClient) => Promise<T>,
  ) {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const result = await apply(tx);
        await auditCatalog(tx, request, action, entityType, result.id);
        return result;
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === "P2025" || error.code === "P2018" || error.code === "P2003") throw new NotFoundException();
        if (error.code === "P2002" || error.code === "P2034") throw new ConflictException("Conflicting catalog record");
      }
      if (error instanceof Error && error.message.includes("RoomSeasonalPrice_no_overlap")) {
        throw new ConflictException("Seasonal prices cannot overlap");
      }
      throw error;
    }
  }
}
