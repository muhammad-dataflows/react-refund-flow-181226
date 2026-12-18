# Refund Flow

React client plus a mock Express REST API, set up as an npm workspaces monorepo.

For features, the API reference, the data model and the architecture, see **[DOCUMENTATIONS.md](./DOCUMENTATIONS.md)**. For coding conventions, see [CLAUDE.md](./CLAUDE.md).

## Tech stack

| Area | Technology |
| --- | --- |
| Language | TypeScript (strict) |
| Package manager | npm (workspaces: `client`, `server`) |
| Client build | Vite |
| UI | React, Tailwind CSS v4, Radix UI |
| Routing | React Router |
| Server state | TanStack Query |
| Client state | Zustand |
| HTTP | axios |
| Forms and validation | React Hook Form, Zod |
| API | Express 5 (in-memory mock data) |
| Tests | Vitest, Testing Library (client), supertest (server), Postman/Newman (API) |
| Containers | Docker, Docker Compose v2, nginx (production client) |

## Requirements

- Node.js 20.19+ (developed on Node 24) and npm 10+, **or**
- Docker with Compose v2

## Installation

From the project root:

```bash
npm install
```

This installs both workspaces. Skip it if you only use Docker.

## Running locally

```bash
npm run dev
```

| Service | URL |
| --- | --- |
| Client | http://localhost:5173 (opens the Orders page) |
| API | http://localhost:4000 |

Vite proxies `/api/*` to the API, so the client needs no extra config.

Run one side only:

```bash
npm run dev:server
npm run dev:client
```

### Environment variables

| Variable | Used by | Default | Purpose |
| --- | --- | --- | --- |
| `PORT` | server | `4000` | API port |
| `VITE_API_URL` | client | `/api` | API base URL baked into the client build |
| `API_PROXY_TARGET` | client (Vite dev server) | `http://localhost:4000` | Where Vite proxies `/api` |
| `SERVER_PORT` | Docker Compose | `4000` | Host port for the API container |
| `CLIENT_PORT` | Docker Compose | `5173` (dev) / `8080` (prod) | Host port for the client container |

## Running with Docker

The stacks are built from the repo root because the workspaces share one `package-lock.json`.

### Development (hot reload)

```bash
npm run docker:dev        # docker compose -f compose.dev.yaml up --build
npm run docker:dev:down
```

| Service | URL |
| --- | --- |
| Client (Vite) | http://localhost:5173 |
| API | http://localhost:4000 |

`src/` and `tests/` of both apps are mounted into the containers, so code changes reload straight away. After changing `package.json`, `vite.config.ts` or `tsconfig*.json`, run the command again with `--build`.

### Production-like

```bash
npm run docker:up         # docker compose up --build -d
npm run docker:down
```

| Service | URL |
| --- | --- |
| Client (nginx) | http://localhost:8080 |
| API | http://localhost:4000 |

### Port already in use

```bash
SERVER_PORT=4001 CLIENT_PORT=8081 npm run docker:up
SERVER_PORT=4001 CLIENT_PORT=5174 npm run docker:dev
```

## Running tests

```bash
npm test                      # server + client
npm test -w server            # server only
npm test -w client            # client only
npm run test:watch -w client  # watch mode (also works with -w server)
npm run docker:test           # both, inside Docker
```

API tests with Postman/Newman. The API must be running first:

```bash
npm run test:api              # against http://localhost:4000
npm run test:api:docker       # against http://localhost:4001
```

Other checks:

```bash
npm run typecheck
npm run build
```
