import { BookingAvailability, PublicationStatus } from "@prisma/client";
import { PartialType } from "@nestjs/swagger";
import { Transform } from "class-transformer";
import {
  ArrayMaxSize, IsArray, IsBoolean, IsEnum, IsIn, IsInt, IsOptional, IsString,
  Length, Matches, Max, MaxLength, Min, ValidateIf,
} from "class-validator";
import { ListQuery } from "../common/http/list-query";

const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const trim = ({ value }: { value: unknown }) => typeof value === "string" ? value.trim() : value;

class CatalogNames {
  @Transform(trim)
  @IsString()
  @Length(1, 180)
  nameAr!: string;

  @Transform(trim)
  @IsString()
  @Length(1, 180)
  nameEn!: string;
}

class CatalogText extends CatalogNames {
  @Transform(trim)
  @IsString()
  @Length(1, 8000)
  descriptionAr!: string;

  @Transform(trim)
  @IsString()
  @Length(1, 8000)
  descriptionEn!: string;
}

class SluggedCatalogText extends CatalogText {
  @Matches(slugPattern)
  @MaxLength(160)
  slug!: string;
}

export class CreateDestination extends SluggedCatalogText {
  @ValidateIf((_, value) => value !== undefined)
  @IsBoolean()
  isFeatured?: boolean;

  @ValidateIf((_, value) => value !== undefined)
  @IsArray()
  @ArrayMaxSize(40)
  @IsString({ each: true })
  @Length(1, 180, { each: true })
  attractionsAr?: string[];

  @ValidateIf((_, value) => value !== undefined)
  @IsArray()
  @ArrayMaxSize(40)
  @IsString({ each: true })
  @Length(1, 180, { each: true })
  attractionsEn?: string[];
}

export class EditDestination extends PartialType(CreateDestination, { skipNullProperties: false }) {}

export class CreateHotel extends SluggedCatalogText {
  @ValidateIf((_, value) => value !== undefined)
  @IsArray()
  @ArrayMaxSize(40)
  @IsString({ each: true })
  @Length(1, 180, { each: true })
  facilitiesAr?: string[];

  @ValidateIf((_, value) => value !== undefined)
  @IsArray()
  @ArrayMaxSize(40)
  @IsString({ each: true })
  @Length(1, 180, { each: true })
  facilitiesEn?: string[];
}

export class EditHotel extends PartialType(CreateHotel, { skipNullProperties: false }) {}

export class CreateRoom extends CatalogText {
  @Matches(slugPattern)
  @MaxLength(80)
  code!: string;

  @IsInt()
  @Min(1)
  @Max(100)
  maxOccupancy!: number;

  @IsInt()
  @Min(0)
  @Max(100000)
  inventory!: number;
}

export class EditRoom extends PartialType(CreateRoom, { skipNullProperties: false }) {}

export class PublishInput {
  @IsIn([PublicationStatus.DRAFT, PublicationStatus.PUBLISHED])
  status!: "DRAFT" | "PUBLISHED";
}

export class AvailabilityInput {
  @IsEnum(BookingAvailability)
  availability!: BookingAvailability;
}

export class DestinationQuery extends ListQuery {
  @IsOptional()
  @IsIn(["true", "false"])
  featured?: "true" | "false";
}

export class HotelQuery extends ListQuery {
  @IsOptional()
  @Matches(slugPattern)
  @MaxLength(160)
  destination?: string;
}

export class AdminDestinationQuery extends DestinationQuery {
  @IsOptional()
  @IsEnum(PublicationStatus)
  status?: PublicationStatus;
}

export class AdminHotelQuery extends HotelQuery {
  @IsOptional()
  @IsEnum(PublicationStatus)
  status?: PublicationStatus;

  @IsOptional()
  @IsEnum(BookingAvailability)
  availability?: BookingAvailability;
}

export class StayInput {
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  startsOn!: string;

  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  endsBefore!: string;
}

export class PriceInput extends StayInput {
  @Matches(/^(?:0|[1-9]\d{0,11})(?:\.\d{1,2})?$/)
  pricePerNight!: string;
}

export class MediaInput {
  @IsOptional()
  @Transform(trim)
  @IsString()
  @Length(1, 240)
  altAr?: string;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @Length(1, 240)
  altEn?: string;

  @IsOptional()
  @IsIn(["true", "false"])
  cover?: "true" | "false";
}
