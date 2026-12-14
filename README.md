# Authentication application

Sign up, sign in, and open a protected welcome page. The browser keeps the session in an httpOnly cookie. Passwords are stored only as bcrypt hashes.

## Layout

| Path | What it is |
| --- | --- |
| `frontend/` | React + TypeScript (Vite) |
| `backend/` | NestJS + Mongoose |
| `docker-compose.yml` | Frontend, API, and MongoDB |
| `Jenkinsfile` | Install, test, and build images |
| `ansible/playbook.yml` | Install Docker and start the stack |
| `AI.md` | How AI assistance was used |

## Rules the forms and the API both enforce

- Email must be a valid address. It is stored in lowercase.
- Name must be at least 3 characters after trimming, and at most 80.
- Password must be 8 to 72 characters and include a letter, a number, and a special character (any non-alphanumeric character).

The application page shows **Welcome to the application.** and a Logout button.

## Environment

Copy `backend/.env.example` to `backend/.env` and set the variables there. `.env` is gitignored. Do not commit a real connection string or `JWT_SECRET`.

| Variable | Purpose |
| --- | --- |
| `MONGODB_URI` | MongoDB connection string (`mongodb://` or `mongodb+srv://`) |
| `JWT_SECRET` | HMAC secret, at least 16 characters |
| `JWT_EXPIRES_IN` | Token lifetime, such as `1d` or `1h` |
| `BCRYPT_COST` | bcrypt cost, 4–15. Use 12 outside tests |
| `PORT` | API port. Default `3000` |
| `CORS_ORIGIN` | Comma-separated browser origins |
| `COOKIE_SECURE` | `true` only behind HTTPS. Leave `false` for local HTTP |
| `NODE_ENV` | `development`, `test`, or `production` |

Docker Compose does not read that file. It starts its own MongoDB and uses `JWT_SECRET` from the shell if you set one. Otherwise it uses a local development default and the API logs a warning. Set a unique `JWT_SECRET` before exposing the stack beyond your machine.

## Run with Docker

From the repository root, with Docker Compose v2:

```bash
docker compose up --build
```

- App: http://localhost:8080
- API docs: http://localhost:8080/api/docs
- API directly: http://localhost:3000

The Compose MongoDB service is only for this local stack. It has no auth and its port is not published.

## Run locally

Requirements: Node.js 22 and a reachable MongoDB.

```bash
cd backend
cp .env.example .env
# edit .env
npm install
npm run start:dev
```

```bash
cd frontend
npm install
npm run dev
```

The Vite dev server proxies `/api` to `http://localhost:3000`, so the cookie stays on one origin.   
Open http://localhost:5173/signup.

## Tests

```bash
cd backend && npm test
cd frontend && npm test
```

Backend unit tests use Jest. The API suite uses Node's test runner against an in-memory MongoDB started by the test, never the URI in `.env`. Frontend tests use Vitest.

`npm run build` in each app typechecks and produces a production build.

## HTTP API

| Method | Path | Auth |
| --- | --- | --- |
| `POST` | `/api/auth/signup` | Public. Sets the session cookie |
| `POST` | `/api/auth/signin` | Public. Sets the session cookie |
| `POST` | `/api/auth/logout` | Public. Clears the cookie |
| `GET` | `/api/auth/me` | httpOnly cookie or `Authorization: Bearer` |
| `GET` | `/api/health` | Public |
| `GET` | `/api/docs` | Swagger UI |

Sign-in failures use one message, `Invalid email or password.`, whether the email is unknown or the password is wrong. A duplicate email returns 409.

## Jenkins and Ansible

`Jenkinsfile` expects an agent with Node.js 22, npm, and Docker Compose v2. It installs dependencies, runs both test suites, builds both apps, and builds the Compose images. It does not receive a hosted database URI.

Ansible, on a Debian-family host:

```bash
export JWT_SECRET='a long random string'
ansible-playbook -i ansible/inventory.ini ansible/playbook.yml
```

Copy `ansible/inventory.example.ini` to `ansible/inventory.ini` (gitignored) and set the host. The playbook refuses to run without `JWT_SECRET`. It does not copy `.env` or a hosted MongoDB URI. Compose starts a local database.

## How this maps to the scoring criteria

1. **Functionality.** Sign up, sign in, field rules, protected `GET /api/auth/me`, and the welcome page with logout.
2. **Production-readiness.** bcrypt hashes, httpOnly session cookie, Helmet, CORS allow-list, validation that rejects extra fields, rate limiting, secrets only from the environment, and a non-root API container.
3. **Code quality.** Separate auth and user modules, DTO validation, strict TypeScript, and tests around the rules and the HTTP API.
4. **Delivery.** Two apps, Compose, and one command to test each app.
5. **Bonus.** Pino logging with redacted cookies and passwords, a single error response shape, automated tests, Jenkins and Ansible, and Swagger.
