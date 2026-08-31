import { setTimeout } from 'node:timers';

import { Logger } from '@nestjs/common';

export interface RetryOperation {
	/**
	 * Get backoff number to retry operation
	 * If reaches limit, don't throw error
	 */
	getBackoff(): number;

	/**
	 * Get backoff number to retry operation
	 * If reaches limit, throw error
	 */
	tryGetBackoff(): number;

	/**
	 *
	 * @param fn
	 * @param name
	 * @param abortSignal
	 *
	 * Executes a function with retry backoff and a abort signal. If function fails and exceeds max attemps, then throw error
	 */
	retryWithBackoff(
		fn: () => Promise<void>,
		name: string,
		abortSignal: AbortSignal,
	): Promise<void>;
}

export class RetryBackoff implements RetryOperation {
	private attempt = 0;
	private logger = new Logger('Backoff retry');

	constructor(
		private readonly maxRetries: number,
		/// Should be in ms
		private readonly startTime: number,
	) {}

	getBackoff(): number {
		let time: number;

		if (this.attempt < this.maxRetries) {
			time = this.calculateBackoff(this.attempt);
			this.attempt++;
		} else {
			time = this.startTime;
			this.attempt = 0;
		}

		return time;
	}

	calculateBackoff(attempt: number): number {
		return this.startTime * 2 ** attempt;
	}

	tryGetBackoff(): number {
		let time: number;

		if (this.attempt < this.maxRetries) {
			this.attempt++;
			time = this.calculateBackoff(this.attempt);
		} else {
			throw new Error('Backoff limit tries reached');
		}

		return time;
	}

	async retryWithBackoff(
		fn: () => Promise<void>,
		name: string,
		abortSignal: AbortSignal,
	): Promise<void> {
		for (let attempts = 0; attempts < this.maxRetries; attempts++) {
			try {
				return await fn();
			} catch (error: unknown) {
				if (attempts === this.maxRetries - 1) throw error;

				if (abortSignal.aborted) {
					this.logger.log(`Operation ${name} aborted`);
					return;
				}

				const message = error instanceof Error ? error.message : JSON.stringify(error);
				this.logger.error(`Operation ${name} crashed: ${message}`);

				const time = this.calculateBackoff(attempts);
				await new Promise(resolve => setTimeout(resolve, time));

				this.logger.warn(
					`Retry operation ${name}. Attempt: ${attempts}. Elapsed: ${time} ms`,
				);
			}
		}
	}
}
