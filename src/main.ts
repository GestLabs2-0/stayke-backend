import 'reflect-metadata';

import cookie from '@fastify/cookie';
import multipart from '@fastify/multipart';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { FastifyAdapter, NestFastifyApplication } from '@nestjs/platform-fastify';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { cleanupOpenApiDoc } from 'nestjs-zod';

import { AppModule } from '@/src/app.module.js';
import { LoggerService } from '@/src/shared/logger/logger.service.js';

async function bootstrap() {
	const app = await NestFactory.create<NestFastifyApplication>(
		AppModule,
		new FastifyAdapter(),
		{ rawBody: true },
	);

	await app.register(cookie);

	await app.register(multipart, {
		limits: { fileSize: 5 * 1024 * 1024 },
		attachFieldsToBody: 'keyValues',
		onFile: async function (part) {
			const buffer = await part.toBuffer();
			(this.body as Record<string, unknown>)[part.fieldname] = {
				buffer,
				filename: part.filename,
				mimetype: part.mimetype,
			};
		},
	});

	const configService = app.get(ConfigService);

	app.setGlobalPrefix('api/v1.0');

	app.enableCors({
		origin: configService.get<string>('FRONTEND_URL', 'http://localhost:4000'),
		credentials: true,
	});

	const swaggerConfig = new DocumentBuilder()
		.setTitle('Backoffice API')
		.setDescription('API del sistema de backoffice')
		.setVersion('1.0')
		.addCookieAuth('accessToken')
		.build();

	const document = SwaggerModule.createDocument(app, swaggerConfig);
	SwaggerModule.setup('docs', app, cleanupOpenApiDoc(document), {
		swaggerOptions: { tryItOutEnabled: true, withCredentials: true },
	});

	const port = configService.get<string>('PORT', '3000');

	await app.listen({ port: Number(port), host: '0.0.0.0' });

	const loggerService = app.get(LoggerService);
	const logger = loggerService.createLogger('app');
	logger.log(`App is ready and listening on port ${port} 🚀`);
}

bootstrap().catch(handleError);

function handleError(error: unknown) {
	// eslint-disable-next-line unicorn/no-process-exit
	process.exit(1);
}

process.on('uncaughtException', handleError);
