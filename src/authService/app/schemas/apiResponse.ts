import { z, type ZodType } from 'zod';

export function apiResponseSchema<T extends ZodType>(dataSchema: T) {
	return z.object({
		success: z.boolean(),
		data: dataSchema,
		message: z.string(),
	});
}
