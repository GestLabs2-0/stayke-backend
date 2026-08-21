import {
	BadRequestException,
	Controller,
	Get,
	Inject,
	Param,
	ParseIntPipe,
	Query,
} from '@nestjs/common';
import {
	ApiOkResponse,
	ApiOperation,
	ApiParam,
	ApiQuery,
	ApiTags,
} from '@nestjs/swagger';
import type { Address } from '@solana/kit';

import { BookingStatus } from '@GestLabs2-0/stayke-escrow';
import { ParseSolAddrPipe } from '@/src/shared/pipes/ParseSolAddr.pipe.js';
import { ApiErrorsWithNotFound } from '@/src/shared/swagger/decorators/apiErrorsWithNotFound.decorator.js';
import {
	buildPaginatedResponse,
	buildResponse,
} from '@/src/shared/utils/buildResponse.js';
import {
	BookedDatesQueryDto,
	BookedDatesResponseDto,
} from '../../app/schemas/BookedDates.js';
import { PaginatedResponseBookingRelationsDTO } from '../../app/schemas/Booking.js';
import type { ForManagingBookings } from '../../ports/drivers/ForManagingBookings.js';
import { FOR_MANAGING_BOOKINGS } from '../../tokens.js';

@ApiTags('Bookings')
@Controller('bookings')
export class BookingsController {
	constructor(
		@Inject(FOR_MANAGING_BOOKINGS)
		private readonly core: ForManagingBookings,
	) {}

	@Get()
	@ApiOperation({
		summary: 'List all bookings',
		description: 'Retrieve a paginated list of bookings with optional filters.',
	})
	@ApiOkResponse({
		description: 'List of bookings',
		type: PaginatedResponseBookingRelationsDTO,
	})
	@ApiQuery({
		name: 'host',
		required: false,
		description: 'Filter by host wallet address',
	})
	@ApiQuery({
		name: 'guest',
		required: false,
		description: 'Filter by guest wallet address',
	})
	@ApiQuery({
		name: 'status',
		required: false,
		description:
			"Filter by booking status ('Pending' | 'HostAccepted' | 'Active' | 'ReviewCompleted' | 'Completed' | 'Cancelled' | 'Disputed' | 'DisputeResolved' | 'DisputeRejected')",
	})
	@ApiQuery({
		name: 'checkIn',
		required: false,
		description: 'Filter by check-in date (unix timestamp)',
	})
	@ApiQuery({
		name: 'checkOut',
		required: false,
		description: 'Filter by check-out date (unix timestamp)',
	})
	@ApiQuery({
		name: 'limit',
		required: false,
		description: 'Number of bookings to return (default: 10)',
		example: 10,
	})
	@ApiQuery({
		name: 'offset',
		required: false,
		description: 'Number of bookings to skip (default: 0)',
		example: 0,
	})
	async list(
		@Query('host', new ParseSolAddrPipe('Address de host no es valida'))
		host?: Address,
		@Query('guest', new ParseSolAddrPipe('Address de guest no es valida'))
		guest?: Address,
		@Query('status') status?: string,
		@Query('checkIn', new ParseIntPipe({ optional: true })) checkIn?: number,
		@Query('checkOut', new ParseIntPipe({ optional: true })) checkOut?: number,
		@Query('limit', new ParseIntPipe({ optional: true })) limit?: number,
		@Query('offset', new ParseIntPipe({ optional: true })) offset?: number,
	) {
		const safeLimit = limit !== undefined && limit > 0 ? Math.min(limit, 100) : 10;
		const safeOffset = offset !== undefined && offset >= 0 ? offset : 0;

		const parsedStatus = status !== undefined ? parseBookingStatus(status) : undefined;
		if (status !== undefined && parsedStatus === undefined) {
			throw new BadRequestException(`Invalid booking status: ${status}`);
		}

		const [bookings, total] = await this.core.getBookings({
			host,
			guest,
			status: parsedStatus,
			checkIn,
			checkOut,
			limit: safeLimit,
			offset: safeOffset,
		});

		return buildPaginatedResponse(bookings, 'Bookings retrieved successfully', true, {
			limit: safeLimit,
			skip: safeOffset,
			total,
		});
	}

	@Get('booked-dates')
	@ApiOperation({
		summary: 'Get booked dates',
		description:
			'Returns the dates occupied by non-cancelled bookings of a property. ' +
			'By default the window spans from now to 6 months forward.',
	})
	@ApiOkResponse({
		description: 'Booked dates retrieved',
		type: BookedDatesResponseDto,
	})
	@ApiQuery({
		name: 'property',
		required: true,
		description: "The property's Solana address",
		example: '9fYLFVoVqwH37C3dyPi6cpeobfbQ2jtLpN5HgAYDDdkm',
	})
	@ApiQuery({
		name: 'from',
		required: false,
		description: 'Start date of the window (YYYY-MM-DD). Default: today',
		example: '2024-05-31',
	})
	@ApiQuery({
		name: 'to',
		required: false,
		description: 'End date of the window (YYYY-MM-DD). Default: from + 6 months',
		example: '2024-11-30',
	})
	async getBookedDates(@Query() query: BookedDatesQueryDto) {
		const dates = await this.core.getBookedDates(
			query.property,
			query.from !== undefined ? new Date(query.from) : undefined,
			query.to !== undefined ? new Date(query.to) : undefined,
		);
		return buildResponse(dates, 'Booked dates retrieved successfully', true);
	}

	@Get(':idPda')
	@ApiOperation({
		summary: 'Get a booking by idPda',
		description: 'Retrieve a single booking by its on-chain PDA identifier.',
	})
	@ApiParam({
		name: 'idPda',
		description: "The booking's on-chain PDA (44-character base58 string)",
		example: 'AbCdEfGhIjKlMnOpQrStUvWxYz1234567890abcdefgh',
	})
	@ApiOkResponse({ description: 'Booking found' })
	@ApiErrorsWithNotFound()
	async getOne(
		@Param('idPda', new ParseSolAddrPipe('Address de booking no es valida'))
		idPda: Address,
	) {
		const booking = await this.core.getOneBooking(idPda);
		return buildResponse(booking, 'Booking retrieved successfully', true);
	}
}

function parseBookingStatus(raw: string): BookingStatus | undefined {
	const value = (BookingStatus as Record<string, unknown>)[raw];
	return typeof value === 'number' ? (value as BookingStatus) : undefined;
}
