import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import type { User } from '../database/types';
import { CurrentUser, Roles, STAFF } from '../common/decorators';
import { zod } from '../common/zod-validation.pipe';
import { expenseSchema, expenseUpdateSchema } from './expenses.schemas';
import { ExpensesService } from './expenses.service';

@Controller('expenses')
@Roles(...STAFF)
export class ExpensesController {
  constructor(private readonly expenses: ExpensesService) {}

  @Get() list(@Query() q: Record<string, any>) { return this.expenses.list(q); }
  @Get(':id') get(@Param('id', ParseIntPipe) id: number) { return this.expenses.get(id); }
  @Post() create(@Body(zod(expenseSchema)) body: any, @CurrentUser() user: User) { return this.expenses.create(body, user); }
  @Patch(':id') update(@Param('id', ParseIntPipe) id: number, @Body(zod(expenseUpdateSchema)) body: any) { return this.expenses.update(id, body); }
  @Delete(':id') remove(@Param('id', ParseIntPipe) id: number) { return this.expenses.remove(id); }
}
