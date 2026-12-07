import { Controller, Get } from '@nestjs/common';
import type { User } from '../database/types';
import { CurrentUser } from '../common/decorators';
import { DashboardService } from './dashboard.service';

@Controller('dashboard')
export class DashboardController {
  constructor(private readonly service: DashboardService) {}

  // Any logged-in user; the result depends on the role
  @Get()
  get(@CurrentUser() user: User) {
    return this.service.get(user);
  }
}
