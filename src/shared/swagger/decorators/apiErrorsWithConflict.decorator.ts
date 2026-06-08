import { applyDecorators } from '@nestjs/common';
import { ApiResponse } from '@nestjs/swagger';

import { ConflictDto } from '../schemas/errorResponses.schema.js';
import { ApiErrorsWithNotFound } from './apiErrorsWithNotFound.decorator.js';

export function ApiErrorsWithConflict() {
	return applyDecorators(
		ApiErrorsWithNotFound(),
		ApiResponse({
			status: 409,
			description: 'Conflicto',
			type: ConflictDto,
		}),
	);
}
