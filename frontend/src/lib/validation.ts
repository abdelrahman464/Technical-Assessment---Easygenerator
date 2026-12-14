export const WELCOME_MESSAGE = 'Welcome to the application.';

export type PublicUser = {
  id: string;
  email: string;
  name: string;
};

export type SignUpInput = {
  email: string;
  name: string;
  password: string;
};

export type SignInInput = {
  email: string;
  password: string;
};

export type FieldErrors = Partial<Record<'email' | 'name' | 'password', string>>;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function isEmail(value: string): boolean {
  return EMAIL_PATTERN.test(value);
}

export function passwordPolicyError(password: string): string | null {
  if (password.length < 8) {
    return 'Password must be at least 8 characters.';
  }
  if (password.length > 72) {
    return 'Password must be at most 72 characters.';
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

export function validateSignUp(input: SignUpInput): FieldErrors {
  const errors: FieldErrors = {};
  const email = input.email.trim();
  const name = input.name.trim();
  if (!isEmail(email)) {
    errors.email = 'Enter a valid email address.';
  }
  if (name.length < 3) {
    errors.name = 'Name must be at least 3 characters.';
  } else if (name.length > 80) {
    errors.name = 'Name must be at most 80 characters.';
  }
  const passwordError = passwordPolicyError(input.password);
  if (passwordError) {
    errors.password = passwordError;
  }
  return errors;
}

export function validateSignIn(input: SignInInput): FieldErrors {
  const errors: FieldErrors = {};
  if (!isEmail(input.email.trim())) {
    errors.email = 'Enter a valid email address.';
  }
  if (!input.password) {
    errors.password = 'Password is required.';
  } else if (input.password.length > 72) {
    errors.password = 'Password must be at most 72 characters.';
  }
  return errors;
}
