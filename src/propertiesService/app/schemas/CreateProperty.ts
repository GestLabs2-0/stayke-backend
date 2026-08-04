import { z } from 'zod';

import { zodSolanaAddress } from '@/src/shared/zodCustom/zodSolanaAddress.js';
import type { UploadableFile } from '@/src/types/storage.types.js';

export const CreatePropertySchema = z.object({
	hostId: z.string().max(44),
	propertyPda: zodSolanaAddress('propertyPda', 'El PDA debe tener máximo 44 caracteres'),
	title: z.string().max(255),
	description: z.string(),
	propertyType: z.enum(['casa', 'apto', 'cabaña', 'otro']),
	countryCode: z.string().length(2),
	city: z.string().max(100),
	state: z.string().max(100),
	address: z.string(),
	addressHint: z.string(),
	latitude: z.number().min(-90).max(90),
	longitude: z.number().min(-180).max(180),
	maxGuest: z.number().int().min(1).max(32_767),
	bedrooms: z.number().int().min(0).max(32_767),
	bathrooms: z.number().int().min(0).max(32_767),
	price: z.number().min(0),
	minNights: z.number().int().min(1).max(32_767),
	maxNights: z.number().int().min(1).max(32_767),
	checkinTime: z.string().regex(/^\d{2}:\d{2}$/),
	checkoutTime: z.string().regex(/^\d{2}:\d{2}$/),
	houseRules: z.string(),
	image: z.object({
		buffer: z.unknown(),
		filename: z.string(),
		mimetype: z.string(),
	}),
});

export type CreatePropertyDto = Omit<z.infer<typeof CreatePropertySchema>, 'image'> & {
	image: UploadableFile;
};
