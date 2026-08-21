import { z } from 'zod';

export const UpdatePropertyTagSchema = z.object({
	propertyId: z.number().int().positive(),
});

export type UpdatePropertyTagDto = z.infer<typeof UpdatePropertyTagSchema>;
