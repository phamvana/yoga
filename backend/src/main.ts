import { Logger, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import * as express from 'express';
import * as fs from 'fs';
import helmet from 'helmet';
import * as path from 'path';
import { AppModule } from './app.module';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { ResponseTransformInterceptor } from './common/interceptors/response-transform.interceptor';

async function bootstrap(): Promise<void> {
  const logger = new Logger('Bootstrap');
  const app = await NestFactory.create(AppModule);
  const config = app.get(ConfigService);

  app.use(express.json({ limit: '8mb' }));
  app.use(express.urlencoded({ extended: true, limit: '8mb' }));

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'", "'unsafe-inline'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          imgSrc: ["'self'", 'data:', 'blob:', 'https:', 'http:'],
          connectSrc: ["'self'"],
          upgradeInsecureRequests: null,
        },
      },
      // Avoid forcing HTTPS upgrade when testing over local HTTP / Tailscale
      crossOriginOpenerPolicy: false,
      originAgentCluster: false,
    }),
  );

  // Serve uploaded images at /uploads
  const uploadsDir = path.resolve(__dirname, '..', '..', 'uploads');
  fs.mkdirSync(uploadsDir, { recursive: true });
  app.use('/uploads', express.static(uploadsDir));

  // Serve bundled pose illustrations for Web-Admin preview at /bundled-poses
  const bundledPosesDir = path.resolve(__dirname, '..', '..', 'mobile', 'assets', 'poses');
  if (fs.existsSync(bundledPosesDir)) {
    app.use('/bundled-poses', express.static(bundledPosesDir));
  }

  // Serve Web-Admin & Teacher/Studio Portal at /admin
  const webAdminDir = path.resolve(__dirname, '..', '..', 'web-admin');
  if (fs.existsSync(webAdminDir)) {
    app.use('/admin', express.static(webAdminDir));
  }

  const corsOriginsRaw = config.get<string>('CORS_ORIGINS', '');
  const corsOrigins = corsOriginsRaw
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.enableCors({
    origin: corsOrigins.length > 0 ? corsOrigins : false,
    credentials: true,
  });

  app.setGlobalPrefix('api/v1');

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  app.useGlobalFilters(new HttpExceptionFilter());
  app.useGlobalInterceptors(new ResponseTransformInterceptor());

  const swaggerConfig = new DocumentBuilder()
    .setTitle('Yoga Community API')
    .setDescription(
      'REST API cho ứng dụng Yoga Community (MVP Android) và giao diện quản trị nội dung qua Swagger (RBAC).',
    )
    .setVersion('1.1.0')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('api/docs', app, document);

  const port = Number(config.get<string>('PORT', '3000'));
  await app.listen(port, '0.0.0.0');
  logger.log(`Yoga Community API listening on http://0.0.0.0:${port}/api/v1`);
  logger.log(`Web Admin & Portal available at http://localhost:${port}/admin`);
  logger.log(`Swagger UI available at http://localhost:${port}/api/docs`);
}

void bootstrap();
