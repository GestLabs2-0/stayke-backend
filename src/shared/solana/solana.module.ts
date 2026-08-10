import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createKeychainSigner, createMemorySigner } from '@solana/keychain';
import { createSolanaRpc, createSolanaRpcSubscriptions, devnet } from '@solana/kit';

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
				const environment = config.getOrThrow('NODE_ENV');

				if (environment === 'production') {
					// TODO: create env vars to handle backend storage for keypair
					return createKeychainSigner({
						backend: 'vault',
						vaultAddr: 'https://vault.example.com:8200',
						vaultToken: 'hvs.xxxxx',
						keyName: 'my-solana-key',
						publicKey: 'base58_public_key',
					});
				}

				const privateKeyPath = config.getOrThrow('PRIVATE_KEY_PATH');

				return createMemorySigner({
					privateKeyPath,
				});
			},
		},
	],
	exports: [SolanaService, 'SOLANA_RPC', 'SOLANA_RPC_SUBSCRIPTIONS'],
})
export class SolanaModule {}
