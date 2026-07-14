import { Injectable } from '@nestjs/common';
import { address, getPublicKeyFromAddress, getUtf8Encoder, getBase58Decoder, verifySignature } from '@solana/kit';

// Se inyecta en los adapters driven que requieran verificación de firma Solana
@Injectable()
export class SolanaService {
  async verifySignatureLogin(
    userKey: string,
    nonce: number,
    message: string,
    signature: string,
  ): Promise<boolean> {
    const addr = address(userKey);
    const publicKey = await getPublicKeyFromAddress(addr);
    const messageBytes = getUtf8Encoder().encode(message);
    const signatureBytes = getBase58Decoder().decode(signature);
    return await verifySignature(publicKey, signatureBytes, messageBytes);
  }
}
