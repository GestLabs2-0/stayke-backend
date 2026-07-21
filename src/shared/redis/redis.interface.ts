export interface ForNonceStore {
	getOrCreateNonce(addr: string): Promise<string>;
	getNonce(addr: string): Promise<string | null>;
}
