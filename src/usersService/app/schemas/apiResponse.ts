export type apiResponse<T> = {
	success: boolean;
	data: T;
	message?: string;
};
