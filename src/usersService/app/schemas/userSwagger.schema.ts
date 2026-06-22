import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';
import { UserSchema } from './User.js';

export const UserResponseSchema = z.object({
	success: z.boolean(),
	data: UserSchema,
	message: z.string().optional(),
});

export const UserListResponseSchema = z.object({
	success: z.boolean(),
	data: z.array(UserSchema),
});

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
