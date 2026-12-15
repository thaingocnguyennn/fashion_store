import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { PERMISSIONS, type SupportedLocale } from '@fashion-store/shared';
import { RequirePermissions } from '../auth/decorators/require-permissions.decorator';
import { CurrentLocale } from '../common/decorators/current-locale.decorator';
import {
  CreateProductDto,
  QueryProductsDto,
  UpdateProductDto,
  UpdateVariantStockDto,
} from './dto/product.dto';
import { ProductsService } from './products.service';

@Controller('products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Get()
  @RequirePermissions(PERMISSIONS.PRODUCT_READ)
  findAll(
    @Query() query: QueryProductsDto,
    @CurrentLocale() locale: SupportedLocale,
  ) {
    return this.productsService.findAll(query, locale);
  }

  @Get('variants/list')
  @RequirePermissions(PERMISSIONS.PRODUCT_READ)
  findAllVariants(
    @Query('search') search: string | undefined,
    @CurrentLocale() locale: SupportedLocale,
  ) {
    return this.productsService.findAllVariants(search, locale);
  }

  @Get(':id')
  @RequirePermissions(PERMISSIONS.PRODUCT_READ)
  findOne(@Param('id') id: string, @CurrentLocale() locale: SupportedLocale) {
    return this.productsService.findOne(id, locale);
  }

  @Post()
  @RequirePermissions(PERMISSIONS.PRODUCT_CREATE)
  create(
    @Body() dto: CreateProductDto,
    @CurrentLocale() locale: SupportedLocale,
  ) {
    return this.productsService.create(dto, locale);
  }

  @Patch(':id')
  @RequirePermissions(PERMISSIONS.PRODUCT_UPDATE)
  update(
    @Param('id') id: string,
    @Body() dto: UpdateProductDto,
    @CurrentLocale() locale: SupportedLocale,
  ) {
    return this.productsService.update(id, dto, locale);
  }

  @Delete(':id')
  @RequirePermissions(PERMISSIONS.PRODUCT_DELETE)
  remove(@Param('id') id: string) {
    return this.productsService.remove(id);
  }

  @Patch('variants/:variantId/stock')
  @RequirePermissions(PERMISSIONS.INVENTORY_UPDATE)
  updateVariantStock(
    @Param('variantId') variantId: string,
    @Body() dto: UpdateVariantStockDto,
  ) {
    return this.productsService.updateVariantStock(variantId, dto.stock);
  }
}
