import { Body, Controller, Get, HttpCode, Param, ParseIntPipe, Post, Query } from '@nestjs/common';
import type { User } from '../database/types';
import { ALL, CurrentUser, Roles, STAFF } from '../common/decorators';
import { zod } from '../common/zod-validation.pipe';
import { createReturnSchema, CreateReturnDto } from './sales-returns.schemas';
import { SalesReturnsService } from './sales-returns.service';

@Controller('sales-returns')
@Roles(...ALL)
export class SalesReturnsController {
  constructor(private readonly returns: SalesReturnsService) {}

  @Post()
  create(@Body(zod(createReturnSchema)) body: CreateReturnDto, @CurrentUser() user: User) {
    return this.returns.create(body, user);
  }

  @Get()
  list(@Query() query: Record<string, any>, @CurrentUser() user: User) {
    return this.returns.list(query, user);
  }

  @Get(':id')
  get(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: User) {
    return this.returns.get(id, user);
  }

  @Post(':id/approve')
  @Roles(...STAFF)
  @HttpCode(200)
  approve(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: User) {
    return this.returns.approve(id, user);
  }

  @Post(':id/reject')
  @Roles(...STAFF)
  @HttpCode(200)
  reject(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: User) {
    return this.returns.reject(id, user);
  }
}
