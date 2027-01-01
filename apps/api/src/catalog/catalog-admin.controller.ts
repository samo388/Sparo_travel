import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Put, Query, Req } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { type AuthRequest, RequirePermissions } from "../auth/access";
import { ListQuery } from "../common/http/list-query";
import { CatalogAdminService } from "./catalog-admin.service";
import {
  AdminDestinationQuery, AdminHotelQuery, AvailabilityInput, CreateDestination, CreateHotel, CreateRoom,
  EditDestination, EditHotel, EditRoom, PriceInput, PublishInput,
} from "./catalog.dto";

const uuid = new ParseUUIDPipe({ version: "4" });

@ApiTags("Catalog administration")
@Controller("admin")
export class CatalogAdminController {
  constructor(private readonly catalog: CatalogAdminService) {}

  @RequirePermissions("destinations.read")
  @Get("destinations")
  destinations(@Query() query: AdminDestinationQuery) { return this.catalog.destinations(query); }

  @RequirePermissions("destinations.create")
  @Post("destinations")
  createDestination(@Req() req: AuthRequest, @Body() input: CreateDestination) { return this.catalog.createDestination(req, input); }

  @RequirePermissions("destinations.update")
  @Patch("destinations/:id")
  editDestination(@Req() req: AuthRequest, @Param("id", uuid) id: string, @Body() input: EditDestination) {
    return this.catalog.updateDestination(req, id, input);
  }

  @RequirePermissions("destinations.update")
  @Put("destinations/:id/publication")
  publishDestination(@Req() req: AuthRequest, @Param("id", uuid) id: string, @Body() input: PublishInput) {
    return this.catalog.updateDestination(req, id, input);
  }

  @RequirePermissions("destinations.delete")
  @Delete("destinations/:id")
  archiveDestination(@Req() req: AuthRequest, @Param("id", uuid) id: string) { return this.catalog.archiveDestination(req, id); }

  @RequirePermissions("hotels.read")
  @Get("hotels")
  hotels(@Query() query: AdminHotelQuery) { return this.catalog.hotels(query); }

  @RequirePermissions("hotels.create")
  @Post("hotels")
  createHotel(@Req() req: AuthRequest, @Body() input: CreateHotel) { return this.catalog.createHotel(req, input); }

  @RequirePermissions("hotels.update")
  @Patch("hotels/:id")
  editHotel(@Req() req: AuthRequest, @Param("id", uuid) id: string, @Body() input: EditHotel) {
    return this.catalog.updateHotel(req, id, input);
  }

  @RequirePermissions("hotels.update")
  @Put("hotels/:id/publication")
  publishHotel(@Req() req: AuthRequest, @Param("id", uuid) id: string, @Body() input: PublishInput) {
    return this.catalog.updateHotel(req, id, input);
  }

  @RequirePermissions("hotels.update")
  @Put("hotels/:id/availability")
  hotelAvailability(@Req() req: AuthRequest, @Param("id", uuid) id: string, @Body() input: AvailabilityInput) {
    return this.catalog.updateHotel(req, id, input);
  }

  @RequirePermissions("hotels.delete")
  @Delete("hotels/:id")
  archiveHotel(@Req() req: AuthRequest, @Param("id", uuid) id: string) { return this.catalog.archiveHotel(req, id); }

  @RequirePermissions("hotels.update")
  @Put("hotels/:id/destinations/:destinationId")
  linkHotel(@Req() req: AuthRequest, @Param("id", uuid) id: string, @Param("destinationId", uuid) destinationId: string) {
    return this.catalog.setHotelDestination(req, id, destinationId, true);
  }

  @RequirePermissions("hotels.update")
  @Delete("hotels/:id/destinations/:destinationId")
  unlinkHotel(@Req() req: AuthRequest, @Param("id", uuid) id: string, @Param("destinationId", uuid) destinationId: string) {
    return this.catalog.setHotelDestination(req, id, destinationId, false);
  }

  @RequirePermissions("rooms.manage")
  @Get("hotels/:id/rooms")
  rooms(@Param("id", uuid) id: string, @Query() query: ListQuery) { return this.catalog.rooms(id, query); }

  @RequirePermissions("rooms.manage")
  @Post("hotels/:id/rooms")
  createRoom(@Req() req: AuthRequest, @Param("id", uuid) id: string, @Body() input: CreateRoom) {
    return this.catalog.createRoom(req, id, input);
  }

  @RequirePermissions("rooms.manage")
  @Patch("rooms/:id")
  editRoom(@Req() req: AuthRequest, @Param("id", uuid) id: string, @Body() input: EditRoom) {
    return this.catalog.updateRoom(req, id, input);
  }

  @RequirePermissions("rooms.manage")
  @Put("rooms/:id/publication")
  publishRoom(@Req() req: AuthRequest, @Param("id", uuid) id: string, @Body() input: PublishInput) {
    return this.catalog.updateRoom(req, id, input);
  }

  @RequirePermissions("rooms.manage")
  @Put("rooms/:id/availability")
  roomAvailability(@Req() req: AuthRequest, @Param("id", uuid) id: string, @Body() input: AvailabilityInput) {
    return this.catalog.updateRoom(req, id, input);
  }

  @RequirePermissions("rooms.manage")
  @Delete("rooms/:id")
  archiveRoom(@Req() req: AuthRequest, @Param("id", uuid) id: string) { return this.catalog.archiveRoom(req, id); }

  @RequirePermissions("pricing.manage")
  @Get("rooms/:id/prices")
  prices(@Param("id", uuid) id: string, @Query() query: ListQuery) { return this.catalog.prices(id, query); }

  @RequirePermissions("pricing.manage")
  @Post("rooms/:id/prices")
  createPrice(@Req() req: AuthRequest, @Param("id", uuid) id: string, @Body() input: PriceInput) {
    return this.catalog.createPrice(req, id, input);
  }

  @RequirePermissions("pricing.manage")
  @Put("rooms/:id/prices/:priceId")
  updatePrice(@Req() req: AuthRequest, @Param("id", uuid) id: string, @Param("priceId", uuid) priceId: string, @Body() input: PriceInput) {
    return this.catalog.updatePrice(req, id, priceId, input);
  }

  @RequirePermissions("pricing.manage")
  @HttpCode(204)
  @Delete("rooms/:id/prices/:priceId")
  async removePrice(@Req() req: AuthRequest, @Param("id", uuid) id: string, @Param("priceId", uuid) priceId: string) {
    await this.catalog.removePrice(req, id, priceId);
  }
}
