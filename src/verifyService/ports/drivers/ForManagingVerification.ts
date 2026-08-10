import type { VerificationDoc } from '@/src/types/verification.types.js';
import { User } from '@/src/usersService/app/schemas/User.js';
import type { VerificationSession } from '../../app/schemas/VerificationSession.js';

export interface ForManagingVerification {
	startVerification(user: User): Promise<VerificationSession>;
	processWebhook(
		sessionId: string,
		vendorData: string | null,
		status: string,
		doc: VerificationDoc,
	): Promise<void>;
}
