import { Body, Controller, Post } from '@nestjs/common';
import { ApiOkResponse, ApiTags, ApiUnprocessableEntityResponse } from '@nestjs/swagger';

import { ValidationErrorDto } from '@/src/shared/swagger/schemas/errorResponses.schema.js';
import { UsersStaykeService } from '../api/users.stayke.service.js';
import { CreateUserDto, CreateUserResponseDto } from '../schemas/user.stayke.schema.js';

@ApiTags('Stayke Users')
@Controller('users')
export class UserStaykeController {
	constructor(private readonly usersStaykeService: UsersStaykeService) {}

	@Post('create')
	@ApiOkResponse({ type: CreateUserResponseDto })
	@ApiUnprocessableEntityResponse({ type: ValidationErrorDto })
	async createUser(@Body() data: CreateUserDto) {
		const newUser = await this.usersStaykeService.createNewUser(data);
		return {
			status: true,
			data: newUser,
			message: 'User Created',
		};
	}
}
