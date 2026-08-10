import { z } from 'zod';

export const VerifyProgressSchema = z.object({
	isVerified: z.boolean(),
	identity: z.string().max(44).nullable(),
});

export type VerifyProgress = z.infer<typeof VerifyProgressSchema>;
