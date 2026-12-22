import 'reflect-metadata';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import cookieParser from 'cookie-parser';
import express from 'express';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { AppModule } from './app.module';
import { AllExceptionsFilter } from './common/responses/all-exceptions.filter';
import { ApiResponseInterceptor } from './common/responses/api-response.interceptor';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const config = app.get(ConfigService);

  const prefix = config.get<string>('app.apiPrefix') ?? 'api';
  const origin = config.get<string>('app.corsOrigin') ?? '*';

  app.setGlobalPrefix(prefix, { exclude: ['health'] });
  app.use(cookieParser());

  // 本地上传静态托管：nginx 的 /uploads 反向代理也指向这里（生产可切 OSS）
  const uploadDir = resolve(config.get<string>('oss.localDir') || './uploads');
  mkdirSync(uploadDir, { recursive: true });
  app.use('/uploads', express.static(uploadDir, { maxAge: '7d', immutable: true }));

  app.enableCors({
    origin: origin === '*' ? true : origin.split(',').map((s) => s.trim()),
    credentials: true,
  });

  // 全局管道：白名单剔除脏字段 + 隐式类型转换（query 里的 "1" 自动转数字）
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: false,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );
  app.useGlobalInterceptors(new ApiResponseInterceptor());
  app.useGlobalFilters(new AllExceptionsFilter());

  // Swagger 仅非生产暴露，避免接口结构外泄
  if (config.get<string>('app.env') !== 'production') {
    const swaggerConfig = new DocumentBuilder()
      .setTitle('家政服务平台 API')
      .setDescription('培训准入 / C端撮合 / B端商单 / 资金结算')
      .setVersion('0.1.0')
      .addBearerAuth()
      .build();
    const document = SwaggerModule.createDocument(app, swaggerConfig);
    SwaggerModule.setup(`${prefix}/docs`, app, document);
  }

  const port = config.get<number>('app.port') ?? 3000;
  await app.listen(port);
  console.log(`\n[家政服务平台] 启动成功`);
  console.log(`  本地地址: http://localhost:${port}`);
  console.log(`  接口文档: http://localhost:${port}/${prefix}/docs`);
  console.log(`  健康检查: http://localhost:${port}/health\n`);
}

void bootstrap();
