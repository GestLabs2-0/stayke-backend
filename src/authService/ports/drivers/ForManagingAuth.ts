import type { AuthTokens } from "../../app/schemas/AuthTokens.js";
export type UserProfile = {
  owner: string;
  name: string;
  lastName: string;
  email?: string;
  isVerified: boolean;
};

import type { NonceResponse } from "../../app/schemas/NonceResponse.js";

export interface ForManagingAuth {
  getNonce(address: string): Promise<NonceResponse>;
  login(address: string, signature: string): Promise<AuthTokens>;
  me(address: string): Promise<UserProfile>;
}
