import { createHash } from 'node:crypto';

import type {
	Address,
	KeyPairSigner,
	Rpc,
	RpcSubscriptions,
	SolanaRpcApiDevnet,
	SolanaRpcSubscriptionsApi,
} from '@solana/kit';

import { SolanaService } from '@/shared/solana/solana.service.js';
import { createMock, type Mock } from '@/tests/utils/mock.js';

// ═══ vi.mock solo para imports directos (inevitable) ═══
vi.mock('node:crypto', () => ({
	createHash: vi.fn(),
}));

vi.mock('@solana/kit', () => ({
	appendTransactionMessageInstruction: vi.fn((_ix, msg: unknown) => msg),
	assertIsSignatureBytes: vi.fn(),
	createTransactionMessage: vi.fn(({ version }: { version: number }) => ({
		version,
	})),
	getBase58Encoder: vi.fn(() => ({
		encode: vi.fn().mockReturnValue(new Uint8Array([4, 5, 6])),
	})),
	getPublicKeyFromAddress: vi.fn().mockResolvedValue({}),
	getSignatureFromTransaction: vi.fn(),
	getUtf8Encoder: vi.fn(() => ({
		encode: vi.fn().mockReturnValue(new Uint8Array([1, 2, 3])),
	})),
	pipe: (val: unknown, ...fns: Array<(v: unknown) => unknown>) =>
		fns.reduce((acc, fn) => fn(acc), val),
	sendAndConfirmTransactionFactory: vi.fn(() => vi.fn().mockResolvedValue(undefined)),
	setTransactionMessageFeePayerSigner: vi.fn((_, msg: unknown) => msg),
	setTransactionMessageLifetimeUsingBlockhash: vi.fn((_, msg: unknown) => msg),
	signTransactionMessageWithSigners: vi.fn((msg: unknown) => msg),
	verifySignature: vi.fn(),
}));

vi.mock('@GestLabs2-0/stayke-core', () => ({
	findUserProfilePda: vi.fn(),
	getInitIdentityInstructionAsync: vi.fn(),
	getLinkIdentityInstructionAsync: vi.fn(),
}));

const mockCreateHash = createHash as ReturnType<typeof vi.fn>;

// ═══ Fixtures ═══
const VALID_ADDRESS = '9fYLFVoVqwH37C3dyPi6cpeobfbQ2jtLpN5HgAYDDdkm';
const TEST_SIGNATURE =
	'5JqYfTo67JFtFZoqFBpFNRHJ2LbfGTNjNaekXyjRMZxoBqu3GqwpE6pdGRx83b4m8NME3fBEAfXTTGPfn1ZPPg7B';
const TEST_IDENTITY_PDA = '8vHeSbTz5kLXEDTFTtNEdVixr8H7oqNJWPRkyQMCCqyS';
const TEST_USER_PROFILE_PDA = 'BpRLT1eF2vGo5wD3hJ6kM9nPxQrStUvW7yZ8aBcD4fGh';

