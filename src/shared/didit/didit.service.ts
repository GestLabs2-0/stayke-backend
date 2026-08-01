import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';

import type {
	CreateDiditSessionRequest,
	DiditSessionResponse,
} from '@/src/types/didit.types.js';
import type { ForDiditClient } from './didit.interface.js';

@Injectable()
export class DiditService implements ForDiditClient {
	private readonly api;

	constructor(@Inject(ConfigService) configService: ConfigService) {
		const baseURL = configService.get('DIDIT_BASE_URL', 'https://api.didit.me');
		const apiKey = configService.getOrThrow('DIDIT_API_KEY');

		this.api = axios.create({
			baseURL,
			headers: {
				'Content-Type': 'application/json',
				'x-api-key': apiKey,
			},
		});
	}

	async createSession(request: CreateDiditSessionRequest): Promise<DiditSessionResponse> {
		const { data } = await this.api.post<DiditSessionResponse>('/v3/session/', request);
		return data;
	}

	async getSessionStatus(sessionId: string): Promise<DiditSessionResponse> {
		const { data } = await this.api.get<DiditSessionResponse>(
			`/v3/session/${sessionId}/`,
		);
		return data;
	}
}
