import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

import { apiResponseSchema } from '@/src/shared/swagger/schemas/apiResponse.schema.js';
import { zodSolanaAddress } from '@/src/shared/zodCustom/zodSolanaAddress.js';

/**
 * Fecha en formato ISO (YYYY-MM-DD).
 * z.iso.date() no emite un `Date` sino la cadena YYYY-MM-DD, lo que permite
 * que Swagger la documente como string con format: date (z.date no lo soporta).
 * El preprocess normaliza un Date a esa cadena antes de validar.
 */
export const bookableDateSchema = z.preprocess(
	val => (val instanceof Date ? val.toISOString().slice(0, 10) : val),
	z.iso.date(),
);

export const BookedDatesQuerySchema = z.object({
	property: zodSolanaAddress('property', 'property debe tener maximo 44 caracteres'),
	from: bookableDateSchema.optional(),
	to: bookableDateSchema.optional(),
});

export const BookedDateSchema = z.object({
	checkIn: bookableDateSchema,
	checkOut: bookableDateSchema,
});

export const BookedDatesResponseSchema = apiResponseSchema(z.array(BookedDateSchema));

export class BookedDatesQueryDto extends createZodDto(BookedDatesQuerySchema) {}
export class BookedDatesResponseDto extends createZodDto(BookedDatesResponseSchema) {}
