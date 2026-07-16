import { type ZodType, z } from 'zod';

export function apiResponseSchema<T extends ZodType>(dataSchema: T) {
	return z.object({
		success: z.boolean(),
		data: dataSchema,
		message: z.string(),
	});
}
