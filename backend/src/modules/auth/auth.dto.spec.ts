import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { expiresInToMs } from '../../common/cookies/cookie.service';
import { SignInDto } from './dto/sign-in.dto';
import { SignUpDto } from './dto/sign-up.dto';

async function messagesOf(cls: new () => object, plain: object): Promise<string[]> {
  const instance = plainToInstance(cls, plain);
  const errors = await validate(instance);
  return errors.flatMap((error) => Object.values(error.constraints ?? {}));
}

describe('auth field rules', () => {
  const valid = {
    email: '  Ada@Example.com ',
    name: '  Ada Lovelace  ',
    password: 'Correct-horse-1',
  };

  it('accepts a valid sign-up and normalizes email and name', async () => {
    const instance = plainToInstance(SignUpDto, valid);
    expect(await validate(instance)).toHaveLength(0);
    expect(instance.email).toBe('ada@example.com');
    expect(instance.name).toBe('Ada Lovelace');
  });

  it('accepts a password on sign-up and leaves the strength rules to user creation', async () => {
    const instance = plainToInstance(SignUpDto, { ...valid, password: 'short' });
    expect(await validate(instance)).toHaveLength(0);
  });

  it('rejects a short name after trimming', async () => {
    const errors = await messagesOf(SignUpDto, { ...valid, name: '  Al  ' });
    expect(errors).toContain('Name must be at least 3 characters.');
  });

  it('rejects an invalid email', async () => {
    const errors = await messagesOf(SignUpDto, { ...valid, email: 'not-an-email' });
    expect(errors).toContain('Enter a valid email address.');
  });

  it('does not apply the strength rules on sign-in', async () => {
    const instance = plainToInstance(SignInDto, { email: 'ada@example.com', password: 'short' });
    expect(await validate(instance)).toHaveLength(0);
  });

  it('requires a password on sign-in', async () => {
    const errors = await messagesOf(SignInDto, { email: 'ada@example.com', password: '' });
    expect(errors).toContain('Password is required.');
  });

  it('converts expiry strings to milliseconds', () => {
    expect(expiresInToMs('1h')).toBe(3_600_000);
    expect(expiresInToMs('1d')).toBe(86_400_000);
  });
});
