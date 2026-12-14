/** Claims stored in the access token. `iat` and `exp` are added when the token is signed. */
export type JwtPayload = {
  userId: string; 
  email: string;
  iat?: number;
  exp?: number;
};
