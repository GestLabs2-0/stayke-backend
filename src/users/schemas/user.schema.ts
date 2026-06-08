import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export const UserSchema = z.object({
	id: z.number().describe('ID del usuario'),
	username: z.string().max(60).describe('Nombre de usuario'),
	email: z.string().max(150).describe('Correo electronico'),
	first_name: z.string().max(100).describe('Nombre'),
	last_name: z.string().max(100).nullable().describe('Apellido'),
	phone: z.string().max(50).describe('Telefono'),
	active: z.boolean().describe('Estado activo del usuario'),
	last_login: z.iso.datetime().nullable().describe('Ultimo inicio de sesion'),
	created_at: z.iso.datetime().describe('Fecha de creacion'),
	updated_at: z.iso.datetime().describe('Fecha de actualizacion'),
});

export class UserDto extends createZodDto(UserSchema) {}
