import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
  ValidateNested,
} from 'class-validator';
import { Locale, ProductStatus } from '@prisma/client';

export class ProductTranslationDto {
  @IsEnum(Locale)
  locale!: Locale;

  @IsString({ message: 'validation.productNameRequired' })
  @IsNotEmpty({ message: 'validation.productNameRequired' })
  name!: string;

  @IsString({ message: 'validation.productSlugRequired' })
  @IsNotEmpty({ message: 'validation.productSlugRequired' })
  slug!: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  material?: string;
}

export class ProductVariantInputDto {
  @IsString()
  colorId!: string;

  @IsString()
  sizeId!: string;

  @IsString({ message: 'validation.skuRequired' })
  @IsNotEmpty({ message: 'validation.skuRequired' })
  sku!: string;

  @IsInt()
  @Min(0, { message: 'validation.stockMin' })
  stock!: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  price?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  compareAtPrice?: number;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class ProductImageInputDto {
  @IsString()
  url!: string;

  @IsOptional()
  @IsString()
  colorId?: string;

  @IsOptional()
  @IsBoolean()
  isPrimary?: boolean;

  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;
}

export class CreateProductDto {
  @IsString({ message: 'validation.productCodeRequired' })
  @IsNotEmpty({ message: 'validation.productCodeRequired' })
  code!: string;

  @IsNumber()
  @Min(0, { message: 'validation.basePriceMin' })
  basePrice!: number;

  @IsOptional()
  @IsEnum(ProductStatus)
  status?: ProductStatus;

  @IsString({ message: 'validation.categoryRequired' })
  @IsNotEmpty({ message: 'validation.categoryRequired' })
  categoryId!: string;

  @IsOptional()
  @IsString()
  materialId?: string;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => ProductTranslationDto)
  translations!: ProductTranslationDto[];

  @IsArray()
  @ArrayMinSize(1, { message: 'validation.variantsRequired' })
  @ValidateNested({ each: true })
  @Type(() => ProductVariantInputDto)
  variants!: ProductVariantInputDto[];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ProductImageInputDto)
  images?: ProductImageInputDto[];
}

export class UpdateProductDto {
  @IsOptional()
  @IsNumber()
  @Min(0)
  basePrice?: number;

  @IsOptional()
  @IsEnum(ProductStatus)
  status?: ProductStatus;

  @IsOptional()
  @IsString()
  categoryId?: string;

  @IsOptional()
  @IsString()
  materialId?: string | null;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ProductTranslationDto)
  translations?: ProductTranslationDto[];

  @IsOptional()
  @IsArray()
  @ArrayMinSize(1, { message: 'validation.variantsRequired' })
  @ValidateNested({ each: true })
  @Type(() => ProductVariantInputDto)
  variants?: ProductVariantInputDto[];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ProductImageInputDto)
  images?: ProductImageInputDto[];
}

export class UpdateVariantStockDto {
  @IsInt()
  @Min(0)
  stock!: number;
}

export class QueryProductsDto {
  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsString()
  categoryId?: string;

  @IsOptional()
  @IsString()
  materialId?: string | null;

  @IsOptional()
  @IsEnum(ProductStatus)
  status?: ProductStatus;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit?: number = 20;
}
