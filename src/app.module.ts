import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_FILTER, APP_INTERCEPTOR, APP_PIPE } from '@nestjs/core';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ZodValidationPipe } from 'nestjs-zod';

import { buildTypeOrmOptionsFromConfig } from '@/shared/database/databaseOptions.js';
import { DiditModule } from '@/shared/didit/didit.module.js';
import { HttpExceptionFilter } from '@/shared/filters/httpExceptionFilter.js';
import { RequestLoggerInterceptor } from '@/shared/interceptors/requestLogger.interceptor.js';
import { LoggerModule } from '@/shared/logger/logger.module.js';
import { RedisModule } from '@/shared/redis/redis.module.js';
import { SolanaModule } from '@/shared/solana/solana.module.js';
import { StorageModule } from '@/shared/storage/storage.module.js';
import { HealthModule } from '@/src/health/health.module.js';
import { AdminModule } from './adminService/adminModule.js';
import { AuthModule } from './authService/authModule.js';
import { BookingsModule } from './bookingsService/bookingsModule.js';
import { ChatModule } from './chatService/chatModule.js';
import { DisputeModule } from './disputesService/dispute.module.js';
import { PropertiesModule } from './propertiesService/propertiesModule.js';
import { ReviewsModule } from './reviewService/reviewsModule.js';
import { StrategiesModule } from './shared/strategies/strategies.module.js';
import { UsersModule } from './usersService/usersModule.js';
import { VerifyModule } from './verifyService/verifyModule.js';

@Module({
	imports: [
		ConfigModule.forRoot({ isGlobal: true, cache: true }),
		TypeOrmModule.forRootAsync({
			inject: [ConfigService],
			useFactory: (config: ConfigService) => buildTypeOrmOptionsFromConfig(config),
		}),
		StrategiesModule,
		LoggerModule,
		DiditModule,
		SolanaModule,
		RedisModule,
		StorageModule,
		HealthModule,
		UsersModule,
		AuthModule,
		VerifyModule,
		PropertiesModule,
		BookingsModule,
		DisputeModule,
		ChatModule,
		AdminModule,
		ReviewsModule,
	],
	providers: [
		{ provide: APP_PIPE, useClass: ZodValidationPipe },
		{ provide: APP_INTERCEPTOR, useClass: RequestLoggerInterceptor },
		{ provide: APP_FILTER, useClass: HttpExceptionFilter },
	],
})
export class AppModule {}
