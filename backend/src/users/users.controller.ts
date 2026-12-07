import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import type { User } from '../database/types';
import { passwordRule } from '../auth/auth.schemas';
import { ADMIN, CurrentUser, Roles, STAFF } from '../common/decorators';
import { email, optPhone, optStr, z } from '../common/zod';
import { zod } from '../common/zod-validation.pipe';
import { UsersService } from './users.service';

const createSchema = z.object({
  name: z.string().trim().min(3, 'Min 3 characters').max(30, 'Max 30 characters'),
  email,
  password: passwordRule,
  role: z.enum(['Admin', 'Manager', 'Cashier']).default('Cashier'),
  phone: optPhone,
  avatar: optStr(500),
  active: z.boolean().optional(),
});
const updateSchema = createSchema.omit({ password: true }).partial();

@Controller('users')
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get()
  @Roles(...STAFF)
  list(@Query() query: Record<string, any>) {
    return this.users.list(query);
  }

  @Get(':id')
  @Roles(...STAFF)
  get(@Param('id', ParseIntPipe) id: number) {
    return this.users.get(id);
  }

  @Post()
  @Roles(...ADMIN)
  create(@Body(zod(createSchema)) body: z.infer<typeof createSchema>) {
    return this.users.create(body);
  }

  @Patch(':id')
  @Roles(...ADMIN)
  update(@Param('id', ParseIntPipe) id: number, @CurrentUser() me: User, @Body(zod(updateSchema)) body: z.infer<typeof updateSchema>) {
    return this.users.update(id, me.id, body);
  }

  @Delete(':id')
  @Roles(...ADMIN)
  remove(@Param('id', ParseIntPipe) id: number, @CurrentUser() me: User) {
    return this.users.remove(id, me.id);
  }

  @Patch(':id/password')
  @Roles(...ADMIN)
  setPassword(@Param('id', ParseIntPipe) id: number, @Body(zod(z.object({ newPassword: passwordRule }))) body: { newPassword: string }) {
    return this.users.setPassword(id, body.newPassword);
  }

  @Patch(':id/active')
  @Roles(...ADMIN)
  setActive(@Param('id', ParseIntPipe) id: number, @CurrentUser() me: User, @Body(zod(z.object({ active: z.boolean() }))) body: { active: boolean }) {
    return this.users.setActive(id, me.id, body.active);
  }
}
