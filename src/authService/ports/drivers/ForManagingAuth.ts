import type { NonceResponse } from '../../app/schemas/NonceResponse.js';
import type { AuthTokens } from '../../app/schemas/AuthTokens.js';

export interface ForManagingAuth {
	getNonce(address: string): Promise<NonceResponse>;
	login(address: string, signature: string): Promise<AuthTokens>;
	logout(address: string): Promise<void>;
}
