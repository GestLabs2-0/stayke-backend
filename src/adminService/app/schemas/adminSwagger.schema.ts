import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

import {
	apiResponseSchema,
	paginatedResponseSchema,
} from '@/src/shared/swagger/schemas/apiResponse.schema.js';
import { AdminSchema } from './Admin.js';

export const AdminResponseSchema = apiResponseSchema(AdminSchema);

export const AdminListResponseSchema = paginatedResponseSchema(AdminSchema);

export const AdminCreatedResponseSchema = AdminResponseSchema.extend({
	message: z.string().default('Admin created successfully'),
});

export const AdminDeletedResponseSchema = z.object({
	status: z.boolean().default(true),
	message: z.string().default('Admin deleted successfully'),
});

export class AdminResponseDto extends createZodDto(AdminResponseSchema) {}
export class AdminListResponseDto extends createZodDto(AdminListResponseSchema) {}
export class AdminCreatedResponseDto extends createZodDto(AdminCreatedResponseSchema) {}
export class AdminDeletedResponseDto extends createZodDto(AdminDeletedResponseSchema) {}
