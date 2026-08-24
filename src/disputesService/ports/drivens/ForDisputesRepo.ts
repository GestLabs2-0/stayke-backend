import {
	type DisputesFilter,
	type DisputeType,
	type DisputeUpsert,
} from '../../app/schemas/disputes.schemas.js';

export interface ForDisputesRepo {
	getDispute(disputePda: string): Promise<DisputeType | null>;
	getDisputes(filters: DisputesFilter): Promise<[DisputeType[], number]>;
	upsertOnChain(dispute: DisputeUpsert): Promise<void>;
}
