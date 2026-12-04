# API

NestJS backend for a RAGE game server. It handles accounts, email verification, login, sessions and characters, using PostgreSQL through Drizzle ORM.

The API is meant to be called by the **game server**, not directly by players.

## Stack

- NestJS 12, TypeScript
- PostgreSQL with Drizzle ORM
- Nodemailer with React Email templates (Mailpit for local mail)
- Vitest and Supertest

## Getting started

Requirements: Node.js, pnpm, Docker Desktop (or your own PostgreSQL database) and Mailpit.

Run these commands from the project root:

```bash
pnpm install
cp _api/.env.example _api/.env    # then fill in the values
# start the database and Mailpit, see "Local database" and "Local mail" below
pnpm api:db:push                  # apply the schema to the database in DATABASE_URL
pnpm dev:api
```

The API listens on port `3001` by default.

The root `api:` commands run the scripts of `_api` inside the `_api` folder, so `_api/.env` is the file that is used. Inside `_api` you can also use the plain script names, for example `pnpm db:push` and `pnpm start:dev` (see [Scripts](#scripts)).

## Local database

The Dockerfile in `docker/db` builds a PostgreSQL 18 image for local development. It sets the user and database name to `rage_server`. It does not build the API itself.

Make sure Docker Desktop is running, then build the image and create the container (once), from the project root:

```bash
pnpm docker:db:build
docker run -d --name rage-db -e POSTGRES_PASSWORD=devpassword -v rage-db-data:/var/lib/postgresql -p 127.0.0.1:5433:5432 rage-db
```

`pnpm docker:db:build` runs `docker build -t rage-db -f docker/db/Dockerfile docker/db`.

Set the matching connection string in `_api/.env`:

```dotenv
DATABASE_URL=postgresql://rage_server:devpassword@localhost:5433/rage_server
```

The database is on port `5433` of your computer (`5432` inside the container). `devpassword` is for local development only.

Daily use:

| Command                                                      | Description                                |
| ------------------------------------------------------------ | ------------------------------------------ |
| `pnpm docker:db:start`                                       | Start the existing database                |
| `pnpm docker:db:stop`                                        | Stop it, keeping the data                  |
| `pnpm docker:db:logs`                                        | Show database logs and keep following them |
| `docker exec -it rage-db psql -U rage_server -d rage_server` | Open a SQL prompt                          |

The data is kept in the named volume `rage-db-data`, so it survives `docker rm`. To start again with an empty database, remove the container and the volume:

```bash
docker rm -f rage-db
docker volume rm rage-db-data
```

The user, database name and password are applied only when the database is first created.

## Local mail

Mailpit catches the verification emails in development. Start it once:

```bash
docker run -d --name mailpit -p 1025:1025 -p 8025:8025 axllent/mailpit
```

After a reboot, start it again with `docker start mailpit`. Its SMTP port is `1025` (the default `MAIL_PORT`) and its web UI is at http://localhost:8025.

## Environment variables

| Variable                  | Required      | Default                          | Description                                                |
| ------------------------- | ------------- | -------------------------------- | ---------------------------------------------------------- |
| `DATABASE_URL`            | yes           |                                  | PostgreSQL connection string                               |
| `SERVER_KEY`              | yes           |                                  | Shared secret with the game server, at least 32 characters |
| `NODE_ENV`                | no            | `development`                    | `development`, `test` or `production`                      |
| `PORT`                    | no            | `3001`                           | Port to listen on                                          |
| `DB_POOL_MAX`             | no            | `10`                             | Maximum database connections                               |
| `DB_STATEMENT_TIMEOUT_MS` | no            | `15000`                          | Query timeout                                              |
| `LOG_LEVEL`               | no            | `debug`, or `info` in production | `debug`, `info`, `warn`, `error`                           |
| `CORS_ORIGINS`            | no            | empty (CORS off)                 | Comma-separated origins                                    |
| `TRUST_PROXY`             | no            | `1`                              | Number of trusted proxy hops                               |
| `SERVICE_ID`              | no            | `nest-typescript-starter`        | Service name for tracing and database connections          |
| `OBSERVE_APP_KEY`         | in production | empty                            | NestJS Observe key                                         |
| `OBSERVE_APP_SECRET`      | in production | empty                            | NestJS Observe secret                                      |
| `MAIL_HOST`               | no            | `localhost`                      | SMTP host                                                  |
| `MAIL_PORT`               | no            | `1025`                           | SMTP port; `1025` is Mailpit's                             |
| `MAIL_FROM`               | no            | set in `env.ts`                  | Sender address                                             |

If you set `MAIL_PORT`, note that `8025` is Mailpit's web UI, not its SMTP port.

The mail transport has TLS disabled and no SMTP login, so it needs changes before using a real mail provider.

Never commit `.env` files. Only `.env.example`, with empty or placeholder values, belongs in the repository.

## Authentication

| Layer        | Header                                | Applies to                                            |
| ------------ | ------------------------------------- | ----------------------------------------------------- |
| Server key   | `x-server-key: <SERVER_KEY>`          | All routes, except those marked `@SkipServerKey()`    |
| Access token | `Authorization: Bearer <accessToken>` | All routes, except `@Public()` and `@SkipServerKey()` |

## Responses

Success:

```json
{ "data": {}, "requestId": "..." }
```

Error:

```json
{
  "statusCode": 400,
  "error": "Bad Request",
  "message": "Validation failed",
  "errors": [],
  "requestId": "..."
}
```

`errors` is included for validation failures. Unknown fields in a request body are rejected. Send `x-request-id` to set your own request ID.

## Auth endpoints

| Method and path             | Body                                                                        | Success                          | Limit per minute |
| --------------------------- | --------------------------------------------------------------------------- | -------------------------------- | ---------------- |
| `POST /auth/register`       | `username`, `email`, `password`, `rockstarId`, `ip`                         | 201, account                     | 5                |
| `POST /auth/verify-email`   | `accountId`, `code`                                                         | 200, `true`                      | 10               |
| `POST /auth/resend-code`    | `accountId`                                                                 | 200, `email`                     | 5                |
| `POST /auth/login`          | `username`, `password`, `rockstarId`, `ip`, optional `rememberMe`, `serial` | 200, account, characters, tokens | 10               |
| `POST /auth/session/resume` | `token`, `rockstarId`, `serial`, `ip`                                       | 200, same as login               | 10               |
| `POST /auth/session/revoke` | `token`                                                                     | 204                              | 100              |
| `POST /auth/logout`         | none (needs access token)                                                   | 204                              | 100              |

Rate limits are tracked per account ID, Rockstar ID or IP, depending on what the request contains. The default is 100 per minute.

Character and game server routes are not covered here; see `/docs` or their controllers.

## Account rules

**Registration**

- Username: 3-32 letters, numbers or underscores, unique regardless of case.
- Password: 8-72 characters.
- Email: must use an allowed domain (`ALLOWED_DOMAINS`).
- One account per Rockstar ID. Registering again replaces an unverified account with the same Rockstar ID.

**Email verification**

- 6-digit code, valid for 15 minutes, 5 attempts.
- A new code can be sent once every 60 seconds.

**Tokens**

| Token         | Lifetime | Notes                                                                                  |
| ------------- | -------- | -------------------------------------------------------------------------------------- |
| Access token  | 2 hours  | Extended on use when under 1 hour remains. One per account.                            |
| Session token | 30 days  | Issued with `rememberMe`. Bound to `serial`, rotated on resume, at most 3 per account. |

**Suspensions**

- The first password suspension happens after 5 wrong passwords. With a suspension in the last 30 days, one wrong password is enough.
- Durations escalate: 5 minutes, 1 hour, 3 hours, 12 hours, 24 hours, then effectively permanent (9999 days).
- Wrong passwords from a different Rockstar ID are not counted.
- A correct password from a different Rockstar ID suspends the account permanently.
- A different IP is only logged.

## Scripts

Every script of `_api` has a root command with the prefix `api:`. Run the root command from the project root, or the plain script from inside `_api`.

| Root command           | In `_api`          | Description                             |
| ---------------------- | ------------------ | --------------------------------------- |
| `pnpm dev:api`         | `pnpm start:dev`   | Run with file watching                  |
| `pnpm api:start`       | `pnpm start`       | Run once                                |
| `pnpm api:start:dev`   | `pnpm start:dev`   | Run with file watching                  |
| `pnpm api:start:debug` | `pnpm start:debug` | Run with the debugger and file watching |
| `pnpm api:start:prod`  | `pnpm start:prod`  | Run the compiled app                    |
| `pnpm api:build`       | `pnpm build`       | Compile to `dist/`                      |
| `pnpm api:deploy`      | `pnpm deploy`      | Run `nest deploy`                       |
| `pnpm api:lint`        | `pnpm lint`        | Lint with oxlint                        |
| `pnpm api:format`      | `pnpm format`      | Format with Prettier                    |
| `pnpm api:db:gen`      | `pnpm db:gen`      | Generate migrations                     |
| `pnpm api:db:mig`      | `pnpm db:mig`      | Run migrations                          |
| `pnpm api:db:push`     | `pnpm db:push`     | Push the schema directly                |
| `pnpm api:db:studio`   | `pnpm db:studio`   | Open Drizzle Studio                     |
| `pnpm api:email`       | `pnpm email`       | Preview email templates on port 3000    |
| `pnpm api:test`        | `pnpm test`        | Run the unit tests                      |
| `pnpm api:test:watch`  | `pnpm test:watch`  | Run the unit tests in watch mode        |
| `pnpm api:test:cov`    | `pnpm test:cov`    | Run the unit tests with coverage        |
| `pnpm api:test:debug`  | `pnpm test:debug`  | Run the unit tests with the debugger    |
| `pnpm api:test:e2e`    | `pnpm test:e2e`    | Run the end-to-end tests                |

The root `pnpm build` and `pnpm lint` also run `build` and `lint` of `_api`, with every other package.

## Testing

Tests are in `test/`.

```bash
pnpm api:test        # unit tests, no database or mail server needed
pnpm api:test:e2e    # end-to-end tests against a real database
```

E2E tests need a `.env.test` file with a **separate** database, such as a Neon test branch with the current schema:

```dotenv
NODE_ENV=test
DATABASE_URL=postgresql://USER:PASSWORD@HOST/DBNAME?sslmode=verify-full
SERVER_KEY=test-server-key-at-least-32-characters-long
```
