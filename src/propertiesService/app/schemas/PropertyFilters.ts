import { z } from 'zod';

import { zodSolanaAddress } from '@/src/shared/zodCustom/zodSolanaAddress.js';
import { PROPERTIES_ERRORS } from './schemaValidationErrors.js';

export const PropertyFiltersSchema = z.object({
	hostId: zodSolanaAddress('hostId', PROPERTIES_ERRORS.hostId.max).optional(),
	isActive: z.boolean(PROPERTIES_ERRORS.isActive.notBoolean).optional(),
	location: z.string().max(100).optional(),
	checkIn: z
		.string()
		.regex(/^\d{2}:\d{2}$/, 'Formato esperado: HH:MM')
		.optional(),
	checkOut: z
		.string()
		.regex(/^\d{2}:\d{2}$/, 'Formato esperado: HH:MM')
		.optional(),
	guests: z.coerce.number().int().min(1).optional(),
	minPrice: z.coerce.number().min(0).optional(),
	maxPrice: z.coerce.number().min(0).optional(),
	lat: z.coerce.number().optional(),
	long: z.coerce.number().optional(),
	latEnd: z.coerce.number().optional(),
	longEnd: z.coerce.number().optional(),
});

export type PropertyFilters = z.infer<typeof PropertyFiltersSchema>;
