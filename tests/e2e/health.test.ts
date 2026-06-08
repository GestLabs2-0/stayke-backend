import { FastifyAdapter, NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test, TestingModule } from '@nestjs/testing';
import * as nock from 'nock';
import request from 'supertest';

import { AppModule } from '@/src/app.module.js';

describe('Health', () => {
	let app: NestFastifyApplication;

	beforeAll(async () => {
		const moduleFixture: TestingModule = await Test.createTestingModule({
			imports: [AppModule],
		}).compile();

		app = moduleFixture.createNestApplication<NestFastifyApplication>(
			new FastifyAdapter(),
		);
		await app.init();
		await app.getHttpAdapter().getInstance().ready();
		nock.disableNetConnect();
		nock.enableNetConnect('127.0.0.1');
	});

	afterEach(() => {
		nock.cleanAll();
	});

	afterAll(async () => {
		await app.close();
		nock.enableNetConnect();
	});

	it('/GET health', async () => {
		const response = await request(app.getHttpServer()).get('/health');
		expect(response.status).toBe(200);

		const body: unknown = response.body;
		if (!body || typeof body !== 'object') {
			throw new Error('Health response body must be an object');
		}

		const status: unknown = Reflect.get(body, 'status');
		const data: unknown = Reflect.get(body, 'data');

		expect(status).toBe('ok');
		expect(typeof data).toBe('string');
		expect(Number.isNaN(Date.parse(String(data)))).toBe(false);
	});
});
