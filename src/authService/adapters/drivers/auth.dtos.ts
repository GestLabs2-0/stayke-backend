import { createZodDto } from 'nestjs-zod';
import { NonceRequestSchema } from '../../app/schemas/NonceRequest.js';
import { LoginRequestSchema } from '../../app/schemas/LoginRequest.js';

export class NonceRequestDto extends createZodDto(NonceRequestSchema) {}
export class LoginRequestDto extends createZodDto(LoginRequestSchema) {}
