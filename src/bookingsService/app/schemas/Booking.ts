import { z } from 'zod';

export const BookingSchema = z.object({
	idPda: z.string().length(44),
	listing: z.string().length(44),
	guest: z.string().length(44),
	host: z.string().length(44),
	escrow: z.string().length(44),
	totalAmount: z.number().int().nonnegative(),
	checkIn: z.number().int(),
	checkOut: z.number().int(),
	status: z.enum(['En proceso', 'Finalizado']),
	resellable: z.boolean(),
	guestReviewed: z.boolean(),
	hostReviewed: z.boolean(),
});

export type Booking = z.infer<typeof BookingSchema>;
