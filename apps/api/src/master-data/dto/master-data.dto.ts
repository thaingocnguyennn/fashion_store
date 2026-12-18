import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Min,
  ValidateNested,
} from 'class-validator';
import { Locale } from '@prisma/client';

export class CategoryTranslationDto {
  @IsEnum(Locale)
  locale!: Locale;

  @IsString()
  name!: string;

  @IsString()
  slug!: string;
}

export class CreateCategoryDto {
  @IsOptional()
  @IsString()
  parentId?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CategoryTranslationDto)
  translations!: CategoryTranslationDto[];
}

export class UpdateCategoryDto {
  @IsOptional()
  @IsString()
  parentId?: string | null;

  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CategoryTranslationDto)
  translations?: CategoryTranslationDto[];
}

export class ColorTranslationDto {
  @IsEnum(Locale)
  locale!: Locale;

  @IsString()
  name!: string;
}

export class CreateColorDto {
  @IsString()
  code!: string;

  @IsString()
  @Matches(/^#[0-9A-Fa-f]{6}$/, { message: 'hexCode must be a valid #RRGGBB hex color' })
  hexCode!: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ColorTranslationDto)
  translations!: ColorTranslationDto[];
}

export class UpdateColorDto {
  @IsOptional()
  @IsString()
  @Matches(/^#[0-9A-Fa-f]{6}$/, { message: 'hexCode must be a valid #RRGGBB hex color' })
  hexCode?: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ColorTranslationDto)
  translations?: ColorTranslationDto[];
}

export class CreateSizeDto {
  @IsString()
  code!: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;
}

export class UpdateSizeDto {
  @IsOptional()
  @IsString()
  code?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;
}

export class MaterialTranslationDto {
  @IsEnum(Locale)
  locale!: Locale;

  @IsString()
  name!: string;
}

export class CreateMaterialDto {
  @IsString()
  code!: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => MaterialTranslationDto)
  translations!: MaterialTranslationDto[];
}

export class UpdateMaterialDto {
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => MaterialTranslationDto)
  translations?: MaterialTranslationDto[];
}
