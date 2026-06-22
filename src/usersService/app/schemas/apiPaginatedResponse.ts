export type apiPaginatedResponse<T> = {
	success: boolean;
	data: T[];
	meta: {
		total: number;
		limit: number;
		offset: number;
	};
};
