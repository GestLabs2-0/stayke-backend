export interface CreateDiditSessionRequest {
	workflow_id?: string;
	vendor_data: string;
	callback?: string;
	callback_method?: 'initiator' | 'completer' | 'both';
	metadata?: Record<string, unknown>;
	language?: string;
	contact_details?: {
		email?: string;
		email_lang?: string;
		send_notification_emails?: boolean;
		phone?: string;
	};
	expected_details?: {
		first_name?: string;
		last_name?: string;
		date_of_birth?: string;
		id_country?: string;
		expected_document_types?: string[];
	};
}

export interface DiditSessionResponse {
	session_id: string;
	session_token: string;
	url: string;
	status: DiditSessionStatus;
	workflow_id: string;
	workflow_version: number;
	vendor_data: string | null;
	metadata: unknown;
}

export const DIDIT_SESSION_STATUSES = [
	'Not Started',
	'In Progress',
	'Approved',
	'Declined',
	'In Review',
	'Expired',
	'Abandoned',
	'Kyc Expired',
	'Resubmitted',
	'Awaiting User',
] as const;

export type DiditSessionStatus = (typeof DIDIT_SESSION_STATUSES)[number];
