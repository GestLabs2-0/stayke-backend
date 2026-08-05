import { z } from 'zod';

import type { UploadableFile } from '@/src/types/storage.types.js';

export const EditPropertySchema = z.object({
	title: z.string().max(255).optional(),
	description: z.string().optional(),
	propertyType: z.enum(['casa', 'apto', 'cabaña', 'otro']).optional(),
	countryCode: z.string().length(2).optional(),
	city: z.string().max(100).optional(),
	state: z.string().max(100).optional(),
	address: z.string().optional(),
	addressHint: z.string().optional(),
	latitude: z.number().min(-90).max(90).optional(),
	longitude: z.number().min(-180).max(180).optional(),
	maxGuest: z.number().int().min(1).max(32_767).optional(),
	bedrooms: z.number().int().min(0).max(32_767).optional(),
	bathrooms: z.number().int().min(0).max(32_767).optional(),
	price: z.number().min(0).optional(),
	minNights: z.number().int().min(1).max(32_767).optional(),
	maxNights: z.number().int().min(1).max(32_767).optional(),
	checkinTime: z
		.string()
		.regex(/^\d{2}:\d{2}$/)
		.optional(),
	checkoutTime: z
		.string()
		.regex(/^\d{2}:\d{2}$/)
		.optional(),
	houseRules: z.string().optional(),
	isActive: z.boolean().optional(),
	imageKey: z.string().optional(),
	image: z
		.object({
			buffer: z.unknown(),
			filename: z.string(),
			mimetype: z.string(),
		})
		.optional(),
});

export type EditPropertyDto = Omit<z.infer<typeof EditPropertySchema>, 'image'> & {
	image?: UploadableFile;
};
