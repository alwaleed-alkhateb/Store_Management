import { Global, Module } from '@nestjs/common';
import { MailService } from './mail.service';
import { NotifyService } from './notify.service';
import { NumberingService } from './numbering.service';
import { SettingsService } from './settings.service';
import { StockService } from './stock.service';
import { UploadService } from './upload.service';

/** Services used by several feature modules. Global: no need to import it anywhere. */
@Global()
@Module({
  providers: [StockService, NotifyService, NumberingService, MailService, SettingsService, UploadService],
  exports: [StockService, NotifyService, NumberingService, MailService, SettingsService, UploadService],
})
export class SharedModule {}
