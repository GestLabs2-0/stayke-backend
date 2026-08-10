export interface CreateIdentityInput {
	country: string;
	docType: string;
	docNumber: string;
}

export interface CreateIdentityOutput {
	signature: string;
	identityPda: string;
	id: Uint8Array;
}

export interface LinkIdentityInput {
	id: Uint8Array;
	authority: string;
}

export interface LinkIdentityOutput {
	signature: string;
	identityPda: string;
	userProfilePda: string;
}
