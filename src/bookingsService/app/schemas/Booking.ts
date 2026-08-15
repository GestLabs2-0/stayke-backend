import { z } from 'zod';

import { BookingStatus } from '@GestLabs2-0/stayke-escrow';

export const BookingSchema = z.object({
	idPda: z.string().length(44),
	property: z.string().length(44),
	guest: z.string().length(44),
	host: z.string().length(44),
	escrow: z.string().length(44),
	totalPrice: z.number().int().nonnegative(),
	checkIn: z.number().int(),
	checkOut: z.number().int(),
	status: z.enum(BookingStatus),
	resellable: z.boolean(),
	guestReviewed: z.boolean(),
	hostReviewed: z.boolean(),
});

export type Booking = z.infer<typeof BookingSchema>;
