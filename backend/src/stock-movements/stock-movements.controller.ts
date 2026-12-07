import { Body, Controller, Get, Param, ParseIntPipe, Post, Query } from '@nestjs/common';
import type { User } from '../database/types';
import { CurrentUser, Roles, STAFF } from '../common/decorators';
import { zod } from '../common/zod-validation.pipe';
import { MovementDto, movementSchema } from './stock-movements.schemas';
import { StockMovementsService } from './stock-movements.service';

@Controller('stock-movements')
@Roles(...STAFF)
export class StockMovementsController {
  constructor(private readonly service: StockMovementsService) {}

  @Get()
  list(@Query() query: Record<string, any>) {
    return this.service.list(query);
  }

  @Get(':id')
  get(@Param('id', ParseIntPipe) id: number) {
    return this.service.get(id);
  }

  // Manual adjustment: correction (+/-), damaged or expired goods (always taken out of stock)
  @Post()
  create(@Body(zod(movementSchema)) body: MovementDto, @CurrentUser() user: User) {
    return this.service.create(body, user);
  }
}
