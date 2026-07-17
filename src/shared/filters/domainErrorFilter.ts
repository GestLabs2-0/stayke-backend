import { ArgumentsHost, Catch, ExceptionFilter } from '@nestjs/common';
import { FastifyReply } from 'fastify';

import { DomainError } from '@/src/usersService/app/errors.js';
/* TODO: Tenemos dos opciones:
  1. Usamos el DomainErrorFilter para manejar los errores, pero agregamos mas boilerplate para el repo cuando ya existe codigo que maneja las respuestas de los errores
  2. Hacemos un Exception para los errores que tira Nest y los schemas de Zod y de esa manera evitamos crear tanto boilerplate eliminado todo lo que sea de Domain.
  Desde mi perspectiva, la opcion numero dos es mas rapida porque realmente nosotros no vamos a cambiar de framework para el backend a menos que nos mudemos a otro lenguaje como Golang, Python o Rust
*/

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
