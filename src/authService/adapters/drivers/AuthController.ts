import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Post,
  Res,
  UseGuards,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { ApiBody, ApiOkResponse, ApiOperation, ApiTags } from "@nestjs/swagger";
import { ApiStandardErrors } from "@/shared/swagger/decorators/apiStandardErrors.decorator.js";
import {
  AuthTokensDataResponseDto,
  NonceDataResponseDto,
} from "../../app/schemas/authSwagger.schema.js";
import type {
  CookieOptions,
  ReplyWithCookies,
} from "../../app/types/auth.types.js";
import { JwtAuthGuard } from '@/shared/guards/jwtAuth.guard.js';
import { CurrentUser } from '@/shared/decorators/currentUser.decorator.js';
import type { ForManagingAuth } from "../../ports/drivers/ForManagingAuth.js";
import { FOR_MANAGING_AUTH } from "../../tokens.js";
import { LoginRequestDto, NonceRequestDto } from "./auth.dtos.js";

@ApiTags("Auth Wallet")
@Controller("auth")
export class AuthController {
  constructor(
    @Inject(FOR_MANAGING_AUTH) private readonly auth: ForManagingAuth,
    private readonly configService: ConfigService,
  ) {}

  @Post("nonce")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Obtener nonce para autenticación",
    description:
      "Genera un nonce de un solo uso asociado a una dirección Solana. El usuario debe firmar el mensaje devuelto con su wallet para autenticarse.",
  })
  @ApiBody({ type: NonceRequestDto })
  @ApiOkResponse({
    description: "Nonce generado exitosamente",
    type: NonceDataResponseDto,
  })
  @ApiStandardErrors()
  async getNonce(@Body() dto: NonceRequestDto) {
    const data = await this.auth.getNonce(dto.address);
    return {
      success: true,
      data,
      message: "Nonce generado exitosamente",
    };
  }

  @Post("login")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Iniciar sesión con wallet Solana",
    description:
      "Verifica la firma criptográfica generada por la wallet Solana contra el nonce previamente solicitado. Si es válida, genera accessToken y refreshToken, los devuelve en el body y los setea como cookies httpOnly.",
  })
  @ApiBody({ type: LoginRequestDto })
  @ApiOkResponse({
    description: "Sesión iniciada exitosamente",
    type: AuthTokensDataResponseDto,
  })
  @ApiStandardErrors()
  async login(
    @Body() dto: LoginRequestDto,
    @Res({ passthrough: true }) reply: ReplyWithCookies,
  ) {
    const data = await this.auth.login(dto.address, dto.signature);

    const isProduction = this.configService.get("NODE_ENV") === "production";

    reply.setCookie("accessToken", data.accessToken, {
      httpOnly: true,
      secure: isProduction,
      sameSite: "lax",
      path: "/",
      maxAge: 900, // 15 minutos
    });

    reply.setCookie("refreshToken", data.refreshToken, {
      httpOnly: true,
      secure: isProduction,
      sameSite: "lax",
      path: "/",
      maxAge: 604_800, // 7 días
    });

    return {
      success: true,
      data,
      message: "Inicio de sesión exitoso",
    };
  }

  @Post("logout")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Cerrar sesión",
    description:
      "Elimina las cookies accessToken y refreshToken del navegador, cerrando la sesión activa del usuario.",
  })
  @ApiOkResponse({
    description: "Sesión cerrada exitosamente",
  })
  @Get('me')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Obtener perfil del usuario autenticado',
    description:
      'Devuelve los datos del perfil del usuario autenticado mediante el accessToken.',
  })
  @ApiOkResponse({
    description: 'Perfil obtenido exitosamente',
  })
  @ApiStandardErrors()
  async me(@CurrentUser() user: { address: string }) {
    const data = await this.auth.me(user.address);
    return {
      success: true,
      data,
      message: 'Perfil obtenido exitosamente',
    };
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Cerrar sesión',
    description:
      'Elimina las cookies accessToken y refreshToken del navegador, cerrando la sesión activa del usuario.',
  })
  @ApiOkResponse({
    description: 'Sesión cerrada exitosamente',
  })
  logout(@Res({ passthrough: true }) reply: ReplyWithCookies) {
    const isProduction = this.configService.get("NODE_ENV") === "production";

    reply.setCookie("accessToken", "", {
      httpOnly: true,
      secure: isProduction,
      sameSite: "lax",
      path: "/",
      maxAge: 0,
    });

    reply.setCookie("refreshToken", "", {
      httpOnly: true,
      secure: isProduction,
      sameSite: "lax",
      path: "/",
      maxAge: 0,
    });

    return {
      success: true,
      data: null,
      message: "Sesión cerrada exitosamente",
    };
  }
}
