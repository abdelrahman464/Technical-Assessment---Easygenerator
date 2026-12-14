import { passwordPolicyError } from './password.policy';

describe('password policy', () => {
  it.each([
    ['short', 'Password must be at least 8 characters.'],
    ['lettersletters', 'Password must include at least one number.'],
    ['abcdef1', 'Password must be at least 8 characters.'],
    ['letters2', 'Password must include at least one special character.'],
    ['12345678!', 'Password must include at least one letter.'],
    ['a'.repeat(73), 'Password must be at most 72 characters.'],
  ])('rejects password %s', (password, message) => {
    expect(passwordPolicyError(password)).toBe(message);
  });

  it('accepts a password that meets every rule', () => {
    expect(passwordPolicyError('Correct-horse-1')).toBeNull();
  });
});
