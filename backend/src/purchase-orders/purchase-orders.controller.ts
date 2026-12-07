import { Body, Controller, Get, HttpCode, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import type { User } from '../database/types';
import { CurrentUser, Roles, STAFF } from '../common/decorators';
import { zod } from '../common/zod-validation.pipe';
import {
  PaymentDto,
  PurchaseOrderDto,
  ReceiveDto,
  ReturnDto,
  paymentSchema,
  purchaseOrderSchema,
  receiveSchema,
  returnSchema,
} from './purchase-orders.schemas';
import { PurchaseOrdersService } from './purchase-orders.service';

@Controller('purchase-orders')
@Roles(...STAFF)
export class PurchaseOrdersController {
  constructor(private readonly service: PurchaseOrdersService) {}

  @Get()
  list(@Query() query: Record<string, any>) {
    return this.service.list(query);
  }

  @Get(':id')
  get(@Param('id', ParseIntPipe) id: number) {
    return this.service.mustFind(id);
  }

  @Post()
  create(@Body(zod(purchaseOrderSchema)) body: PurchaseOrderDto, @CurrentUser() user: User) {
    return this.service.create(body, user);
  }

  // The body is validated inside the service: the old API checked "exists" and "is draft" before the body.
  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() body: unknown) {
    return this.service.update(id, body);
  }

  @Post(':id/order')
  @HttpCode(200)
  order(@Param('id', ParseIntPipe) id: number) {
    return this.service.order(id);
  }

  @Post(':id/cancel')
  @HttpCode(200)
  cancel(@Param('id', ParseIntPipe) id: number) {
    return this.service.cancel(id);
  }

  @Post(':id/receive')
  @HttpCode(200)
  receive(@Param('id', ParseIntPipe) id: number, @Body(zod(receiveSchema)) body: ReceiveDto, @CurrentUser() user: User) {
    return this.service.receive(id, body, user);
  }

  @Post(':id/payments')
  @HttpCode(200)
  pay(@Param('id', ParseIntPipe) id: number, @Body(zod(paymentSchema)) body: PaymentDto) {
    return this.service.pay(id, body);
  }

  // Return received goods to the supplier (stock goes down, supplier balance goes down)
  @Post(':id/return')
  @HttpCode(200)
  returnGoods(@Param('id', ParseIntPipe) id: number, @Body(zod(returnSchema)) body: ReturnDto, @CurrentUser() user: User) {
    return this.service.returnGoods(id, body, user);
  }
}
