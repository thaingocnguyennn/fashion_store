import { Controller, Get, Param, Query } from '@nestjs/common';
import type { SupportedLocale } from '@fashion-store/shared';
import { Public } from '../auth/decorators/public.decorator';
import { CurrentLocale } from '../common/decorators/current-locale.decorator';
import { StoreService, type StoreSortOption } from './store.service';

@Public()
@Controller('store')
export class StoreController {
  constructor(private readonly storeService: StoreService) {}

  @Get('categories')
  getCategories(@CurrentLocale() locale: SupportedLocale) {
    return this.storeService.getCategories(locale);
  }

  @Get('filters')
  getFilters(@CurrentLocale() locale: SupportedLocale) {
    return this.storeService.getFilters(locale);
  }

  @Get('products')
  getProducts(
    @Query('categoryId') categoryId: string | undefined,
    @Query('materialId') materialId: string | undefined,
    @Query('colorId') colorId: string | undefined,
    @Query('sizeId') sizeId: string | undefined,
    @Query('minPrice') minPrice: string | undefined,
    @Query('maxPrice') maxPrice: string | undefined,
    @Query('sort') sort: StoreSortOption | undefined,
    @Query('search') search: string | undefined,
    @Query('page') page: string | undefined,
    @Query('limit') limit: string | undefined,
    @CurrentLocale() locale: SupportedLocale,
  ) {
    return this.storeService.getProducts(
      {
        categoryId,
        materialId,
        colorId,
        sizeId,
        minPrice: minPrice ? Number(minPrice) : undefined,
        maxPrice: maxPrice ? Number(maxPrice) : undefined,
        sort,
        search,
        page: page ? Number(page) : undefined,
        limit: limit ? Number(limit) : undefined,
      },
      locale,
    );
  }

  @Get('products/:id')
  getProductById(
    @Param('id') id: string,
    @CurrentLocale() locale: SupportedLocale,
  ) {
    return this.storeService.getProductById(id, locale);
  }
}
