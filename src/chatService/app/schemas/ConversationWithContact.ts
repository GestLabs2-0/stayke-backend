import { z } from 'zod';

import { ConversationSchema } from './Conversation.js';

/**
 * Contacto público de un participante de una conversación.
 * Contiene SOLO campos whitelist — nunca expone PII (phone, email,
 * dateOfBirth, address, country, identity, reputation, deposited, etc.).
 */
export const ConversationContactSchema = z.object({
	owner: z.string().length(44),
	name: z.string().max(30),
	lastName: z.string().max(30),
	avatarUrl: z.string().url().nullable(),
});

export type ConversationContact = z.infer<typeof ConversationContactSchema>;

export const ConversationWithContactSchema = ConversationSchema.extend({
	guest: ConversationContactSchema,
	host: ConversationContactSchema,
});

export type ConversationWithContact = z.infer<typeof ConversationWithContactSchema>;
