import { Locale } from "@prisma/client";
import { Transform } from "class-transformer";
import { IsEmail, IsEnum, IsString, Length, Matches, MaxLength, ValidateIf } from "class-validator";

const trim = ({ value }: { value: unknown }) => typeof value === "string" ? value.trim() : value;

export class LoginDto {
  @Transform(trim)
  @IsEmail()
  @MaxLength(254)
  email!: string;

  @IsString()
  @Length(1, 128)
  password!: string;
}

export class CreateAccountDto extends LoginDto {
  @Transform(trim)
  @IsString()
  @Length(1, 120)
  displayName!: string;
}

export class CustomerProfileDto {
  @ValidateIf((_, value) => value !== undefined)
  @Transform(trim)
  @IsString()
  @Length(1, 120)
  displayName?: string;

  @ValidateIf((_, value) => value !== undefined && value !== null)
  @Matches(/^\+?[\d ()-]{7,30}$/)
  phone?: string | null;

  @ValidateIf((_, value) => value !== undefined)
  @IsEnum(Locale)
  locale?: Locale;
}
