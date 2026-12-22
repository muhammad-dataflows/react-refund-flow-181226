# Refund Flow

Live App : https://refund-flow-web.onrender.com/orders

**Frontend:** React, TypeScript, Vite, Tailwind CSS, Radix UI, React Router, TanStack Query, Zustand, axios, React Hook Form + Zod.

**Backend:** Express (TypeScript, in-memory mock data). Tests: Vitest, Testing Library, supertest, Postman/Newman. Docker for both.

## How to run

Needs Node.js 20.19+ and npm, or Docker.

1. Install dependencies from the project root:
   ```bash
   npm install
   ```
2. Start the API and the frontend:
   ```bash
   npm run dev
   ```
   Or with Docker: `npm run docker:dev`
3. Open http://localhost:5173. The API runs on http://localhost:4000.

## How to run tests

```bash
npm test                  # backend + frontend
npm test -w server        # backend only
npm test -w client        # frontend only
npm run typecheck         # TypeScript check
npm run test:api          # Postman/Newman against the running API (resets its data)
```

# Written Section

a) API Endpoints

**1. Health check**

- **Method / path:** `GET /api/health`
- **Request:** none
- **Response `200`:**
  ```json
  { "status": "ok" }
  ```

**2. List orders (paginated)**

- **Method / path:** `GET /api/orders`
- **Request (query string, all optional):** `page` (integer ≥ 1, default 1), `pageSize` (1 to 100, default 10), `status` (`completed` or `refunded`; leave it out for all orders).
  Example: `GET /api/orders?page=1&pageSize=10&status=completed`
- **Response `200`:**
  ```json
  {
    "data": [ Order ],
    "meta": { "page": 1, "pageSize": 10, "total": 2, "totalPages": 1 }
  }
  ```
- **Response `400`** (invalid query):
  ```json
  { "error": "Invalid query: page must be an integer >= 1, pageSize an integer from 1 to 100, and status completed or refunded" }
  ```

**3. Create a refund**

- **Method / path:** `POST /api/refunds`
- **Request body:**
  ```json
  {
    "orderId": "ORD-10482",
    "unitIds": ["L1-2"],
    "addons": [{ "unitId": "L2-1", "addonId": "A3" }],
    "deliveryFee": true,
    "reason": "other",
    "remarks": "Customer complaint",
    "channel": "original_payment_method"
  }
  ```
  | Field | Type | Required | Notes |
  | --- | --- | --- | --- |
  | `orderId` | string | Yes | |
  | `unitIds` | string[] | No | Units to refund, together with their paid add-ons |
  | `addons` | `{ unitId, addonId }[]` | No | Add-ons to refund on their own (their unit must still be paid) |
  | `deliveryFee` | boolean | No | `true` to refund the delivery fee |
  | `reason` | `wrong_item` \| `missing_item` \| `quality_issue` \| `late_delivery` \| `other` | Yes | |
  | `remarks` | string | Only when `reason` is `other` | Up to 50 characters |
  | `channel` | `original_payment_method` \| `in_app_credit` | Yes | |

  For a **full refund**, send only `orderId`, `reason` and `channel`. For a **partial refund**, add at least one of `unitIds`, `addons` or `deliveryFee`.
- **Response `201`:**
  ```json
  {
    "data": {
      "refund": {
        "refundId": "RF-1A2B3C4D",
        "orderId": "ORD-10482",
        "type": "partial",
        "unitIds": ["L1-2"],
        "addons": [{ "unitId": "L2-1", "addonId": "A3" }],
        "deliveryFee": true,
        "amount": 21.9,
        "currency": "MYR",
        "reason": "other",
        "remarks": "Customer complaint",
        "channel": "original_payment_method",
        "createdAt": "2026-12-18T03:00:00.000Z"
      },
      "order": Order
    }
  }
  ```
  `type` is `full` or `partial`, and `order` is the order after the refund.
- **Errors** (`{ "error": string }`):
  - `400`: invalid body, nothing selected, or a unit or add-on that isn't in the order
  - `404`: order not found
  - `409`: already refunded, add-on on a refunded unit, or cancelled order

