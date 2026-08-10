import type { User } from '@/src/usersService/app/schemas/User.js';

export type UserProfile = {
	owner: string;
	name: string;
	lastName: string;
	email?: string;
	isVerified: boolean;
	dateOfBirth: string;
};
export function toUserProfile(user: User): UserProfile {
	return {
		owner: user.owner,
		name: user.name,
		lastName: user.lastName,
		email: user.email,
		isVerified: user.isVerified,
		dateOfBirth: user.dateOfBirth,
	};
}
