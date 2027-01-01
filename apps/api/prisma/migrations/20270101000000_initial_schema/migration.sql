BEGIN;

-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "UserKind" AS ENUM ('ADMIN', 'CUSTOMER');

-- CreateEnum
CREATE TYPE "PublicationStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "BookingAvailability" AS ENUM ('OPEN', 'CLOSED');

-- CreateEnum
CREATE TYPE "TripType" AS ENUM ('FIXED_DATE', 'ON_DEMAND');

-- CreateEnum
CREATE TYPE "DiscountType" AS ENUM ('FIXED', 'PERCENTAGE');

-- CreateEnum
CREATE TYPE "BookingStatus" AS ENUM ('PENDING', 'CONTACTED', 'QUOTED', 'CONFIRMED', 'CANCELLED', 'COMPLETED');

-- CreateEnum
CREATE TYPE "Currency" AS ENUM ('EGP');

-- CreateEnum
CREATE TYPE "MediaType" AS ENUM ('IMAGE', 'VIDEO');

-- CreateEnum
CREATE TYPE "Locale" AS ENUM ('AR', 'EN');

-- CreateEnum
CREATE TYPE "CMSSectionType" AS ENUM ('HERO', 'DESTINATION_SEARCH', 'FEATURED_DESTINATIONS', 'FEATURED_PACKAGES', 'SEASONAL_OFFERS', 'POPULAR_HOTELS', 'WHY_SPARO', 'TESTIMONIALS', 'CONTACT', 'FOOTER', 'PROMOTION');

