import {
	type DisputesFilter,
	type DisputeType,
} from '../../app/schemas/disputes.schemas.js';

export interface ForManagingDisputes {
	getDispute(disputePda: string): Promise<DisputeType>;
	getDisputes(filters: DisputesFilter): Promise<[DisputeType[], number]>;
}
