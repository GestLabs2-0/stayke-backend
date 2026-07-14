import { Injectable } from "@nestjs/common";
import {
  Address,
  getBase58Decoder,
  getPublicKeyFromAddress,
  getUtf8Encoder,
  verifySignature,
} from "@solana/kit";

// Se inyecta en los adapters driven que requieran verificación de firma Solana
@Injectable()
export class SolanaService {
  async verifySignatureLogin(
    userKey: Address,
    nonce: number,
    message: string,
    signature: string,
  ): Promise<boolean> {
    const nonceMessage = `${message}${nonce}`;
    const publicKey = await getPublicKeyFromAddress(userKey);
    const messageBytes = getUtf8Encoder().encode(nonceMessage);
    const signatureBytes = getBase58Decoder().decode(signature);
    return await verifySignature(publicKey, signatureBytes, messageBytes);
  }
}
