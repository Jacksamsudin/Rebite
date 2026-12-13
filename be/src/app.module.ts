
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './auth/auth.module';
import { PrismaModule } from './prisma/prisma.module';
<<<<<<< HEAD
import { TicketsModule } from './tickets/tickets.module';
import { UsersModule } from './users/users.module';
import { OrdersModule } from './orders/orders.module';
=======
import { ProductsModule } from './products/products.module';
import { AiModule } from './ai/ai.module';
>>>>>>> feature/detail-makanan

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    ProductsModule,
    AiModule,
    PrismaModule,
    TicketsModule,
    AuthModule,
    UsersModule,
    OrdersModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
