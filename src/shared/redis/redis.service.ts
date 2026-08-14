import { randomInt } from 'node:crypto';

import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Redis } from 'ioredis';

import type { ForNonceStore } from './redis.interface.js';

const NONCE_PREFIX = 'nonce:';
const NONCE_TTL = 300;

@Injectable()
export class RedisService implements ForNonceStore {
	private readonly client: Redis;

	constructor(@Inject(ConfigService) configService: ConfigService) {
		this.client = new Redis({
			host: configService.get('REDIS_HOST', 'localhost'),
			port: Number(configService.get('REDIS_PORT', '6379')),
			db: Number(configService.get('REDIS_DB', '0')),
		});
	}

	async getOrCreateNonce(addr: string): Promise<string> {
		const existing = await this.getNonce(addr);

		if (existing) {
			return existing;
		}

		const nonce = this.generateNonce();
		await this.client.set(this.key(addr), nonce, 'EX', NONCE_TTL);
		return nonce;
	}

	getNonce(addr: string): Promise<string | null> {
		return this.client.get(this.key(addr));
	}

	private key(addr: string): string {
		return `${NONCE_PREFIX}${addr}`;
	}

	private generateNonce(): string {
		return String(randomInt(1_000_000, 9_999_999_999));
	}
}
