import { ArgumentsHost, Catch, ExceptionFilter } from '@nestjs/common';
import { FastifyReply } from 'fastify';
import { DomainError } from '@/src/usersService/app/errors.js';

@Catch(DomainError)
export class DomainErrorFilter implements ExceptionFilter {
	catch(exception: DomainError, host: ArgumentsHost) {
		const ctx = host.switchToHttp();
		const response = ctx.getResponse<FastifyReply>();

		let status = 500;

		if (exception.name === 'InvalidAddressError') {
			status = 400;
		} else if (
			exception.name === 'EmailAlreadyExistsError' ||
			exception.name === 'UserAlreadyExistsError'
		) {
			status = 409;
		} else if (exception.name === 'UserNotFoundError') {
			status = 404;
		}

		response.status(status).send({
			success: false,
			data: null,
			message: exception.message,
		});
	}
}
