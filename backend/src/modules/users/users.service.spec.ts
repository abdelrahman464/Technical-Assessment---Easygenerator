import { BadRequestException, ConflictException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import bcrypt from 'bcryptjs';
import { Model, Types } from 'mongoose';
import { UserDocument } from './schemas/user.schema';
import { UsersService } from './users.service';

describe('UsersService', () => {
  const exec = jest.fn();
  const select = jest.fn().mockReturnValue({ exec });
  const findOne = jest.fn().mockReturnValue({ select });
  const findById = jest.fn().mockReturnValue({ exec });
  const create = jest.fn();
  const model = { create, findOne, findById } as unknown as Model<UserDocument>;
  const config = {
    get: jest.fn((key: string) => (key === 'BCRYPT_COST' ? 4 : undefined)),
  };
  const service = new UsersService(model, config as unknown as ConfigService);

  beforeEach(() => {
    jest.clearAllMocks();
    select.mockReturnValue({ exec });
    findOne.mockReturnValue({ select });
    findById.mockReturnValue({ exec });
  });

  it('rejects a password that breaks the policy before writing', async () => {
    await expect(
      service.create({ email: 'ada@example.com', name: 'Ada', password: 'short' }),
    ).rejects.toThrow('Password must be at least 8 characters.');
    expect(create).not.toHaveBeenCalled();
  });

  it('stores a hash of a valid password', async () => {
    create.mockImplementation(async (input: { passwordHash: string }) => input);
    const created = (await service.create({
      email: 'ada@example.com',
      name: 'Ada',
      password: 'Correct-horse-1',
    })) as unknown as { passwordHash: string };
    expect(created.passwordHash).not.toBe('Correct-horse-1');
    expect(created.passwordHash.startsWith('$2')).toBe(true);
    await expect(bcrypt.compare('Correct-horse-1', created.passwordHash)).resolves.toBe(true);
  });

  it('turns a duplicate key error into a conflict', async () => {
    create.mockRejectedValue({ code: 11000 });
    await expect(
      service.create({ email: 'ada@example.com', name: 'Ada', password: 'Correct-horse-1' }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('rethrows unexpected create errors', async () => {
    create.mockRejectedValue(new Error('boom'));
    await expect(
      service.create({ email: 'ada@example.com', name: 'Ada', password: 'Correct-horse-1' }),
    ).rejects.toThrow('boom');
  });

  it('looks up email in lowercase and includes the password hash', async () => {
    exec.mockResolvedValue(null);
    await service.findByEmail('Ada@Example.com');
    expect(findOne).toHaveBeenCalledWith({ email: 'ada@example.com' });
    expect(select).toHaveBeenCalledWith('+passwordHash');
  });

  it('does not query an invalid id', async () => {
    await expect(service.findById('not-an-id')).rejects.toBeInstanceOf(BadRequestException);
    expect(findById).not.toHaveBeenCalled();
  });

  it('queries a valid id', async () => {
    const id = new Types.ObjectId().toString();
    exec.mockResolvedValue(null);
    await service.findById(id);
    expect(findById).toHaveBeenCalledWith(id);
  });
});
