/** Shape of `req.user` set by {@link JwtAuthGuard}. */
export type AuthenticatedUser = {
  id: string;
  email: string;
};
