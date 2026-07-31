import { createHash } from 'node:crypto';

import { Inject, Injectable } from '@nestjs/common';
import type { SolanaSigner } from '@solana/keychain';
import {
	Address,
	appendTransactionMessageInstruction,
	assertIsFullySignedTransaction,
	assertIsSendableTransaction,
	assertIsSignatureBytes,
	assertIsTransactionWithBlockhashLifetime,
	assertIsTransactionWithinSizeLimit,
	compileTransaction,
	createTransactionMessage,
	getBase58Encoder,
	getPublicKeyFromAddress,
	getSignatureFromTransaction,
	getUtf8Encoder,
	Instruction,
	pipe,
	type Rpc,
	type RpcSubscriptions,
	type SolanaRpcApiDevnet,
	type SolanaRpcSubscriptionsApi,
	sendAndConfirmTransactionFactory,
	setTransactionMessageFeePayerSigner,
	setTransactionMessageLifetimeUsingBlockhash,
	signTransactionWithSigners,
	verifySignature,
} from '@solana/kit';

import {
	findUserProfilePda,
	getInitIdentityInstructionAsync,
	getLinkIdentityInstructionAsync,
} from '@GestLabs2-0/stayke-core';
import type {
	CreateIdentityInput,
	CreateIdentityOutput,
	LinkIdentityInput,
	LinkIdentityOutput,
} from '@/src/types/solana.types.js';
import type { ForIdentityOps, ForSignatureVerifier } from './solana.interface.js';

@Injectable()
export class SolanaService implements ForSignatureVerifier, ForIdentityOps {
	private readonly sendAndConfirm: ReturnType<typeof sendAndConfirmTransactionFactory>;

	constructor(
		@Inject('SOLANA_RPC') readonly rpc: Rpc<SolanaRpcApiDevnet>,
		@Inject('SOLANA_RPC_SUBSCRIPTIONS')
		readonly rpcSubscriptions: RpcSubscriptions<SolanaRpcSubscriptionsApi>,
		@Inject('SOLANA_KEYPAIR_SIGNER') readonly signer: SolanaSigner,
	) {
		this.sendAndConfirm = sendAndConfirmTransactionFactory({
			rpc: this.rpc,
			rpcSubscriptions: this.rpcSubscriptions,
		});
	}

	async createIdentity(input: CreateIdentityInput): Promise<CreateIdentityOutput> {
		const canonical = `${input.country}:${input.docType}:${input.docNumber}`;
		const hash = createHash('sha256').update(canonical).digest();
		const instruction = await getInitIdentityInstructionAsync({
			payer: this.signer,
			authority: this.signer,
			id: hash,
		});

		const signedTx = await this.sendTransaction(instruction);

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
			payer: this.signer,
			authority: this.signer,
			userProfile: userProfilePda,
			id: input.id,
		});

		const signedTx = await this.sendTransaction(instruction);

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

	private async sendTransaction(instruction: Instruction) {
		const signedTx = await this.buildAndSignTransaction(instruction);

		assertIsFullySignedTransaction(signedTx);
		assertIsTransactionWithBlockhashLifetime(signedTx);

		await this.sendAndConfirm(signedTx, {
			commitment: 'confirmed',
		});
		return signedTx;
	}

	private async buildAndSignTransaction(instruction: Instruction) {
		const { value: blockhash } = await this.rpc.getLatestBlockhash().send();
		const tx = pipe(
			createTransactionMessage({ version: 0 }),
			tx => setTransactionMessageFeePayerSigner(this.signer, tx),
			tx => setTransactionMessageLifetimeUsingBlockhash(blockhash, tx),
			tx => appendTransactionMessageInstruction(instruction, tx),
			tx => compileTransaction(tx),
		);

		assertIsTransactionWithinSizeLimit(tx);
		assertIsSendableTransaction(tx);
		return await signTransactionWithSigners([this.signer], tx);
	}
}
