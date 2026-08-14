import {
	BadRequestException,
	Body,
	Controller,
	Inject,
	Post,
	UseGuards,
} from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import { CurrentUser } from '@/shared/decorators/currentUser.decorator.js';
import { JwtAuthDynamicGuard } from '@/src/shared/guards/jwtAuthDynamic.guard.js';
import { buildResponse } from '@/src/shared/utils/buildResponse.js';
import type { User } from '@/src/usersService/app/schemas/User.js';
import type { ForManagingVerification } from '../../ports/drivers/ForManagingVerification.js';
import { FOR_MANAGING_VERIFICATION } from '../../tokens.js';
import { DiditWebhookGuard } from './diditWebhook.guard.js';
import { DiditWebhookDto } from './verify.dtos.js';

@ApiTags('Verification')
@Controller('verification')
export class VerifyController {
	constructor(
		@Inject(FOR_MANAGING_VERIFICATION)
		private readonly core: ForManagingVerification,
	) {}

	@Post()
	@UseGuards(DiditWebhookGuard)
	@ApiOperation({
		summary: 'Didit webhook',
		description:
			'Receives KYC verification result from Didit. Creates Solana identity and links it to the user.',
	})
	@ApiBody({ type: DiditWebhookDto })
	@ApiOkResponse({
		description: 'Webhook processed successfully',
	})
	async handleWebhook(@Body() body: DiditWebhookDto) {
		if (!body.decision) {
			throw new BadRequestException('Missing decision in webhook payload');
		}

		const doc = body.decision.id_verifications[0];

		await this.core.processWebhook(body.session_id, body.vendor_data, body.status, {
			country: doc.issuing_state,
			docType: doc.document_type,
			docNumber: doc.document_number,
		});

		// Didit does not need a response body, only needs a status code 200 response
		return {};
	}

	@Post('start')
	@UseGuards(JwtAuthDynamicGuard)
	@ApiOperation({
		summary: 'Start KYC verification',
		description:
			'Creates a Didit verification session for the authenticated user and returns the session URL.',
	})
	@ApiOkResponse({
		description: 'Verification session created',
	})
	async start(@CurrentUser() user: User) {
		const result = await this.core.startVerification(user);
		return buildResponse(result, 'Verification session created', true);
	}

	@Post('progress')
	@UseGuards(JwtAuthDynamicGuard)
	@ApiOperation({
		summary: 'Get verification progress',
		description: 'Returns the current verification status for the authenticated user.',
	})
	@ApiOkResponse({
		description: 'Verification progress retrieved',
	})
	progress(@CurrentUser() user: User) {
		const result = {
			isVerified: user.isVerified,
			identity: user.identity || null,
			diditSessionStatus: user.diditSessionStatus,
		};
		return buildResponse(result, 'Verification progress retrieved', true);
	}
}
