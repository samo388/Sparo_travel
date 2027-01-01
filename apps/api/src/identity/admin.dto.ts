import { Transform } from "class-transformer";
import { IsString, Length, Matches, MaxLength, ValidateIf } from "class-validator";

const trim = ({ value }: { value: unknown }) => typeof value === "string" ? value.trim() : value;

class RoleDescriptionDto {
  @ValidateIf((_, value) => value !== undefined && value !== null)
  @Transform(trim)
  @IsString()
  @MaxLength(500)
  description?: string | null;
}

export class UpdateRoleDto extends RoleDescriptionDto {
  @ValidateIf((_, value) => value !== undefined)
  @Transform(trim)
  @IsString()
  @Length(1, 120)
  name?: string;
}

export class CreateRoleDto extends RoleDescriptionDto {
  @Matches(/^[A-Z][A-Z0-9_]{1,79}$/)
  code!: string;

  @Transform(trim)
  @IsString()
  @Length(1, 120)
  name!: string;
}

export class PermissionParam {
  @Matches(/^[a-z][a-z0-9]*\.[a-z][a-z0-9]*$/)
  @MaxLength(120)
  code!: string;

  @Matches(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i)
  roleId!: string;
}
