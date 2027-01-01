import {
  Body, Controller, Delete, HttpCode, Param, ParseUUIDPipe, Post, Req, UploadedFile, UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { ApiConsumes, ApiTags } from "@nestjs/swagger";
import { type AuthRequest, RequirePermissions } from "../auth/access";
import { CatalogMediaService } from "./catalog-media.service";
import { MAX_UPLOAD_BYTES } from "./catalog-media.storage";
import { MediaInput } from "./catalog.dto";

const uuid = new ParseUUIDPipe({ version: "4" });
const upload = FileInterceptor("file", { limits: { fileSize: MAX_UPLOAD_BYTES, files: 1, fields: 3, parts: 5, fieldSize: 1024 } });

@ApiTags("Catalog media administration")
@Controller("admin")
export class CatalogMediaController {
  constructor(private readonly media: CatalogMediaService) {}

  @RequirePermissions("media.manage", "destinations.update")
  @ApiConsumes("multipart/form-data")
  @UseInterceptors(upload)
  @Post("destinations/:id/media")
  destination(@Req() req: AuthRequest, @Param("id", uuid) id: string, @UploadedFile() file: Express.Multer.File | undefined, @Body() input: MediaInput) {
    return this.media.upload(req, "destination", id, file, input);
  }

  @RequirePermissions("media.manage", "hotels.update")
  @ApiConsumes("multipart/form-data")
  @UseInterceptors(upload)
  @Post("hotels/:id/media")
  hotel(@Req() req: AuthRequest, @Param("id", uuid) id: string, @UploadedFile() file: Express.Multer.File | undefined, @Body() input: MediaInput) {
    return this.media.upload(req, "hotel", id, file, input);
  }

  @RequirePermissions("media.manage", "rooms.manage")
  @ApiConsumes("multipart/form-data")
  @UseInterceptors(upload)
  @Post("rooms/:id/media")
  room(@Req() req: AuthRequest, @Param("id", uuid) id: string, @UploadedFile() file: Express.Multer.File | undefined, @Body() input: MediaInput) {
    return this.media.upload(req, "room", id, file, input);
  }

  @RequirePermissions("media.manage", "destinations.update")
  @HttpCode(204)
  @Delete("destinations/:id/media/:mediaId")
  detachDestination(@Req() req: AuthRequest, @Param("id", uuid) id: string, @Param("mediaId", uuid) mediaId: string) {
    return this.media.detach(req, "destination", id, mediaId);
  }

  @RequirePermissions("media.manage", "hotels.update")
  @HttpCode(204)
  @Delete("hotels/:id/media/:mediaId")
  detachHotel(@Req() req: AuthRequest, @Param("id", uuid) id: string, @Param("mediaId", uuid) mediaId: string) {
    return this.media.detach(req, "hotel", id, mediaId);
  }

  @RequirePermissions("media.manage", "rooms.manage")
  @HttpCode(204)
  @Delete("rooms/:id/media/:mediaId")
  detachRoom(@Req() req: AuthRequest, @Param("id", uuid) id: string, @Param("mediaId", uuid) mediaId: string) {
    return this.media.detach(req, "room", id, mediaId);
  }
}
