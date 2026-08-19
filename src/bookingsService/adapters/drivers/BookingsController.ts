import { Controller, Get, Inject, Param, ParseIntPipe, Query } from '@nestjs/common';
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
	@ApiOkResponse({ description: 'List of bookings' })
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

		const [bookings, total] = await this.core.getBookings({
			host,
			guest,
			status: status as BookingStatus | undefined,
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
