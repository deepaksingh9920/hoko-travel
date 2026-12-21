import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { json, urlencoded } from 'express';
import { AppModule } from './app.module';
import { configureApp } from './app.setup';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  app.use(json({ limit: '2mb' }));
  app.use(urlencoded({ extended: true, limit: '2mb' }));
  const config = configureApp(app);

  await app.listen(config.port);
  Logger.log(
    `Hoko Travel API listening on http://localhost:${config.port}/api/v1`,
    'Bootstrap',
  );
}

void bootstrap();
