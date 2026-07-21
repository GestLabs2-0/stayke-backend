import { ArgumentsHost, Catch, ExceptionFilter, HttpException } from '@nestjs/common';
import type { FastifyReply } from 'fastify';

@Catch(HttpException)
export class HttpExceptionFilter implements ExceptionFilter {
	catch(exception: HttpException, host: ArgumentsHost) {
		const ctx = host.switchToHttp();
		const response = ctx.getResponse<FastifyReply>();
		const status = exception.getStatus();
		const exceptionResponse = exception.getResponse();

		let message = exception.message;

		// Si el error viene de Zod (nestjs-zod), extrae los mensajes de validación
		if (typeof exceptionResponse === 'object' && exceptionResponse !== null) {
			const resp = exceptionResponse as Record<string, unknown>;
			if (Array.isArray(resp.message)) {
				message = (resp.message as string[]).join(', ');
			} else if (typeof resp.message === 'string') {
				message = resp.message;
			}
		}

		response.status(status).send({
			success: false,
			data: null,
			message,
		});
	}
}
