export interface GetBookingsFilter {
	host?: string;
	guest?: string;
	status?: 'En proceso' | 'Finalizado';
	checkIn?: number;
	checkOut?: number;
	limit?: number;
	offset?: number;
}
