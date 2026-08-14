import { z } from 'zod';

import { zodSolanaAddress } from '@/src/shared/zodCustom/zodSolanaAddress.js';

export const PropertySchema = z.object({
	id: z.number().int().positive().optional(),
	pda: zodSolanaAddress('pda', 'Maximo 44 caracteres para el address de la pda'),
	hostId: zodSolanaAddress('hostId', 'Maximo 44 caracteres para el address del hostId'),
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
	hashedValue: z.string().length(64),
	isActive: z.boolean().optional(),
	blockChainExists: z.boolean().optional(),
});

export type Property = z.infer<typeof PropertySchema>;
