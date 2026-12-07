import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import { ALL, Roles, STAFF } from '../common/decorators';
import { zod } from '../common/zod-validation.pipe';
import { customerSchema, customerUpdateSchema } from './customers.schemas';
import { CustomersService } from './customers.service';

// Everyone logged in can read and write customers; only Admin and Manager can delete.
@Controller('customers')
@Roles(...ALL)
export class CustomersController {
  constructor(private readonly customers: CustomersService) {}

  @Get() list(@Query() q: Record<string, any>) { return this.customers.list(q); }
  @Get(':id') get(@Param('id', ParseIntPipe) id: number) { return this.customers.get(id); }
  @Get(':id/sales') sales(@Param('id', ParseIntPipe) id: number, @Query() q: Record<string, any>) { return this.customers.salesOf(id, q); }
  @Post() create(@Body(zod(customerSchema)) body: any) { return this.customers.create(body); }
  @Patch(':id') update(@Param('id', ParseIntPipe) id: number, @Body(zod(customerUpdateSchema)) body: any) { return this.customers.update(id, body); }
  @Delete(':id') @Roles(...STAFF) remove(@Param('id', ParseIntPipe) id: number) { return this.customers.remove(id); }
}
