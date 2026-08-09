import { Injectable } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';

@Injectable()
export class CustomThrottlerGuard extends ThrottlerGuard {
	// biome-ignore lint/suspicious/noExplicitAny: matching parent ThrottlerGuard.getTracker signature
	// biome-ignore lint/suspicious/useAwait: overriding async parent method, no DB/IO needed
	protected async getTracker(req: Record<string, any>): Promise<string> {
		// biome-ignore lint/suspicious/noExplicitAny: req.user shape varies by Passport strategy
		const user = req.user as Record<string, any> | undefined;

		if (user?.sub) {
			return `admin:${user.sub}`;
		}

		if (user?.address) {
			return `user:${user.address}`;
		}

		return req.ip as string;
	}
}
