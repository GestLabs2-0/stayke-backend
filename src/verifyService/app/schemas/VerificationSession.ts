import { z } from 'zod';

export const VerificationSessionSchema = z.object({
	sessionId: z.string(),
	url: z.string().url(),
	status: z.string(),
});

export type VerificationSession = z.infer<typeof VerificationSessionSchema>;
