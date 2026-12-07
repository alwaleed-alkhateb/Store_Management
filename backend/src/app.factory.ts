import { INestApplication } from '@nestjs/common';
import { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import compression from 'compression';
import helmet from 'helmet';
import { env } from './config/env';
import { UPLOAD_DIR } from './shared/upload.service';

/** Shared by main.ts and the end-to-end tests so both run the same HTTP setup. */
export function configureApp(app: NestExpressApplication, opts: { swagger?: boolean } = {}) {
  app.set('trust proxy', 1);
  app.setGlobalPrefix('api/v1');
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.enableCors({ origin: env.clientUrl.split(','), credentials: true });
  app.use(compression());
  app.useBodyParser('json', { limit: '1mb' });
  app.useStaticAssets(UPLOAD_DIR, { prefix: '/uploads', maxAge: '7d' });

  if (opts.swagger) {
    const config = new DocumentBuilder()
      .setTitle('Store Management API')
      .setDescription('REST API of the Store Management System. Log in with POST /auth/login and use the token as Bearer token.')
      .setVersion('2.0')
      .addBearerAuth()
      .build();
    SwaggerModule.setup('api/docs', app as INestApplication, SwaggerModule.createDocument(app, config));
  }
  return app;
}
