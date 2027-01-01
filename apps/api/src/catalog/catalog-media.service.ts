import { BadRequestException, Inject, Injectable, Logger, NotFoundException, PayloadTooLargeException, UnsupportedMediaTypeException } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { randomUUID } from "node:crypto";
import sharp from "sharp";
import type { AuthRequest } from "../auth/access";
import { PrismaService } from "../database/prisma.service";
import { auditCatalog } from "./catalog-admin.service";
import { CATALOG_STORAGE, type CatalogStorage, MAX_UPLOAD_BYTES } from "./catalog-media.storage";
import { mediaFields, publishedDestination, publishedHotel, publishedRoom } from "./catalog-public.service";
import type { MediaInput } from "./catalog.dto";

type Owner = "destination" | "hotel" | "room";
const editable = { not: "ARCHIVED" as const };
const imageTypes = new Set(["image/jpeg", "image/png", "image/webp"]);

export async function prepareUpload(file: Express.Multer.File | undefined, owner: Owner) {
  if (!file?.buffer.length) throw new BadRequestException("A file is required");
  if (file.buffer.length > MAX_UPLOAD_BYTES) throw new PayloadTooLargeException();
  const { fileTypeFromBuffer } = await import("file-type");
  const detected = await fileTypeFromBuffer(file.buffer).catch(() => undefined);
  if (!detected || detected.mime !== file.mimetype) throw new UnsupportedMediaTypeException("Unsupported or mismatched file type");

  if (imageTypes.has(detected.mime)) {
    try {
      const buffer = await sharp(file.buffer, { limitInputPixels: 25_000_000, failOn: "warning" })
        .rotate().resize({ width: 2400, height: 2400, fit: "inside", withoutEnlargement: true })
        .webp({ quality: 84 }).toBuffer();
      return { buffer, type: "IMAGE" as const, mimeType: "image/webp", extension: "webp" };
    } catch {
      throw new UnsupportedMediaTypeException("Image could not be decoded safely");
    }
  }

  if (owner !== "room" && (detected.mime === "video/mp4" || detected.mime === "video/webm")) {
    return { buffer: file.buffer, type: "VIDEO" as const, mimeType: detected.mime, extension: detected.ext };
  }
  throw new UnsupportedMediaTypeException("Unsupported media type for this resource");
}

@Injectable()
export class CatalogMediaService {
  private readonly logger = new Logger(CatalogMediaService.name);

  constructor(private readonly prisma: PrismaService, @Inject(CATALOG_STORAGE) readonly storage: CatalogStorage) {}

  async upload(req: AuthRequest, owner: Owner, ownerId: string, file: Express.Multer.File | undefined, input: MediaInput) {
    const prepared = await prepareUpload(file, owner);
    if (input.cover === "true" && (owner !== "destination" || prepared.type !== "IMAGE")) {
      throw new BadRequestException("Only destination images can be set as covers");
    }

    const key = `${randomUUID()}.${prepared.extension}`;
    await this.storage.put(key, prepared.buffer);
    try {
      return await this.prisma.$transaction(async (tx) => {
        const asset = await tx.mediaAsset.create({
          data: {
            storageKey: key, type: prepared.type, mimeType: prepared.mimeType, sizeBytes: prepared.buffer.length,
            altAr: input.altAr, altEn: input.altEn, uploadedById: req.principal.id,
          },
          select: mediaFields,
        });
        const connect = { connect: { id: asset.id } };
        if (owner === "destination") {
          await tx.destination.update({
            where: { id: ownerId, status: editable },
            data: { gallery: connect, coverMediaId: input.cover === "true" ? asset.id : undefined },
            select: { id: true },
          });
        } else if (owner === "hotel") {
          await tx.hotel.update({ where: { id: ownerId, status: editable }, data: { media: connect }, select: { id: true } });
        } else {
          await tx.roomType.update({
            where: { id: ownerId, status: editable, hotel: { status: editable } }, data: { media: connect }, select: { id: true },
          });
        }
        await auditCatalog(tx, req, "catalog.media_uploaded", "MediaAsset", asset.id);
        return asset;
      });
    } catch (error) {
      // Preserve the binary if the database cannot confirm whether the transaction committed.
      const referenced = await this.prisma.mediaAsset.findUnique({ where: { storageKey: key }, select: { id: true } })
        .catch(() => undefined);
      if (referenced === null) {
        await this.storage.remove(key).catch(() => this.logger.warn("Could not remove an unlinked catalog file"));
      }
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") throw new NotFoundException();
      throw error;
    }
  }

  async detach(req: AuthRequest, owner: Owner, id: string, mediaId: string) {
    try {
      await this.prisma.$transaction(async (tx) => {
        const disconnect = { disconnect: { id: mediaId } };
        const some = { some: { id: mediaId } };
        if (owner === "destination") {
          await tx.destination.update({
            where: { id, OR: [{ gallery: some }, { coverMediaId: mediaId }] },
            data: { gallery: disconnect }, select: { id: true },
          });
          await tx.destination.updateMany({ where: { id, coverMediaId: mediaId }, data: { coverMediaId: null } });
        } else if (owner === "hotel") {
          await tx.hotel.update({ where: { id, media: some }, data: { media: disconnect }, select: { id: true } });
        } else {
          await tx.roomType.update({ where: { id, media: some }, data: { media: disconnect }, select: { id: true } });
        }
        await auditCatalog(tx, req, "catalog.media_detached", "MediaAsset", mediaId);
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") throw new NotFoundException();
      throw error;
    }
  }

  async publicAsset(id: string) {
    const asset = await this.prisma.mediaAsset.findFirst({
      where: { id, OR: [
        { destinationCovers: { some: publishedDestination } }, { destinations: { some: publishedDestination } },
        { hotels: { some: publishedHotel } }, { rooms: { some: publishedRoom } },
      ] },
      select: { storageKey: true, mimeType: true, sizeBytes: true },
    });
    if (!asset) throw new NotFoundException();
    return asset;
  }
}
