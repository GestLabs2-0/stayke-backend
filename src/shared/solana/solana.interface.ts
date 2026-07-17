import type { Address } from '@solana/kit';

export interface ForSignatureVerifier {
	verifySignatureLogin(
		userKey: Address,
		nonce: number,
		message: string,
		signature: string,
	): Promise<boolean>;
}
