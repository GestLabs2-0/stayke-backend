import { z } from 'zod';

/**
 * Didit delivers several webhook types to the same endpoint
 * (`status.updated`, `user.data.updated`, ...) with very different bodies.
 * This schema is intentionally permissive so the app never rejects a payload
 * before the controller decides what to do with it.
 *
 * For KYC decision events, the document fields (`issuing_state`,
 * `document_type`, `document_number`) live at the TOP level of each item in
 * `decision.id_verifications`, so they are captured here for extraction.
 */
export const DiditWebhookSchema = z.object({
	session_id: z.string().optional(),
	vendor_data: z.string().nullable().optional(),
	status: z.string().optional(),
	webhook_type: z.string().optional(),
	decision: z
		.object({
			id_verifications: z
				.array(
					z.object({
						issuing_state: z.string().nullable().optional(),
						document_type: z.string().nullable().optional(),
						document_number: z.string().nullable().optional(),
					}),
				)
				.optional(),
		})
		.nullable()
		.optional(),
});

export type DiditWebhook = z.infer<typeof DiditWebhookSchema>;