-- CreateTable
CREATE TABLE "User" (
    "id" UUID NOT NULL,
    "kind" "UserKind" NOT NULL DEFAULT 'CUSTOMER',
    "email" VARCHAR(254) NOT NULL,
    "displayName" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Role" (
    "id" UUID NOT NULL,
    "code" VARCHAR(80) NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "isSystem" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "Role_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Permission" (
    "id" UUID NOT NULL,
    "code" VARCHAR(120) NOT NULL,
    "description" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "Permission_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserRole" (
    "userId" UUID NOT NULL,
    "userKind" "UserKind" NOT NULL DEFAULT 'ADMIN',
    "roleId" UUID NOT NULL,
    "assignedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UserRole_pkey" PRIMARY KEY ("userId","roleId")
);

-- CreateTable
CREATE TABLE "RolePermission" (
    "roleId" UUID NOT NULL,
    "permissionId" UUID NOT NULL,
    "assignedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RolePermission_pkey" PRIMARY KEY ("roleId","permissionId")
);

-- CreateTable
CREATE TABLE "Customer" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "userKind" "UserKind" NOT NULL DEFAULT 'CUSTOMER',
    "phone" TEXT,
    "locale" "Locale" NOT NULL DEFAULT 'AR',
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "Customer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Destination" (
    "id" UUID NOT NULL,
    "slug" VARCHAR(160) NOT NULL,
    "nameAr" TEXT NOT NULL,
    "nameEn" TEXT NOT NULL,
    "descriptionAr" TEXT NOT NULL,
    "descriptionEn" TEXT NOT NULL,
    "attractionsAr" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "attractionsEn" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "status" "PublicationStatus" NOT NULL DEFAULT 'DRAFT',
    "coverMediaId" UUID,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "Destination_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Hotel" (
    "id" UUID NOT NULL,
    "slug" VARCHAR(160) NOT NULL,
    "nameAr" TEXT NOT NULL,
    "nameEn" TEXT NOT NULL,
    "descriptionAr" TEXT NOT NULL,
    "descriptionEn" TEXT NOT NULL,
    "facilitiesAr" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "facilitiesEn" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "status" "PublicationStatus" NOT NULL DEFAULT 'DRAFT',
    "availability" "BookingAvailability" NOT NULL DEFAULT 'CLOSED',
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "Hotel_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DestinationHotel" (
    "destinationId" UUID NOT NULL,
    "hotelId" UUID NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DestinationHotel_pkey" PRIMARY KEY ("destinationId","hotelId")
);

-- CreateTable
CREATE TABLE "RoomType" (
    "id" UUID NOT NULL,
    "hotelId" UUID NOT NULL,
    "code" VARCHAR(80) NOT NULL,
    "nameAr" TEXT NOT NULL,
    "nameEn" TEXT NOT NULL,
    "descriptionAr" TEXT,
    "descriptionEn" TEXT,
    "maxOccupancy" INTEGER NOT NULL,
    "status" "PublicationStatus" NOT NULL DEFAULT 'DRAFT',
    "availability" "BookingAvailability" NOT NULL DEFAULT 'CLOSED',
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "RoomType_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RoomSeasonalPrice" (
    "id" UUID NOT NULL,
    "roomTypeId" UUID NOT NULL,
    "startsOn" DATE NOT NULL,
    "endsBefore" DATE NOT NULL,
    "pricePerNight" DECIMAL(14,2) NOT NULL,
    "currency" "Currency" NOT NULL DEFAULT 'EGP',
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "RoomSeasonalPrice_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TravelPackage" (
    "id" UUID NOT NULL,
    "destinationId" UUID NOT NULL,
    "slug" VARCHAR(160) NOT NULL,
    "titleAr" TEXT NOT NULL,
    "titleEn" TEXT NOT NULL,
    "descriptionAr" TEXT NOT NULL,
    "descriptionEn" TEXT NOT NULL,
    "itineraryAr" JSONB NOT NULL,
    "itineraryEn" JSONB NOT NULL,
    "durationDays" INTEGER NOT NULL,
    "tripType" "TripType" NOT NULL,
    "basePricePerPerson" DECIMAL(14,2) NOT NULL,
    "currency" "Currency" NOT NULL DEFAULT 'EGP',
    "status" "PublicationStatus" NOT NULL DEFAULT 'DRAFT',
    "availability" "BookingAvailability" NOT NULL DEFAULT 'CLOSED',
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "TravelPackage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PackageHotel" (
    "packageId" UUID NOT NULL,
    "destinationId" UUID NOT NULL,
    "hotelId" UUID NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PackageHotel_pkey" PRIMARY KEY ("packageId","hotelId")
);

-- CreateTable
CREATE TABLE "PackageIncludedService" (
    "id" UUID NOT NULL,
    "packageId" UUID NOT NULL,
    "nameAr" TEXT NOT NULL,
    "nameEn" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "PackageIncludedService_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PackageAddOn" (
    "id" UUID NOT NULL,
    "packageId" UUID NOT NULL,
    "code" VARCHAR(80) NOT NULL,
    "nameAr" TEXT NOT NULL,
    "nameEn" TEXT NOT NULL,
    "descriptionAr" TEXT,
    "descriptionEn" TEXT,
    "unitPrice" DECIMAL(14,2) NOT NULL,
    "currency" "Currency" NOT NULL DEFAULT 'EGP',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "PackageAddOn_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TripSchedule" (
    "id" UUID NOT NULL,
    "packageId" UUID NOT NULL,
    "tripType" "TripType" NOT NULL DEFAULT 'FIXED_DATE',
    "startsOn" DATE NOT NULL,
    "endsOn" DATE NOT NULL,
    "capacity" INTEGER,
    "bookingsOpen" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "TripSchedule_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Offer" (
    "id" UUID NOT NULL,
    "slug" VARCHAR(160) NOT NULL,
    "titleAr" TEXT NOT NULL,
    "titleEn" TEXT NOT NULL,
    "descriptionAr" TEXT NOT NULL,
    "descriptionEn" TEXT NOT NULL,
    "discountType" "DiscountType" NOT NULL,
    "discountValue" DECIMAL(14,2) NOT NULL,
    "currency" "Currency" NOT NULL DEFAULT 'EGP',
    "startsAt" TIMESTAMPTZ(3) NOT NULL,
    "endsAt" TIMESTAMPTZ(3) NOT NULL,
    "status" "PublicationStatus" NOT NULL DEFAULT 'DRAFT',
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "Offer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OfferPackage" (
    "offerId" UUID NOT NULL,
    "packageId" UUID NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "OfferPackage_pkey" PRIMARY KEY ("offerId","packageId")
);

-- CreateTable
CREATE TABLE "BookingRequest" (
    "id" UUID NOT NULL,
    "customerId" UUID,
    "destinationId" UUID NOT NULL,
    "packageId" UUID NOT NULL,
    "hotelId" UUID NOT NULL,
    "roomTypeId" UUID NOT NULL,
    "scheduleId" UUID,
    "offerId" UUID,
    "startsOn" DATE NOT NULL,
    "endsOn" DATE NOT NULL,
    "travelerCount" INTEGER NOT NULL,
    "contactName" TEXT NOT NULL,
    "contactEmail" VARCHAR(254) NOT NULL,
    "contactPhone" TEXT NOT NULL,
    "contactLocale" "Locale" NOT NULL DEFAULT 'AR',
    "currency" "Currency" NOT NULL DEFAULT 'EGP',
    "pricePerPerson" DECIMAL(14,2) NOT NULL,
    "discountAmount" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "estimatedTotal" DECIMAL(14,2) NOT NULL,
    "pricingSnapshot" JSONB NOT NULL,
    "status" "BookingStatus" NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "BookingRequest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BookingTraveler" (
    "id" UUID NOT NULL,
    "bookingId" UUID NOT NULL,
    "fullName" TEXT NOT NULL,
    "dateOfBirth" DATE,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "BookingTraveler_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BookingAddOn" (
    "bookingId" UUID NOT NULL,
    "addOnId" UUID NOT NULL,
    "packageId" UUID NOT NULL,
    "quantity" INTEGER NOT NULL,
    "nameAr" TEXT NOT NULL,
    "nameEn" TEXT NOT NULL,
    "unitPrice" DECIMAL(14,2) NOT NULL,
    "currency" "Currency" NOT NULL DEFAULT 'EGP',
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BookingAddOn_pkey" PRIMARY KEY ("bookingId","addOnId")
);

-- CreateTable
CREATE TABLE "MediaAsset" (
    "id" UUID NOT NULL,
    "storageKey" TEXT NOT NULL,
    "type" "MediaType" NOT NULL,
    "mimeType" TEXT NOT NULL,
    "sizeBytes" BIGINT NOT NULL,
    "altAr" TEXT,
    "altEn" TEXT,
    "uploadedById" UUID,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "MediaAsset_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CMSSection" (
    "id" UUID NOT NULL,
    "key" VARCHAR(120) NOT NULL,
    "type" "CMSSectionType" NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "isVisible" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "CMSSection_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CMSContent" (
    "id" UUID NOT NULL,
    "sectionId" UUID NOT NULL,
    "locale" "Locale" NOT NULL,
    "heading" TEXT,
    "body" TEXT,
    "data" JSONB,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "CMSContent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" UUID NOT NULL,
    "actorId" UUID,
    "action" VARCHAR(120) NOT NULL,
    "entityType" VARCHAR(80) NOT NULL,
    "entityId" TEXT,
    "requestId" UUID,
    "metadata" JSONB,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PlatformSetting" (
    "key" VARCHAR(120) NOT NULL,
    "value" JSONB NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "PlatformSetting_pkey" PRIMARY KEY ("key")
);

-- CreateTable
CREATE TABLE "_DestinationGallery" (
    "A" UUID NOT NULL,
    "B" UUID NOT NULL,

    CONSTRAINT "_DestinationGallery_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateTable
CREATE TABLE "_HotelGallery" (
    "A" UUID NOT NULL,
    "B" UUID NOT NULL,

    CONSTRAINT "_HotelGallery_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateTable
CREATE TABLE "_PackageGallery" (
    "A" UUID NOT NULL,
    "B" UUID NOT NULL,

    CONSTRAINT "_PackageGallery_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateTable
CREATE TABLE "_OfferGallery" (
    "A" UUID NOT NULL,
    "B" UUID NOT NULL,

    CONSTRAINT "_OfferGallery_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateTable
CREATE TABLE "_FeaturedDestinations" (
    "A" UUID NOT NULL,
    "B" UUID NOT NULL,

    CONSTRAINT "_FeaturedDestinations_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateTable
CREATE TABLE "_FeaturedPackages" (
    "A" UUID NOT NULL,
    "B" UUID NOT NULL,

    CONSTRAINT "_FeaturedPackages_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateTable
CREATE TABLE "_CMSMedia" (
    "A" UUID NOT NULL,
    "B" UUID NOT NULL,

    CONSTRAINT "_CMSMedia_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "User_id_kind_key" ON "User"("id", "kind");

-- CreateIndex
CREATE UNIQUE INDEX "Role_code_key" ON "Role"("code");

-- CreateIndex
CREATE UNIQUE INDEX "Permission_code_key" ON "Permission"("code");

-- CreateIndex
CREATE INDEX "UserRole_roleId_idx" ON "UserRole"("roleId");

-- CreateIndex
CREATE INDEX "RolePermission_permissionId_idx" ON "RolePermission"("permissionId");

-- CreateIndex
CREATE UNIQUE INDEX "Customer_userId_key" ON "Customer"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "Customer_userId_userKind_key" ON "Customer"("userId", "userKind");

-- CreateIndex
CREATE UNIQUE INDEX "Destination_slug_key" ON "Destination"("slug");

-- CreateIndex
CREATE INDEX "Destination_status_createdAt_idx" ON "Destination"("status", "createdAt");

-- CreateIndex
CREATE INDEX "Destination_coverMediaId_idx" ON "Destination"("coverMediaId");

-- CreateIndex
CREATE UNIQUE INDEX "Hotel_slug_key" ON "Hotel"("slug");

-- CreateIndex
CREATE INDEX "Hotel_status_createdAt_idx" ON "Hotel"("status", "createdAt");

-- CreateIndex
CREATE INDEX "DestinationHotel_hotelId_idx" ON "DestinationHotel"("hotelId");

-- CreateIndex
CREATE UNIQUE INDEX "RoomType_hotelId_code_key" ON "RoomType"("hotelId", "code");

-- CreateIndex
CREATE UNIQUE INDEX "RoomType_id_hotelId_key" ON "RoomType"("id", "hotelId");

-- CreateIndex
CREATE UNIQUE INDEX "RoomSeasonalPrice_roomTypeId_startsOn_key" ON "RoomSeasonalPrice"("roomTypeId", "startsOn");

-- CreateIndex
CREATE UNIQUE INDEX "TravelPackage_slug_key" ON "TravelPackage"("slug");

-- CreateIndex
CREATE INDEX "TravelPackage_destinationId_status_idx" ON "TravelPackage"("destinationId", "status");

-- CreateIndex
CREATE INDEX "TravelPackage_status_createdAt_idx" ON "TravelPackage"("status", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "TravelPackage_id_destinationId_key" ON "TravelPackage"("id", "destinationId");

-- CreateIndex
CREATE UNIQUE INDEX "TravelPackage_id_tripType_key" ON "TravelPackage"("id", "tripType");

-- CreateIndex
CREATE INDEX "PackageHotel_destinationId_hotelId_idx" ON "PackageHotel"("destinationId", "hotelId");

-- CreateIndex
CREATE UNIQUE INDEX "PackageHotel_packageId_hotelId_destinationId_key" ON "PackageHotel"("packageId", "hotelId", "destinationId");

-- CreateIndex
CREATE INDEX "PackageIncludedService_packageId_sortOrder_idx" ON "PackageIncludedService"("packageId", "sortOrder");

-- CreateIndex
CREATE UNIQUE INDEX "PackageAddOn_packageId_code_key" ON "PackageAddOn"("packageId", "code");

-- CreateIndex
CREATE UNIQUE INDEX "PackageAddOn_id_packageId_key" ON "PackageAddOn"("id", "packageId");

-- CreateIndex
CREATE UNIQUE INDEX "TripSchedule_packageId_startsOn_key" ON "TripSchedule"("packageId", "startsOn");

-- CreateIndex
CREATE UNIQUE INDEX "TripSchedule_id_packageId_key" ON "TripSchedule"("id", "packageId");

-- CreateIndex
CREATE UNIQUE INDEX "Offer_slug_key" ON "Offer"("slug");

-- CreateIndex
CREATE INDEX "Offer_status_startsAt_endsAt_idx" ON "Offer"("status", "startsAt", "endsAt");

-- CreateIndex
CREATE INDEX "OfferPackage_packageId_idx" ON "OfferPackage"("packageId");

-- CreateIndex
CREATE INDEX "BookingRequest_status_createdAt_idx" ON "BookingRequest"("status", "createdAt");

-- CreateIndex
CREATE INDEX "BookingRequest_customerId_createdAt_idx" ON "BookingRequest"("customerId", "createdAt");

-- CreateIndex
CREATE INDEX "BookingRequest_packageId_hotelId_destinationId_idx" ON "BookingRequest"("packageId", "hotelId", "destinationId");

-- CreateIndex
CREATE INDEX "BookingRequest_roomTypeId_hotelId_idx" ON "BookingRequest"("roomTypeId", "hotelId");

-- CreateIndex
CREATE INDEX "BookingRequest_scheduleId_packageId_idx" ON "BookingRequest"("scheduleId", "packageId");

-- CreateIndex
CREATE INDEX "BookingRequest_offerId_packageId_idx" ON "BookingRequest"("offerId", "packageId");

-- CreateIndex
CREATE UNIQUE INDEX "BookingRequest_id_packageId_key" ON "BookingRequest"("id", "packageId");

-- CreateIndex
CREATE INDEX "BookingTraveler_bookingId_idx" ON "BookingTraveler"("bookingId");

-- CreateIndex
CREATE INDEX "BookingAddOn_addOnId_packageId_idx" ON "BookingAddOn"("addOnId", "packageId");

-- CreateIndex
CREATE UNIQUE INDEX "MediaAsset_storageKey_key" ON "MediaAsset"("storageKey");

-- CreateIndex
CREATE INDEX "MediaAsset_type_createdAt_idx" ON "MediaAsset"("type", "createdAt");

-- CreateIndex
CREATE INDEX "MediaAsset_uploadedById_idx" ON "MediaAsset"("uploadedById");

-- CreateIndex
CREATE UNIQUE INDEX "CMSSection_key_key" ON "CMSSection"("key");

-- CreateIndex
CREATE INDEX "CMSSection_isVisible_sortOrder_id_idx" ON "CMSSection"("isVisible", "sortOrder", "id");

-- CreateIndex
CREATE UNIQUE INDEX "CMSContent_sectionId_locale_key" ON "CMSContent"("sectionId", "locale");

-- CreateIndex
CREATE INDEX "AuditLog_actorId_createdAt_idx" ON "AuditLog"("actorId", "createdAt");

-- CreateIndex
CREATE INDEX "AuditLog_entityType_entityId_createdAt_idx" ON "AuditLog"("entityType", "entityId", "createdAt");

-- CreateIndex
CREATE INDEX "AuditLog_createdAt_idx" ON "AuditLog"("createdAt");

-- CreateIndex
CREATE INDEX "_DestinationGallery_B_index" ON "_DestinationGallery"("B");

-- CreateIndex
CREATE INDEX "_HotelGallery_B_index" ON "_HotelGallery"("B");

-- CreateIndex
CREATE INDEX "_PackageGallery_B_index" ON "_PackageGallery"("B");

-- CreateIndex
CREATE INDEX "_OfferGallery_B_index" ON "_OfferGallery"("B");

-- CreateIndex
CREATE INDEX "_FeaturedDestinations_B_index" ON "_FeaturedDestinations"("B");

-- CreateIndex
CREATE INDEX "_FeaturedPackages_B_index" ON "_FeaturedPackages"("B");

-- CreateIndex
CREATE INDEX "_CMSMedia_B_index" ON "_CMSMedia"("B");

-- AddForeignKey
ALTER TABLE "UserRole" ADD CONSTRAINT "UserRole_userId_userKind_fkey" FOREIGN KEY ("userId", "userKind") REFERENCES "User"("id", "kind") ON DELETE CASCADE ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "UserRole" ADD CONSTRAINT "UserRole_roleId_fkey" FOREIGN KEY ("roleId") REFERENCES "Role"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RolePermission" ADD CONSTRAINT "RolePermission_roleId_fkey" FOREIGN KEY ("roleId") REFERENCES "Role"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RolePermission" ADD CONSTRAINT "RolePermission_permissionId_fkey" FOREIGN KEY ("permissionId") REFERENCES "Permission"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Customer" ADD CONSTRAINT "Customer_userId_userKind_fkey" FOREIGN KEY ("userId", "userKind") REFERENCES "User"("id", "kind") ON DELETE CASCADE ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "Destination" ADD CONSTRAINT "Destination_coverMediaId_fkey" FOREIGN KEY ("coverMediaId") REFERENCES "MediaAsset"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DestinationHotel" ADD CONSTRAINT "DestinationHotel_destinationId_fkey" FOREIGN KEY ("destinationId") REFERENCES "Destination"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DestinationHotel" ADD CONSTRAINT "DestinationHotel_hotelId_fkey" FOREIGN KEY ("hotelId") REFERENCES "Hotel"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RoomType" ADD CONSTRAINT "RoomType_hotelId_fkey" FOREIGN KEY ("hotelId") REFERENCES "Hotel"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RoomSeasonalPrice" ADD CONSTRAINT "RoomSeasonalPrice_roomTypeId_fkey" FOREIGN KEY ("roomTypeId") REFERENCES "RoomType"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TravelPackage" ADD CONSTRAINT "TravelPackage_destinationId_fkey" FOREIGN KEY ("destinationId") REFERENCES "Destination"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PackageHotel" ADD CONSTRAINT "PackageHotel_packageId_destinationId_fkey" FOREIGN KEY ("packageId", "destinationId") REFERENCES "TravelPackage"("id", "destinationId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PackageHotel" ADD CONSTRAINT "PackageHotel_destinationId_hotelId_fkey" FOREIGN KEY ("destinationId", "hotelId") REFERENCES "DestinationHotel"("destinationId", "hotelId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PackageIncludedService" ADD CONSTRAINT "PackageIncludedService_packageId_fkey" FOREIGN KEY ("packageId") REFERENCES "TravelPackage"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PackageAddOn" ADD CONSTRAINT "PackageAddOn_packageId_fkey" FOREIGN KEY ("packageId") REFERENCES "TravelPackage"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TripSchedule" ADD CONSTRAINT "TripSchedule_packageId_tripType_fkey" FOREIGN KEY ("packageId", "tripType") REFERENCES "TravelPackage"("id", "tripType") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "OfferPackage" ADD CONSTRAINT "OfferPackage_offerId_fkey" FOREIGN KEY ("offerId") REFERENCES "Offer"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OfferPackage" ADD CONSTRAINT "OfferPackage_packageId_fkey" FOREIGN KEY ("packageId") REFERENCES "TravelPackage"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BookingRequest" ADD CONSTRAINT "BookingRequest_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "Customer"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BookingRequest" ADD CONSTRAINT "BookingRequest_packageId_hotelId_destinationId_fkey" FOREIGN KEY ("packageId", "hotelId", "destinationId") REFERENCES "PackageHotel"("packageId", "hotelId", "destinationId") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "BookingRequest" ADD CONSTRAINT "BookingRequest_roomTypeId_hotelId_fkey" FOREIGN KEY ("roomTypeId", "hotelId") REFERENCES "RoomType"("id", "hotelId") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "BookingRequest" ADD CONSTRAINT "BookingRequest_scheduleId_packageId_fkey" FOREIGN KEY ("scheduleId", "packageId") REFERENCES "TripSchedule"("id", "packageId") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "BookingRequest" ADD CONSTRAINT "BookingRequest_offerId_packageId_fkey" FOREIGN KEY ("offerId", "packageId") REFERENCES "OfferPackage"("offerId", "packageId") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "BookingTraveler" ADD CONSTRAINT "BookingTraveler_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "BookingRequest"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BookingAddOn" ADD CONSTRAINT "BookingAddOn_bookingId_packageId_fkey" FOREIGN KEY ("bookingId", "packageId") REFERENCES "BookingRequest"("id", "packageId") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "BookingAddOn" ADD CONSTRAINT "BookingAddOn_addOnId_packageId_fkey" FOREIGN KEY ("addOnId", "packageId") REFERENCES "PackageAddOn"("id", "packageId") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "MediaAsset" ADD CONSTRAINT "MediaAsset_uploadedById_fkey" FOREIGN KEY ("uploadedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CMSContent" ADD CONSTRAINT "CMSContent_sectionId_fkey" FOREIGN KEY ("sectionId") REFERENCES "CMSSection"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_DestinationGallery" ADD CONSTRAINT "_DestinationGallery_A_fkey" FOREIGN KEY ("A") REFERENCES "Destination"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_DestinationGallery" ADD CONSTRAINT "_DestinationGallery_B_fkey" FOREIGN KEY ("B") REFERENCES "MediaAsset"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_HotelGallery" ADD CONSTRAINT "_HotelGallery_A_fkey" FOREIGN KEY ("A") REFERENCES "Hotel"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_HotelGallery" ADD CONSTRAINT "_HotelGallery_B_fkey" FOREIGN KEY ("B") REFERENCES "MediaAsset"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_PackageGallery" ADD CONSTRAINT "_PackageGallery_A_fkey" FOREIGN KEY ("A") REFERENCES "MediaAsset"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_PackageGallery" ADD CONSTRAINT "_PackageGallery_B_fkey" FOREIGN KEY ("B") REFERENCES "TravelPackage"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_OfferGallery" ADD CONSTRAINT "_OfferGallery_A_fkey" FOREIGN KEY ("A") REFERENCES "MediaAsset"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_OfferGallery" ADD CONSTRAINT "_OfferGallery_B_fkey" FOREIGN KEY ("B") REFERENCES "Offer"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_FeaturedDestinations" ADD CONSTRAINT "_FeaturedDestinations_A_fkey" FOREIGN KEY ("A") REFERENCES "CMSSection"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_FeaturedDestinations" ADD CONSTRAINT "_FeaturedDestinations_B_fkey" FOREIGN KEY ("B") REFERENCES "Destination"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_FeaturedPackages" ADD CONSTRAINT "_FeaturedPackages_A_fkey" FOREIGN KEY ("A") REFERENCES "CMSSection"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_FeaturedPackages" ADD CONSTRAINT "_FeaturedPackages_B_fkey" FOREIGN KEY ("B") REFERENCES "TravelPackage"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_CMSMedia" ADD CONSTRAINT "_CMSMedia_A_fkey" FOREIGN KEY ("A") REFERENCES "CMSContent"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_CMSMedia" ADD CONSTRAINT "_CMSMedia_B_fkey" FOREIGN KEY ("B") REFERENCES "MediaAsset"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Constraints that Prisma 6 cannot express. Keep these in versioned SQL.
CREATE EXTENSION IF NOT EXISTS btree_gist;

ALTER TABLE "User"
  ADD CONSTRAINT "User_email_normalized" CHECK ("email" = lower(btrim("email")) AND "email" <> '');
ALTER TABLE "UserRole"
  ADD CONSTRAINT "UserRole_admin_only" CHECK ("userKind" = 'ADMIN');
ALTER TABLE "Customer"
  ADD CONSTRAINT "Customer_customer_only" CHECK ("userKind" = 'CUSTOMER');
ALTER TABLE "RoomType"
  ADD CONSTRAINT "RoomType_positive_occupancy" CHECK ("maxOccupancy" > 0);
ALTER TABLE "RoomSeasonalPrice"
  ADD CONSTRAINT "RoomSeasonalPrice_valid" CHECK ("startsOn" < "endsBefore" AND "pricePerNight" >= 0),
  ADD CONSTRAINT "RoomSeasonalPrice_no_overlap" EXCLUDE USING gist (
    "roomTypeId" WITH =, daterange("startsOn", "endsBefore", '[)') WITH &&
  );
ALTER TABLE "TravelPackage"
  ADD CONSTRAINT "TravelPackage_valid" CHECK (
    "durationDays" > 0 AND "basePricePerPerson" >= 0
    AND jsonb_typeof("itineraryAr") = 'array' AND jsonb_typeof("itineraryEn") = 'array'
  );
ALTER TABLE "PackageIncludedService"
  ADD CONSTRAINT "PackageIncludedService_order_valid" CHECK ("sortOrder" >= 0);
ALTER TABLE "PackageAddOn"
  ADD CONSTRAINT "PackageAddOn_nonnegative_price" CHECK ("unitPrice" >= 0);
ALTER TABLE "TripSchedule"
  ADD CONSTRAINT "TripSchedule_valid" CHECK (
    "tripType" = 'FIXED_DATE' AND "startsOn" <= "endsOn" AND ("capacity" IS NULL OR "capacity" >= 0)
  );
ALTER TABLE "Offer"
  ADD CONSTRAINT "Offer_valid" CHECK (
    "startsAt" < "endsAt" AND "discountValue" > 0
    AND ("discountType" <> 'PERCENTAGE' OR "discountValue" <= 100)
  );
ALTER TABLE "BookingRequest"
  ADD CONSTRAINT "BookingRequest_valid" CHECK (
    "startsOn" <= "endsOn" AND "travelerCount" > 0 AND "pricePerPerson" >= 0
    AND "discountAmount" >= 0 AND "estimatedTotal" >= 0
    AND ("offerId" IS NOT NULL OR "discountAmount" = 0)
  ),
  ADD CONSTRAINT "BookingRequest_snapshot_shape" CHECK (
    (jsonb_typeof("pricingSnapshot") = 'object'
    AND "pricingSnapshot"->'version' = '1'::jsonb
    AND jsonb_typeof("pricingSnapshot"->'selection') = 'object'
    AND jsonb_typeof("pricingSnapshot"->'includedServices') = 'array'
    AND jsonb_typeof("pricingSnapshot"->'addOns') = 'array'
    AND CASE WHEN "offerId" IS NULL THEN "pricingSnapshot"->'offer' = 'null'::jsonb
      ELSE jsonb_typeof("pricingSnapshot"->'offer') = 'object'
        AND "pricingSnapshot"->'offer'->>'id' = "offerId"::text END) IS TRUE
  );
ALTER TABLE "BookingAddOn"
  ADD CONSTRAINT "BookingAddOn_valid" CHECK ("quantity" > 0 AND "unitPrice" >= 0);
ALTER TABLE "MediaAsset"
  ADD CONSTRAINT "MediaAsset_positive_size" CHECK ("sizeBytes" > 0);
ALTER TABLE "CMSSection"
  ADD CONSTRAINT "CMSSection_order_valid" CHECK ("sortOrder" >= 0);

CREATE FUNCTION check_new_booking_request() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
  package_type "TripType";
  package_availability "BookingAvailability";
  submitted_at timestamptz := statement_timestamp();
BEGIN
  SELECT "tripType", "availability" INTO package_type, package_availability
  FROM "TravelPackage" WHERE "id" = NEW."packageId" FOR SHARE;

  IF package_availability IS DISTINCT FROM 'OPEN' THEN
    RAISE EXCEPTION 'Package is closed for booking requests' USING ERRCODE = '23514';
  END IF;

  IF package_type = 'FIXED_DATE' THEN
    PERFORM 1 FROM "TripSchedule"
      WHERE "id" = NEW."scheduleId" AND "packageId" = NEW."packageId"
        AND "startsOn" = NEW."startsOn" AND "endsOn" = NEW."endsOn" AND "bookingsOpen"
      FOR SHARE;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'An open schedule matching the booking dates is required' USING ERRCODE = '23514';
    END IF;
  ELSIF NEW."scheduleId" IS NOT NULL THEN
    RAISE EXCEPTION 'On-demand bookings cannot select a schedule' USING ERRCODE = '23514';
  END IF;

  IF NEW."offerId" IS NOT NULL THEN
    PERFORM 1 FROM "Offer"
      WHERE "id" = NEW."offerId" AND "status" = 'PUBLISHED'
        AND "startsAt" <= submitted_at AND submitted_at < "endsAt"
      FOR SHARE;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Offer is outside its published validity window' USING ERRCODE = '23514';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER booking_request_check_on_insert
  BEFORE INSERT ON "BookingRequest" FOR EACH ROW EXECUTE FUNCTION check_new_booking_request();

CREATE FUNCTION protect_booking_snapshot() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    IF (to_jsonb(NEW) - ARRAY['status', 'updatedAt', 'customerId']) =
       (to_jsonb(OLD) - ARRAY['status', 'updatedAt', 'customerId'])
       AND (NEW."customerId" IS NOT DISTINCT FROM OLD."customerId" OR NEW."customerId" IS NULL) THEN
      RETURN NEW;
    END IF;
  END IF;
  RAISE EXCEPTION 'Booking selections and pricing history are immutable' USING ERRCODE = '23514';
END;
$$;

CREATE TRIGGER booking_request_preserve_history
  BEFORE UPDATE OR DELETE ON "BookingRequest" FOR EACH ROW EXECUTE FUNCTION protect_booking_snapshot();

CREATE FUNCTION protect_booking_add_on() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'Booked add-ons are immutable' USING ERRCODE = '23514';
END;
$$;

CREATE TRIGGER booking_add_on_preserve_history
  BEFORE UPDATE OR DELETE ON "BookingAddOn" FOR EACH ROW EXECUTE FUNCTION protect_booking_add_on();

CREATE FUNCTION check_booking_add_on_snapshot() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
  booking_id uuid;
  snapshot_add_ons jsonb;
  stored_add_ons jsonb;
BEGIN
  IF TG_TABLE_NAME = 'BookingRequest' THEN
    booking_id := NEW."id";
  ELSE
    booking_id := NEW."bookingId";
  END IF;

  SELECT "pricingSnapshot"->'addOns' INTO snapshot_add_ons FROM "BookingRequest" WHERE "id" = booking_id;
  SELECT COALESCE(jsonb_agg(jsonb_build_object(
    'addOnId', "addOnId", 'quantity', "quantity", 'nameAr', "nameAr",
    'nameEn', "nameEn", 'unitPrice', "unitPrice"::text
  ) ORDER BY "addOnId"), '[]'::jsonb)
  INTO stored_add_ons FROM "BookingAddOn" WHERE "bookingId" = booking_id;

  IF snapshot_add_ons IS DISTINCT FROM stored_add_ons THEN
    RAISE EXCEPTION 'Booked add-ons must match the pricing snapshot' USING ERRCODE = '23514';
  END IF;
  RETURN NULL;
END;
$$;

CREATE CONSTRAINT TRIGGER booking_snapshot_check_on_insert
  AFTER INSERT ON "BookingRequest" DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW EXECUTE FUNCTION check_booking_add_on_snapshot();
CREATE CONSTRAINT TRIGGER booking_add_on_check_on_insert
  AFTER INSERT ON "BookingAddOn" DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW EXECUTE FUNCTION check_booking_add_on_snapshot();

INSERT INTO "Role" ("id", "code", "name", "description", "isSystem", "updatedAt")
VALUES ('b021d74b-b0f6-4f62-b25e-ba408ac1491a', 'SUPER_ADMIN', 'Super Admin',
  'Initial system role for administrative authorization', true, CURRENT_TIMESTAMP);

COMMIT;
