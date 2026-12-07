import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';
import { configureApp } from './app.factory';
import { env } from './config/env';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { bodyParser: false });
  configureApp(app, { swagger: !env.isProd });
  app.enableShutdownHooks();
  await app.listen(env.port);
  const log = new Logger('Bootstrap');
  log.log(`Store Management API listening on http://localhost:${env.port}/api/v1 (${env.nodeEnv})`);
  if (!env.isProd) log.log(`API documentation: http://localhost:${env.port}/api/docs`);
}

bootstrap();
