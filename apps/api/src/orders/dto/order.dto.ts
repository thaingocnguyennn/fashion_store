import { PHONE_REGEX } from '@fashion-store/shared';
import { OrderStatus } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsEmail,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  Min,
  ValidateNested,
} from 'class-validator';

export class OrderItemInputDto {
  @IsString()
  @IsNotEmpty({ message: 'validation.variantRequired' })
  variantId!: string;

  @Type(() => Number)
  @IsInt()
  @Min(1, { message: 'validation.quantityMin' })
  quantity!: number;
}

export class CreateOrderDto {
  @IsString()
  @IsNotEmpty({ message: 'validation.customerNameRequired' })
  customerName!: string;

  @IsString()
  @IsNotEmpty({ message: 'validation.phoneRequired' })
  @Matches(PHONE_REGEX, { message: 'validation.phoneInvalid' })
  customerPhone!: string;

  @IsOptional()
  @IsEmail({}, { message: 'validation.emailInvalid' })
  customerEmail?: string;

  @IsString()
  @IsNotEmpty({ message: 'validation.shippingAddressRequired' })
  shippingAddress!: string;

  @IsOptional()
  @IsString()
  note?: string;

  @IsArray()
  @ArrayMinSize(1, { message: 'validation.orderItemsRequired' })
  @ValidateNested({ each: true })
  @Type(() => OrderItemInputDto)
  items!: OrderItemInputDto[];
}

export class UpdateOrderStatusDto {
  @IsEnum(OrderStatus, { message: 'validation.orderStatusInvalid' })
  status!: OrderStatus;
}

export class ListOrdersQueryDto {
  @IsOptional()
  @IsEnum(OrderStatus)
  status?: OrderStatus;

  @IsOptional()
  @IsString()
  search?: string;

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
