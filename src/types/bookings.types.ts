export type BookingStatus =
	| 'Pending'
	| 'HostAccepted'
	| 'Active'
	| 'ReviewCompleted'
	| 'Completed'
	| 'Cancelled'
	| 'Disputed'
	| 'DisputeResolved'
	| 'DisputeRejected';

export const BOOKING_STATUS_MAP: Record<number, BookingStatus> = {
	0: 'Pending',
	1: 'HostAccepted',
	2: 'Active',
	3: 'ReviewCompleted',
	4: 'Completed',
	5: 'Cancelled',
	6: 'Disputed',
	7: 'DisputeResolved',
	8: 'DisputeRejected',
};

export interface GetBookingsFilter {
	host?: string;
	guest?: string;
	status?: BookingStatus;
	checkIn?: number;
	checkOut?: number;
	limit?: number;
	offset?: number;
}
