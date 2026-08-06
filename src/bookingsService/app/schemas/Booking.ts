import { z } from 'zod';

import type { BookingStatus } from '@/src/types/bookings.types.js';

const BOOKING_STATUSES: readonly [BookingStatus, ...BookingStatus[]] = [
	'Pending',
	'HostAccepted',
	'Active',
	'ReviewCompleted',
	'Completed',
	'Cancelled',
	'Disputed',
	'DisputeResolved',
	'DisputeRejected',
];

export const BookingSchema = z.object({
	idPda: z.string().length(44),
	property: z.string().length(44),
	guest: z.string().length(44),
	host: z.string().length(44),
	escrow: z.string().length(44),
	totalPrice: z.number().int().nonnegative(),
	checkIn: z.number().int(),
	checkOut: z.number().int(),
	status: z.enum(BOOKING_STATUSES),
	resellable: z.boolean(),
	guestReviewed: z.boolean(),
	hostReviewed: z.boolean(),
});

export type Booking = z.infer<typeof BookingSchema>;
