import { ConflictException, Logger, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcryptjs';
import { AuthService } from './auth.service';
import { UsersService } from '../users/users.service';

describe('AuthService', () => {
  const users = {
    create: jest.fn(),
    findByEmail: jest.fn(),
    findById: jest.fn(),
  };
  const jwt = {
    signAsync: jest.fn().mockResolvedValue('jwt-token'),
  };
  const config = {
    get: jest.fn((key: string) => (key === 'BCRYPT_COST' ? 4 : undefined)),
  };

  let service: AuthService;

  beforeAll(() => {
    Logger.overrideLogger(false);
  });

  beforeEach(async () => {
    jest.clearAllMocks();
    jwt.signAsync.mockResolvedValue('jwt-token');
    service = new AuthService(
      users as unknown as UsersService,
      jwt as unknown as JwtService,
      config as unknown as ConfigService,
    );
    await service.onModuleInit();
  });

  it('creates the user and returns a public user on sign up', async () => {
    users.findByEmail.mockResolvedValue(null);
    users.create.mockImplementation(async (input: { email: string; name: string; password: string }) => ({
      id: 'user-1',
      email: input.email,
      name: input.name,
    }));

    const result = await service.signUp({
      email: 'Ada@Example.com',
      name: 'Ada Lovelace',
      password: 'Correct-horse-1',
    });

    expect(result.user).toEqual({
      id: 'user-1',
      email: 'ada@example.com',
      name: 'Ada Lovelace',
    });
    expect(result.accessToken).toBe('jwt-token');
    expect(users.create).toHaveBeenCalledWith({
      email: 'ada@example.com',
      name: 'Ada Lovelace',
      password: 'Correct-horse-1',
    });
    expect(jwt.signAsync).toHaveBeenCalledWith({ userId: 'user-1', email: 'ada@example.com' });
  });

  it('rejects a duplicate email before creating a user', async () => {
    users.findByEmail.mockResolvedValue({ id: 'existing' });

    await expect(
      service.signUp({ email: 'ada@example.com', name: 'Ada', password: 'Correct-horse-1' }),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(users.create).not.toHaveBeenCalled();
  });

  it('rejects an unknown email and still compares a hash', async () => {
    users.findByEmail.mockResolvedValue(null);
    const compare = jest.spyOn(bcrypt, 'compare');

    await expect(
      service.signIn({ email: 'missing@example.com', password: 'Correct-horse-1' }),
    ).rejects.toThrow('Invalid email or password.');
    expect(compare).toHaveBeenCalled();
  });

  it('rejects a wrong password with the same message', async () => {
    const passwordHash = await bcrypt.hash('Correct-horse-1', 4);
    users.findByEmail.mockResolvedValue({
      id: 'user-1',
      email: 'ada@example.com',
      name: 'Ada',
      passwordHash,
    });

    await expect(
      service.signIn({ email: 'ada@example.com', password: 'Wrong-password-1' }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('signs in with a matching password', async () => {
    const passwordHash = await bcrypt.hash('Correct-horse-1', 4);
    users.findByEmail.mockResolvedValue({
      id: 'user-1',
      email: 'ada@example.com',
      name: 'Ada Lovelace',
      passwordHash,
    });

    const result = await service.signIn({ email: 'Ada@Example.com', password: 'Correct-horse-1' });

    expect(result.user).toEqual({
      id: 'user-1',
      email: 'ada@example.com',
      name: 'Ada Lovelace',
    });
    expect(result).not.toHaveProperty('passwordHash');
  });

  it('rejects a profile lookup when the user no longer exists', async () => {
    users.findById.mockResolvedValue(null);
    await expect(service.getProfile('missing')).rejects.toBeInstanceOf(UnauthorizedException);
  });
});
