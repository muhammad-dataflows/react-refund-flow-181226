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
  - Server files: `<feature>.<role>.ts` (e.g. `orders.controller.ts`, `orders.store.ts`, `orders.types.ts`)
  - Tests: `*.test.ts` / `*.test.tsx` under the workspace's `tests/` folder (see rule 2), never inside `src/`
- Named exports only (no default exports), except where a tool requires one.
- Client imports use the `@/` alias for `src/`; relative imports only within the same feature.
- Each import statement stays on one line, however many names it brings in (`import { a, b, c } from '…';`), with the names sorted alphabetically. Never wrap an import's names over several lines.
- All HTTP goes through the shared axios instance; all server data goes through TanStack Query hooks. Never fetch in `useEffect`.
- Zustand is for client-only UI state; never mirror server data into a Zustand store.
- Comments only for complex or non-obvious logic: why something is done, a hidden rule or constraint, a workaround, or where a magic number comes from. Never comment what the code already says (what a function, route, variable or JSX block does), and don't add section-divider or banner comments. Remove such comments when you touch the code.
- Clickable controls get the hand cursor from the base rule in `client/src/app/styles.css`; don't add `cursor-pointer` per component.
- Form validation schemas are Zod; derive form types with `z.infer`.
- Dropdown options (order statuses, refund reasons, channels) come from the API as `{ value, label }[]` (`SelectOption`), never hard-coded on the client. The client keeps only the value types (mirrored from the server) for Zod validation. Fetch options with a `useQuery` hook with `staleTime: Infinity`, and show loading and error states on the dropdown.
- API responses are wrapped as `{ data: ... }`; paginated lists add `meta: { page, pageSize, total, totalPages }` (see `server/src/shared/pagination.ts`); errors are `{ error: string }`.
- Client order types in `client/src/features/orders/types.ts` mirror `server/src/features/orders/orders.types.ts`; keep both in sync. The same goes for refund types (`features/refunds/types.ts` ↔ `refunds.types.ts`).
- The refund amount is calculated on both sides: `client/src/features/refunds/lib/refund-selection.ts` (live total) and `server/src/features/refunds/refund-calculation.ts` (what is actually refunded). A rule change must update both and both test files with the same cases.
- Generic UI goes in `client/src/shared/components/` and is reused, never re-implemented in a feature: `Button`, `Checkbox`, `Modal` (+ `ModalBody`, `ModalFooter`), `ConfirmDialog` for every "are you sure?" prompt, `Steps`, `Pagination`, `Spinner`, `StatusBadge`, and `Toaster` for success messages (show one with `useToastStore`'s `showToast` from `client/src/shared/store/toast-store.ts`; the `Toaster` is mounted once in `AppProviders`). Build them on Radix primitives.
- Show API errors with `getErrorMessage` from `client/src/shared/api/errors.ts`.
- Run `npm run typecheck` and `npm test` before calling work done.

### 2. Include tests for each feature
- Every feature ships with tests in the same change. No feature without tests.
- All test code lives in `client/tests/` and `server/tests/`, never in `src/`. The folders mirror `src/`: the test for `src/features/orders/lib/order-totals.ts` is `tests/features/orders/lib/order-totals.test.ts`.
- Test fixtures go in `tests/features/<feature>/__fixtures__/`; shared test helpers in `client/tests/utils/`; global setup in `client/tests/setup.ts`.
- Tests import with aliases, never long relative paths: `@/…` for `src/` (both workspaces; server imports keep the `.js` extension, e.g. `@/app.js`) and `@tests/…` for test helpers and fixtures (client).
- Pure business logic (e.g. refund calculation) must have unit tests that cover edge cases: already-refunded units and add-ons, delivery fee, zero prices, rounding.
- Client: test pages/components with Testing Library (`renderWithProviders` in `client/tests/utils/render.tsx`); mock HTTP by spying on the shared `http` instance.
- Server: test every endpoint with supertest against `createApp()`; call `resetOrders()` (or the feature's reset) in `beforeEach`.
- Every new or changed endpoint must also be added to `postman/refund-flow-api.postman_collection.json` with test scripts. Don't name a script variable `data`: Postman reserves it.

### 3. Use a feature-based folder structure
Group code by feature, not by file type. Shared, feature-agnostic code goes in `shared/`.

On the server, `server/src/app.ts` lists every API route with its full path and the controller function that handles it, and nothing else: `app.get('/api/orders/statuses', listOrderStatuses);`. No handler logic, per-feature routers or `*.routes.ts` files. All request handling (parsing and validating input, calling the store and business logic, choosing the status code and response) lives in `features/<feature>/<feature>.controller.ts`, one exported function per route.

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
      lib/             # pure logic (e.g. calculations)
      types.ts
      routes.tsx       # the feature's RouteObject[]
  shared/              # cross-feature: api/, components/, lib/, hooks/, store/

client/tests/         # mirrors client/src/
  setup.ts             # global Vitest setup
  utils/               # shared test helpers (renderWithProviders)
  features/<feature>/  # tests + __fixtures__/ for the feature
  shared/, app/

server/src/
  app.ts               # createApp(): middleware + every API route → controller
  index.ts             # starts the HTTP server
  features/
    <feature>/
      <feature>.controller.ts  # one handler per route: validate, call logic, respond
      <feature>.store.ts   # in-memory data access
      <feature>.seed.ts    # mock seed data
      <feature>.types.ts
  shared/              # cross-feature middleware/utilities

server/tests/         # mirrors server/src/
  features/<feature>/<feature>.test.ts
  shared/
```

Only create the sub-folders a feature actually needs.

### 4. Routing: each feature has its own `pages/` folder
- Every routed screen lives in `features/<feature>/pages/`.
- Each feature exports its routes from `features/<feature>/routes.tsx` as `RouteObject[]`.
- `client/src/app/router.tsx` only composes feature routes; no page components are defined there. Shared layout lives in `client/src/app/AppLayout.tsx`.
- Feature routes lazy-load their pages (`lazy: () => import('./pages/X').then((m) => ({ Component: m.X }))`) so each feature is its own chunk.
- URL-driven state (pagination, filters) lives in search params, parsed with a Zod schema in the feature's `schemas/`.
- `/` redirects to `/orders` (the landing page); unknown paths redirect there too.

### 5. Documentation
- `README.md` covers only installation, setup (local and Docker), environment variables, the tech stack, and the commands to run the app and tests.
- Everything else goes in `DOCUMENTATIONS.md`: features, API reference, data model, sample data, architecture, project structure, testing, Postman, Docker internals.
- A change that adds or changes a feature, endpoint, field, route or folder must update `DOCUMENTATIONS.md` in the same change. A new script, environment variable or dependency in the stack must update `README.md`.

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
