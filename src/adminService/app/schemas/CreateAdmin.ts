import { z } from 'zod';

import { AdminRole } from '../../entities/admin.entity.js';

export const CreateAdminSchema = z.object({
	email: z.string().email('El email no tiene un formato válido'),
	password: z.string().min(8, 'La contraseña debe tener al menos 8 caracteres'),
	rol: z.nativeEnum(AdminRole).default(AdminRole.ADMIN),
});

export type CreateAdminDto = z.infer<typeof CreateAdminSchema>;
