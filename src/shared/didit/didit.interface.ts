import type {
	CreateDiditSessionRequest,
	DiditSessionResponse,
} from '@/src/types/didit.types.js';

export interface ForDiditClient {
	createSession(request: CreateDiditSessionRequest): Promise<DiditSessionResponse>;
	getSessionStatus(sessionId: string): Promise<DiditSessionResponse>;
}
