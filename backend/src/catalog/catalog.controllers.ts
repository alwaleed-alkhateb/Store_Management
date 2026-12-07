import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import { Roles, STAFF } from '../common/decorators';
import { zod } from '../common/zod-validation.pipe';
import {
  brandSchema,
  brandUpdateSchema,
  categorySchema,
  categoryUpdateSchema,
  subCategorySchema,
  subCategoryUpdateSchema,
} from './catalog.schemas';
import { BrandsService, CategoriesService, SubCategoriesService } from './catalog.services';

// Everyone logged in can read the catalog; only Admin and Manager can change it.

@Controller('categories')
export class CategoriesController {
  constructor(private readonly service: CategoriesService) {}

  @Get() list(@Query() q: Record<string, any>) { return this.service.list(q); }
  @Get(':id') get(@Param('id', ParseIntPipe) id: number) { return this.service.get(id); }
  @Post() @Roles(...STAFF) create(@Body(zod(categorySchema)) body: any) { return this.service.create(body); }
  @Patch(':id') @Roles(...STAFF) update(@Param('id', ParseIntPipe) id: number, @Body(zod(categoryUpdateSchema)) body: any) { return this.service.update(id, body); }
  @Delete(':id') @Roles(...STAFF) remove(@Param('id', ParseIntPipe) id: number) { return this.service.remove(id); }
}

@Controller('sub-categories')
export class SubCategoriesController {
  constructor(private readonly service: SubCategoriesService) {}

  @Get() list(@Query() q: Record<string, any>) { return this.service.list(q); }
  @Get(':id') get(@Param('id', ParseIntPipe) id: number) { return this.service.get(id); }
  @Post() @Roles(...STAFF) create(@Body(zod(subCategorySchema)) body: any) { return this.service.create(body); }
  @Patch(':id') @Roles(...STAFF) update(@Param('id', ParseIntPipe) id: number, @Body(zod(subCategoryUpdateSchema)) body: any) { return this.service.update(id, body); }
  @Delete(':id') @Roles(...STAFF) remove(@Param('id', ParseIntPipe) id: number) { return this.service.remove(id); }
}

@Controller('brands')
export class BrandsController {
  constructor(private readonly service: BrandsService) {}

  @Get() list(@Query() q: Record<string, any>) { return this.service.list(q); }
  @Get(':id') get(@Param('id', ParseIntPipe) id: number) { return this.service.get(id); }
  @Post() @Roles(...STAFF) create(@Body(zod(brandSchema)) body: any) { return this.service.create(body); }
  @Patch(':id') @Roles(...STAFF) update(@Param('id', ParseIntPipe) id: number, @Body(zod(brandUpdateSchema)) body: any) { return this.service.update(id, body); }
  @Delete(':id') @Roles(...STAFF) remove(@Param('id', ParseIntPipe) id: number) { return this.service.remove(id); }
}
