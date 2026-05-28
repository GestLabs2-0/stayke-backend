import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

import { apiResponseSchema } from '@/shared/swagger/schemas/apiResponse.schema.js';
import { UserSchema } from '../../users/schemas/user.schema.js';

export const LoginSchema = z.object({
	username: z.string().max(100).describe('Nombre de usuario'),
	password: z.string().min(1).describe('Contraseña'),
});

export const SignupSchema = z.object({
	username: z.string().max(60).describe('Nombre de usuario'),
	password: z.string().min(1).describe('Contraseña'),
	email: z.email().max(150).describe('Correo electronico'),
	first_name: z.string().max(100).describe('Nombre'),
	last_name: z.string().max(100).optional().describe('Apellido'),
	phone: z.string().max(50).describe('Telefono'),
});

const TokenDataSchema = z.object({
	token: z.string().describe('Token JWT de autenticacion'),
});

export const LoginResponseSchema = apiResponseSchema(TokenDataSchema);
export const SignupResponseSchema = apiResponseSchema(UserSchema);
export const MeResponseSchema = apiResponseSchema(UserSchema);

export class LoginDto extends createZodDto(LoginSchema) {}
export class SignupDto extends createZodDto(SignupSchema) {}
export class LoginResponseDto extends createZodDto(LoginResponseSchema) {}
export class SignupResponseDto extends createZodDto(SignupResponseSchema) {}
export class MeResponseDto extends createZodDto(MeResponseSchema) {}
