import { apiRequest } from './client';
import type { PublicUser, SignInInput, SignUpInput } from '../lib/validation';

export function signUp(input: SignUpInput): Promise<PublicUser> {
  return apiRequest<{ user: PublicUser }>('/api/auth/signup', {
    method: 'POST',
    body: JSON.stringify(input),
  }).then((result) => result.user);
}

export function signIn(input: SignInInput): Promise<PublicUser> {
  return apiRequest<{ user: PublicUser }>('/api/auth/signin', {
    method: 'POST',
    body: JSON.stringify(input),
  }).then((result) => result.user);
}

export function currentUser(): Promise<PublicUser> {
  return apiRequest<PublicUser>('/api/auth/me');
}

export function logout(): Promise<void> {
  return apiRequest('/api/auth/logout', { method: 'POST' });
}
