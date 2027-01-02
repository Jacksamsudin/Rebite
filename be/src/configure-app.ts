import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  INestApplication,
  ValidationPipe,
} from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { Prisma } from '@prisma/client';
import helmet from 'helmet';
import type { Response } from 'express';

@Catch(Prisma.PrismaClientKnownRequestError)
class DatabaseFilter implements ExceptionFilter {
  catch(error: Prisma.PrismaClientKnownRequestError, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse<Response>();
    if (error.code === 'P2025')
      return response.status(404).json({ message: 'Data tidak ditemukan.' });
    if (error.code === 'P2002')
      return response.status(409).json({ message: 'Data sudah terdaftar.' });
    if (error.code === 'P2034')
      return response
        .status(409)
        .json({ message: 'Data berubah. Periksa kembali pesanan.' });
    return response.status(500).json({ message: 'Data gagal diproses.' });
  }
}

export function configureApp(app: INestApplication) {
  app.setGlobalPrefix('api');
  app.use(helmet());
  const origins =
    process.env.CORS_ORIGINS || 'http://localhost:5173,http://127.0.0.1:5173';
  app.enableCors({
    origin: origins
      .split(',')
      .map((value) => value.trim())
      .filter(Boolean),
  });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  app.useGlobalFilters(new DatabaseFilter());
  const config = new DocumentBuilder()
    .setTitle('ReBite API')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  SwaggerModule.setup(
    'api/docs',
    app,
    SwaggerModule.createDocument(app, config),
  );
}
