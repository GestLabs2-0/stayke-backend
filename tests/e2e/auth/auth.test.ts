import type { INestApplication } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_FILTER, APP_INTERCEPTOR, APP_PIPE } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ZodValidationPipe } from 'nestjs-zod';
import request from 'supertest';

import { DomainErrorFilter } from '@/shared/filters/domainErrorFilter.js';
import { RequestLoggerInterceptor } from '@/shared/interceptors/requestLogger.interceptor.js';
import { LoggerModule } from '@/shared/logger/logger.module.js';
import { HealthModule } from '@/src/health/health.module.js';
import { UsersModule } from '@/src/usersService/usersModule.js';
import {
	getDataSource,
	getDbContainer,
	startDb,
	stopDb,
} from '../../utils/test-container.js';

let app: INestApplication;

beforeAll(async () => {
	await startDb();
	const container = getDbContainer();

	const module = await Test.createTestingModule({
		imports: [
			ConfigModule.forRoot({ isGlobal: true, cache: true }),
			TypeOrmModule.forRoot({
				type: 'postgres',
				host: container.getHost(),
				port: container.getPort(),
				username: 'test',
				password: 'test',
				database: 'stayke_test',
				autoLoadEntities: true,
				migrationsRun: true,
				migrations: ['src/shared/database/migrations/*.ts'],
				synchronize: false,
			}),
			LoggerModule,
			HealthModule,
			UsersModule,
		],
		providers: [
			{ provide: APP_PIPE, useClass: ZodValidationPipe },
			{ provide: APP_INTERCEPTOR, useClass: RequestLoggerInterceptor },
			{ provide: APP_FILTER, useClass: DomainErrorFilter },
		],
	}).compile();

	app = module.createNestApplication();
	app.setGlobalPrefix('api/v1.0');
	await app.init();
});

afterEach(async () => {
	const ds = getDataSource();
	await ds.query('DELETE FROM stayke_users');
});

afterAll(async () => {
	await app?.close();
	await stopDb();
});

describe('POST /auth/nonce', () => {
	it.todo('should return a nonce for a valid Solana address');
	it.todo('should return the same nonce if already exists');
	it.todo('should reject an invalid Solana address');
});

describe('POST /auth/login', () => {
	it.todo('should authenticate with valid signature');
	it.todo('should set accessToken and refreshToken cookies');
	it.todo('should reject an invalid signature');
});

describe('POST /auth/logout', () => {
	it.todo('should clear accessToken and refreshToken cookies');
});

describe('GET /auth/me', () => {
	it.todo('should return user profile with valid token');
	it.todo('should reject without token');
});
