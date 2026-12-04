# RAGE:MP Game Server

A RAGE:MP game server with its own sign-in, email verification, character creation, character selection and spawn selection. The project is split into five parts that talk to each other in a chain.

Документация на русском языке: [`docs/ru`](docs/ru/readme.md).

## Documentation

Every part has its own detailed README. Start here, then open the part you work on.

| Part                   | What it is                                                | English                        | Русский                        |
| ---------------------- | --------------------------------------------------------- | ------------------------------ | ------------------------------ |
| **API** (`_api`)       | NestJS backend: accounts, login, sessions, characters     | [API.md](docs/en/API.md)       | [API.md](docs/ru/API.md)       |
| **CEF** (`_cef`)       | In-game UI in React, runs in the embedded browser         | [CEF.md](docs/en/CEF.md)       | [CEF.md](docs/ru/CEF.md)       |
| **Client** (`_client`) | RAGE:MP client: browser, cameras, scenes, developer tools | [CLIENT.md](docs/en/CLIENT.md) | [CLIENT.md](docs/ru/CLIENT.md) |
| **Server** (`_server`) | RAGE:MP server: auth, stages, characters, spawn           | [SERVER.md](docs/en/SERVER.md) | [SERVER.md](docs/ru/SERVER.md) |

`_shared` has no README of its own. It holds the event names, types and rules that the other parts import. Each README describes the shared items it uses.

## How the parts fit together

```
CEF UI (React)  <-- rage-rpc -->  Client  <-- RAGE events -->  Server  <-- HTTP -->  API  -->  PostgreSQL
```

- **CEF and Client** talk through `rage-rpc`. The UI does not call the API. It sends requests to the game client.
- **Client and Server** talk through RAGE:MP events. The client holds no account logic. It forwards the requests of the UI, and the server validates everything it receives.
- **Server and API** talk over HTTP. The API is called by the game server only, never by players. Every request carries the shared server key (`x-server-key`), and requests for a player also carry that player's access token.
- **`_shared`** is imported by all the other parts, so event names and payload types are defined once.

## Repository layout

| Folder    | Contents                                                                                                              |
| --------- | --------------------------------------------------------------------------------------------------------------------- |
| `_api`    | NestJS, Drizzle, PostgreSQL                                                                                           |
| `_cef`    | React, Vite, Tailwind, Redux Toolkit, rage-rpc                                                                        |
| `_shared` | Shared types and event names                                                                                          |
| `_client` | RAGE:MP client TypeScript                                                                                             |
| `_server` | RAGE:MP server TypeScript                                                                                             |
| `docker`  | `db`: PostgreSQL image for local development. `server`: Dockerfile and entrypoint to run the RAGE:MP server in Docker |
| `docs`    | The detailed READMEs, in `en` and `ru`                                                                                |

The project uses pnpm. The command examples use PowerShell on Windows.

## Player flow

A player goes through these steps. The links lead to the details for each side.

