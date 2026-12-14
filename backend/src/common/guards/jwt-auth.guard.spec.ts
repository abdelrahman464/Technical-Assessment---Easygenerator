import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ACCESS_TOKEN_COOKIE } from '../cookies/cookie.service';
import { JwtAuthGuard } from './jwt-auth.guard';

function contextFor(request: object): ExecutionContext {
  return {
    switchToHttp: () => ({ getRequest: () => request }),
  } as ExecutionContext;
}

describe('JwtAuthGuard', () => {
  const jwt = new JwtService({
    secret: 'test-jwt-secret-value',
    signOptions: { expiresIn: '1h' },
  });
  const guard = new JwtAuthGuard(jwt);
  const token = jwt.sign({ userId: 'user-1', email: 'ada@example.com' });

  it('accepts the access-token cookie and sets the user', () => {
    const request = { cookies: { [ACCESS_TOKEN_COOKIE]: token }, headers: {} };
    expect(guard.canActivate(contextFor(request))).toBe(true);
    expect(request).toMatchObject({ user: { id: 'user-1', email: 'ada@example.com' } });
  });

  it('accepts a bearer token', () => {
    const request = { headers: { authorization: `Bearer ${token}` }, cookies: {} };
    expect(guard.canActivate(contextFor(request))).toBe(true);
    expect(request).toMatchObject({ user: { id: 'user-1', email: 'ada@example.com' } });
  });

  it('rejects a missing or invalid token', () => {
    expect(() => guard.canActivate(contextFor({ headers: {}, cookies: {} }))).toThrow(UnauthorizedException);
    expect(() =>
      guard.canActivate(contextFor({ headers: { authorization: 'Bearer not-a-token' }, cookies: {} })),
    ).toThrow(UnauthorizedException);
  });

  it('rejects a token that is missing the user id', () => {
    const incomplete = jwt.sign({ email: 'ada@example.com' });
    expect(() =>
      guard.canActivate(contextFor({ headers: { authorization: `Bearer ${incomplete}` }, cookies: {} })),
    ).toThrow('Your session is no longer valid.');
  });
});
