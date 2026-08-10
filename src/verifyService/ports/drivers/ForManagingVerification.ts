import type { VerificationDoc } from '@/src/types/verification.types.js';
import { User } from '@/src/usersService/app/schemas/User.js';
import type { VerificationSession } from '../../app/schemas/VerificationSession.js';
import type { VerifyProgress } from '../../app/schemas/VerifyProgress.js';

export interface ForManagingVerification {
	startVerification(user: User): Promise<VerificationSession>;
	processWebhook(
		sessionId: string,
		vendorData: string,
		doc: VerificationDoc,
	): Promise<VerifyProgress>;
}
