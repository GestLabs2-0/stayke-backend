import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { address } from '@solana/kit';
import Redis from 'ioredis';
import type { ForNonceStore } from './redis.interface.js';

const NONCE_PREFIX = 'nonce:';
const NONCE_TTL = 300;

@Injectable()
export class RedisService implements ForNonceStore {
	private readonly client: Redis;

	constructor(configService: ConfigService) {
		this.client = new Redis({
			host: configService.get('REDIS_HOST', 'localhost'),
			port: Number(configService.get('REDIS_PORT', '6379')),
		});
	}

	async getOrCreateNonce(addr: string): Promise<string> {
		address(addr);
		const key = `${NONCE_PREFIX}${addr}`;
		const existing = await this.client.get(key);

		if (existing) {
			return existing;
		}

		const nonce = crypto.randomUUID();
		await this.client.set(key, nonce, 'EX', NONCE_TTL);
		return nonce;
	}

	getClient(): Redis {
		return this.client;
	}
}
