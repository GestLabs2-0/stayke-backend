import { createZodDto } from 'nestjs-zod';
import z from 'zod';

import {
	DisputeParty,
	DisputeState,
	PenaltySeverity,
} from '@GestLabs2-0/stayke-disputes';
import { BookingSchema } from '@/src/bookingsService/app/schemas/Booking.js';
import {
	apiResponseSchema,
	paginatedResponseSchema,
} from '@/src/shared/swagger/schemas/apiResponse.schema.js';
import { zodSolanaAddress } from '@/src/shared/zodCustom/zodSolanaAddress.js';
import { Judgement } from '../../entities/disputes.entity.js';

export const disputeSchema = z.object({
	disputePda: zodSolanaAddress('disputePda', 'Solo se aceptan 44 caracteres maximo'),
	bookingPda: zodSolanaAddress('bookingPda', 'Solo se aceptan 44 caracteres maximo'),
	booking: BookingSchema,
	openedBy: z.enum(DisputeParty),
	openedAt: z.number().int(),
	openedAtDate: z.preprocess(
		val => (val instanceof Date ? val.toISOString() : val),
		z.iso.date('Fecha de apertura incorrecta'),
	),
	judgement: z.enum(Judgement).nullable(),
	severity: z.enum(PenaltySeverity).nullable(),
	state: z.enum(DisputeState),
});

export type DisputeType = z.infer<typeof disputeSchema>;

export type DisputeUpsert = Pick<
	DisputeType,
	| 'disputePda'
	| 'bookingPda'
	| 'openedBy'
	| 'openedAt'
	| 'openedAtDate'
	| 'judgement'
	| 'state'
	| 'severity'
>;

export class DisputeResponseDto extends createZodDto(apiResponseSchema(disputeSchema)) {}

export class PaginatedResponseDisputeDTO extends createZodDto(
	paginatedResponseSchema(disputeSchema),
) {}

export interface DisputesFilter {
	severity?: PenaltySeverity;
	judgement?: Judgement;
	state?: DisputeState;
	initiator?: string;
	accused?: string;
	limit: number;
	offset: number;
	initiatedAtDate?: Date;
}
