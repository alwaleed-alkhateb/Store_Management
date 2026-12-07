import { Body, Controller, Get, HttpCode, Param, ParseIntPipe, Post, Query } from '@nestjs/common';
import type { User } from '../database/types';
import { ALL, CurrentUser, Roles, STAFF } from '../common/decorators';
import { zod } from '../common/zod-validation.pipe';
import { createSaleSchema, voidSaleSchema, CreateSaleDto } from './sales.schemas';
import { SalesService } from './sales.service';

@Controller('sales')
@Roles(...ALL)
export class SalesController {
  constructor(private readonly sales: SalesService) {}

  @Post()
  create(@Body(zod(createSaleSchema)) body: CreateSaleDto, @CurrentUser() user: User) {
    return this.sales.create(body, user);
  }

  @Get()
  list(@Query() query: Record<string, any>, @CurrentUser() user: User) {
    return this.sales.list(query, user);
  }

  @Get(':id')
  get(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: User) {
    return this.sales.get(id, user);
  }

  @Post(':id/void')
  @Roles(...STAFF)
  @HttpCode(200)
  void(@Param('id', ParseIntPipe) id: number, @Body(zod(voidSaleSchema)) body: { reason: string }, @CurrentUser() user: User) {
    return this.sales.void(id, body.reason, user);
  }
}
