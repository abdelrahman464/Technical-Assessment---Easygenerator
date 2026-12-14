import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { Request } from 'express';
import { ACCESS_TOKEN_COOKIE } from '../cookies/cookie.service';
import type { AuthenticatedUser } from '../types/authenticated-user.type';
import type { JwtPayload } from '../types/jwt-payload.type';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private readonly jwt: JwtService) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    const token = this.extractToken(request);
    if (!token) {
      throw new UnauthorizedException();
    }

    let payload: JwtPayload;
    try {
      payload = this.jwt.verify<JwtPayload>(token, { algorithms: ['HS256'] });
    } catch {
      throw new UnauthorizedException();
    }

    if (!payload.userId || !payload.email) {
      throw new UnauthorizedException('Your session is no longer valid.');
    }

    (request as Request & { user: AuthenticatedUser }).user = {
      id: payload.userId,
      email: payload.email,
    };
    return true;
  }

  private extractToken(request: Request): string | null {
    const header = request.headers.authorization;
    if (header) {
      const [scheme, token] = header.split(' ');
      if (scheme === 'Bearer' && token) {
        return token;
      }
    }

    const cookies = request.cookies as { access_token?: string } | undefined;
    return cookies?.[ACCESS_TOKEN_COOKIE] ?? null;
  }
}
