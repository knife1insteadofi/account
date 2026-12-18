import { existsSync } from 'node:fs';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { NestFactory } from '@nestjs/core';
import { TransactionModule } from './module/transaction/transaction.module.js';

async function bootstrap() {
  if (existsSync('docker/.env')) process.loadEnvFile('docker/.env');
  const app = await NestFactory.create(TransactionModule);
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
  );
  const config = new DocumentBuilder()
    .setTitle('Transaction API')

    .setVersion('1.0')
    .build();
  SwaggerModule.setup('api', app, SwaggerModule.createDocument(app, config), {
    customJsStr: "document.documentElement.classList.add('dark-mode');",
    customCss: '.swagger-ui .topbar .dark-mode-toggle { display: none; }',
  });
  await app.listen(
    Number(process.env.TRANSACTION_PORT ?? 3002),
    process.env.BIND_HOST ?? '127.0.0.1',
  );
}
await bootstrap();
