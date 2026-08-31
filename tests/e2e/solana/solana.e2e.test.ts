import { Test } from '@nestjs/testing';
import type { SolanaSigner } from '@solana/keychain';
import type {
	Address,
	Rpc,
	RpcSubscriptions,
	SolanaRpcApiDevnet,
	SolanaRpcSubscriptionsApi,
} from '@solana/kit';

import { SolanaModule } from '@/shared/solana/solana.module.js';
import { SolanaService } from '@/shared/solana/solana.service.js';

// ═══ vi.mock para imports directos (misma estrategia que el unit) ═══
vi.mock('node:crypto', () => ({
	createHash: vi.fn(() => ({
		update: vi.fn().mockReturnValue({
			digest: vi.fn().mockReturnValue(new Uint8Array([1, 2, 3])),
		}),
	})),
}));

vi.mock('@solana/kit', () => ({
	appendTransactionMessageInstruction: vi.fn((_ix, msg: unknown) => msg),
	assertIsFullySignedTransaction: vi.fn(),
	assertIsSendableTransaction: vi.fn(),
	assertIsSignatureBytes: vi.fn(),
	assertIsTransactionWithBlockhashLifetime: vi.fn(),
	assertIsTransactionWithinSizeLimit: vi.fn(),
	compileTransaction: vi.fn((msg: unknown) => msg),
	createTransactionMessage: vi.fn(({ version }: { version: number }) => ({ version })),
	getBase58Encoder: vi.fn(() => ({
		encode: vi.fn().mockReturnValue(new Uint8Array([4, 5, 6])),
	})),
	getAddressDecoder: vi.fn(() => ({
		decode: vi.fn().mockReturnValue('9fYLFVoVqwH37C3dyPi6cpeobfbQ2jtLpN5HgAYDDdkm'),
	})),
	getStructDecoder: vi.fn(() => ({
		decode: vi.fn().mockReturnValue({
			booking: '9fYLFVoVqwH37C3dyPi6cpeobfbQ2jtLpN5HgAYDDdkm',
			status: 2,
		}),
	})),
	getPublicKeyFromAddress: vi.fn().mockResolvedValue({}),
	getSignatureFromTransaction: vi.fn(),
	getUtf8Encoder: vi.fn(() => ({
		encode: vi.fn().mockReturnValue(new Uint8Array([1, 2, 3])),
	})),
	isSolanaError: vi.fn(() => false),
	pipe: (val: unknown, ...fns: Array<(v: unknown) => unknown>) =>
		fns.reduce((acc, fn) => fn(acc), val),
	SOLANA_ERROR__BLOCK_HEIGHT_EXCEEDED: 1,
	SOLANA_ERROR__FAILED_TO_SEND_TRANSACTION: 2,
	SOLANA_ERROR__JSON_RPC__SERVER_ERROR_SEND_TRANSACTION_PREFLIGHT_FAILURE: 3,
	sendAndConfirmTransactionFactory: vi.fn(() => vi.fn().mockResolvedValue(undefined)),
	setTransactionMessageFeePayerSigner: vi.fn((_, msg: unknown) => msg),
	setTransactionMessageLifetimeUsingBlockhash: vi.fn((_, msg: unknown) => msg),
	signTransactionWithSigners: vi.fn((_signers: unknown, msg: unknown) => msg),
	verifySignature: vi.fn(),
}));

vi.mock('@GestLabs2-0/stayke-core', () => ({
	findUserProfilePda: vi.fn(),
	getInitIdentityInstructionAsync: vi.fn(),
	getLinkIdentityInstructionAsync: vi.fn(),
}));

// ═══ Fixtures ═══
const VALID_ADDRESS = '9fYLFVoVqwH37C3dyPi6cpeobfbQ2jtLpN5HgAYDDdkm';
const TEST_SIGNATURE =
	'5JqYfTo67JFtFZoqFBpFNRHJ2LbfGTNjNaekXyjRMZxoBqu3GqwpE6pdGRx83b4m8NME3fBEAfXTTGPfn1ZPPg7B';
const TEST_IDENTITY_PDA = '8vHeSbTz5kLXEDTFTtNEdVixr8H7oqNJWPRkyQMCCqyS';
const TEST_USER_PROFILE_PDA = 'BpRLT1eF2vGo5wD3hJ6kM9nPxQrStUvW7yZ8aBcD4fGh';

describe('SolanaService (e2e)', () => {
	let service: SolanaService;

	beforeAll(async () => {
		vi.clearAllMocks();

		// ── Providers mock para RPC, subscriptions y signer ──
		const mockRpc = {
			getLatestBlockhash: vi.fn().mockReturnValue({
				send: vi.fn().mockResolvedValue({
					value: {
						blockhash: 'H1v23vQKv4iYXMQAN1xSm5pN5imHx51jF75q1bLRTKBh',
						lastValidBlockHeight: 250_000_000n,
					},
				}),
			}),
		};

		const mockRpcSubscriptions = {};

		const mockSigner = { address: VALID_ADDRESS } as unknown as SolanaSigner;

		const moduleRef = await Test.createTestingModule({
			imports: [SolanaModule],
		})
			.overrideProvider('SOLANA_RPC')
			.useValue(mockRpc as unknown as Rpc<SolanaRpcApiDevnet>)
			.overrideProvider('SOLANA_RPC_SUBSCRIPTIONS')
			.useValue(mockRpcSubscriptions as RpcSubscriptions<SolanaRpcSubscriptionsApi>)
			.overrideProvider('SOLANA_KEYPAIR_SIGNER')
			.useValue(mockSigner)
			.compile();

		service = moduleRef.get(SolanaService);

		// ── Configurar mocks de funciones importadas ──
		const { verifySignature, getSignatureFromTransaction } = await import('@solana/kit');
		(verifySignature as ReturnType<typeof vi.fn>).mockResolvedValue(true);
		(getSignatureFromTransaction as ReturnType<typeof vi.fn>).mockReturnValue(
			TEST_SIGNATURE,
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
	});

	afterAll(() => {
		vi.clearAllMocks();
	});

	it('debe exponer el servicio inyectado desde el módulo con RPC, subscriptions y signer', () => {
		expect(service).toBeInstanceOf(SolanaService);
		expect(service.rpc).toBeDefined();
		expect(service.rpcSubscriptions).toBeDefined();
		expect(service.signer).toBeDefined();
	});

	it('debe ejecutar createIdentity con el wiring NestJS real', async () => {
		const result = await service.createIdentity({
			country: 'AR',
			docType: 'DNI',
			docNumber: '12345678',
		});

		expect(result).toEqual({
			signature: TEST_SIGNATURE,
			identityPda: TEST_IDENTITY_PDA,
			id: new Uint8Array([1, 2, 3]),
		});
	});

	it('debe ejecutar linkIdentity con el wiring NestJS real', async () => {
		const result = await service.linkIdentity({
			id: new Uint8Array([7, 8, 9]),
			authority: VALID_ADDRESS,
		});

		expect(result).toEqual({
			signature: TEST_SIGNATURE,
			identityPda: TEST_IDENTITY_PDA,
			userProfilePda: TEST_USER_PROFILE_PDA,
		});
	});

	it('debe ejecutar verifySignatureLogin con el wiring NestJS real', async () => {
		const result = await service.verifySignatureLogin(
			VALID_ADDRESS as Address,
			1_234_567_890,
			'Stayke Auth - Nonce: ',
			'any-sig',
		);

		expect(result).toBe(true);
	});
});