**4. Order status options**

- **Method / path:** `GET /api/orders/statuses`
- **Request:** none
- **Response `200`** (`{ "data": SelectOption[] }`):
  ```json
  { "data": [{ "value": "completed", "label": "Completed" }, { "value": "refunded", "label": "Refunded" }] }
  ```

**5. Refund reason options**

- **Method / path:** `GET /api/refunds/reasons`
- **Request:** none
- **Response `200`** (`{ "data": SelectOption[] }`):
  ```json
  {
    "data": [
      { "value": "wrong_item", "label": "Wrong Item" },
      { "value": "missing_item", "label": "Missing Item" },
      { "value": "quality_issue", "label": "Quality Issue" },
      { "value": "late_delivery", "label": "Late Delivery" },
      { "value": "other", "label": "Other" }
    ]
  }
  ```

**6. Refund channel options**

- **Method / path:** `GET /api/refunds/channels`
- **Request:** none
- **Response `200`** (`{ "data": SelectOption[] }`):
  ```json
  {
    "data": [
      { "value": "original_payment_method", "label": "Original Payment Method" },
      { "value": "in_app_credit", "label": "In-App Credit" }
    ]
  }
  ```

**7. Reset data**

- **Method / path:** `POST /api/orders/reset`
- **Request:** none (no body)
- **Response `200`:** every order, restored to the seed data, with no pagination:
  ```json
  { "data": [ Order ] }
  ```

b) Refund Calculations
- Refund amount is calculated on frontend for displaying in step 2 (review details popup), on confirm refund, backend will calculate back the refund amounts with few added validation to check whether the amount is correct and the items is not yet refunded. The success message from backend will shows the confirmed amount that is refunded. The confirmation popup is also important to make sure user see the intended refund amount and all important details before confirming the refund process.

c)
- Assumptions/comments : On the sample data, the requirements states that "when a drink is refunded, all its add-ons must be refunded", but on sample data the on item lineId L2 - unitId L2-2 the status is "refunded" but the addons is in "paid" status instead of "refunded", I assume this is a wrong data value. If the drink is refunded, all the addons status should be "refunded" as sample on lineId L1 - unitId L1-1 addonId A1

- Questions & Comments for PM : 
  - Need confirmation on sample data issue, on all add-ons must be refunded when a drink is refunded. 
  - Do the user need to specify the remarks, when choosing "Other" reason on the refund popup, and whether it is optional/required.
  - Do we need to also provide multiple language/timezone support ? for multi-country support.
  - When user select the full-refund, does it include the shipping fee ?
  - Is there a limit on how many time does a user able to do partial refund on 1 order ? currently no limit on how many times does the user able to the partial refund on an order. And is there a time limit on how many days from the orders made customer able to request a refund.
  - Will this refund process be accessible on all user ? or will be controlled by roles users ? 

- Questions & Comments for Designer :
  - Do we need to add a popup message showing the refund is successful ? sometime the refund will be rejected, for now will use the Toast error to show whether the refund is success or fail. The message is important to let user know their refund process is sucess or not.
  - On the orders page, how many orders need to display on the page, and do we need to put image on each item/add-ons ?
  - Will there be a mockup for mobile view templates?

d) 
- The backend will return all needed constant values such as the order status, reason options, channels and will handle all calculations logic, with its own validation. So that the contant variable is tally across backend and frontend. Backend have its own validation to handle/block some cases such as : -blocking same user refunding the same order/items/add-ons, -blocking of duplicate refunds requests, -refund within specific timeline, -making sure the price is correct.


- The frontend will also have its own validation on each form input/selection, added toast message to properly tells user that action success, create general component that is reusable in other pages/component, each features/pages added need to have tests to make sure the changes does not affect other module/pages.


e) Known limitations & next steps
- Refund history popup to make sure user easier to track the refunded
- Add frontend end-to-end playwright tests to make sure the test is more trustable and better.
- documentations for each features.
- Time Spent : 5-6 hours including practice/researching on the tech stack and folder structure for best practice.
- AI Tools : Claude Code