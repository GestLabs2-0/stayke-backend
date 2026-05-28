import type { User } from '@/src/users/entities/user.entity.js';
import type { LoginDto, SignupDto } from '../schemas/auth.schema.js';

import {
	BadRequestException,
	ConflictException,
	Injectable,
	UnprocessableEntityException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

import { UsersService } from '@/src/users/api/users.service.js';

@Injectable()
export class AuthService {
	constructor(
		private readonly usersService: UsersService,
		private readonly jwtService: JwtService,
	) {}

	async login(dto: LoginDto): Promise<{ token: string }> {
		const user = await this.usersService.findByUsername(dto.username, true);

		if (!user) {
			throw new UnprocessableEntityException('El usuario no existe');
		}

		const isPasswordValid = await user.comparePassword(dto.password);

		if (!isPasswordValid) {
			throw new BadRequestException('El username o la contraseña son incorrectos');
		}

		const token = this.jwtService.sign({ username: user.username, id: user.id });

		await this.usersService.updateLastLogin(user.id);

		return { token };
	}

	async signup(
		dto: SignupDto,
	): Promise<Omit<User, 'password' | 'comparePassword' | 'encryptPassword'>> {
		const existingUser = await this.usersService.findByUsername(dto.username);

		if (existingUser) {
			throw new ConflictException('El usuario ya existe');
		}

		const user = await this.usersService.create(dto);

		const { password: _, ...userWithoutPassword } = user as User & { password: string };
		void _;
		return userWithoutPassword;
	}
}
