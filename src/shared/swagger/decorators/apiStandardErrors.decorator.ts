import { applyDecorators } from '@nestjs/common';
import { ApiResponse } from '@nestjs/swagger';

import {
	AuthErrorDto,
	ForbiddenDto,
	ServerErrorDto,
} from '../schemas/errorResponses.schema.js';

export function ApiStandardErrors() {
	return applyDecorators(
		ApiResponse({
			status: 401,
			description: 'Error de autenticacion',
			type: AuthErrorDto,
		}),
		ApiResponse({
			status: 403,
			description: 'Acceso denegado',
			type: ForbiddenDto,
		}),
		ApiResponse({
			status: 500,
			description: 'Error interno del servidor',
			type: ServerErrorDto,
		}),
	);
}
