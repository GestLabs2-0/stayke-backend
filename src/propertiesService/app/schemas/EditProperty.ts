import { z } from 'zod';

import type { UploadableFile } from '@/src/types/storage.types.js';
import { propertyImageSchema } from './Property.js';
import { PROPERTIES_ERRORS } from './schemaValidationErrors.js';

// TODO: como calajos se edita la imagen
export const EditPropertySchema = z.object({
	title: z
		.string(PROPERTIES_ERRORS.title.notString)
		.max(255, PROPERTIES_ERRORS.title.max)
		.optional(),
	description: z.string(PROPERTIES_ERRORS.description.notString).optional(),
	propertyType: z
		.enum(['casa', 'apto', 'cabaña', 'otro'], PROPERTIES_ERRORS.propertyType.invalid)
		.optional(),
	countryCode: z
		.string(PROPERTIES_ERRORS.countryCode.notString)
		.length(2, PROPERTIES_ERRORS.countryCode.length)
		.optional(),
	city: z
		.string(PROPERTIES_ERRORS.city.notString)
		.max(100, PROPERTIES_ERRORS.city.max)
		.optional(),
	state: z
		.string(PROPERTIES_ERRORS.state.notString)
		.max(100, PROPERTIES_ERRORS.state.max)
		.optional(),
	address: z.string(PROPERTIES_ERRORS.address.notString).optional(),
	addressHint: z.string(PROPERTIES_ERRORS.addressHint.notString).optional(),
	latitude: z.coerce
		.number(PROPERTIES_ERRORS.latitude.notNumber)
		.min(-90, PROPERTIES_ERRORS.latitude.min)
		.max(90, PROPERTIES_ERRORS.latitude.max)
		.optional(),
	longitude: z.coerce
		.number(PROPERTIES_ERRORS.longitude.notNumber)
		.min(-180, PROPERTIES_ERRORS.longitude.min)
		.max(180, PROPERTIES_ERRORS.longitude.max)
		.optional(),
	maxGuest: z.coerce
		.number(PROPERTIES_ERRORS.maxGuest.notNumber)
		.int(PROPERTIES_ERRORS.maxGuest.int)
		.min(1, PROPERTIES_ERRORS.maxGuest.min)
		.max(32_767, PROPERTIES_ERRORS.maxGuest.max)
		.optional(),
	bedrooms: z.coerce
		.number(PROPERTIES_ERRORS.bedrooms.notNumber)
		.int(PROPERTIES_ERRORS.bedrooms.int)
		.min(0, PROPERTIES_ERRORS.bedrooms.min)
		.max(32_767, PROPERTIES_ERRORS.bedrooms.max)
		.optional(),
	bathrooms: z.coerce
		.number(PROPERTIES_ERRORS.bathrooms.notNumber)
		.int(PROPERTIES_ERRORS.bathrooms.int)
		.min(0, PROPERTIES_ERRORS.bathrooms.min)
		.max(32_767, PROPERTIES_ERRORS.bathrooms.max)
		.optional(),
	price: z.coerce
		.number(PROPERTIES_ERRORS.price.notNumber)
		.min(0, PROPERTIES_ERRORS.price.min)
		.optional(),
	minNights: z.coerce
		.number(PROPERTIES_ERRORS.minNights.notNumber)
		.int(PROPERTIES_ERRORS.minNights.int)
		.min(1, PROPERTIES_ERRORS.minNights.min)
		.max(32_767, PROPERTIES_ERRORS.minNights.max)
		.optional(),
	maxNights: z.coerce
		.number(PROPERTIES_ERRORS.maxNights.notNumber)
		.int(PROPERTIES_ERRORS.maxNights.int)
		.min(1, PROPERTIES_ERRORS.maxNights.min)
		.max(32_767, PROPERTIES_ERRORS.maxNights.max)
		.optional(),
	checkinTime: z
		.string()
		.regex(/^\d{2}:\d{2}$/, PROPERTIES_ERRORS.checkinTime.format)
		.optional(),
	checkoutTime: z
		.string()
		.regex(/^\d{2}:\d{2}$/, PROPERTIES_ERRORS.checkoutTime.format)
		.optional(),
	houseRules: z.string(PROPERTIES_ERRORS.houseRules.notString).optional(),
	isActive: z
		.preprocess(value => {
			if (value === 'true' || value === '1') return true;
			if (value === 'false' || value === '0') return false;
			return value;
		}, z.boolean(PROPERTIES_ERRORS.isActive.notBoolean))
		.optional(),
	imageKey: z.string(PROPERTIES_ERRORS.imageKey.notString).optional(),
	image: propertyImageSchema.optional(),
});

export type EditPropertyDto = Omit<z.infer<typeof EditPropertySchema>, 'image'> & {
	image?: UploadableFile;
};
