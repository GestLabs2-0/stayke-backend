import { z } from 'zod';

export const DiditWebhookSchema = z.object({
	session_id: z.string(),
	vendor_data: z.string().nullable(),
	status: z.string(),
	decision: z
		.object({
			id_verifications: z
				.array(
					z.object({
						issuing_state: z.string(),
						document_type: z.string(),
						document_number: z.string(),
					}),
				)
				.nonempty(),
		})
		.nullable(),
});

export type DiditWebhook = z.infer<typeof DiditWebhookSchema>;
