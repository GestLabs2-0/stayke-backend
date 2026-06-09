import {
	Body,
	Controller,
	Get,
	HttpCode,
	HttpStatus,
	NotFoundException,
	Param,
	Post,
} from '@nestjs/common';
import {
	ApiCreatedResponse,
	ApiOkResponse,
	ApiOperation,
	ApiTags,
} from '@nestjs/swagger';

import { UsersStaykeService } from '../api/users.stayke.service.js';
import { UserStaykeDto } from '../schemas/user.stayke.schema.js';

@ApiTags('Stayke Users')
@Controller('stayke-users')
export class UserStaykeController {
	constructor(private readonly usersStaykeService: UsersStaykeService) {}

	@Post()
	@HttpCode(HttpStatus.CREATED)
	@ApiOperation({ summary: 'Crear un usuario Stayke' })
	@ApiCreatedResponse({ type: UserStaykeDto })
	async create(@Body() dto: UserStaykeDto): Promise<{
		status: boolean;
		data: UserStaykeDto;
		message: string;
	}> {
		const data = await this.usersStaykeService.create(dto);
		return { status: true, data, message: 'Usuario Stayke creado exitosamente' };
	}

	@Get(':owner')
	@HttpCode(HttpStatus.OK)
	@ApiOperation({ summary: 'Obtener usuario Stayke por owner' })
	@ApiOkResponse({ type: UserStaykeDto })
	async findByOwner(@Param('owner') owner: string): Promise<{
		status: boolean;
		data: UserStaykeDto;
		message: string;
	}> {
		const data = await this.usersStaykeService.findByOwner(owner);

		if (!data) {
			throw new NotFoundException('Usuario Stayke no encontrado');
		}

		return { status: true, data, message: 'Usuario Stayke obtenido exitosamente' };
	}
}
