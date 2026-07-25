import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
	createKeyPairSignerFromBytes,
	createSolanaRpc,
	createSolanaRpcSubscriptions,
	devnet,
	getBase58Encoder,
} from '@solana/kit';

import { SolanaService } from './solana.service.js';

@Global()
@Module({
	providers: [
		SolanaService,
		{
			provide: 'SOLANA_RPC',
			inject: [ConfigService],
			useFactory: (config: ConfigService) => {
				const url = config.getOrThrow('SOLANA_RPC_URL');
				return createSolanaRpc(devnet(url));
			},
		},
		{
			provide: 'SOLANA_RPC_SUBSCRIPTIONS',
			inject: [ConfigService],
			useFactory: (config: ConfigService) => {
				const url = config.getOrThrow('SOLANA_RPC_SUBSCRIPTIONS_URL');
				return createSolanaRpcSubscriptions(devnet(url));
			},
		},
		{
			provide: 'SOLANA_KEYPAIR_SIGNER',
			inject: [ConfigService],
			useFactory: (config: ConfigService) => {
				const base58 = config.getOrThrow('SOLANA_KEYPAIR_BASE58');
				const bytes = getBase58Encoder().encode(base58);
				return createKeyPairSignerFromBytes(bytes);
			},
		},
	],
	exports: [SolanaService, 'SOLANA_RPC', 'SOLANA_RPC_SUBSCRIPTIONS'],
})
export class SolanaModule {}
