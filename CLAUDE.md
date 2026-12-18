# CLAUDE.md

Guidance for Claude Code (and humans) working in this repository.

## Project

Refund flow app. npm workspaces monorepo:

- `client/`: React + TypeScript + Vite SPA
- `server/`: Express + TypeScript mock REST API (in-memory data)

Package manager is **npm** only. Do not add yarn/pnpm/bun lockfiles.

## Stack (do not swap without asking)

| Concern       | Choice                                    |
| ------------- | ----------------------------------------- |
| UI            | React, TypeScript, Vite                   |
| Styling       | Tailwind CSS (v4, via `@tailwindcss/vite`) |
| Primitives    | Radix UI (`radix-ui` package)             |
| Routing       | React Router (`react-router`)             |
| Server state  | TanStack Query                            |
| Client state  | Zustand                                   |
| HTTP          | axios (use `client/src/shared/api/http.ts`) |
| Forms         | React Hook Form + Zod (`@hookform/resolvers/zod`) |
| Tests         | Vitest (+ Testing Library on client, supertest on server) |
| API           | Express REST                              |

## Rules

### 1. Standardize the codebase and structure
- TypeScript strict mode everywhere; no `any` unless justified in a comment.
- Follow the existing naming conventions:
  - React components and pages: `PascalCase.tsx` (e.g. `OrderListPage.tsx`)
  - Hooks: `useSomething.ts`
  - Server files: `<feature>.<role>.ts` (e.g. `orders.routes.ts`, `orders.store.ts`, `orders.types.ts`)
  - Tests sit next to the file they test: `*.test.ts` / `*.test.tsx`
- Named exports only (no default exports), except where a tool requires one.
- Client imports use the `@/` alias for `src/`; relative imports only within the same feature.
- All HTTP goes through the shared axios instance; all server data goes through TanStack Query hooks. Never fetch in `useEffect`.
- Zustand is for client-only UI state; never mirror server data into a Zustand store.
- Form validation schemas are Zod; derive form types with `z.infer`.
- API responses are wrapped as `{ data: ... }`; errors as `{ error: string }`.
- Run `npm run typecheck` and `npm test` before calling work done.

### 2. Include tests for each feature
- Every feature ships with tests in the same change. No feature without tests.
- Pure business logic (e.g. refund calculation) must have unit tests that cover edge cases: already-refunded units and add-ons, delivery fee, zero prices, rounding.
- Client: test pages/components with Testing Library (`renderWithProviders` in `client/src/test/render.tsx`); mock HTTP by spying on the shared `http` instance.
- Server: test every endpoint with supertest against `createApp()`; call `resetOrders()` (or the feature's reset) in `beforeEach`.
- Every new or changed endpoint must also be added to `postman/refund-flow-api.postman_collection.json` with test scripts. Don't name a script variable `data`: Postman reserves it.

### 3. Use a feature-based folder structure
Group code by feature, not by file type. Shared, feature-agnostic code goes in `shared/`.

```
client/src/
  app/                 # bootstrapping: providers, router, global styles
  features/
    <feature>/
      pages/           # route-level components (required)
      components/      # feature-only components
      api/             # axios calls + TanStack Query hooks
      hooks/
      store/           # Zustand stores (client state)
      schemas/         # Zod schemas
      lib/             # pure logic (e.g. calculations) + its unit tests
      types.ts
      routes.tsx       # the feature's RouteObject[]
  shared/              # cross-feature: api/, components/, lib/, hooks/
  test/                # test setup and helpers

server/src/
  app.ts               # createApp(): middleware + route mounting
  index.ts             # starts the HTTP server
  features/
    <feature>/
      <feature>.routes.ts
      <feature>.store.ts   # in-memory data access
      <feature>.seed.ts    # mock seed data
      <feature>.types.ts
      <feature>.test.ts
  shared/              # cross-feature middleware/utilities
```

Only create the sub-folders a feature actually needs.

### 4. Routing: each feature has its own `pages/` folder
- Every routed screen lives in `features/<feature>/pages/`.
- Each feature exports its routes from `features/<feature>/routes.tsx` as `RouteObject[]`.
- `client/src/app/router.tsx` only composes feature routes; no page components are defined there.

## Commands

```bash
npm install          # from the repo root
npm run dev          # API on :4000 and client on :5173 (proxies /api)
npm test             # all tests (server + client)
npm run typecheck
npm run build

# Docker (build context is the repo root)
npm run docker:dev   # hot reload: client :5173, API :4000
npm run docker:up    # production-like: client (nginx) :8080, API :4000
npm run docker:test

# Postman collection via Newman
npm run test:api          # :4000
npm run test:api:docker   # :4001
```

### Docker rules
- Keep `server/Dockerfile` and `client/Dockerfile` multi-stage with `dev` and `prod` targets; build context is always the repo root.
- New dependencies must be installed with npm so `package-lock.json` stays in sync: the images use `npm ci`.
- Container-to-container calls use the compose service name (`http://server:4000`), never `localhost`.
- When adding a new top-level config or source folder, check `.dockerignore`, the Dockerfiles and the dev bind mounts.
