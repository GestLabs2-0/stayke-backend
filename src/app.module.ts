import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_INTERCEPTOR, APP_PIPE } from '@nestjs/core';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ZodValidationPipe } from 'nestjs-zod';

import { AuthModule } from '@/src/auth/auth.module.js';
import { HealthModule } from '@/src/health/health.module.js';
import { buildTypeOrmOptionsFromConfig } from '@/shared/database/databaseOptions.js';
import { RequestLoggerInterceptor } from '@/shared/interceptors/requestLogger.interceptor.js';
import { LoggerModule } from '@/shared/logger/logger.module.js';
import { UsersStaykeModule } from './users/users.stayke.module.js';

@Module({
	imports: [
		ConfigModule.forRoot({ isGlobal: true, cache: true }),
		TypeOrmModule.forRootAsync({
			inject: [ConfigService],
			useFactory: (config: ConfigService) => buildTypeOrmOptionsFromConfig(config),
		}),
		LoggerModule,
		HealthModule,
		AuthModule,
		UsersStaykeModule,
	],
	providers: [
		{ provide: APP_PIPE, useClass: ZodValidationPipe },
		{ provide: APP_INTERCEPTOR, useClass: RequestLoggerInterceptor },
	],
})
export class AppModule {}
