import { Body, Controller, Inject, Post, UseGuards } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';

import { CurrentUser } from '@/shared/decorators/currentUser.decorator.js';
import { JwtAuthGuard } from '@/shared/guards/jwtAuth.guard.js';
import { buildResponse } from '@/src/shared/utils/buildResponse.js';
import type { ForManagingVerification } from '../../ports/drivers/ForManagingVerification.js';
import { FOR_MANAGING_VERIFICATION } from '../../tokens.js';
import { DiditWebhookDto } from './verify.dtos.js';

@ApiTags('Verification')
@Controller('verification')
export class VerifyController {
	constructor(
		@Inject(FOR_MANAGING_VERIFICATION)
		private readonly core: ForManagingVerification,
	) {}

	@Post()
	@SkipThrottle()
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
		const doc = body.decision.id_verifications[0];

		const result = await this.core.processWebhook(body.session_id, body.vendor_data, {
			country: doc.issuing_state,
			docType: doc.document_type,
			docNumber: doc.document_number,
		});

		return buildResponse(result, 'Webhook processed successfully', true);
	}

	@Post('start')
	@UseGuards(JwtAuthGuard)
	@ApiOperation({
		summary: 'Start KYC verification',
		description:
			'Creates a Didit verification session for the authenticated user and returns the session URL.',
	})
	@ApiOkResponse({
		description: 'Verification session created',
	})
	async start(@CurrentUser() user: { address: string }) {
		const result = await this.core.startVerification(user.address);
		return buildResponse(result, 'Verification session created', true);
	}

	@Post('progress')
	@UseGuards(JwtAuthGuard)
	@ApiOperation({
		summary: 'Get verification progress',
		description: 'Returns the current verification status for the authenticated user.',
	})
	@ApiOkResponse({
		description: 'Verification progress retrieved',
	})
	async progress(@CurrentUser() user: { address: string }) {
		const result = await this.core.getProgress(user.address);
		return buildResponse(result, 'Verification progress retrieved', true);
	}
}
