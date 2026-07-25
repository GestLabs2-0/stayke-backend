export interface CreateIdentityInput {
	country: string;
	docType: string;
	docNumber: string;
}

export interface CreateIdentityOutput {
	signature: string;
	identityPda: string;
}
