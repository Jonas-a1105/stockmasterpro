import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe, Logger } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import compression from 'compression';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Prefijo global para todos los endpoints
  app.setGlobalPrefix('api');

  // Validación global
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: {
        enableImplicitConversion: true, // Allow automatic conversion of query strings to numbers
      },
    }),
  );

  // Integridad de base de datos en apagados
  app.enableShutdownHooks();

  // Middlewares de seguridad y optimización
  app.use(
    helmet({
      contentSecurityPolicy: false,
    }),
  );

  app.enableCors({
    origin: true, // Reflects the request origin - compatible with credentials
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE',
    credentials: true,
  });

  app.use(compression());

  // Configuración de Swagger
  const config = new DocumentBuilder()
    .setTitle('StockMaster Pro API')
    .setDescription(
      'Documentación completa del backend de StockMaster Pro con NestJS',
    )
    .setVersion('1.0')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);

  const port = process.env.PORT ?? 3001;
  const logger = new Logger('Bootstrap');

  await app.listen(port);
  logger.log(`🚀 Nest.js Backend running on: http://localhost:${port}/api`);
  logger.log(`📖 Swagger Documentation: http://localhost:${port}/api/docs`);
}
bootstrap();
