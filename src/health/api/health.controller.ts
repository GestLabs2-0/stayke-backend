import { Controller, Get, HttpCode, Inject } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';

import { LoggerService } from '@/src/shared/logger/logger.service.js';

@ApiTags('Health')
@SkipThrottle()
@Controller('health')
export class HealthController {
	private readonly logger;

	constructor(
		@Inject(LoggerService) private readonly contextLoggerService: LoggerService,
	) {
		this.logger = this.contextLoggerService.createLogger(HealthController.name);
	}

	@Get()
	@HttpCode(200)
	@ApiOperation({ summary: 'Verificar estado del servicio' })
	@ApiOkResponse({
		description: 'Servicio operativo',
		schema: {
			type: 'object',
			properties: { status: { type: 'string', example: 'ok' } },
		},
	})
	run() {
		this.logger.log('¡Health endpoint called!');
		return { status: 'ok', data: new Date() };
	}
}
