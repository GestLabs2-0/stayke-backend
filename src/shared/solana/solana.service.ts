import { Injectable } from '@nestjs/common';
import {
	Address,
	assertIsSignatureBytes,
	getBase58Encoder,
	getPublicKeyFromAddress,
	getUtf8Encoder,
	verifySignature,
} from '@solana/kit';

import type { ForSignatureVerifier } from './solana.interface.js';

// Se inyecta en los adapters driven que requieran verificación de firma Solana
@Injectable()
export class SolanaService implements ForSignatureVerifier {
	async verifySignatureLogin(
		userKey: Address,
		nonce: number,
		message: string,
		signature: string,
	): Promise<boolean> {
		const nonceMessage = `${message}${nonce}`;
		const publicKey = await getPublicKeyFromAddress(userKey);
		const messageBytes = getUtf8Encoder().encode(nonceMessage);
		const signatureBytes = getBase58Encoder().encode(signature);

		assertIsSignatureBytes(signatureBytes);

		return await verifySignature(publicKey, signatureBytes, messageBytes);
	}
}
