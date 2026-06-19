export interface User {
	owner: string;
	identity: string;
	reputation: string;
	deposited: string;
	lending: string | null;
	staked: string | null;
	is_verified: boolean;
	listings: number | null;
	active_stay: string | null;
	name: string;
	lastName: string;
	dateOfBirth: string;
	email: string;
}
