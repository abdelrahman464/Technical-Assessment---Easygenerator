import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { CookieOptions, Response } from 'express';

export const ACCESS_TOKEN_COOKIE = 'access_token';

const UNITS: Record<string, number> = {
  s: 1000,
  m: 60_000,
  h: 3_600_000,
  d: 86_400_000,
};

export function expiresInToMs(value: string): number {
  const match = /^(\d+)([smhd])$/.exec(value);
  if (!match) {
    return UNITS.d;
  }
  return Number(match[1]) * UNITS[match[2]];
}

@Injectable()
export class CookieService {
  constructor(private readonly config: ConfigService) {}

  getBaseOptions(): CookieOptions {
    return {
      httpOnly: true,
      secure: this.config.get<string>('COOKIE_SECURE') === 'true',
      sameSite: 'lax',
      path: '/',
    };
  }

  setAuthCookie(response: Response, accessToken: string): void {
    response.cookie(ACCESS_TOKEN_COOKIE, accessToken, {
      ...this.getBaseOptions(),
      maxAge: expiresInToMs(this.config.get<string>('JWT_EXPIRES_IN') ?? '1d'),
    });
  }

  clearAuthCookie(response: Response): void {
    const options = this.getBaseOptions();
    response.clearCookie(ACCESS_TOKEN_COOKIE, {
      httpOnly: options.httpOnly,
      secure: options.secure,
      sameSite: options.sameSite,
      path: options.path,
    });
  }
}
