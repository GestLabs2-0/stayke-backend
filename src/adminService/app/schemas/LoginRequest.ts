import { z } from 'zod';

export const LoginRequestSchema = z.object({
	email: z.string().email('El email no tiene un formato válido'),
	password: z.string().min(1, 'La contraseña es requerida'),
});

export type LoginRequestDto = z.infer<typeof LoginRequestSchema>;
