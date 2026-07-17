import { createZodDto } from 'nestjs-zod';

import { apiResponseSchema } from '@/src/shared/swagger/schemas/apiResponse.schema.js';
import { AuthTokensSchema } from './AuthTokens.js';
import { NonceResponseSchema } from './NonceResponse.js';

const NonceDataResponseSchema = apiResponseSchema(NonceResponseSchema);
const AuthTokensDataResponseSchema = apiResponseSchema(AuthTokensSchema);

export class NonceDataResponseDto extends createZodDto(NonceDataResponseSchema) {}
export class AuthTokensDataResponseDto extends createZodDto(
	AuthTokensDataResponseSchema,
) {}
