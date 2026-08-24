import {
	BadRequestException,
	Controller,
	Get,
	Inject,
	Param,
	ParseIntPipe,
	Query,
	UseGuards,
} from '@nestjs/common';
import {
	ApiOkResponse,
	ApiOperation,
	ApiParam,
	ApiQuery,
	ApiTags,
} from '@nestjs/swagger';
import type { Address } from '@solana/kit';

import { DisputeState, PenaltySeverity } from '@GestLabs2-0/stayke-disputes';
import { JwtAuthDynamicGuard } from '@/src/shared/guards/jwtAuthDynamic.guard.js';
import { ParseSolAddrPipe } from '@/src/shared/pipes/ParseSolAddr.pipe.js';
import { ApiErrorsWithNotFound } from '@/src/shared/swagger/decorators/apiErrorsWithNotFound.decorator.js';
import {
	buildPaginatedResponse,
	buildResponse,
} from '@/src/shared/utils/buildResponse.js';
import {
	DisputeResponseDto,
	PaginatedResponseDisputeDTO,
} from '../../app/schemas/disputes.schemas.js';
import { Judgement } from '../../entities/disputes.entity.js';
import type { ForManagingDisputes } from '../../ports/drivers/ForManagingDisputes.js';
import { FOR_MANAGING_DISPUTES } from '../../tokens.js';

@ApiTags('Disputes')
@Controller('disputes')
@UseGuards(JwtAuthDynamicGuard)
export class DisputesController {
	constructor(
		@Inject(FOR_MANAGING_DISPUTES)
		private readonly core: ForManagingDisputes,
	) {}

	@Get()
	@ApiOperation({
		summary: 'List disputes',
		description:
			'Retrieve a paginated list of disputes with optional filters by severity, judgement, parties and opening date.',
	})
	@ApiOkResponse({
		description: 'List of disputes',
		type: PaginatedResponseDisputeDTO,
	})
	@ApiQuery({
		name: 'severity',
		required: false,
		description: "Filter by penalty severity ('Low' | 'Medium' | 'High')",
	})
	@ApiQuery({
		name: 'judgement',
		required: false,
		description:
			"Filter by judgement ('GuestFavored' | 'HostFavored' | 'NoFaultFound' | 'MaliciousClaim')",
	})
	@ApiQuery({
		name: 'initiator',
		required: false,
		description: 'Wallet address of the party that opened the dispute',
	})
	@ApiQuery({
		name: 'accused',
		required: false,
		description: 'Wallet address of the party against whom the dispute was opened',
	})
	@ApiQuery({
		name: 'initiatedAtDate',
		required: false,
		description: 'Filter by opening date (YYYY-MM-DD)',
		example: '2024-05-31',
	})
	@ApiQuery({
		name: 'limit',
		required: false,
		description: 'Number of disputes to return (default: 10)',
		example: 10,
	})
	@ApiQuery({
		name: 'offset',
		required: false,
		description: 'Number of disputes to skip (default: 0)',
		example: 0,
	})
	@ApiQuery({
		name: 'state',
		required: false,
		description:
			'State of the dispute. Filter by ( OpenP2P | Escalated | ResolvedByP2P | ResolvedByAdmin | Closed )',
	})
	async list(
		@Query('severity') severity?: string,
		@Query('judgement') judgement?: string,
		@Query('initiator', new ParseSolAddrPipe('Address de initiator no es valida'))
		initiator?: Address,
		@Query('accused', new ParseSolAddrPipe('Address de accused no es valida'))
		accused?: Address,
		@Query('limit', new ParseIntPipe({ optional: true })) limit?: number,
		@Query('offset', new ParseIntPipe({ optional: true })) offset?: number,
		@Query('initiatedAtDate') initiatedAtDate?: string,
		@Query('state') state?: string,
	) {
		const safeLimit = limit !== undefined && limit > 0 ? Math.min(limit, 100) : 10;
		const safeOffset = offset !== undefined && offset >= 0 ? offset : 0;

		const parsedSeverity = severity !== undefined ? parseSeverity(severity) : undefined;
		if (severity !== undefined && parsedSeverity === undefined) {
			throw new BadRequestException(`Invalid penalty severity: ${severity}`);
		}

		const parsedJudgement =
			judgement !== undefined ? parseJudgement(judgement) : undefined;
		if (judgement !== undefined && parsedJudgement === undefined) {
			throw new BadRequestException(`Invalid judgement: ${judgement}`);
		}

		const parsedDate =
			initiatedAtDate !== undefined ? parseDate(initiatedAtDate) : undefined;

		const parsedState = state !== undefined ? parseState(state) : undefined;
		if (state !== undefined && parsedState === undefined) {
			throw new BadRequestException(`Invalid state: ${state}`);
		}

		const [disputes, total] = await this.core.getDisputes({
			severity: parsedSeverity,
			judgement: parsedJudgement,
			initiator,
			accused,
			initiatedAtDate: parsedDate,
			limit: safeLimit,
			offset: safeOffset,
			state: parsedState,
		});

		return buildPaginatedResponse(disputes, 'Disputes retrieved successfully', true, {
			limit: safeLimit,
			skip: safeOffset,
			total,
		});
	}

	@Get(':id')
	@ApiOperation({
		summary: 'Get a dispute by disputePda',
		description: 'Retrieve a single dispute by its on-chain PDA identifier.',
	})
	@ApiParam({
		name: 'id',
		description: "The dispute's on-chain PDA (44-character base58 string)",
		example: 'AbCdEfGhIjKlMnOpQrStUvWxYz1234567890abcdefgh',
	})
	@ApiOkResponse({
		description: 'Dispute found',
		type: DisputeResponseDto,
	})
	@ApiErrorsWithNotFound()
	async getOne(
		@Param('id', new ParseSolAddrPipe('Address de dispute no es valida'))
		id: Address,
	) {
		const dispute = await this.core.getDispute(id);
		return buildResponse(dispute, 'Dispute retrieved successfully', true);
	}
}

function parseSeverity(raw: string): PenaltySeverity | undefined {
	const value = (PenaltySeverity as Record<string, unknown>)[raw];
	return typeof value === 'number' ? (value as PenaltySeverity) : undefined;
}

function parseJudgement(raw: string): Judgement | undefined {
	const value = (Judgement as Record<string, unknown>)[raw];
	return typeof value === 'number' ? (value as Judgement) : undefined;
}

function parseDate(raw: string): Date | undefined {
	const date = new Date(raw);
	if (Number.isNaN(date.getTime())) {
		throw new BadRequestException(`Invalid initiatedAtDate: ${raw}`);
	}
	return date;
}

function parseState(raw: string): DisputeState | undefined {
	const value = (DisputeState as Record<string, unknown>)[raw];
	return typeof value === 'number' ? (value as DisputeState) : undefined;
}
