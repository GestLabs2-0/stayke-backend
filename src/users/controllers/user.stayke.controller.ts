import { Body, Controller, Param, Post, Put } from '@nestjs/common';
import { ApiOkResponse, ApiTags, ApiUnprocessableEntityResponse } from '@nestjs/swagger';

import { ValidationErrorDto } from '@/src/shared/swagger/schemas/errorResponses.schema.js';
import { UsersStaykeService } from '../api/users.stayke.service.js';
import { CreateUserDto, CreateUserResponseDto } from '../schemas/user.stayke.schema.js';
import { userUpdateDto } from '../schemas/user.update.schema.js';

@ApiTags('Stayke Users')
@Controller('users')
export class UserStaykeController {
	constructor(private readonly usersStaykeService: UsersStaykeService) {}

	@Post('create')
	@ApiOkResponse({ type: CreateUserResponseDto })
	@ApiUnprocessableEntityResponse({ type: ValidationErrorDto })
	async createUser(@Body() data: CreateUserDto) {
		const { email, ...destructuredData } = data;

		const newUser = await this.usersStaykeService.createNewUser({
			...destructuredData,
			...(email ? { email } : {}),
		});
		return {
			status: true,
			data: newUser,
			message: 'User Created',
		};
	}

	@Put('edit/:owner')
	@ApiOkResponse({ type: CreateUserResponseDto })
	@ApiUnprocessableEntityResponse({ type: ValidationErrorDto })
	async updateUser(@Param('owner') owner: string, @Body() data: userUpdateDto) {
		const editUser = await this.usersStaykeService.editUser(owner, data);
		return {
			status: true,
			data: editUser,
			message: 'User Updated',
		};
	}
}
