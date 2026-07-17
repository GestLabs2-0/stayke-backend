import type { AuthTokens } from '../../app/schemas/AuthTokens.js';
import type { NonceResponse } from '../../app/schemas/NonceResponse.js';

export type UserProfile = {
	owner: string;
	name: string;
	lastName: string;
	email?: string;
	isVerified: boolean;
};

export interface ForManagingAuth {
	getNonce(address: string): Promise<NonceResponse>;
	login(address: string, signature: string): Promise<AuthTokens>;
	logout(address: string): Promise<void>;
	me(address: string): Promise<UserProfile>;
}
