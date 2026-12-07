import { Module } from '@nestjs/common';
import { AnalyticsService } from './analytics.service';

/** Shared by ReportsModule and DashboardModule. */
@Module({
  providers: [AnalyticsService],
  exports: [AnalyticsService],
})
export class AnalyticsModule {}
