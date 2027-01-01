import { Transform, Type } from "class-transformer";
import { IsInt, IsOptional, IsString, Max, MaxLength, Min } from "class-validator";

export class ListQuery {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(1_000_000)
  page = 1;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  pageSize = 20;

  @Transform(({ value }: { value: unknown }) => typeof value === "string" ? value.trim() : value)
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;
}

export function pagination({ page, pageSize }: ListQuery) {
  return { skip: (page - 1) * pageSize, take: pageSize };
}

export function textFilter(search: ListQuery["search"]) {
  // Escape SQL LIKE wildcards so searches stay literal.
  return search ? { contains: search.replace(/[\\%_]/g, "\\$&"), mode: "insensitive" as const } : undefined;
}
