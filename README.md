# Refund Flow

React client plus a mock Express REST API, set up as an npm workspaces monorepo.

```
client/   React, TypeScript, Vite, Tailwind CSS, Radix UI, React Router,
          TanStack Query, Zustand, axios, React Hook Form + Zod, Vitest
server/   Express + TypeScript mock API (in-memory data), Vitest + supertest
```

## Requirements

- Node.js 20.19+ (developed on Node 24) and npm 10+, **or**
- Docker with Compose v2 (see [Running with Docker](#running-with-docker))

## Getting started

```bash
npm install
npm run dev
```

This starts:

- **API** at http://localhost:4000
- **Client** at http://localhost:5173. Vite proxies `/api/*` to the API, so the client needs no extra config.

To run just one side:

```bash
npm run dev:server
npm run dev:client
```

The API port can be changed with `PORT` (for example `PORT=5000 npm run dev:server`). The client's API base URL can be overridden with `VITE_API_URL` (default `/api`).

## Running with Docker

Requires Docker with Compose v2. Both stacks are built from the repo root because the workspaces share one `package-lock.json`. Each app has a multi-stage `Dockerfile` with `dev` and `prod` targets.

### Development (hot reload)

```bash
npm run docker:dev        # = docker compose -f compose.dev.yaml up --build
npm run docker:dev:down
```

- Client (Vite): http://localhost:5173. `/api` is proxied to the `server` container.
- API: http://localhost:4000

`server/src` and `client/src` are bind-mounted, so code changes reload instantly. After changing dependencies or config files (`package.json`, `vite.config.ts`, `tsconfig*.json`), rebuild with `--build`.

### Production-like

```bash
npm run docker:up         # = docker compose up --build -d
npm run docker:down
```

- Client (nginx serving the built bundle): http://localhost:8080. nginx proxies `/api` to the API and falls back to `index.html` for client-side routes.
- API (compiled JS, production deps only, non-root user): http://localhost:4000. It has a health check on `/api/health`, and the client starts only once the API is healthy.

### Ports

Host ports can be overridden if they are taken:

```bash
SERVER_PORT=4001 CLIENT_PORT=8081 npm run docker:up
SERVER_PORT=4001 CLIENT_PORT=5174 npm run docker:dev
```

### Tests in Docker

```bash
npm run docker:test
```

## Running tests

```bash
npm test                      # server + client
npm test -w server            # API tests only
npm test -w client            # client tests only
npm run test:watch -w client  # watch mode
```

Other checks:

```bash
npm run typecheck
npm run build
```

## API

The data is mock data held in memory. It starts from the seed in `server/src/features/orders/orders.seed.ts` and is lost when the server restarts.

| Method | Path                 | Description                                   |
| ------ | -------------------- | --------------------------------------------- |
| GET    | `/api/health`        | Liveness check: `{ "status": "ok" }`          |
| GET    | `/api/orders`        | List all orders: `{ "data": Order[] }`       |
| POST   | `/api/orders/reset`  | Restore orders to the seed: `{ "data": Order[] }` |

```bash
curl http://localhost:4000/api/orders
curl -X POST http://localhost:4000/api/orders/reset
```

### Order shape

```jsonc
{
  "orderId": "ORD-10482",
  "status": "completed",          // completed | partially_refunded | refunded | cancelled
  "country": "MY",
  "placedAt": "2026-10-26T01:15:00Z",
  "currency": "MYR",
  "deliveryFee": 5.0,
  "deliveryFeeStatus": "paid",    // paid | refunded
  "items": [
    {
      "lineId": "L1",
      "name": "Iced Spanish Latte",
      "unitPrice": 13.9,
      "units": [
        {
          "unitId": "L1-1",
          "status": "refunded",   // paid | refunded
          "addons": [
            { "addonId": "A1", "name": "Extra Shot", "unitPrice": 2.0, "status": "refunded" }
          ]
        }
      ]
    }
  ]
}
```

The seed has 5 orders: the original `ORD-10482` and four more samples (fully paid, fully refunded with the delivery fee refunded, an SGD order from Singapore, and a free-delivery order with a zero-priced add-on).

### Postman

The `postman/` folder has a collection with test scripts and two environments:

| File | Purpose |
| --- | --- |
| `refund-flow-api.postman_collection.json` | Health, Reset orders, List orders, and a 404 check, each with assertions |
| `local.postman_environment.json` | `baseUrl` = http://localhost:4000 (`npm run dev`) |
| `docker.postman_environment.json` | `baseUrl` = http://localhost:4001 (Docker started with `SERVER_PORT=4001`) |

**In Postman:** File > Import, select all three files, choose an environment at the top right, then run the collection with the Collection Runner. Run it in order: it resets the data first, so the results are predictable.

**From the command line** (uses [Newman](https://www.npmjs.com/package/newman) through `npx`, so nothing is installed):

```bash
npm run test:api          # against http://localhost:4000
npm run test:api:docker   # against http://localhost:4001
```

## Project structure

The codebase is organised by feature. See [CLAUDE.md](./CLAUDE.md) for the full conventions.

```
client/src/
  app/                 providers, router, global styles
  features/<feature>/  pages/, components/, api/, lib/, store/, schemas/, routes.tsx
  shared/              axios instance, query client, shared UI
  test/                Vitest setup and render helpers
server/src/
  app.ts               Express app factory
  index.ts             server entry
  features/<feature>/  routes, store, seed, types, tests
  shared/              error handlers
postman/               Postman collection + environments
compose.yaml           production-like stack (API + nginx client)
compose.dev.yaml       development stack with hot reload
client/Dockerfile      dev / build / prod (nginx) targets, plus client/nginx.conf
server/Dockerfile      dev / build / prod targets
```
