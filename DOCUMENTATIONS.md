# Refund Flow: Documentation

How the app works, what the API offers, and how the code is organised. For installation and running the app, see [README.md](./README.md). For coding conventions, see [CLAUDE.md](./CLAUDE.md).

## Contents

1. [Features](#1-features)
2. [API reference](#2-api-reference)
3. [Data model](#3-data-model)
4. [Sample data](#4-sample-data)
5. [Architecture](#5-architecture)
6. [Project structure](#6-project-structure)
7. [Testing](#7-testing)
8. [Postman collection](#8-postman-collection)
9. [Docker](#9-docker)

---

## 1. Features

### Routes

| Path | Page | Notes |
| --- | --- | --- |
| `/` | Redirects to `/orders` | The order list is the landing page |
| `/orders` | Order list | Accepts `?page=` and `?pageSize=` |
| Any other path | Redirects to `/orders` | |

### Order list (`/orders`)

- **Pagination.** Orders load from the API one page at a time. At the bottom of the list:
  - a "Showing 3–4 of 5" count
  - a **Per page** choice: 2, 5, 10 or 20 (default 5)
  - Previous / Next and page-number buttons, with `…` when there are many pages
- **Page in the URL.** The page and page size are stored in the URL, for example `/orders?page=2&pageSize=2`. This means:
  - refreshing the page keeps your place
  - a page can be bookmarked or shared
  - the browser Back button returns to the previous page of orders
  - bad values (`page=0`, `pageSize=7`) fall back to page 1 with 5 per page
  - changing **Per page** returns to page 1
- **Order row.** Shows the order ID, status, date and time, country, number of units, number of items, and the order total. Click it to open or close the order.
- **Opened order.** Lists the items and the delivery fee with its status.
- **Item row.** Shows a sample icon, the name, unit price × quantity, how many units are refunded, and the item total. Click it to open or close the units.
- **Opened item.** Lists each unit with its ID, status and total (unit price plus add-ons), and its add-ons with name, status and price.
- **States.** Loading placeholders, an error message with a **Try again** button, and an empty message with **Go to the first page** when the page is past the last one.
- **Smooth paging.** While the next page loads, the current page stays on screen, slightly faded.

### Totals

All amounts are added up in integer cents, so `7.90 × 3` gives `23.70`, not `23.700000000000003`.

| Total | Calculation |
| --- | --- |
| Unit total | Item unit price + all of the unit's add-ons |
| Item total | Sum of its unit totals |
| Order total | Sum of item totals + delivery fee |

These are **gross** values: the amounts originally charged, whatever has been refunded. Refundable amounts are not calculated yet.

Code: [client/src/features/orders/lib/order-totals.ts](./client/src/features/orders/lib/order-totals.ts)

### Item icons

Each item shows an image loaded from `GET /api/icons/:name`. The server picks the icon from keywords in the item name. The first matching rule wins:

| Keywords in the name | Icon |
| --- | --- |
| matcha, green tea | 🍵 |
| chocolate (not muffin, cake or croissant) | 🍫 |
| croissant | 🥐 |
| muffin, cupcake | 🧁 |
| cake | 🍰 |
| sandwich | 🥪 |
| iced, frappe, cold brew | 🥤 |
| latte, americano, espresso, macchiato, flat white, cappuccino, mocha, coffee | ☕ |
| anything else | 🍽️ |

To add an icon, add a rule in [server/src/features/icons/item-icon.ts](./server/src/features/icons/item-icon.ts) and a test case in [server/tests/features/icons/item-icon.test.ts](./server/tests/features/icons/item-icon.test.ts).

### Cursor

Every enabled button, link and dropdown shows the hand cursor. Disabled buttons, such as Previous on page 1, keep the arrow. This comes from one base style in [client/src/app/styles.css](./client/src/app/styles.css).

---

## 2. API reference

- **Base URL:** `http://localhost:4000/api`
- **Data:** mock data held in memory. It starts from the seed and is lost when the server restarts.
- **Responses:** JSON is wrapped as `{ "data": ... }`. Paginated lists add `meta`. Errors are `{ "error": string }`.

| Method | Path | Description |
| --- | --- | --- |
| GET | [`/api/health`](#get-apihealth) | Liveness check |
| GET | [`/api/orders`](#get-apiorders) | One page of orders |
| POST | [`/api/orders/reset`](#post-apiordersreset) | Restore orders to the seed data |
| GET | [`/api/icons/:name`](#get-apiiconsname) | Sample icon image for an item |

### GET /api/health

Liveness check. Docker uses it to know when the server is ready.

```http
200 OK
{ "status": "ok" }
```

### GET /api/orders

Returns one page of orders, in seed order.

**Query parameters**

| Name | Type | Default | Rules |
| --- | --- | --- | --- |
| `page` | integer | `1` | ≥ 1 |
| `pageSize` | integer | `10` | 1 to 100 |

**200 OK**

```json
{
  "data": [ /* Order objects, see Data model */ ],
  "meta": { "page": 2, "pageSize": 2, "total": 5, "totalPages": 3 }
}
```

A page past the end returns `"data": []` with the real `total`.

**400 Bad Request:** returned when `page` or `pageSize` is not a valid integer or is out of range.

```json
{ "error": "Invalid query: page must be an integer >= 1 and pageSize an integer from 1 to 100" }
```

**Examples**

```bash
curl http://localhost:4000/api/orders
curl "http://localhost:4000/api/orders?page=2&pageSize=2"
```

### POST /api/orders/reset

Restores the in-memory orders to the seed data and returns the full list, without pagination. Use it to undo test changes. It will matter more once create, update and delete endpoints exist.

```http
200 OK
{ "data": [ /* all 5 seed orders */ ] }
```

```bash
curl -X POST http://localhost:4000/api/orders/reset
```

### GET /api/icons/:name

Returns a 64×64 SVG image for a menu item. `:name` is the URL-encoded item name. See [Item icons](#item-icons) for the rules.

| | |
| --- | --- |
| Content-Type | `image/svg+xml` |
| Cache-Control | `public, max-age=86400` (one day) |
| Unknown names | 200 with 🍽️ |

The SVG contains only the chosen emoji, never the name you send.

```bash
curl http://localhost:4000/api/icons/Butter%20Croissant
```

### Errors

| Status | When | Body |
| --- | --- | --- |
| 400 | Invalid query parameters | `{ "error": "Invalid query: ..." }` |
| 404 | Unknown route | `{ "error": "Not found" }` |
| 500 | Unexpected server error | `{ "error": "Internal server error" }` |

---

## 3. Data model

The order structure follows the original `order.json`.

```
Order
 ├─ deliveryFee + deliveryFeeStatus
 └─ items[]  (OrderItem: one line per product)
     └─ units[]  (OrderUnit: one per quantity)
         └─ addons[]  (Addon: extras on that unit)
```

Each unit and add-on has its own status, so refunds can be partial. For example, one latte out of two can be refunded, or a unit can be refunded while its add-ons are still `paid`.

### Order

| Field | Type | Notes |
| --- | --- | --- |
| `orderId` | string | For example `ORD-10482` |
| `status` | `completed` \| `partially_refunded` \| `refunded` \| `cancelled` | |
| `country` | string | ISO country code, for example `MY`, `SG` |
| `placedAt` | string | ISO 8601 date and time, UTC |
| `currency` | string | ISO 4217 code, for example `MYR`, `SGD` |
| `deliveryFee` | number | Can be `0` |
| `deliveryFeeStatus` | `paid` \| `refunded` | |
| `items` | OrderItem[] | |

### OrderItem

| Field | Type | Notes |
| --- | --- | --- |
| `lineId` | string | Unique within the order, for example `L1` |
| `name` | string | Also used to pick the icon |
| `unitPrice` | number | Price of one unit, without add-ons |
| `units` | OrderUnit[] | One entry per quantity |

### OrderUnit

| Field | Type | Notes |
| --- | --- | --- |
| `unitId` | string | For example `L1-2` |
| `status` | `paid` \| `refunded` | |
| `addons` | Addon[] | Can be empty |

### Addon

| Field | Type | Notes |
| --- | --- | --- |
| `addonId` | string | For example `A1` |
| `name` | string | |
| `unitPrice` | number | Can be `0` |
| `status` | `paid` \| `refunded` | |

Types: [server/src/features/orders/orders.types.ts](./server/src/features/orders/orders.types.ts), mirrored in [client/src/features/orders/types.ts](./client/src/features/orders/types.ts). Keep the two in sync.

---

## 4. Sample data

Seed file: [server/src/features/orders/orders.seed.ts](./server/src/features/orders/orders.seed.ts)

| Order | Status | Currency | Delivery | Purpose |
| --- | --- | --- | --- | --- |
| `ORD-10482` | completed | MYR | 5.00 paid | The original `order.json`: mixed refunds, including a refunded unit whose add-ons are still paid |
| `ORD-10483` | completed | MYR | 5.00 paid | Fully paid |
| `ORD-10484` | refunded | MYR | 6.00 refunded | Everything refunded, including delivery |
| `ORD-10485` | completed | SGD | 3.50 paid | Another country and currency, a unit with no add-ons refunded |
| `ORD-10486` | completed | MYR | 0.00 | Free delivery and a zero-priced add-on |

The server works on a copy of the seed. Changes never touch the seed itself, so `POST /api/orders/reset` always restores this exact data.

---

## 5. Architecture

```
Browser
  │
  ├─ dev:  Vite dev server (:5173) ── proxies /api ──┐
  └─ prod: nginx (:8080) ──────────── proxies /api ──┤
                                                     ▼
                                     Express API (:4000)
                                       └─ in-memory store ← seed
```

### Client data flow

```
URL (?page, ?pageSize)
  → parseOrderListParams (Zod)       schemas/order-list-params.ts
  → useOrders (TanStack Query)       api/orders.ts
  → fetchOrders (shared axios)       shared/api/http.ts
  → GET /api/orders
```

- **Server data** is handled only by TanStack Query. Each page is cached under `['orders', 'list', { page, pageSize }]`, and the previous page stays visible while the next one loads.
- **What's on screen** (page, page size) is read from the URL, not from a store.
- **Zustand** is installed for client-only state that doesn't belong in the URL or come from the server, such as a future refund selection.
- **Pages load lazily.** Each feature's page is its own JavaScript file, loaded when its route is first visited.

### Server

- `createApp()` in [server/src/app.ts](./server/src/app.ts) sets up CORS and JSON parsing, mounts each feature's router under `/api/<feature>`, then adds the 404 and error handlers.
- Pagination is shared: [server/src/shared/pagination.ts](./server/src/shared/pagination.ts) holds the Zod query schema and the `paginate()` helper.

---

## 6. Project structure

Code is grouped by feature. Shared code lives in `shared/`.

```
.
├─ client/
│  ├─ src/
│  │  ├─ app/                    AppLayout, providers, router, global styles
│  │  ├─ features/
│  │  │  └─ orders/
│  │  │     ├─ api/              orders query hook, icon URL helper
│  │  │     ├─ components/       OrderCard, OrderItemRow
│  │  │     ├─ lib/              order totals
│  │  │     ├─ pages/            OrderListPage
│  │  │     ├─ schemas/          URL parameter parsing
│  │  │     ├─ routes.tsx
│  │  │     └─ types.ts
│  │  ├─ shared/
│  │  │  ├─ api/                 axios instance, response types
│  │  │  ├─ components/          Pagination, StatusBadge, ChevronIcon
│  │  │  └─ lib/                 formatting, page-range helper, query client
│  ├─ tests/                     mirrors src/
│  │  ├─ setup.ts                Vitest setup
│  │  ├─ utils/                  render helper
│  │  ├─ app/                    routing tests
│  │  ├─ features/orders/        page, totals, params and icon URL tests + __fixtures__/
│  │  └─ shared/                 pagination, formatting tests
│  ├─ Dockerfile
│  └─ nginx.conf
├─ server/
│  ├─ src/
│  │  ├─ app.ts                  Express app factory
│  │  ├─ index.ts                starts the server
│  │  ├─ features/
│  │  │  ├─ health/
│  │  │  ├─ icons/               icon rules + SVG endpoint
│  │  │  └─ orders/              routes, store, seed, types
│  │  └─ shared/                 pagination, error handlers
│  ├─ tests/                     mirrors src/
│  │  ├─ features/               health, icons, orders tests
│  │  └─ shared/                 pagination tests
│  └─ Dockerfile
├─ postman/                      collection + environments
├─ compose.yaml                  production-like stack
├─ compose.dev.yaml              development stack
├─ README.md                     setup and tech stack
├─ DOCUMENTATIONS.md             this file
└─ CLAUDE.md                     coding conventions
```

`src/` holds only app code. Every test lives in the workspace's `tests/` folder at the same path as the file it tests, for example `src/shared/lib/format.ts` → `tests/shared/lib/format.test.ts`. Tests import app code with `@/…` and test helpers with `@tests/…`.

---

## 7. Testing

| Layer | Tool | What's covered |
| --- | --- | --- |
| Server endpoints | Vitest + supertest | Every endpoint: pagination, invalid queries, reset, icons, 404 |
| Server logic | Vitest | Pagination helper, query schema, icon rules |
| Client logic | Vitest | Order totals (cent rounding, zero prices), URL parameter parsing, page range, money and date formatting, icon URL |
| Client UI | Vitest + Testing Library | Order list page (loading, error and retry, empty, opening orders and items, paging, page size), pagination component, routing redirects |
| Running API | Postman / Newman | Responses, status codes, data shape, pagination, icons, errors |

- Tests are in `client/tests/` and `server/tests/` (see [Project structure](#6-project-structure)).
- Client tests mock HTTP by spying on the shared axios instance. Shared fake orders are in `client/tests/features/orders/__fixtures__/orders.ts`.
- Server tests call `resetOrders()` before each test.

---

## 8. Postman collection

Folder: [postman/](./postman/)

| File | Purpose |
| --- | --- |
| `refund-flow-api.postman_collection.json` | All requests, with test scripts |
| `local.postman_environment.json` | `baseUrl` = http://localhost:4000 |
| `docker.postman_environment.json` | `baseUrl` = http://localhost:4001 |

**Requests, in run order**

1. Health check
2. Reset orders
3. List orders: default page, page 2 with 2 per page, past the last page
4. Item icon by name, item icon fallback
5. Invalid pagination (400), unknown route (404)

Every request also checks the content type (JSON, or SVG for icons) and that it responds in under 1 second.

**Using it**

- **In Postman:** use File > Import and select all three files. Pick an environment at the top right, then run the collection with the Collection Runner. Run it in order: the reset request comes first, so results are always the same.
- **From the terminal:** `npm run test:api` or `npm run test:api:docker`. This uses Newman through `npx`, so nothing is installed.

Postman reserves the variable name `data` in test scripts, so the scripts use `orders` instead.

---

## 9. Docker

Each app has one multi-stage `Dockerfile`. They are built from the repo root because the workspaces share one `package-lock.json`.

| Stage | Server | Client |
| --- | --- | --- |
| `deps` | `npm ci` for the server workspace | `npm ci` for the client workspace |
| `dev` | `tsx watch` (hot reload) | Vite dev server on `0.0.0.0:5173` |
| `build` | compiles TypeScript to `dist/` | `vite build` |
| `prod` | Node, production dependencies only, runs as the `node` user | nginx serving the built files |

### Compose files

| File | Use | Details |
| --- | --- | --- |
| `compose.dev.yaml` | Development | Mounts `src/` and `tests/` of both apps for hot reload. The client reaches the API at `http://server:4000`. |
| `compose.yaml` | Production-like | The server has a health check on `/api/health`, and the client starts only once the server is healthy. Both restart unless stopped. |

### nginx (production client)

[client/nginx.conf](./client/nginx.conf):

- forwards `/api/*` to `http://server:4000`
- caches built files in `/assets/` for one year (their names change on every build)
- sends every other path to `index.html`, so refreshing on `/orders` works
