import { z } from 'zod';

export const PropertyFiltersSchema = z.object({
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
});

export type PropertyFilters = z.infer<typeof PropertyFiltersSchema>;
