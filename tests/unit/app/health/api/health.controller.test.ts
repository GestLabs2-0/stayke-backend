import { Logger } from '@nestjs/common';

import { HealthController } from '@/src/health/api/health.controller.js';
import { LoggerService } from '@/src/shared/logger/logger.service.js';
import { createMock, Mock } from '@/tests/utils/mock.js';

describe('HealthController', () => {
	let healthController: HealthController;
	let contextLoggerServiceMock: Mock<LoggerService>;
	let loggerMock: Mock<Logger>;

	beforeEach(() => {
		loggerMock = createMock<Logger>();
		contextLoggerServiceMock = createMock<LoggerService>();
		contextLoggerServiceMock.createLogger.mockReturnValue(loggerMock);
		healthController = new HealthController(contextLoggerServiceMock);
	});

	describe('run', () => {
		it('should return is healthy', () => {
			const result = healthController.run();
			expect(result.status).toBe('ok');
			expect(result.data).toBeInstanceOf(Date);

			// eslint-disable-next-line @typescript-eslint/unbound-method
			expect(contextLoggerServiceMock.createLogger).toHaveBeenCalledTimes(1);

			// eslint-disable-next-line @typescript-eslint/unbound-method
			expect(loggerMock.log).toHaveBeenCalledWith('¡Health endpoint called!');
		});
	});
});
