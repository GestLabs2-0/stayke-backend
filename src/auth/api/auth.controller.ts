import {
	Body,
	Controller,
	Get,
	HttpCode,
	HttpStatus,
	Post,
	Res,
	UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
	ApiBody,
	ApiCookieAuth,
	ApiCreatedResponse,
	ApiOkResponse,
	ApiOperation,
	ApiTags,
	ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';

import { ApiStandardErrors } from '@/shared/swagger/decorators/apiStandardErrors.decorator.js';
import { ValidationErrorDto } from '@/shared/swagger/schemas/errorResponses.schema.js';
import { User } from '@/src/users/entities/user.entity.js';
import { CurrentUser } from '../decorators/currentUser.decorator.js';
import { JwtAuthGuard } from '../guards/jwtAuth.guard.js';
import {
	LoginDto,
	LoginResponseDto,
	MeResponseDto,
	SignupDto,
	SignupResponseDto,
} from '../schemas/auth.schema.js';
import { AuthService } from './auth.service.js';

interface CookieOptions {
	httpOnly?: boolean;
	secure?: boolean;
	sameSite?: 'strict' | 'lax' | 'none' | boolean;
	path?: string;
	maxAge?: number;
	domain?: string;
}

interface ReplyWithCookies {
	setCookie(name: string, value: string, options?: CookieOptions): this;
}

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
	constructor(
		private readonly authService: AuthService,
		private readonly configService: ConfigService,
	) {}

	@Post('login')
	@HttpCode(HttpStatus.OK)
	@ApiOperation({ summary: 'Iniciar sesion' })
	@ApiBody({
		type: LoginDto,
		examples: {
			admin: {
				summary: 'Usuario admin',
				value: { username: 'admin', password: 'admin' },
			},
		},
	})
	@ApiOkResponse({ type: LoginResponseDto })
	@ApiUnprocessableEntityResponse({ type: ValidationErrorDto })
	async login(
		@Body() dto: LoginDto,
		@Res({ passthrough: true }) reply: ReplyWithCookies,
	) {
		const data = await this.authService.login(dto);

		const isProduction = this.configService.get('NODE_ENV') === 'production';

		reply.setCookie('accessToken', data.token, {
			httpOnly: true,
			secure: isProduction,
			sameSite: 'lax',
			path: '/',
			maxAge: Number(this.configService.get('EXPIRES_IN_TOKEN', '86400')),
		});

		return { status: true, data, message: 'Login exitoso' };
	}

	@Post('signout')
	@HttpCode(HttpStatus.OK)
	@ApiOperation({ summary: 'Cerrar sesion' })
	@ApiOkResponse({ description: 'Sesion cerrada exitosamente' })
	signout(@Res({ passthrough: true }) reply: ReplyWithCookies) {
		const isProduction = this.configService.get('NODE_ENV') === 'production';

		reply.setCookie('accessToken', '', {
			httpOnly: true,
			secure: isProduction,
			sameSite: 'lax',
			path: '/',
			maxAge: 0,
		});

		return { status: true, data: null, message: 'Sesion cerrada exitosamente' };
	}

	@Post('signup')
	@UseGuards(JwtAuthGuard)
	@ApiCookieAuth()
	@HttpCode(HttpStatus.CREATED)
	@ApiOperation({ summary: 'Registrar nuevo usuario' })
	@ApiCreatedResponse({ type: SignupResponseDto })
	@ApiStandardErrors()
	async signup(@Body() dto: SignupDto) {
		const data = await this.authService.signup(dto);
		return { status: true, data, message: 'Usuario creado exitosamente' };
	}

	@Get('me')
	@UseGuards(JwtAuthGuard)
	@ApiCookieAuth()
	@HttpCode(HttpStatus.OK)
	@ApiOperation({ summary: 'Obtener perfil del usuario autenticado' })
	@ApiOkResponse({ type: MeResponseDto })
	@ApiStandardErrors()
	me(@CurrentUser() user: User) {
		return { status: true, data: user, message: 'Perfil obtenido exitosamente' };
	}
}
