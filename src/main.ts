import { raw } from 'express';
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import cookieParser from 'cookie-parser';
import { AppModule } from './app.module';
import { environment } from './config/environment';
import { ApiErrorFilter } from './common/filters/api-error.filter';

async function bootstrap() {
  const config = environment();
  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix('api/v1');

  const origins = [
    config.webOrigin,
    'https://truff-user.pages.dev',
    'https://truff-owner.pages.dev',
    'http://localhost:3000',
    'http://127.0.0.1:3000',
    'http://localhost:3001',
    'http://127.0.0.1:3001',
    'http://localhost:3002',
    'http://127.0.0.1:3002',
  ];
  if (config.webOrigin.includes('localhost')) {
    origins.push(config.webOrigin.replace('localhost', '127.0.0.1'));
  }
  if (config.webOrigin.includes('127.0.0.1')) {
    origins.push(config.webOrigin.replace('127.0.0.1', 'localhost'));
  }

  app.enableCors({ origin: Array.from(new Set(origins)), credentials: true });
  app.use(
    '/api/v1/owner/uploads',
    raw({ type: ['image/jpeg', 'image/png', 'image/webp'], limit: 10485760 }),
  );
  app.use(cookieParser());
  app.use((req: any, res: any, next: () => void) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    next();
  });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  app.useGlobalFilters(new ApiErrorFilter());
  app.enableShutdownHooks();

  const host = config.emulator ? '127.0.0.1' : '0.0.0.0';
  await app.listen(config.port, host);
  console.log(
    `API listening on http://${host}:${config.port}/api/v1 (mode=${config.mode}, project=${config.projectId})`,
  );
}

bootstrap().catch((err) => {
  console.error('API startup failed:', err?.stack || err);
  process.exitCode = 1;
});
