BEGIN;

ALTER TABLE "Destination" ADD COLUMN "isFeatured" BOOLEAN NOT NULL DEFAULT false;
CREATE INDEX "Destination_status_isFeatured_id_idx" ON "Destination"("status", "isFeatured", "id");
ALTER TABLE "DestinationHotel" ADD COLUMN "isActive" BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE "RoomType" ADD COLUMN "inventory" INTEGER NOT NULL DEFAULT 0,
    ADD CONSTRAINT "RoomType_nonnegative_inventory" CHECK ("inventory" >= 0);

CREATE TABLE "_RoomGallery" (
    "A" UUID NOT NULL,
    "B" UUID NOT NULL,
    CONSTRAINT "_RoomGallery_AB_pkey" PRIMARY KEY ("A","B")
);
CREATE INDEX "_RoomGallery_B_index" ON "_RoomGallery"("B");
ALTER TABLE "_RoomGallery" ADD CONSTRAINT "_RoomGallery_A_fkey"
    FOREIGN KEY ("A") REFERENCES "MediaAsset"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "_RoomGallery" ADD CONSTRAINT "_RoomGallery_B_fkey"
    FOREIGN KEY ("B") REFERENCES "RoomType"("id") ON DELETE CASCADE ON UPDATE CASCADE;

INSERT INTO "Permission" ("id", "code", "updatedAt")
SELECT gen_random_uuid(), code, CURRENT_TIMESTAMP
FROM unnest(ARRAY['rooms.manage', 'pricing.manage', 'media.manage']) AS permissions(code)
ON CONFLICT ("code") DO NOTHING;

COMMIT;
