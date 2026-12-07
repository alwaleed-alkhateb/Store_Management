import { Controller, Get, Param, ParseIntPipe, Query } from '@nestjs/common';
import { ADMIN, Roles } from '../common/decorators';
import { AuditLogsService } from './audit-logs.service';

@Controller('audit-logs')
@Roles(...ADMIN)
export class AuditLogsController {
  constructor(private readonly service: AuditLogsService) {}

  @Get()
  list(@Query() query: Record<string, any>) {
    return this.service.list(query);
  }

  @Get(':id')
  get(@Param('id', ParseIntPipe) id: number) {
    return this.service.get(id);
  }
}
