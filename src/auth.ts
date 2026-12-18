import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { NestFactory } from '@nestjs/core';
import { AuthModule } from './module/auth/auth.module.js';

async function bootstrap() {
  process.loadEnvFile('docker/.env');
  const app = await NestFactory.create(AuthModule);
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
  );
  const config = new DocumentBuilder()
    .setTitle('Auth API')
    .addBearerAuth()
    .setVersion('1.0')
    .build();
  SwaggerModule.setup('api', app, SwaggerModule.createDocument(app, config), {
    customJsStr: "document.documentElement.classList.add('dark-mode');",
    customCss: '.swagger-ui .topbar .dark-mode-toggle { display: none; }',
  });
  await app.listen(3001, '127.0.0.1');
}
await bootstrap();
