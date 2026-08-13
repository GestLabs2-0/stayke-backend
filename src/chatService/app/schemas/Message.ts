import { z } from 'zod';

export const MessageSchema = z.object({
	id: z.number().int().positive().optional(),
	conversationId: z.number().int().positive(),
	senderId: z.string().length(44),
	content: z.string().min(1).max(2000),
	readAt: z.date().nullable(),
	createdAt: z.date().optional(),
	updatedAt: z.date().optional(),
});

export type Message = z.infer<typeof MessageSchema>;
