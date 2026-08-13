import { z } from 'zod';

export const ConversationSchema = z.object({
	id: z.number().int().positive().optional(),
	guestId: z.string().length(44),
	hostId: z.string().length(44),
	propertyId: z.number().int().positive().nullable(),
	createdAt: z.date().optional(),
	updatedAt: z.date().optional(),
});

export type Conversation = z.infer<typeof ConversationSchema>;
