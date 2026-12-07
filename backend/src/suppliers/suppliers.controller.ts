import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import { Roles, STAFF } from '../common/decorators';
import { zod } from '../common/zod-validation.pipe';
import { supplierSchema, supplierUpdateSchema } from './suppliers.schemas';
import { SuppliersService } from './suppliers.service';

// Suppliers are only visible to Admin and Manager.
@Controller('suppliers')
@Roles(...STAFF)
export class SuppliersController {
  constructor(private readonly service: SuppliersService) {}

  @Get() list(@Query() q: Record<string, any>) { return this.service.list(q); }
  @Get(':id/purchases') purchases(@Param('id', ParseIntPipe) id: number, @Query() q: Record<string, any>) { return this.service.purchases(id, q); }
  @Get(':id') get(@Param('id', ParseIntPipe) id: number) { return this.service.get(id); }
  @Post() create(@Body(zod(supplierSchema)) body: any) { return this.service.create(body); }
  @Patch(':id') update(@Param('id', ParseIntPipe) id: number, @Body(zod(supplierUpdateSchema)) body: any) { return this.service.update(id, body); }
  @Delete(':id') remove(@Param('id', ParseIntPipe) id: number) { return this.service.remove(id); }
}
