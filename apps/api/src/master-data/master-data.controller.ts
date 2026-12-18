import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { PERMISSIONS, type SupportedLocale } from '@fashion-store/shared';
import { RequirePermissions } from '../auth/decorators/require-permissions.decorator';
import { CurrentLocale } from '../common/decorators/current-locale.decorator';
import {
  CreateCategoryDto,
  CreateColorDto,
  CreateMaterialDto,
  CreateSizeDto,
  UpdateCategoryDto,
  UpdateColorDto,
  UpdateMaterialDto,
  UpdateSizeDto,
} from './dto/master-data.dto';
import { MasterDataService } from './master-data.service';

@Controller('master-data')
export class MasterDataController {
  constructor(private readonly masterDataService: MasterDataService) {}

  // ==================== CATEGORIES ====================

  @Get('categories')
  @RequirePermissions(PERMISSIONS.PRODUCT_READ)
  findAllCategories(@CurrentLocale() locale: SupportedLocale) {
    return this.masterDataService.findAllCategories(locale);
  }

  @Post('categories')
  @RequirePermissions(PERMISSIONS.MASTER_DATA_MANAGE)
  createCategory(@Body() dto: CreateCategoryDto) {
    return this.masterDataService.createCategory(dto);
  }

  @Patch('categories/:id')
  @RequirePermissions(PERMISSIONS.MASTER_DATA_MANAGE)
  updateCategory(@Param('id') id: string, @Body() dto: UpdateCategoryDto) {
    return this.masterDataService.updateCategory(id, dto);
  }

  @Delete('categories/:id')
  @RequirePermissions(PERMISSIONS.MASTER_DATA_MANAGE)
  deleteCategory(@Param('id') id: string) {
    return this.masterDataService.deleteCategory(id);
  }

  // ==================== COLORS ====================

  @Get('colors')
  @RequirePermissions(PERMISSIONS.PRODUCT_READ)
  findAllColors(@CurrentLocale() locale: SupportedLocale) {
    return this.masterDataService.findAllColors(locale);
  }

  @Post('colors')
  @RequirePermissions(PERMISSIONS.MASTER_DATA_MANAGE)
  createColor(@Body() dto: CreateColorDto) {
    return this.masterDataService.createColor(dto);
  }

  @Patch('colors/:id')
  @RequirePermissions(PERMISSIONS.MASTER_DATA_MANAGE)
  updateColor(@Param('id') id: string, @Body() dto: UpdateColorDto) {
    return this.masterDataService.updateColor(id, dto);
  }

  @Delete('colors/:id')
  @RequirePermissions(PERMISSIONS.MASTER_DATA_MANAGE)
  deleteColor(@Param('id') id: string) {
    return this.masterDataService.deleteColor(id);
  }

  // ==================== SIZES ====================

  @Get('sizes')
  @RequirePermissions(PERMISSIONS.PRODUCT_READ)
  findAllSizes() {
    return this.masterDataService.findAllSizes();
  }

  @Post('sizes')
  @RequirePermissions(PERMISSIONS.MASTER_DATA_MANAGE)
  createSize(@Body() dto: CreateSizeDto) {
    return this.masterDataService.createSize(dto);
  }

  @Patch('sizes/:id')
  @RequirePermissions(PERMISSIONS.MASTER_DATA_MANAGE)
  updateSize(@Param('id') id: string, @Body() dto: UpdateSizeDto) {
    return this.masterDataService.updateSize(id, dto);
  }

  @Delete('sizes/:id')
  @RequirePermissions(PERMISSIONS.MASTER_DATA_MANAGE)
  deleteSize(@Param('id') id: string) {
    return this.masterDataService.deleteSize(id);
  }

  // ==================== MATERIALS ====================

  @Get('materials')
  @RequirePermissions(PERMISSIONS.PRODUCT_READ)
  findAllMaterials(@CurrentLocale() locale: SupportedLocale) {
    return this.masterDataService.findAllMaterials(locale);
  }

  @Post('materials')
  @RequirePermissions(PERMISSIONS.MASTER_DATA_MANAGE)
  createMaterial(@Body() dto: CreateMaterialDto) {
    return this.masterDataService.createMaterial(dto);
  }

  @Patch('materials/:id')
  @RequirePermissions(PERMISSIONS.MASTER_DATA_MANAGE)
  updateMaterial(@Param('id') id: string, @Body() dto: UpdateMaterialDto) {
    return this.masterDataService.updateMaterial(id, dto);
  }

  @Delete('materials/:id')
  @RequirePermissions(PERMISSIONS.MASTER_DATA_MANAGE)
  deleteMaterial(@Param('id') id: string) {
    return this.masterDataService.deleteMaterial(id);
  }
}
