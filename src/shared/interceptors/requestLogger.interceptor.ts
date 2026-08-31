import {
	CallHandler,
	ExecutionContext,
	Inject,
	Injectable,
	Logger,
	NestInterceptor,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';

import { LoggerService } from '@/src/shared/logger/logger.service.js';

interface FastifyRequest {
	method: string;
	url: string;
	body?: Record<string, unknown>;
}

@Injectable()
export class RequestLoggerInterceptor implements NestInterceptor {
	private readonly logger: Logger;

	constructor(@Inject(LoggerService) loggerService: LoggerService) {
		this.logger = loggerService.createLogger('HTTP');
	}

	intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
		const request = context.switchToHttp().getRequest<FastifyRequest>();
		const { method, url, body } = request;
		const now = Date.now();

		return next.handle().pipe(
			tap(() => {
				const response = context.switchToHttp().getResponse<{ statusCode: number }>();
				this.logger.log(`${method} ${url} ${response.statusCode} ${Date.now() - now}ms`);

				if (body && Object.keys(body).length > 0) {
					this.logger.verbose(`Body: ${JSON.stringify(body, null, 2)}`);
				}
			}),
		);
	}
}
