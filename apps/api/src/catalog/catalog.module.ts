import { Module } from "@nestjs/common";
import { PrismaModule } from "../database/prisma.module";
import { CatalogAdminController } from "./catalog-admin.controller";
import { CatalogAdminService } from "./catalog-admin.service";
import { CatalogMediaController } from "./catalog-media.controller";
import { CatalogMediaService } from "./catalog-media.service";
import { CATALOG_STORAGE, LocalCatalogStorage } from "./catalog-media.storage";
import { PublicCatalogController } from "./catalog-public.controller";
import { PublicCatalogService } from "./catalog-public.service";

@Module({
  imports: [PrismaModule],
  controllers: [CatalogAdminController, CatalogMediaController, PublicCatalogController],
  providers: [
    CatalogAdminService, CatalogMediaService, PublicCatalogService,
    { provide: CATALOG_STORAGE, useClass: LocalCatalogStorage },
  ],
})
export class CatalogModule {}
