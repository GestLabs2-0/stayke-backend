import { Injectable, InternalServerErrorException, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios, { AxiosError } from 'axios';

import type {
	CreateDiditSessionRequest,
	DiditSessionResponse,
} from '@/src/types/didit.types.js';
import type { ForDiditClient } from './didit.interface.js';

@Injectable()
export class DiditService implements ForDiditClient {
	private readonly api;
	private readonly workflow_id;
	private readonly logger = new Logger(DiditService.name);

	constructor(configService: ConfigService) {
		const baseURL = configService.get('DIDIT_BASE_URL', 'https://verification.didit.me');
		const apiKey = configService.getOrThrow<string>('DIDIT_API_KEY');

		this.workflow_id = configService.getOrThrow<string>('DIDIT_WORKFLOW_ID');

		this.api = axios.create({
			baseURL,
			headers: {
				'Content-Type': 'application/json',
				'x-api-key': apiKey,
			},
		});
	}

	async createSession(request: CreateDiditSessionRequest): Promise<DiditSessionResponse> {
		try {
			const { data } = await this.api.post<DiditSessionResponse>('/v3/session/', {
				workflow_id: this.workflow_id,
				...request,
			});
			return data;
		} catch (error) {
			throw this.handleError(error, 'createSession');
		}
	}

	async getSessionStatus(sessionId: string): Promise<DiditSessionResponse> {
		try {
			const { data } = await this.api.get<DiditSessionResponse>(
				`/v3/session/${sessionId}/decision`,
			);
			return data;
		} catch (error) {
			throw this.handleError(error, 'getSessionStatus');
		}
	}

	// TODO: ai-slop I have to improve this by changing the session status or storing the failed
	// validations in Solana here
	async addSessionReview(
		sessionId: string,
		comment: string,
		newStatus?: string,
	): Promise<void> {
		try {
			await this.api.post(`/v3/session/${sessionId}/review/`, {
				comment,
				...(newStatus ? { new_status: newStatus } : {}),
			});
		} catch (error) {
			this.logger.warn(
				`Failed to add review to Didit session ${sessionId}: ${error instanceof Error ? error.message : 'Unknown error'}`,
			);
		}
	}

	private handleError(error: unknown, operation: string): never {
		if (axios.isAxiosError(error)) {
			const axiosError = error as AxiosError<{ message?: string; detail?: string }>;
			const status = axiosError.response?.status;
			const message =
				axiosError.response?.data?.message ??
				axiosError.response?.data?.detail ??
				axiosError.message;

			this.logger.error(
				`Didit ${operation} failed: HTTP ${status ?? 'N/A'} — ${message}`,
			);

			throw new InternalServerErrorException(`Didit ${operation} failed: ${message}`);
		}

		this.logger.error(
			`Didit ${operation} failed with unexpected error: ${error instanceof Error ? error.message : 'Unknown error'}`,
		);
		throw new InternalServerErrorException(`Didit ${operation} failed unexpectedly`);
	}
}
