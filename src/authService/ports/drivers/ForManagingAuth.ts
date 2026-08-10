import type { UserProfile } from '@/src/types/auth.types.js';
import type { AuthTokens } from '../../app/schemas/AuthTokens.js';
import type { NonceResponse } from '../../app/schemas/NonceResponse.js';
import type { RegisterUser } from '../../app/schemas/RegisterUser.js';

export interface ForManagingAuth {
	getNonce(address: string): Promise<NonceResponse>;
	login(address: string, signature: string): Promise<AuthTokens>;
	register(user: RegisterUser): Promise<UserProfile>;
}
