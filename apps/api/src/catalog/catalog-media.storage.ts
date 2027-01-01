import { Injectable, NotFoundException } from "@nestjs/common";
import { mkdir, open, rm } from "node:fs/promises";
import { resolve } from "node:path";
import type { Readable } from "node:stream";

export const CATALOG_STORAGE = Symbol("CATALOG_STORAGE");
export const MAX_UPLOAD_BYTES = 20 * 1024 * 1024;

export interface CatalogStorage {
  put(key: string, buffer: Buffer): Promise<void>;
  remove(key: string): Promise<void>;
  read(key: string, range?: { start: number; end: number }): Promise<Readable>;
}

@Injectable()
export class LocalCatalogStorage implements CatalogStorage {
  private readonly root = resolve(process.env.CATALOG_MEDIA_DIR || ".catalog-media");

  private path(key: string) {
    if (!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}\.(webp|mp4|webm)$/.test(key)) {
      throw new NotFoundException();
    }
    return resolve(this.root, key);
  }

  async put(key: string, buffer: Buffer) {
    const path = this.path(key);
    await mkdir(this.root, { recursive: true, mode: 0o700 });
    const file = await open(path, "wx", 0o600);
    try {
      await file.writeFile(buffer);
      await file.close();
    } catch (error) {
      await file.close().catch(() => undefined);
      await rm(path, { force: true }).catch(() => undefined);
      throw error;
    }
  }

  async remove(key: string) {
    await rm(this.path(key), { force: true });
  }

  async read(key: string, range?: { start: number; end: number }) {
    try {
      const file = await open(this.path(key), "r");
      return file.createReadStream(range);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") throw new NotFoundException();
      throw error;
    }
  }
}