| Step                | What happens                                                                              | Details                                                                                                                                                |
| ------------------- | ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1. Sign in or up    | The player logs in, or signs up and verifies the email. A stored session token can resume | [Server](docs/en/SERVER.md#auth), [Client](docs/en/CLIENT.md#auth), [CEF](docs/en/CEF.md#authentication-screens), [API](docs/en/API.md#auth-endpoints) |
| 2. Character select | The player picks one of up to 3 characters, or chooses to create one                      | [Server](docs/en/SERVER.md#characterselect), [Client](docs/en/CLIENT.md#characterselect)                                                               |
| 3. Character create | Used when the player has no characters, or presses Create                                 | [Server](docs/en/SERVER.md#charactercreation), [Client](docs/en/CLIENT.md#character-creation)                                                          |
| 4. Spawn select     | The player picks the last position or a random spawn point                                | [Server](docs/en/SERVER.md#spawnselect), [Client](docs/en/CLIENT.md#spawnselect)                                                                       |
| 5. In game          | The character is placed in the world. The position is saved when the player quits         | [Server](docs/en/SERVER.md#player-stages)                                                                                                              |

The normal path is sign in, character select, spawn select, in game. A new character skips spawn select and enters the world at a random spawn point.

## Requirements

- Node.js and pnpm 10
- Docker Desktop, or your own PostgreSQL database
- Mailpit, for the verification emails in development
- The RAGE:MP server files. Download them from [rage.mp](https://rage.mp) in a browser. They are not part of this repository.
  - Native run: put the Windows or Linux server files into the project root.
  - Docker run: put `linux_x64.tar.gz` into `docker/server`.

## First-time setup

Run these once, from the project root.

**1. Install the dependencies**

```powershell
pnpm install
```

**2. Start the database and the mail catcher**

```powershell
pnpm docker:db:build

docker run -d --name rage-db -e POSTGRES_PASSWORD=devpassword -v rage-db-data:/var/lib/postgresql -p 127.0.0.1:5433:5432 rage-db

docker run -d --name mailpit -p 1025:1025 -p 8025:8025 axllent/mailpit
```

More about the database, including the connection string, is in [Local database](docs/en/API.md#local-database).

**3. Create the environment files**

```powershell
copy _api\.env.example _api\.env
```

Fill in `_api/.env`, then create `_server/.env` with `SERVER_KEY` and, if needed, `API_URL` (see [Environment](docs/en/SERVER.md#environment)).

`SERVER_KEY` must be the same in both files and at least 32 characters long. Generate one with:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Never commit the `.env` files. Only `.env.example` belongs in the repository.

**4. Create the database tables**

```powershell
pnpm api:db:push
```

## Running the project

Each long-running command needs its own terminal.

| Step | What                                       | Command                                                  | Port       |
| ---- | ------------------------------------------ | -------------------------------------------------------- | ---------- |
| 1    | PostgreSQL and Mailpit (after each reboot) | `pnpm docker:db:start` and `docker start mailpit`        | 5433, 8025 |
| 2    | CEF, client and server                     | `pnpm dev`                                               | 5173 (CEF) |
| 3    | API                                        | `pnpm dev:api`                                           | 3001       |
| 4    | RAGE:MP server                             | see [Start the RAGE:MP server](#start-the-ragemp-server) | 22005      |

**Shortcut: two terminals.** `pnpm dev:all` runs the API, CEF, client and server in one window. Then start the RAGE:MP server in a second window.

Single parts can be started on their own: `pnpm dev:cef`, `pnpm dev:client`, `pnpm dev:server`, `pnpm dev:api`.

To stop, press `Ctrl+C` in each terminal. Stop the database with `pnpm docker:db:stop`.

### Start the RAGE:MP server

Start it last, after the first build of the client and server has finished, because it loads their built code. Choose one of two ways.

#### Option A: natively

```powershell
.\ragemp-server.exe
```

On Linux use `./ragemp-server` instead.

#### Option B: in Docker

One-time preparation:

1. Download `linux_x64.tar.gz` from [rage.mp](https://rage.mp) in a browser and put it in `docker/server`. The rage.mp CDN blocks scripted downloads, so the Dockerfile cannot fetch it.
2. Make sure `docker/server/docker-entrypoint.sh` uses LF line endings, not CRLF (see the notes below).

Build the image once:

```powershell
docker build -t ragemp-server docker\server
```

Run it from the project root:

```powershell
docker run -d --name ragemp `
  -p 22005:22005/udp `
  -p 22005:22005/tcp `
  -p 22006:22006/tcp `
  -e RAGEMP_NAME="My RAGE:MP Server" `
  -e RAGEMP_MAX_PLAYERS=20 `
  -e API_URL=http://host.docker.internal:3001 `
  --env-file _server\.env `
  -v "${PWD}\packages:/srv/ragemp/packages" `
  -v "${PWD}\client_packages:/srv/ragemp/client_packages" `
  ragemp-server

docker logs -f ragemp
```

The log should end with `The server is ready to accept connections.`

Useful commands:

```powershell
docker stop ragemp       # stop
docker start ragemp      # start again
docker logs -f ragemp    # follow the logs
docker restart ragemp    # reload after changing the server code
docker rm -f ragemp      # remove, needed before running `docker run` again
```

Container settings (environment variables, all optional):

| Variable             | Effect                                    | Default   |
| -------------------- | ----------------------------------------- | --------- |
| `RAGEMP_BIND`        | Bind address written to `conf.json`       | `0.0.0.0` |
| `RAGEMP_PORT`        | Game port. Publish the new ports yourself | `22005`   |
| `RAGEMP_NAME`        | Server name                               | from file |
| `RAGEMP_MAX_PLAYERS` | Maximum players                           | from file |

The entrypoint writes these into `conf.json` on every start. Port `22006` (game port + 1) serves `client_packages`.

Notes for Docker:

- **`API_URL`**: inside the container `127.0.0.1` is the container itself. Use `http://host.docker.internal:3001` so the server reaches the API running on your PC.
- **`--env-file`**: this only works if `_server` reads `process.env`. If it loads `_server/.env` itself by path, the file is not inside the container. Drop the flag and pass `-e SERVER_KEY=...` instead.
- **Volumes**: mounting `packages` and `client_packages` hides the defaults from the image (for example the `freeroam` gamemode), so run `pnpm dev` once first to fill them. Check that your build writes to these folders.
- **Line endings**: if the container exits with `no such file or directory` or `Illegal option`, `docker-entrypoint.sh` has CRLF endings. Switch it to LF and rebuild, or add `*.sh text eol=lf` to `.gitattributes`.
- **Do not commit** `docker/server/linux_x64.tar.gz`. Add it to `.gitignore`.
- **Windows Firewall and router**: to let other people join, allow and forward `22005` (TCP and UDP) and `22006` (TCP).

### Connect

Start the RAGE:MP client, open Direct Connect and enter `localhost:22005`.

### Settings that must match

| Setting        | Where                          | Rule                                                                                         |
| -------------- | ------------------------------ | -------------------------------------------------------------------------------------------- |
| `SERVER_KEY`   | `_api/.env` and `_server/.env` | The same value in both. At least 32 characters                                               |
| `API_URL`      | `_server/.env`                 | Must point to the API. Default `http://127.0.0.1:3001`. In Docker use `host.docker.internal` |
| `PORT`         | `_api/.env`                    | The API listens on `3001` by default                                                         |
| `DATABASE_URL` | `_api/.env`                    | In the local Docker setup the database is on port `5433`                                     |

### Default local ports

| Service                                       | Port  |
| --------------------------------------------- | ----- |
| API                                           | 3001  |
| PostgreSQL (Docker)                           | 5433  |
| CEF dev server (Vite)                         | 5173  |
| Mailpit SMTP                                  | 1025  |
| Mailpit web UI                                | 8025  |
| RAGE:MP server                                | 22005 |
| RAGE:MP resource transfer (`client_packages`) | 22006 |

In development the client loads the UI from `http://localhost:5173/`. Otherwise it loads the built UI from `package://cef/index.html`. `pnpm build` in `_cef` writes the UI to `../client_packages/cef`, and that folder is emptied on every build.

## How the documentation is organised

- There are four READMEs, one per part (`API`, `CEF`, `CLIENT`, `SERVER`), each in English and in Russian.
- Each README covers only its own side. Details of another side are a short list of what this side expects, with a pointer to the other README.
- The READMEs describe what the code does. If a README and the code disagree, the code is right, and the README should be fixed.
