import type { Address } from '@solana/kit';

import { DisputeAccount } from '@GestLabs2-0/stayke-disputes';
import type {
	BookingStatus,
	Booking as OnChainBooking,
} from '@GestLabs2-0/stayke-escrow';
import type {
	CreateIdentityInput,
	CreateIdentityOutput,
	LinkIdentityInput,
	LinkIdentityOutput,
} from '@/src/types/solana.types.js';

export interface ForSignatureVerifier {
	verifySignatureLogin(
		userKey: Address,
		nonce: number,
		message: string,
		signature: string,
	): Promise<boolean>;
}

export interface ForIdentityOps {
	createIdentity(input: CreateIdentityInput): Promise<CreateIdentityOutput>;
	linkIdentity(input: LinkIdentityInput): Promise<LinkIdentityOutput>;
}

export type DecodedBookingAccount = {
	address: Address;
	data: OnChainBooking;
};

export interface ForBookingSubscriber {
	subscribeToBookingChanges(
		abortSignal: AbortSignal,
	): AsyncIterable<DecodedBookingAccount>;
}

export type DecodedDisputeAccount = {
	address: Address;
	data: DisputeAccount;
};

export interface ForDisputeSubscriber {
	subscribeToDisputeChanges(
		abortSignal: AbortSignal,
	): AsyncIterable<DecodedDisputeAccount>;
}

export type BookingStatusUpdatedEvent = {
	booking: Address;
	status: BookingStatus;
};

export interface ForBookingStatusEventSubscriber {
	subscribeToBookingStatusEvents(
		abortSignal: AbortSignal,
	): AsyncIterable<BookingStatusUpdatedEvent>;
}
