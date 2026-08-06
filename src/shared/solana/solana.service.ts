import { createHash } from 'node:crypto';

import { Inject, Injectable } from '@nestjs/common';
import {
	type Address,
	appendTransactionMessageInstruction,
	assertIsSignatureBytes,
	type Base58EncodedBytes,
	createTransactionMessage,
	getBase58Decoder,
	getBase58Encoder,
	getPublicKeyFromAddress,
	getSignatureFromTransaction,
	getUtf8Encoder,
	type KeyPairSigner,
	pipe,
	type Rpc,
	type RpcSubscriptions,
	type SolanaRpcApiDevnet,
	type SolanaRpcSubscriptionsApi,
	sendAndConfirmTransactionFactory,
	setTransactionMessageFeePayerSigner,
	setTransactionMessageLifetimeUsingBlockhash,
	signTransactionMessageWithSigners,
	verifySignature,
} from '@solana/kit';

import {
	findUserProfilePda,
	getInitIdentityInstructionAsync,
	getLinkIdentityInstructionAsync,
} from '@GestLabs2-0/stayke-core';
import {
	decodeBooking,
	getBookingDiscriminatorBytes,
	STAYKE_ESCROW_PROGRAM_ADDRESS,
} from '@GestLabs2-0/stayke-escrow';
import type {
	CreateIdentityInput,
	CreateIdentityOutput,
	LinkIdentityInput,
	LinkIdentityOutput,
} from '@/src/types/solana.types.js';
import type {
	DecodedBookingAccount,
	ForBookingSubscriber,
	ForIdentityOps,
	ForSignatureVerifier,
} from './solana.interface.js';

@Injectable()
export class SolanaService
	implements ForSignatureVerifier, ForIdentityOps, ForBookingSubscriber
{
	private readonly _sendAndConfirm: ReturnType<typeof sendAndConfirmTransactionFactory>;

	constructor(
		@Inject('SOLANA_RPC') readonly _rpc: Rpc<SolanaRpcApiDevnet>,
		@Inject('SOLANA_RPC_SUBSCRIPTIONS')
		readonly _rpcSubscriptions: RpcSubscriptions<SolanaRpcSubscriptionsApi>,
		@Inject('SOLANA_KEYPAIR_SIGNER') readonly _signer: KeyPairSigner,
	) {
		this._sendAndConfirm = sendAndConfirmTransactionFactory({
			rpc: this._rpc,
			rpcSubscriptions: this._rpcSubscriptions,
		});
	}

	async createIdentity(input: CreateIdentityInput): Promise<CreateIdentityOutput> {
		const canonical = `${input.country}:${input.docType}:${input.docNumber}`;
		const hash = createHash('sha256').update(canonical).digest();
		const instruction = await getInitIdentityInstructionAsync({
			payer: this._signer,
			authority: this._signer,
			id: hash,
		});

		const signedTx = await this._sendTransaction(instruction);

		return {
			signature: getSignatureFromTransaction(signedTx),
			identityPda: instruction.accounts[2].address,
			id: hash,
		};
	}

	async linkIdentity(input: LinkIdentityInput): Promise<LinkIdentityOutput> {
		const [userProfilePda] = await findUserProfilePda({
			authority: input.authority as Address,
		});

		const instruction = await getLinkIdentityInstructionAsync({
			payer: this._signer,
			authority: this._signer,
			userProfile: userProfilePda,
			id: input.id,
		});

		const signedTx = await this._sendTransaction(instruction);

		return {
			signature: getSignatureFromTransaction(signedTx),
			identityPda: instruction.accounts[3].address,
			userProfilePda: userProfilePda,
		} as LinkIdentityOutput;
	}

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

	private async _sendTransaction(
		instruction: Parameters<typeof appendTransactionMessageInstruction>[0],
	) {
		const signedTx = await this._buildAndSignTransaction(instruction);
		await this._sendAndConfirm(signedTx as Parameters<typeof this._sendAndConfirm>[0], {
			commitment: 'confirmed',
		});
		return signedTx;
	}

	async *subscribeToBookingChanges(
		abortSignal: AbortSignal,
	): AsyncIterable<DecodedBookingAccount> {
		const discriminator = getBase58Decoder().decode(
			getBookingDiscriminatorBytes(),
		) as Base58EncodedBytes;

		const notifications = await this._rpcSubscriptions
			.programNotifications(STAYKE_ESCROW_PROGRAM_ADDRESS, {
				encoding: 'base64',
				filters: [
					{
						memcmp: {
							offset: 0n,
							encoding: 'base58',
							bytes: discriminator,
						},
					},
				],
			})
			.subscribe({ abortSignal });

		for await (const notification of notifications) {
			const { pubkey, account } = notification.value;
			const rawData = account.data[0];
			const bytes = new Uint8Array(Buffer.from(rawData, 'base64'));

			const booking = decodeBooking({
				address: pubkey,
				data: bytes,
				executable: account.executable,
				lamports: account.lamports,
				programAddress: account.owner,
				space: account.space,
			});

			yield booking;
		}
	}

	private async _buildAndSignTransaction(
		instruction: Parameters<typeof appendTransactionMessageInstruction>[0],
	) {
		const { value: blockhash } = await this._rpc.getLatestBlockhash().send();
		const txMessage = pipe(
			createTransactionMessage({ version: 0 }),
			msg => setTransactionMessageFeePayerSigner(this._signer, msg),
			msg => setTransactionMessageLifetimeUsingBlockhash(blockhash, msg),
			msg => appendTransactionMessageInstruction(instruction, msg),
		);
		return signTransactionMessageWithSigners(txMessage);
	}
}
