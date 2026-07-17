export interface ForNonceStore {
  getOrCreateNonce(addr: string): Promise<string>;
}
