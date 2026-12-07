import { Body, Controller, Get, Patch } from '@nestjs/common';
import { ADMIN, Roles } from '../common/decorators';
import { money, optEmail, optStr, z } from '../common/zod';
import { zod } from '../common/zod-validation.pipe';
import { SettingsService } from '../shared/settings.service';

const schema = z
  .object({
    storeName: z.string().trim().min(1, 'Required').max(100),
    logo: optStr(500),
    address: optStr(300),
    phone: optStr(30),
    email: optEmail,
    taxNumber: optStr(50),
    currency: z.string().trim().min(1).max(10),
    defaultTaxRate: money.max(100),
    taxIncludedInPrice: z.boolean(),
    receiptFooter: optStr(1000),
    loyaltyPointsRate: money.max(1000),
    maxDiscountWithoutApproval: money.max(100),
    lowStockAlert: z.boolean(),
  })
  .partial();

@Controller('settings')
export class SettingsController {
  constructor(private readonly settings: SettingsService) {}

  @Get()
  get() {
    return this.settings.get();
  }

  @Patch()
  @Roles(...ADMIN)
  update(@Body(zod(schema)) body: z.infer<typeof schema>) {
    return this.settings.update(body);
  }
}
