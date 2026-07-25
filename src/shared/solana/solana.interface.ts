import type { Address } from '@solana/kit';

import type {
	CreateIdentityInput,
	CreateIdentityOutput,
	LinkIdentityInput,
	LinkIdentityOutput,
} from '@/src/types/solana.types.js';

export interface ForSignatureVerifier {
	verifySignatureLogin(
		userKey: Address,
		nonce: number,
		message: string,
		signature: string,
	): Promise<boolean>;
}

export interface ForIdentityCreator {
	createIdentity(input: CreateIdentityInput): Promise<CreateIdentityOutput>;
}

export interface ForIdentityLinker {
	linkIdentity(input: LinkIdentityInput): Promise<LinkIdentityOutput>;
}
