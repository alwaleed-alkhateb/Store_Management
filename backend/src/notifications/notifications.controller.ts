import { Controller, Delete, Get, HttpCode, Param, ParseIntPipe, Patch, Query } from '@nestjs/common';
import type { User } from '../database/types';
import { CurrentUser } from '../common/decorators';
import { NotificationsService } from './notifications.service';

// Every logged-in user sees only their own notifications.
@Controller('notifications')
export class NotificationsController {
  constructor(private readonly service: NotificationsService) {}

  @Get()
  list(@CurrentUser() user: User, @Query() query: Record<string, any>) {
    return this.service.list(user.id, query);
  }

  // Static routes must come before ':id'
  @Get('unread-count')
  unreadCount(@CurrentUser() user: User) {
    return this.service.unreadCount(user.id);
  }

  @Patch('read-all')
  @HttpCode(200)
  readAll(@CurrentUser() user: User) {
    return this.service.readAll(user.id);
  }

  @Patch(':id/read')
  read(@CurrentUser() user: User, @Param('id', ParseIntPipe) id: number) {
    return this.service.markRead(user.id, id);
  }

  @Delete(':id')
  remove(@CurrentUser() user: User, @Param('id', ParseIntPipe) id: number) {
    return this.service.remove(user.id, id);
  }
}
