# Project Context

Authentication app: sign up, sign in, and a protected welcome page. The browser session is an httpOnly cookie. The API is the only process that talks to MongoDB. Passwords are stored as bcrypt hashes.

This file is the working context for further changes. It records the architecture, the boundaries, and the judgement calls already made with AI. How to run the stack is in `README.md`.

## Architecture

```text
Browser
  pages and forms  →  api/client.ts (credentials: include)
        │
        │  /api  (Vite proxy in dev, nginx in the image)
        ▼
NestJS
  ValidationPipe → AuthController / HealthController
        │
        ├─ AuthService        session, JWT, dummy-hash sign-in
        ├─ UsersService       password policy, bcrypt, user documents
        ├─ JwtAuthGuard       cookie or Bearer, verifies JwtPayload
        └─ CookieService      httpOnly access_token
        │
        ▼
MongoDB   users collection, unique email
```

The frontend never imports backend code and never opens a database connection. `GET /api/auth/me` is called from `AuthProvider` on load. The welcome page renders only after that call returns a user.

JSON from sign-up and sign-in is the user (`id`, `email`, `name`). The token is not in that body. `AuthService` can still return a token so a unit test can assert it without HTTP. `AuthController` writes it only through `CookieService`.

## Stack

| Layer | Choice |
| --- | --- |
| Frontend | React, TypeScript, Vite, React Router, Vitest |
| API | NestJS 11, class-validator DTOs, Pino, Swagger |
| Data | Mongoose 9.13, MongoDB driver pinned to 7.10.0 |
| Session | JWT in an httpOnly cookie. HS256. Claim is `userId`, not `sub` |
| Delivery | Docker Compose, Jenkins, Ansible |

Nest 12 was generated first. It is ESM-only, and Jest on Node 22 cannot load it. The API stays on Nest 11 so local tests, the image, and Jenkins share one CommonJS build.

## Modules

| Path | Owns |
| --- | --- |
| `frontend/src/pages` | Sign-up, sign-in, welcome |
| `frontend/src/lib/validation.ts` | The same field sentences the API returns |
| `frontend/src/api` | `fetch` with `VITE_API_URL` in dev. Relative `/api` in the image |
| `backend/src/modules/auth` | Sign-up, sign-in, logout, `GET /me`, request and response DTOs |
| `backend/src/modules/users` | User schema, `UserResponseDto`, password policy, hashing |
| `backend/src/modules/health` | `GET /api/health` |
| `backend/src/common/guards` | `JwtAuthGuard`. No Passport strategy |
| `backend/src/common/cookies` | `CookieService` |
| `backend/src/common/decorators` | `GetAuthUser` |
| `backend/src/common/types` | `JwtPayload`, `AuthenticatedUser` |
| `backend/src/common/pipes` | `ParseObjectIdPipe` |
| `backend/src/config` | Joi env validation via global `ConfigModule` |

## Session and data

`JwtPayload` is `{ userId, email }`. The guard and the signer share that type. A token that still uses `sub` is rejected.

`UserResponseDto.from()` copies `id`, `email`, and `name` only. Sign-up and sign-in wrap that in `AuthResponseDto`.

Email is stored lowercase and unique. A duplicate is rejected in the service and again by the index. Unknown email and wrong password both return `Invalid email or password.` Sign-in of an unknown email still runs `bcrypt.compare` against a hash computed once at startup, then ignores the result.

Password rules (8–72 characters, a letter, a number, a special character) live in `backend/src/modules/users/password.policy.ts` and run inside `create`. `SignUpDto` only requires a non-empty password. Sign-in caps length at 72 and does not repeat the strength rules.

`ParseObjectIdPipe` rejects a value that is not a strict ObjectId before `findById` queries. `findById` is async so that rejection is a failed promise.

## Conventions

- Request and response shapes are classes in `dto/`, not exported TypeScript types beside the service.
- Config is `ConfigService` after Joi validation. Do not read `process.env` in a service.
- Errors leave the API as `{ statusCode, message, error }`.
- Logs redact cookies and passwords.
- Field copy on the form matches the API message for that rule.
- A change is done when the diff matches these boundaries and the tests that cover it pass.

```bash
cd backend && npm test
cd frontend && npm test
```

Backend unit tests are Jest. `test/auth.e2e.ts` is Node's test runner plus `ts-node`, because Jest's sandbox breaks this driver's BSON metadata (`ClientMetadataMissingField`). `NODE_ENV=test` and `MONGODB_URI` are set before `AppModule` loads. `ConfigModule` snapshots the environment at import time.

## Prompts that worked

The first pass built both apps, the tests, Compose, Jenkins, and Ansible from the written task. The follow-ups that held were scoped to one boundary, named the owner of the rule, and said what the change must leave untouched.

**Configuration.** Register a global `ConfigModule`. Validate the environment with Joi before the process listens, and read every setting through `ConfigService`. Services do not touch `process.env`.

**API contracts.** Keep every request and response as a class DTO. Replace the public user type with `UserResponseDto.from()`, and return only `id`, `email`, and `name`. Sign-up and sign-in wrap that user in `AuthResponseDto`.

**Session.** Verify the token inside `JwtAuthGuard`. Write and clear the httpOnly cookie in `CookieService`. Read the current user with `GetAuthUser`. Place auth, users, and health under `src/modules`. One access token. No Redis, no refresh token, no Passport.

**Identity.** Introduce a shared `JwtPayload` of `userId` and `email`. Sign and verify that claim. Reject a token that still carries `sub`.

