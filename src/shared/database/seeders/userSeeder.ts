import type { QueryRunner } from 'typeorm';

import { User } from '@/src/users/entities/user.entity.js';

export async function userSeeder(queryRunner: QueryRunner) {
	const userRepository = queryRunner.connection.getRepository(User);

	const users = userRepository.create([
		{
			first_name: 'Admin',
			username: 'admin',
			password: 'admin',
			email: 'admin@example.com',
			phone: '0000000000',
		},
	]);

	await userRepository.save(users);
}

export async function userDown(queryRunner: QueryRunner) {
	const userRepository = queryRunner.connection.getRepository(User);
	await userRepository.delete({ username: 'admin' });
}
