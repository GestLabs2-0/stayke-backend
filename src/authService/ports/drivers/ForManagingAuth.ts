import type { AuthTokens } from '../../app/schemas/AuthTokens.js';
import type { NonceResponse } from '../../app/schemas/NonceResponse.js';

export interface ForManagingAuth {
	getNonce(address: string): Promise<NonceResponse>;
	login(address: string, signature: string): Promise<AuthTokens>;
	logout(address: string): Promise<void>;
}
