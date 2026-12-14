import { Body, Controller, Get, HttpCode, HttpStatus, Post, Res, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiCookieAuth, ApiCreatedResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { CookieService } from '../../common/cookies/cookie.service';
import { GetAuthUser } from '../../common/decorators/get-auth-user.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import type { AuthenticatedUser } from '../../common/types/authenticated-user.type';
import { UserResponseDto } from '../users/dto/user-response.dto';
import { AuthService } from './auth.service';
import { AuthResponseDto } from './dto/auth-response.dto';
import { SignInDto } from './dto/sign-in.dto';
import { SignUpDto } from './dto/sign-up.dto';

@ApiTags('Authentication')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly cookies: CookieService,
  ) {}

  @Post('signup')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create an account and start a session' })
  @ApiCreatedResponse({ type: AuthResponseDto })
  async signUp(@Body() dto: SignUpDto, @Res({ passthrough: true }) response: Response): Promise<AuthResponseDto> {
    const result = await this.auth.signUp(dto);
    this.cookies.setAuthCookie(response, result.accessToken);
    return new AuthResponseDto(result.user);
  }

  @Post('signin')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Sign in with email and password' })
  @ApiOkResponse({ type: AuthResponseDto })
  async signIn(@Body() dto: SignInDto, @Res({ passthrough: true }) response: Response): Promise<AuthResponseDto> {
    const result = await this.auth.signIn(dto);
    this.cookies.setAuthCookie(response, result.accessToken);
    return new AuthResponseDto(result.user);
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'End the current session' })
  logout(@Res({ passthrough: true }) response: Response) {
    this.cookies.clearAuthCookie(response);
    return { success: true };
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiCookieAuth()
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Read the signed-in user' })
  @ApiOkResponse({ type: UserResponseDto })
  me(@GetAuthUser() user: AuthenticatedUser): Promise<UserResponseDto> {
    return this.auth.getProfile(user.id);
  }
}
