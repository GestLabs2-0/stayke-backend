import { z } from 'zod';

export const MessageSchema = z.object({
	id: z.number().int().positive(),
	property: z.object({
		id: z.number().int().positive(),
		title: z.string(),
	}),
	guest: z.object({
		owner: z.string().length(44),
		name: z.string(),
	}),
	sender: z.object({
		owner: z.string().length(44),
		name: z.string(),
	}),
	content: z.string().min(1).max(5000),
	readAt: z.date().nullable(),
	createdAt: z.date(),
	updatedAt: z.date(),
});

export type Message = z.infer<typeof MessageSchema>;
