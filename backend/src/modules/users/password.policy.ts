import {
  Validate,
  ValidationArguments,
  ValidatorConstraint,
  ValidatorConstraintInterface,
} from 'class-validator';

export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 72;

export function passwordPolicyError(password: string): string | null {
  if (password.length < PASSWORD_MIN) {
    return `Password must be at least ${PASSWORD_MIN} characters.`;
  }
  if (password.length > PASSWORD_MAX) {
    return `Password must be at most ${PASSWORD_MAX} characters.`;
  }
  if (!/[A-Za-z]/.test(password)) {
    return 'Password must include at least one letter.';
  }
  if (!/\d/.test(password)) {
    return 'Password must include at least one number.';
  }
  if (!/[^A-Za-z0-9]/.test(password)) {
    return 'Password must include at least one special character.';
  }
  return null;
}

@ValidatorConstraint({ name: 'passwordPolicy', async: false })
export class PasswordPolicyConstraint implements ValidatorConstraintInterface {
  validate(value: unknown): boolean {
    return typeof value === 'string' && passwordPolicyError(value) === null;
  }

  defaultMessage(args?: ValidationArguments): string {
    if (typeof args?.value !== 'string') {
      return 'Password must be a string.';
    }
    return passwordPolicyError(args.value) ?? 'Password is invalid.';
  }
}

export function IsStrongPassword(): PropertyDecorator {
  return Validate(PasswordPolicyConstraint);
}
