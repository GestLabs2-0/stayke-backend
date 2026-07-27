import type { VerificationDoc } from '@/src/types/verification.types.js';
import type { VerificationSession } from '../../app/schemas/VerificationSession.js';
import type { VerifyProgress } from '../../app/schemas/VerifyProgress.js';

export interface ForManagingVerification {
	startVerification(owner: string): Promise<VerificationSession>;
	processWebhook(
		sessionId: string,
		vendorData: string,
		doc: VerificationDoc,
	): Promise<VerifyProgress>;
	getProgress(owner: string): Promise<VerifyProgress>;
}
