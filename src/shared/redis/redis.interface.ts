export interface ForNonceStore {
	getOrCreateNonce(addr: string): Promise<string>;
	getNonce(addr: string): Promise<string | null>;
}

export interface ForPubSub {
	publish(channel: string, message: string): Promise<number>;
}

export interface ForSubscriber {
	subscribe(
		channel: string,
		onMessage: (channel: string, message: string) => void,
	): Promise<void>;
	unsubscribe(channel: string): Promise<void>;
}
