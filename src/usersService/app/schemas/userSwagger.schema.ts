import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

import {
	apiResponseSchema,
	paginatedResponseSchema,
} from '@/src/shared/swagger/schemas/apiResponse.schema.js';
import { UserSchema } from './User.js';

export const UserResponseSchema = apiResponseSchema(UserSchema);

export const UserListResponseSchema = paginatedResponseSchema(UserSchema);

export const UserCreatedResponseSchema = UserResponseSchema.extend({
	message: z.string().default('User created successfully'),
});

export const UserUpdatedResponseSchema = UserResponseSchema.extend({
	message: z.string().default('User updated successfully'),
});
export class UserResponseDto extends createZodDto(UserResponseSchema) {}
export class UserListResponseDto extends createZodDto(UserListResponseSchema) {}
export class UserCreatedResponseDto extends createZodDto(UserCreatedResponseSchema) {}
export class UserUpdatedResponseDto extends createZodDto(UserUpdatedResponseSchema) {}
