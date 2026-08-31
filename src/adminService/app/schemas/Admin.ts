import { z } from 'zod';

import { AdminRole } from '../../entities/admin.entity.js';

export const AdminSchema = z.object({
	id: z.number().int().positive().optional(),
	email: z.string().email('El email no tiene un formato válido'),
	password: z.string().min(8, 'La contraseña debe tener al menos 8 caracteres'),
	rol: z.nativeEnum(AdminRole),
});

export type Admin = z.infer<typeof AdminSchema>;
