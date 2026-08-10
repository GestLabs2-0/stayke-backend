import { createHmac } from 'node:crypto';

import {
	CanActivate,
	ExecutionContext,
	Injectable,
	UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { FastifyRequest } from 'fastify';

export interface FastifyRequestWithRawBody extends FastifyRequest {
	rawBody?: Buffer;
}

@Injectable()
export class DiditWebhookGuard implements CanActivate {
	constructor(private readonly configService: ConfigService) {}

	canActivate(context: ExecutionContext): boolean {
		const request = context.switchToHttp().getRequest<FastifyRequestWithRawBody>();

		const signatureV2 = request.headers['x-signature-v2'] as string | undefined;
		const signatureSimple = request.headers['x-signature-simple'] as string | undefined;

		if (!signatureV2 && !signatureSimple) {
			throw new UnauthorizedException('Missing Didit signature header');
		}

		const rawBody = request.rawBody;

		if (!rawBody) {
			throw new UnauthorizedException('Missing raw body for signature verification');
		}

		const secret = this.configService.getOrThrow<string>('DIDIT_WEBHOOK_SECRET');
		const expectedSignature = createHmac('sha256', secret).update(rawBody).digest('hex');

		if (signatureV2 === expectedSignature) {
			return true;
		}

		if (signatureSimple === expectedSignature) {
			return true;
		}

		throw new UnauthorizedException('Invalid Didit webhook signature');
	}
}
