import { z } from 'zod';

import { zodSolanaAddress } from '@/src/shared/zodCustom/zodSolanaAddress.js';
import type { User } from '@/src/usersService/app/schemas/User.js';
import { PROPERTIES_ERRORS } from './schemaValidationErrors.js';

export const PropertySchema = z.object({
	id: z
		.number()
		.int(PROPERTIES_ERRORS.id.int)
		.positive(PROPERTIES_ERRORS.id.positive)
		.optional(),
	pda: zodSolanaAddress('pda', PROPERTIES_ERRORS.pda.max),
	hostId: zodSolanaAddress('hostId', PROPERTIES_ERRORS.hostId.max),
	title: z
		.string(PROPERTIES_ERRORS.title.notString)
		.max(255, PROPERTIES_ERRORS.title.max),
	description: z.string(PROPERTIES_ERRORS.description.notString),
	propertyType: z.enum(
		['casa', 'apto', 'cabaña', 'otro'],
		PROPERTIES_ERRORS.propertyType.invalid,
	),
	countryCode: z
		.string(PROPERTIES_ERRORS.countryCode.notString)
		.length(2, PROPERTIES_ERRORS.countryCode.length),
	city: z.string(PROPERTIES_ERRORS.city.notString).max(100, PROPERTIES_ERRORS.city.max),
	state: z
		.string(PROPERTIES_ERRORS.state.notString)
		.max(100, PROPERTIES_ERRORS.state.max),
	address: z.string(PROPERTIES_ERRORS.address.notString),
	addressHint: z.string(PROPERTIES_ERRORS.addressHint.notString),
	latitude: z
		.number(PROPERTIES_ERRORS.latitude.notNumber)
		.min(-90, PROPERTIES_ERRORS.latitude.min)
		.max(90, PROPERTIES_ERRORS.latitude.max),
	longitude: z
		.number(PROPERTIES_ERRORS.longitude.notNumber)
		.min(-180, PROPERTIES_ERRORS.longitude.min)
		.max(180, PROPERTIES_ERRORS.longitude.max),
	maxGuest: z
		.number(PROPERTIES_ERRORS.maxGuest.notNumber)
		.int(PROPERTIES_ERRORS.maxGuest.int)
		.min(1, PROPERTIES_ERRORS.maxGuest.min)
		.max(32_767, PROPERTIES_ERRORS.maxGuest.max),
	bedrooms: z
		.number(PROPERTIES_ERRORS.bedrooms.notNumber)
		.int(PROPERTIES_ERRORS.bedrooms.int)
		.min(0, PROPERTIES_ERRORS.bedrooms.min)
		.max(32_767, PROPERTIES_ERRORS.bedrooms.max),
	bathrooms: z
		.number(PROPERTIES_ERRORS.bathrooms.notNumber)
		.int(PROPERTIES_ERRORS.bathrooms.int)
		.min(0, PROPERTIES_ERRORS.bathrooms.min)
		.max(32_767, PROPERTIES_ERRORS.bathrooms.max),
	price: z.number(PROPERTIES_ERRORS.price.notNumber).min(0, PROPERTIES_ERRORS.price.min),
	minNights: z
		.number(PROPERTIES_ERRORS.minNights.notNumber)
		.int(PROPERTIES_ERRORS.minNights.int)
		.min(1, PROPERTIES_ERRORS.minNights.min)
		.max(32_767, PROPERTIES_ERRORS.minNights.max),
	maxNights: z
		.number(PROPERTIES_ERRORS.maxNights.notNumber)
		.int(PROPERTIES_ERRORS.maxNights.int)
		.min(1, PROPERTIES_ERRORS.maxNights.min)
		.max(32_767, PROPERTIES_ERRORS.maxNights.max),
	checkinTime: z.string().regex(/^\d{2}:\d{2}$/, PROPERTIES_ERRORS.checkinTime.format),
	checkoutTime: z.string().regex(/^\d{2}:\d{2}$/, PROPERTIES_ERRORS.checkoutTime.format),
	houseRules: z.string(PROPERTIES_ERRORS.houseRules.notString),
	hashedValue: z
		.string(PROPERTIES_ERRORS.hashedValue.notString)
		.length(64, PROPERTIES_ERRORS.hashedValue.length),
	isActive: z.boolean(PROPERTIES_ERRORS.isActive.notBoolean).optional(),
	blockChainExists: z.boolean(PROPERTIES_ERRORS.blockChainExists.notBoolean).optional(),
	imageKey: z.string(PROPERTIES_ERRORS.imageKey.notString),
});

export const propertyImageSchema = z
	.object({
		buffer: z
			.unknown()
			.refine(
				(value): value is Buffer => value instanceof Buffer,
				PROPERTIES_ERRORS.image.buffer,
			),
		filename: z.string().min(1, PROPERTIES_ERRORS.image.filename),
		mimetype: z
			.string()
			.refine(
				value => ['image/jpeg', 'image/png'].includes(value),
				PROPERTIES_ERRORS.image.mimetype,
			),
	})
	.refine(file => file.buffer.length <= 5 * 1024 * 1024, PROPERTIES_ERRORS.image.size);

export type Property = z.infer<typeof PropertySchema>;

export type PropertyWithHost = Property & { host: User };
