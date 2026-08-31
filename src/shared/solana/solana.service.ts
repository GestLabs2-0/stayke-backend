import { createHash } from 'node:crypto';

import { Inject, Injectable, InternalServerErrorException, Logger } from '@nestjs/common';
import type { SolanaSigner } from '@solana/keychain';
import {
	type Address,
	appendTransactionMessageInstruction,
	assertIsFullySignedTransaction,
	assertIsSendableTransaction,
	assertIsSignatureBytes,
	assertIsTransactionWithBlockhashLifetime,
	assertIsTransactionWithinSizeLimit,
	type Base58EncodedBytes,
	compileTransaction,
	createTransactionMessage,
	getAddressDecoder,
	getBase58Decoder,
	getBase58Encoder,
	getPublicKeyFromAddress,
	getSignatureFromTransaction,
	getStructDecoder,
	getUtf8Encoder,
	Instruction,
	isSolanaError,
	pipe,
	type Rpc,
	type RpcSubscriptions,
	SOLANA_ERROR__BLOCK_HEIGHT_EXCEEDED,
	SOLANA_ERROR__FAILED_TO_SEND_TRANSACTION,
	SOLANA_ERROR__JSON_RPC__SERVER_ERROR_SEND_TRANSACTION_PREFLIGHT_FAILURE,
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
import {
	decodeDisputeAccount,
	getDisputeAccountDiscriminatorBytes,
	STAYKE_DISPUTES_PROGRAM_ADDRESS,
} from '@GestLabs2-0/stayke-disputes';
import {
	decodeBooking,
	getBookingDiscriminatorBytes,
	getBookingStatusDecoder,
	STAYKE_ESCROW_PROGRAM_ADDRESS,
} from '@GestLabs2-0/stayke-escrow';
import type {
	CreateIdentityInput,
	CreateIdentityOutput,
	LinkIdentityInput,
	LinkIdentityOutput,
} from '@/src/types/solana.types.js';
import type {
	BookingStatusUpdatedEvent,
	DecodedBookingAccount,
	DecodedDisputeAccount,
	ForBookingStatusEventSubscriber,
	ForBookingSubscriber,
	ForDisputeSubscriber,
	ForIdentityOps,
	ForSignatureVerifier,
} from './solana.interface.js';

export const BOOKING_STATUS_UPDATED_DISCRIMINATOR = new Uint8Array([
	144, 252, 135, 47, 226, 78, 8, 47,
]);

export const bookingStatusUpdatedDecoder = getStructDecoder([
	['booking', getAddressDecoder()],
	['status', getBookingStatusDecoder()],
]);

@Injectable()
export class SolanaService
	implements
		ForSignatureVerifier,
		ForIdentityOps,
		ForBookingSubscriber,
		ForDisputeSubscriber,
		ForBookingStatusEventSubscriber
{
	private readonly sendAndConfirm: ReturnType<typeof sendAndConfirmTransactionFactory>;
	private readonly logger = new Logger(SolanaService.name);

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
		const inputBytes = Buffer.from(canonical, 'utf-8');
		const hash = createHash('sha256').update(inputBytes).digest();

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
		try {
			const signedTx = await this.buildAndSignTransaction(instruction);

			assertIsFullySignedTransaction(signedTx);
			assertIsTransactionWithBlockhashLifetime(signedTx);

			await this.sendAndConfirm(signedTx, {
				commitment: 'confirmed',
			});

			return signedTx;
		} catch (error) {
			this.logger.error('Solana transaction failed', this.formatSolanaError(error));
			throw new InternalServerErrorException(
				`Solana transaction failed: ${this.formatSolanaError(error)}`,
			);
		}
	}

	private sanitizeBigInt(obj: unknown): unknown {
		if (typeof obj === 'bigint') return obj.toString();
		if (Array.isArray(obj)) return obj.map(this.sanitizeBigInt);
		if (obj !== null && typeof obj === 'object') {
			return Object.fromEntries(
				Object.entries(obj).map(([k, v]) => [k, this.sanitizeBigInt(v)]),
			);
		}
		return obj;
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

		const signedTx = await signTransactionWithSigners([this.signer], tx);
		assertIsTransactionWithinSizeLimit(signedTx);
		assertIsSendableTransaction(signedTx);

		return signedTx;
	}

	async *subscribeToBookingChanges(
		abortSignal: AbortSignal,
	): AsyncIterable<DecodedBookingAccount> {
		const discriminator = getBase58Decoder().decode(
			getBookingDiscriminatorBytes(),
		) as Base58EncodedBytes;

		const notifications = await this.rpcSubscriptions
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
			// TODO: should we consider handling decoding in other task maybe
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

	async *subscribeToDisputeChanges(
		abortSignal: AbortSignal,
	): AsyncIterable<DecodedDisputeAccount> {
		const discriminator = getBase58Decoder().decode(
			getDisputeAccountDiscriminatorBytes(),
		) as Base58EncodedBytes;

		const notifications = await this.rpcSubscriptions
			.programNotifications(STAYKE_DISPUTES_PROGRAM_ADDRESS, {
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

			const dispute = decodeDisputeAccount({
				address: pubkey,
				data: bytes,
				executable: account.executable,
				lamports: account.lamports,
				programAddress: account.owner,
				space: account.space,
			});

			yield { address: pubkey, data: dispute.data };
		}
	}

	async *subscribeToBookingStatusEvents(
		abortSignal: AbortSignal,
	): AsyncIterable<BookingStatusUpdatedEvent> {
		const notifications = await this.rpcSubscriptions
			.logsNotifications(
				{ mentions: [STAYKE_ESCROW_PROGRAM_ADDRESS] },
				{ commitment: 'confirmed' },
			)
			.subscribe({ abortSignal });

		for await (const notification of notifications) {
			const { logs, err } = notification.value;
			if (err) continue;

			for (const log of logs) {
				if (!log.startsWith('Program data: ')) continue;
				const rawData = log.slice('Program data: '.length).trim();
				try {
					const bytes = new Uint8Array(Buffer.from(rawData, 'base64'));
					if (bytes.length < BOOKING_STATUS_UPDATED_DISCRIMINATOR.length) continue;

					const matches = BOOKING_STATUS_UPDATED_DISCRIMINATOR.every(
						(byte, index) => bytes[index] === byte,
					);
					if (!matches) continue;

					const payloadBytes = bytes.subarray(
						BOOKING_STATUS_UPDATED_DISCRIMINATOR.length,
					);
					const decoded = bookingStatusUpdatedDecoder.decode(payloadBytes);
					yield decoded;
				} catch (error) {
					const message = error instanceof Error ? error.message : JSON.stringify(error);
					this.logger.warn(`Failed to decode BookingStatusUpdated event: ${message}`);
				}
			}
		}
	}

	private formatSolanaError(error: unknown): string {
		if (!isSolanaError(error)) {
			return error instanceof Error ? error.message : String(error);
		}

		const context = (error as { context?: { __code?: number } }).context;
		const safeContext = this.sanitizeBigInt(context);

		if (isSolanaError(error, SOLANA_ERROR__BLOCK_HEIGHT_EXCEEDED)) {
			return `Blockhash expired. Context: ${JSON.stringify(safeContext)}`;
		}

		if (
			isSolanaError(
				error,
				SOLANA_ERROR__JSON_RPC__SERVER_ERROR_SEND_TRANSACTION_PREFLIGHT_FAILURE,
			)
		) {
			return `Transaction preflight failed. Context: ${JSON.stringify(safeContext)}`;
		}

		if (isSolanaError(error, SOLANA_ERROR__FAILED_TO_SEND_TRANSACTION)) {
			return `Failed to send transaction. Context: ${JSON.stringify(safeContext)}`;
		}

		return `Solana error code ${context?.__code ?? 'unknown'}: ${error.message}`;
	}
}
