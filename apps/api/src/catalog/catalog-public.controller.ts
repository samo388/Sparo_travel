import { Controller, Get, HttpException, Param, ParseUUIDPipe, Query, Req, Res } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import type { Request, Response } from "express";
import { pipeline } from "node:stream/promises";
import { Public } from "../auth/access";
import { ListQuery } from "../common/http/list-query";
import { CatalogMediaService } from "./catalog-media.service";
import { PublicCatalogService } from "./catalog-public.service";
import { DestinationQuery, HotelQuery, StayInput } from "./catalog.dto";

@Public()
@ApiTags("Public catalog")
@Controller("catalog")
export class PublicCatalogController {
  constructor(private readonly catalog: PublicCatalogService, private readonly media: CatalogMediaService) {}

  @Get("destinations")
  destinations(@Query() query: DestinationQuery) { return this.catalog.destinations(query); }

  @Get("destinations/:slug")
  destination(@Param("slug") slug: string) { return this.catalog.destination(slug); }

  @Get("hotels")
  hotels(@Query() query: HotelQuery) { return this.catalog.hotels(query); }

  @Get("hotels/:slug")
  hotel(@Param("slug") slug: string) { return this.catalog.hotel(slug); }

  @Get("hotels/:slug/rooms")
  rooms(@Param("slug") slug: string, @Query() query: ListQuery) { return this.catalog.rooms(slug, query); }

  @Get("hotels/:slug/rooms/:code/pricing")
  pricing(@Param("slug") slug: string, @Param("code") code: string, @Query() input: StayInput) {
    return this.catalog.price(slug, code, input);
  }

  @Get("media/:id")
  async asset(@Param("id", new ParseUUIDPipe({ version: "4" })) id: string, @Req() req: Request, @Res() res: Response) {
    const asset = await this.media.publicAsset(id);
    const bytes = Number(asset.sizeBytes);
    const ranges = req.range(bytes, { combine: true });
    if (ranges === -1) {
      res.setHeader("Content-Range", `bytes */${bytes}`);
      throw new HttpException("Requested range is unavailable", 416);
    }
    const range = Array.isArray(ranges) && ranges.type === "bytes" && ranges.length === 1 ? ranges[0] : undefined;
    const stream = await this.media.storage.read(asset.storageKey, range);
    res.setHeader("Accept-Ranges", "bytes");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Content-Security-Policy", "default-src 'none'; sandbox");
    if (range) {
      res.status(206);
      res.setHeader("Content-Range", `bytes ${range.start}-${range.end}/${bytes}`);
    }
    res.setHeader("Content-Type", asset.mimeType);
    res.setHeader("Content-Length", range ? range.end - range.start + 1 : bytes);
    if (req.method === "HEAD") {
      stream.destroy();
      res.end();
      return;
    }
    await pipeline(stream, res);
  }
}
