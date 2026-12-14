import { ConflictException, Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcryptjs';
import type { JwtPayload } from '../../common/types/jwt-payload.type';
import { UserResponseDto } from '../users/dto/user-response.dto';
import { UsersService } from '../users/users.service';
import { SignInDto } from './dto/sign-in.dto';
import { SignUpDto } from './dto/sign-up.dto';

export type AuthResult = {
  user: UserResponseDto;
  accessToken: string;
};

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  private dummyHash = '';

  constructor(
    private readonly users: UsersService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  async onModuleInit(): Promise<void> {
    this.dummyHash = await bcrypt.hash('not-a-real-password', this.cost());
  }

  async signUp(dto: SignUpDto): Promise<AuthResult> {
    const email = dto.email.trim().toLowerCase();
    const existing = await this.users.findByEmail(email);
    if (existing) {
      throw new ConflictException('An account with this email already exists.');
    }

    const user = await this.users.create({
      email,
      name: dto.name.trim(),
      password: dto.password,
    });
    const publicUser = UserResponseDto.from(user);
    this.logger.log(`Signed up user ${publicUser.id}`);
    return { user: publicUser, accessToken: await this.sign(publicUser) };
  }

  async signIn(dto: SignInDto): Promise<AuthResult> {
    const email = dto.email.trim().toLowerCase();
    const user = await this.users.findByEmail(email);
    const hash = user?.passwordHash ?? this.dummyHash;
    const passwordMatches = hash ? await bcrypt.compare(dto.password, hash) : false;
    if (!user || !passwordMatches) {
      this.logger.warn('Sign-in rejected');
      throw new UnauthorizedException('Invalid email or password.');
    }

    const publicUser = UserResponseDto.from(user);
    this.logger.log(`Signed in user ${publicUser.id}`);
    return { user: publicUser, accessToken: await this.sign(publicUser) };
  }

  async getProfile(userId: string): Promise<UserResponseDto> {
    const user = await this.users.findById(userId);
    if (!user) {
      throw new UnauthorizedException('Your session is no longer valid.');
    }
    return UserResponseDto.from(user);
  }

  private cost(): number {
    const raw = Number(this.config.get<string | number>('BCRYPT_COST') ?? 12);
    if (!Number.isInteger(raw) || raw < 4 || raw > 15) {
      return 12;
    }
    return raw;
  }

  private sign(user: UserResponseDto): Promise<string> {
    const payload: JwtPayload = { userId: user.id, email: user.email };
    return this.jwt.signAsync(payload);
  }
}
