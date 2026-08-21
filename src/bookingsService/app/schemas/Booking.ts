import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

import { BookingStatus } from '@GestLabs2-0/stayke-escrow';
import { paginatedResponseSchema } from '@/src/shared/swagger/schemas/apiResponse.schema.js';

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

export const BookingSchemaRelations = z.object({
	idPda: z.string().length(44),
	propertyValues: z.object({
		title: z.string(),
		price: z.number(),
		pda: z.string().length(44),
		imageKey: z.string(),
		address: z.string(),
		city: z.string(),
		countryCode: z.string().length(2),
	}),
	guestValues: z.object({
		name: z.string(),
		lastName: z.string(),
		userProfile: z.string().length(44),
		reputation: z.string().length(44),
		deposited: z.number(),
	}),
	hostValues: z.object({
		name: z.string().length(50),
		lastName: z.string().length(50),
		userProfile: z.string().length(44),
		reputation: z.string().length(44),
		deposited: z.number(),
	}),
	escrow: z.string().length(44),
	totalPrice: z.number().int().nonnegative(),
	checkIn: z.number().int(),
	checkOut: z.number().int(),
	status: z.enum(BookingStatus),
	resellable: z.boolean(),
	guestReviewed: z.boolean(),
	hostReviewed: z.boolean(),
});

const paginatedBookingRelations = paginatedResponseSchema(BookingSchemaRelations);

export class PaginatedResponseBookingRelationsDTO extends createZodDto(
	paginatedBookingRelations,
) {}

export type Booking = z.infer<typeof BookingSchema>;

export type BookingRelations = z.infer<typeof BookingSchemaRelations>;
