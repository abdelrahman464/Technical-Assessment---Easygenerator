import { describe, expect, it } from 'vitest';
import { WELCOME_MESSAGE, passwordPolicyError, validateSignIn, validateSignUp } from './validation';

describe('sign-up validation', () => {
  const valid = {
    email: 'ada@example.com',
    name: 'Ada Lovelace',
    password: 'Correct-horse-1',
  };

  it('accepts a valid account', () => {
    expect(validateSignUp(valid)).toEqual({});
  });

  it('keeps the required welcome copy', () => {
    expect(WELCOME_MESSAGE).toBe('Welcome to the application.');
  });

  it('rejects an invalid email and a short trimmed name', () => {
    expect(validateSignUp({ ...valid, email: 'ada', name: '  Al ' })).toMatchObject({
      email: 'Enter a valid email address.',
      name: 'Name must be at least 3 characters.',
    });
  });

  it.each([
    ['short', 'Password must be at least 8 characters.'],
    ['lettersletters', 'Password must include at least one number.'],
    ['letters2', 'Password must include at least one special character.'],
    ['12345678!', 'Password must include at least one letter.'],
    ['a'.repeat(73), 'Password must be at most 72 characters.'],
  ])('rejects password %s', (password, message) => {
    expect(passwordPolicyError(password)).toBe(message);
    expect(validateSignUp({ ...valid, password }).password).toBe(message);
  });

  it('does not enforce password strength on sign-in', () => {
    expect(validateSignIn({ email: 'ada@example.com', password: 'short' })).toEqual({});
    expect(validateSignIn({ email: 'ada', password: '' })).toMatchObject({
      email: 'Enter a valid email address.',
      password: 'Password is required.',
    });
  });
});