describe('SolanaService', () => {
	let service: SolanaService;
	// ═══ createMock para el constructor (mismo patrón que el proyecto) ═══
	let mockRpc: Mock<Rpc<SolanaRpcApiDevnet>>;
	let mockRpcSubscriptions: Mock<RpcSubscriptions<SolanaRpcSubscriptionsApi>>;
	let mockSigner: KeyPairSigner;

	beforeEach(async () => {
		vi.clearAllMocks();

		// ── createMock para dependencias inyectadas ──
		mockRpc = createMock<Rpc<SolanaRpcApiDevnet>>();
		mockRpcSubscriptions = createMock<RpcSubscriptions<SolanaRpcSubscriptionsApi>>();
		// KeyPairSigner usa branded types (Address) que createMock no resuelve
		mockSigner = { address: VALID_ADDRESS } as unknown as KeyPairSigner;

		// ── Happy-path defaults ──
		mockRpc.getLatestBlockhash.mockReturnValue({
			send: vi.fn().mockResolvedValue({
				value: {
					blockhash: 'H1v23vQKv4iYXMQAN1xSm5pN5imHx51jF75q1bLRTKBh',
					lastValidBlockHeight: 250_000_000n,
				},
			}),
		} as never);

		const {
			verifySignature,
			getSignatureFromTransaction,
			sendAndConfirmTransactionFactory,
		} = await import('@solana/kit');
		(verifySignature as ReturnType<typeof vi.fn>).mockResolvedValue(true);
		(getSignatureFromTransaction as ReturnType<typeof vi.fn>).mockReturnValue(
			TEST_SIGNATURE,
		);
		// Resetear factory al happy path (el constructor lo cachea)
		(sendAndConfirmTransactionFactory as ReturnType<typeof vi.fn>).mockReturnValue(
			vi.fn().mockResolvedValue(undefined),
		);

		const {
			findUserProfilePda,
			getInitIdentityInstructionAsync,
			getLinkIdentityInstructionAsync,
		} = await import('@GestLabs2-0/stayke-core');
		(findUserProfilePda as ReturnType<typeof vi.fn>).mockResolvedValue([
			TEST_USER_PROFILE_PDA,
		]);
		(getInitIdentityInstructionAsync as ReturnType<typeof vi.fn>).mockResolvedValue({
			accounts: [null, null, { address: TEST_IDENTITY_PDA }],
		});
		(getLinkIdentityInstructionAsync as ReturnType<typeof vi.fn>).mockResolvedValue({
			accounts: [null, null, null, { address: TEST_IDENTITY_PDA }],
		});

		// crypto
		const digestMock = vi.fn().mockReturnValue(new Uint8Array([1, 2, 3]));
		mockCreateHash.mockReturnValue({
			update: vi.fn().mockReturnValue({ digest: digestMock }),
		});

		service = new SolanaService(mockRpc, mockRpcSubscriptions, mockSigner);
	});

	// ─────────────────────────────────────────────────────────────────────
	// createIdentity
	// ─────────────────────────────────────────────────────────────────────
	describe('createIdentity', () => {
		it('debe hashear canonical y retornar signature, identityPda e id', async () => {
			const result = await service.createIdentity({
				country: 'AR',
				docType: 'DNI',
				docNumber: '12345678',
			});

			expect(mockCreateHash).toHaveBeenCalledWith('sha256');
			expect(result).toEqual({
				signature: TEST_SIGNATURE,
				identityPda: TEST_IDENTITY_PDA,
				id: new Uint8Array([1, 2, 3]),
			});
		});

		it('debe propagar errores del RPC', async () => {
			mockRpc.getLatestBlockhash.mockReturnValue({
				send: vi.fn().mockRejectedValue(new Error('RPC timeout')),
			} as never);

			await expect(
				service.createIdentity({
					country: 'AR',
					docType: 'DNI',
					docNumber: '12345678',
				}),
			).rejects.toThrow('RPC timeout');
		});

		it('debe propagar errores del sendAndConfirm', async () => {
			const { sendAndConfirmTransactionFactory: factory } = await import('@solana/kit');
			(factory as ReturnType<typeof vi.fn>).mockReturnValue(
				vi.fn().mockRejectedValue(new Error('Transaction failed')),
			);

			const svc = new SolanaService(mockRpc, mockRpcSubscriptions, mockSigner);

			await expect(
				svc.createIdentity({
					country: 'AR',
					docType: 'DNI',
					docNumber: '12345678',
				}),
			).rejects.toThrow('Transaction failed');
		});
	});

	// ─────────────────────────────────────────────────────────────────────
	// linkIdentity
	// ─────────────────────────────────────────────────────────────────────
	describe('linkIdentity', () => {
		const linkInput = {
			id: new Uint8Array([7, 8, 9]),
			authority: VALID_ADDRESS,
		};

		it('debe retornar signature, identityPda y userProfilePda', async () => {
			const result = await service.linkIdentity(linkInput);

			expect(result).toEqual({
				signature: TEST_SIGNATURE,
				identityPda: TEST_IDENTITY_PDA,
				userProfilePda: TEST_USER_PROFILE_PDA,
			});
		});

		it('debe propagar errores de findUserProfilePda', async () => {
			const { findUserProfilePda } = await import('@GestLabs2-0/stayke-core');
			(findUserProfilePda as ReturnType<typeof vi.fn>).mockRejectedValueOnce(
				new Error('Account not found'),
			);

			await expect(service.linkIdentity(linkInput)).rejects.toThrow('Account not found');
		});

		it('debe propagar errores de sendAndConfirm', async () => {
			const { sendAndConfirmTransactionFactory: factory } = await import('@solana/kit');
			(factory as ReturnType<typeof vi.fn>).mockReturnValue(
				vi.fn().mockRejectedValue(new Error('Send failed')),
			);

			const svc = new SolanaService(mockRpc, mockRpcSubscriptions, mockSigner);

			await expect(svc.linkIdentity(linkInput)).rejects.toThrow('Send failed');
		});
	});

	// ─────────────────────────────────────────────────────────────────────
	// verifySignatureLogin
	// ─────────────────────────────────────────────────────────────────────
	describe('verifySignatureLogin', () => {
		const nonce = 1_234_567_890;
		const message = 'Stayke Auth - Nonce: ';

		it('debe retornar true cuando la firma es válida', async () => {
			const result = await service.verifySignatureLogin(
				VALID_ADDRESS as Address,
				nonce,
				message,
				'any-sig',
			);

			expect(result).toBe(true);
		});

		it('debe retornar false cuando la firma NO es válida', async () => {
			const { verifySignature } = await import('@solana/kit');
			(verifySignature as ReturnType<typeof vi.fn>).mockResolvedValueOnce(false);

			const result = await service.verifySignatureLogin(
				VALID_ADDRESS as Address,
				nonce,
				message,
				'bad-sig',
			);

			expect(result).toBe(false);
		});

		it('debe propagar errores de assertIsSignatureBytes (firma mal formada)', async () => {
			const { assertIsSignatureBytes } = await import('@solana/kit');
			(assertIsSignatureBytes as ReturnType<typeof vi.fn>).mockImplementationOnce(() => {
				throw new Error('Invalid signature bytes');
			});

			await expect(
				service.verifySignatureLogin(
					VALID_ADDRESS as Address,
					nonce,
					message,
					'malformed',
				),
			).rejects.toThrow('Invalid signature bytes');
		});

		it('debe propagar errores de verifySignature', async () => {
			const { verifySignature } = await import('@solana/kit');
			(verifySignature as ReturnType<typeof vi.fn>).mockRejectedValueOnce(
				new Error('Crypto error'),
			);

			await expect(
				service.verifySignatureLogin(VALID_ADDRESS as Address, nonce, message, 'any-sig'),
			).rejects.toThrow('Crypto error');
		});
	});
});
