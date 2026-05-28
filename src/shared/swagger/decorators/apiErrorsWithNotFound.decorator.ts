import { applyDecorators } from '@nestjs/common';
import { ApiResponse } from '@nestjs/swagger';

import { NotFoundDto } from '../schemas/errorResponses.schema.js';
import { ApiStandardErrors } from './apiStandardErrors.decorator.js';

export function ApiErrorsWithNotFound() {
	return applyDecorators(
		ApiStandardErrors(),
		ApiResponse({
			status: 404,
			description: 'Recurso no encontrado',
			type: NotFoundDto,
		}),
	);
}
