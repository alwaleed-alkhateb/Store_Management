import { Controller, Get, Param, Query, Res } from '@nestjs/common';
import type { Response } from 'express';
import { Roles, STAFF } from '../common/decorators';
import { ReportsService } from './reports.service';

@Controller('reports')
@Roles(...STAFF)
export class ReportsController {
  constructor(private readonly service: ReportsService) {}

  // We write the response ourselves because ?format=xlsx streams a file.
  @Get(':name')
  async get(@Param('name') name: string, @Query() query: Record<string, any>, @Res() res: Response) {
    const report = await this.service.build(name, query);
    if (query.format === 'xlsx') return this.service.writeExcel(res, report);
    res.status(200).json({ status: 'success', data: report });
  }
}
