import { randomInt } from 'node:crypto';

import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { ThrottlerStorage } from '@nestjs/throttler';
import { Redis } from 'ioredis';

import type { ForNonceStore } from './redis.interface.js';

const NONCE_PREFIX = 'nonce:';
const NONCE_TTL = 300;
const THROTTLE_PREFIX = 'throttle:';

interface ThrottlerStorageRecord {
	totalHits: number;
	timeToExpire: number;
	isBlocked: boolean;
	timeToBlockExpire: number;
}

@Injectable()
export class RedisService implements ForNonceStore, ThrottlerStorage {
	private readonly client: Redis;

	constructor(@Inject(ConfigService) configService: ConfigService) {
		this.client = new Redis({
			host: configService.get('REDIS_HOST', 'localhost'),
			port: Number(configService.get('REDIS_PORT', '6379')),
			db: Number(configService.get('REDIS_DB', '0')),
		});
	}

	// ── Nonce ──────────────────────────────────────────────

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

	// ── Throttler ──────────────────────────────────────────

	async increment(
		key: string,
		ttl: number,
		limit: number,
		blockDuration: number,
		throttlerName: string,
	): Promise<ThrottlerStorageRecord> {
		const redisKey = `${THROTTLE_PREFIX}${key}:${throttlerName}`;

		const hits = await this.client.incr(redisKey);

		if (hits === 1) {
			await this.client.pexpire(redisKey, ttl);
		}

		const timeToExpire = Math.ceil((await this.client.pttl(redisKey)) / 1000);
		const isBlocked = hits > limit;

		return {
			totalHits: hits,
			timeToExpire,
			isBlocked,
			timeToBlockExpire: isBlocked ? Math.ceil(blockDuration / 1000) : 0,
		};
	}
}
