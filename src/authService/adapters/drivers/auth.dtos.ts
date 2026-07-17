import { createZodDto } from 'nestjs-zod';

import { LoginRequestSchema } from '../../app/schemas/LoginRequest.js';
import { NonceRequestSchema } from '../../app/schemas/NonceRequest.js';

export class NonceRequestDto extends createZodDto(NonceRequestSchema) {}
export class LoginRequestDto extends createZodDto(LoginRequestSchema) {}