**Password ownership.** Move the strength rules into the users module. Enforce them inside `UsersService.create`, in the same method that bcrypt-hashes the password. `SignUpDto` only requires that a password was sent.

**Identifiers.** Add a pipe that rejects a value which is not a strict MongoDB ObjectId, and run it before `findById` queries the database.

**Local configuration.** Point the developer database at `mongodb://127.0.0.1:27017/Easygenerator`. Set `VITE_API_URL` for the Vite dev server only. Leave that variable out of the Docker image and Compose.

**Request validation.** Use a global `ValidationPipe` with whitelist and `forbidNonWhitelisted`. A client that sends `passwordHash`, or any field the DTO does not declare, receives 400. The hash is created only inside `UsersService.create`.

**Sign-in.** Unknown email and wrong password both return `Invalid email or password.` On startup, hash one throwaway string at `BCRYPT_COST`. An unknown email still runs `bcrypt.compare` against that hash, then the result is ignored.

**Uniqueness.** Store email in lowercase. Reject a duplicate in the service and again with a unique index, so two concurrent sign-ups cannot both succeed.

**Errors.** Map every exception to `{ statusCode, message, error }`. Do not return stack traces, Mongoose errors, or the JWT secret.

**Headers and docs.** Keep Helmet. Turn the content-security policy off so Swagger can load its inline scripts. Send HSTS only when `COOKIE_SECURE=true`. Document the cookie `access_token` and a Bearer token in Swagger.

**Logging.** Use Pino. Redact the cookie header, the authorization header, and password fields.

**Frontend session.** `AuthProvider` calls `GET /api/auth/me` on load, with `credentials: 'include'`. The welcome page shows **Welcome to the application.** and Logout. Form messages use the same sentences as the API rules.

**Tests.** Keep unit tests on Jest. Run the HTTP suite with Node's test runner and `ts-node`, against an in-memory MongoDB. Set `NODE_ENV=test` and `MONGODB_URI` before `AppModule` is imported. Refuse a `mongodb.net` URI. Frontend tests stay on Vitest.

**Runtime.** Pin the API to Nest 11 so Jest on Node 22 can load it. Pin Mongoose to 9.13 and the MongoDB driver to 7.10.0.

**Docker.** Ship three Compose services: MongoDB 8.0, the API, and nginx. The database has no auth, its port is not published, and the API waits until `mongosh` reports healthy. Inside the stack the API uses `mongodb://mongo:27017/Easygenerator`. It does not read `backend/.env`. `JWT_SECRET` comes from the shell, with a local default that the API warns on. `COOKIE_SECURE` stays `false` because this stack is HTTP. CORS allows `http://localhost:8080` and `http://localhost:5173`.

Build the API as a multi-stage Node 22 image. The runtime stage installs production dependencies only, copies `dist`, and runs as `USER node`. Its healthcheck is `GET /api/health`. Build the frontend the same way, then serve `dist` from nginx 1.27. nginx proxies `/api/` to `http://backend:3000` and falls back to `index.html` for the client routes. `frontend/.dockerignore` excludes `.env`, so `VITE_API_URL` is never baked into the image.

**Ansible.** Target a Debian-family host. Install `docker.io` and `docker-compose-v2`, then fail the play unless `JWT_SECRET` is exported and longer than 15 characters. Do not commit that secret, and do not copy a developer `.env` or a hosted MongoDB URI. Pack the repo on the control node, excluding `.git`, `node_modules`, `dist`, `coverage`, and `.env`. Unpack it to `/opt/auth-app`. Write only `JWT_SECRET` into `/opt/auth-app/.env` with mode `0600`, and keep that task out of the log. Start the stack with `docker compose up -d --build`, so Compose brings up its own MongoDB. The inventory file is a copy of `ansible/inventory.example.ini` and stays gitignored.

## Where generated output was corrected

- Nest 12 could not be tested on Node 22. Pinned to Nest 11.
- Mongoose 8's driver sits in the SRV-redirect advisory range. Pinned Mongoose 9.13 and driver 7.10.0. Compose runs MongoDB 8.0.
- HTTP tests could not stay on Jest. They run on the Node test runner, in memory, and refuse `mongodb.net`.
- Helmet's default content-security policy blanks Swagger. CSP is off. HSTS is on only when `COOKIE_SECURE=true`.
- Deleting `public-user.ts` left a stale import and the API failed to compile until auth used `UserResponseDto`.
- `mongodb+srv` failed here with `querySrv ECONNREFUSED`. That is DNS, not a bad password. Local `.env` uses a standard `mongodb://` URI. Compose still uses its own `mongo` service and does not read that file.
- `ParseObjectIdPipe` threw inside `findById` before the method returned a promise. `findById` is async so callers and tests see a rejection.

## Decisions taken differently from the suggestion

The common JWT layout that was suggested included Redis, refresh tokens, and Passport. This API keeps one access token, verified in `JwtAuthGuard`, and no session store.

The usual JWT subject is `sub`. This API uses `userId`.

The first draft put password strength on `SignUpDto`. Strength is enforced when the user is created, so any later caller of `UsersService.create` gets the same rule.

`COOKIE_SECURE` is not tied to `NODE_ENV=production`. That coupling would drop the cookie on the HTTP Compose stack.

`VITE_API_URL` stays out of the image. A baked-in `http://localhost:3000` would skip the nginx proxy.

The dummy bcrypt hash stayed after I checked it. It exists so an unknown email costs the same work as a wrong password.
