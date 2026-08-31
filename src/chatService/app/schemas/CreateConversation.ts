import { z } from 'zod';

export const CreateConversationSchema = z.object({
	hostId: z.string().length(44),
	propertyId: z.number().int().positive().optional(),
});

export type CreateConversationDto = z.infer<typeof CreateConversationSchema>;
