import { createZodDto } from 'nestjs-zod';
import { AuthTokensSchema } from './AuthTokens.js';
import { apiResponseSchema } from './apiResponse.js';
import { NonceResponseSchema } from './NonceResponse.js';

const NonceDataResponseSchema = apiResponseSchema(NonceResponseSchema);
const AuthTokensDataResponseSchema = apiResponseSchema(AuthTokensSchema);

export class NonceDataResponseDto extends createZodDto(NonceDataResponseSchema) {}
export class AuthTokensDataResponseDto extends createZodDto(
	AuthTokensDataResponseSchema,
) {}
