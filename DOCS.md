# Qube SmartLocker Production Support Console — Documentation

This document describes all support workflows available in the **Qube SmartLocker Production Support Console**, including the backend APIs used, request/response payloads, validation rules, and UI requirements.

---

## 1. Architecture & Configuration

- **Framework:** Next.js `16.5.1` (App Router), React `19.3.1`, TypeScript, Tailwind CSS `4.3.3`
- **API Client:** [`lib/api.ts`](lib/api.ts)
- **Global State & Session Context:** [`app/components/SupportProvider.tsx`](app/components/SupportProvider.tsx)
- **App Shell & Navigation:** [`app/components/AppShell.tsx`](app/components/AppShell.tsx)
- **Shared UI Primitives:** [`app/components/ui.tsx`](app/components/ui.tsx)

### Environment Variables

| Variable | Purpose | Default |
| --- | --- | --- |
| `NEXT_PUBLIC_API_BASE_URL` | Base URL prepended to all API requests | `""` |
| `NEXT_PUBLIC_SUPPORT_EMAIL` | Static operator login email | `support@qubesmartlocker.com` |
| `NEXT_PUBLIC_SUPPORT_PASSWORD` | Static operator login password | `QubeSupport2026!` |
| `NEXT_PUBLIC_SUPPORT_BEARER_TOKEN` | Bearer token attached to API requests | `qube-support-static-bearer-token` |

### Authentication & Request Headers

- **Route:** `/login` ([`app/login/page.tsx`](app/login/page.tsx))
- **Mechanism:** Local static credential check (`loginSupport` in [`lib/api.ts`](lib/api.ts)) — does **not** call a backend `/login` endpoint.
- **Session Storage:** Persisted in `localStorage` under `qube_support_auth_v1` as `AuthSession`:
  ```json
  {
    "email": "support@qubesmartlocker.com",
    "name": "Qube Support",
    "role": "support",
    "token": "<STATIC_BEARER_TOKEN>",
    "loggedInAt": "2026-12-18T07:38:39.000Z"
  }
  ```
- **API Authorization:** Every API call attaches `Authorization: Bearer <token>` via `getAuthHeaders()` when a token is present in `localStorage`.

---

## 2. Support API Summary

| Method | Endpoint | Purpose | Support Page |
| --- | --- | --- | --- |
| `GET` | `/support/lockers/:lockerId/doors` | List all doors for a locker | `/`, `/support/doors`, `/support/door-status` |
| `PATCH` | `/support/transactions/:id/status` | Update transaction status | `/support/status` |
| `PATCH` | `/support/transactions/:id/doors` | Assign locker doors to a transaction | `/support/doors` |
| `PATCH` | `/support/doors/status` | Force-set a door's status | `/support/door-status` |
| `PATCH` | `/support/transactions/:id/payment` | Attach payment ID / reference number | `/support/payment` |
| `PATCH` | `/transactions/:id/wash` | Update wash merchant, load, and pricing | `/support/wash` |

---

## 3. Feature-by-Feature Reference (API, Payload & UI Needs)

### 3.1 Command Center & Live Locker Bay Inspector

- **Route:** `/` ([`app/page.tsx`](app/page.tsx), [`app/components/CommandCenterClient.tsx`](app/components/CommandCenterClient.tsx))

#### API Used
- **`GET /support/lockers/:lockerId/doors`** (`getDoors(lockerId)`)
  - **Path Params:** `lockerId` (`string`)
  - **Headers:** `Authorization: Bearer <token>`
  - **Request Body:** None
  - **Response (`Door[]`):** Normalised from a direct array, `data.doors`, or `data.data`:
    ```json
    [
      {
        "_id": "6650ab12cd34ef0012345678",
        "number": 1,
        "size": "medium",
        "status": "available",
        "transactionNumber": null,
        "penciledBy": null,
        "penciledUntil": null,
        "updatedAt": "2026-12-18T07:00:00.000Z"
      }
    ]
    ```

#### UI Needs
- **Quick-Launch Bar:** Single input accepting a transaction `_id`, reference `id` (e.g. `QUBE-xxxx`), or `lockerId`, with quick-jump buttons to `/support/status`, `/support/doors`, `/support/payment`, `/support/wash` (passing `?txId=...`), or triggering inline locker inspection. Also provides a `⌘K` button to open the Command Palette.
- **Telemetry KPI Strip:** Displays Session Operations count (with success/error breakdown), Recent Transactions count, Recent Lockers count, and Active Endpoints count.
- **Support Workflows Grid:** Navigation cards linking to all 5 support tools with their HTTP method/path badges.
- **Live Locker Bay Inspector:**
  - Locker ID search form (also supports `?lockerId=` query param) + Recent Lockers quick-select chips.
  - Summary bar showing total doors and `LockerBaySummary` status breakdown.
  - Responsive door grid showing `#number`, `size`, `StatusBadge`, `transactionNumber` (if present), `CopyButton` for `_id`, and an `Edit →` link to `/support/door-status?doorId=...`.
- **Bottom Split:** Recent Operations feed (last 5 session logs + "View all" button opening the Activity Drawer) and Support API Reference table with copyable endpoint paths.

---

### 3.2 Transaction Status Change

- **Route:** `/support/status` ([`app/support/status/page.tsx`](app/support/status/page.tsx))

#### API Used
- **`PATCH /support/transactions/:id/status`** (`updateTransactionStatus(transactionId, status)`)
  - **Path Params:** `id` — MongoDB `_id` or reference `id` (e.g. `QUBE-1234`)
  - **Headers:** `Content-Type: application/json`, `Authorization: Bearer <token>`
  - **Request Payload:**
    ```json
    {
      "status": "READY_FOR_PICKUP"
    }
    ```
    Supported values in UI: `"READY_FOR_PICKUP"` | `"COMPLETED"` (API type `TransactionStatus` also includes `"pending" | "active" | "completed" | "cancelled" | "expired"`).
  - **Response (`Transaction`):**
    ```json
    {
      "_id": "6650ab12cd34ef0012345678",
      "id": "QUBE-1234",
      "lockerId": "locker_stamford_01",
      "status": "READY_FOR_PICKUP",
      "qpin": "123456",
      "doors": [
        {
          "_id": "6650ab12cd34ef0012345679",
          "number": 4,
          "size": "large",
          "status": "occupied",
          "transactionNumber": "QUBE-1234"
        }
      ],
      "updatedAt": "2026-12-18T07:30:00.000Z"
    }
    ```

#### UI Needs
- **Form Panel:**
  - `Transaction ID` text input (required, pre-populated via `?txId=`) + `RecentIdChips` for recent transactions.
  - `Target Status` card selector for `READY_FOR_PICKUP` and `COMPLETED` with descriptions.
  - `Update Status` submit button (disabled while loading or when ID is empty) and `Reset` button.
- **Result / Inspector Panel:**
  - `ErrorBanner` on failure.
  - Confirmation card on success displaying `StatusBadge`, `MongoDB _id`, `Reference ID`, `Locker ID`, `QPIN` (all copyable), `Updated At`, and an `Assigned Doors` badge list if `doors.length > 0`.

---

### 3.3 Door Assignment

- **Route:** `/support/doors` ([`app/support/doors/page.tsx`](app/support/doors/page.tsx))

#### APIs Used
1. **`GET /support/lockers/:lockerId/doors`** (`getDoors(lockerId)`) — Fetches doors strictly scoped to the target locker.
2. **`PATCH /support/transactions/:id/doors`** (`assignDoors(transactionId, doorIds, doorStatus?)`)
   - **Path Params:** `id` — Transaction MongoDB `_id` or reference `id`
   - **Headers:** `Content-Type: application/json`, `Authorization: Bearer <token>`
   - **Request Payload:**
     ```json
     {
       "doorIds": ["6650ab12cd34ef0012345679", "6650ab12cd34ef0012345680"],
       "doorStatus": "occupied"
     }
     ```
     - `doorIds` (`string[]`, required): One or more door `_id`s from the target locker.
     - `doorStatus` (`DoorStatus`, optional): `"occupied"` (default) | `"reserved"` | `"maintenance"`.
   - **Response (`Transaction`):** Updated transaction object with `doors[]`.

#### UI Needs
- **3-Step Stepper:** `1. Identify Target` → `2. Select Doors` → `3. Confirmed`.
- **Step 1 (Identify Target):**
  - `Transaction ID` input (required, supports `?txId=`) + `RecentIdChips`.
  - `Locker ID` input (required, supports `?lockerId=`) + `RecentIdChips`.
  - `Fetch Locker Doors →` submit button.
- **Step 2 (Select Doors):**
  - Context summary card showing `Transaction`, `Locker`, `Available / Total` count, `Selected` count, and `LockerBaySummary`.
  - Filter bar (`all` | `available` | `unavailable`) + `Clear selection` button.
  - Multi-select `DoorCard` grid: doors with `status !== "available"` are disabled; selectable doors toggle with a checkmark badge.
  - Action bar with `doorStatus` dropdown (`occupied`, `reserved`, `maintenance`), `Start Over` button, and `Assign N Door(s)` submit button.
- **Step 3 (Confirmed):**
  - Success card showing `Transaction _id`, `Reference ID`, `Locker ID`, `Status`, assigned `doors[]` list, and `New Assignment` reset button.

---

### 3.4 Door Status Change

- **Route:** `/support/door-status` ([`app/support/door-status/page.tsx`](app/support/door-status/page.tsx))

#### APIs Used
1. **`PATCH /support/doors/status`** (`updateDoorStatus(doorId, status)`)
   - **Headers:** `Content-Type: application/json`, `Authorization: Bearer <token>`
   - **Request Payload:**
     ```json
     {
       "doorId": "6650ab12cd34ef0012345679",
       "status": "available"
     }
     ```
     - `doorId` (`string`, required): Validated client-side as a 24-character MongoDB ObjectId (`/^[a-fA-F0-9]{24}$/`).
     - `status` (`SupportDoorStatus`, required): `"available"` | `"occupied"` | `"penciled"`. Setting `"available"` clears `transactionNumber`, `penciledBy`, and `penciledUntil` on the backend.
   - **Response (`Door`):**
     ```json
     {
       "_id": "6650ab12cd34ef0012345679",
       "number": 4,
       "size": "large",
       "status": "available",
       "transactionNumber": null,
       "penciledBy": null,
       "penciledUntil": null,
       "updatedAt": "2026-12-18T07:35:00.000Z"
     }
     ```
2. **`GET /support/lockers/:lockerId/doors`** (`getDoors(lockerId)`) — Used by the inline Locker Door Finder helper.

#### UI Needs
- **Left Column (Update Form & Result):**
  - `Door ID` input (required, supports `?doorId=`, validated as 24-char hex ObjectId) + `RecentIdChips` for recent doors.
  - `New Status` selector cards (`available`, `occupied`, `penciled`) with behavior descriptions.
  - `Update Door Status` & `Reset` buttons, `ErrorBanner`, and Result card displaying `Door _id`, `Door Number`, `Size`, `Transaction Number`, `Penciled By`, `Penciled Until`, and `Updated At`.
- **Right Column (Locker Door Finder):**
  - `Locker ID` lookup form + `RecentIdChips` for recent lockers.
  - `LockerBaySummary` and scrollable clickable door cards showing `#number`, `size`, `StatusBadge`, and `_id`; clicking a card populates `Door ID` and highlights the selected door. Updating a door also updates its state in the finder grid.

---

### 3.5 Add Payment / Reference

- **Route:** `/support/payment` ([`app/support/payment/page.tsx`](app/support/payment/page.tsx))

#### API Used
- **`PATCH /support/transactions/:id/payment`** (`addTransactionPayment(transactionId, payload)`)
  - **Path Params:** `id` — Transaction MongoDB `_id` or reference `id` (URL-encoded)
  - **Headers:** `Content-Type: application/json`, `Authorization: Bearer <token>`
  - **Request Payload (`AddTransactionPaymentPayload`):**
    ```json
    {
      "paymentId": "pay_123456",
      "referenceNumber": "NRW-987654",
      "amount": 150,
      "paymentChannel": "GCashMB",
      "type": "payment",
      "status": "SUCCESS"
    }
    ```
    - At least one of `paymentId` (stored as `Payment.id`) or `referenceNumber` (stored as `Payment.narwhalId`) is required by the UI.
    - `amount` (`number >= 0`, optional)
    - `paymentChannel` (`string`, optional)
    - `type` (`string`, optional)
    - `status` (`string`, optional)
  - **Response (`Transaction`):** Returns updated transaction with `payment` or `payments[]` containing `id`, `narwhalId`, `amount`, `paymentChannel`, `type`, `status`.

#### UI Needs
- **Form Panel:**
  - `Transaction ID` input (required, supports `?txId=`) + `RecentIdChips`.
  - Grouped identifier box for `Payment ID` and `Reference Number` (with helper text explaining that at least one is required).
  - Optional `Amount` numeric input (`min="0"`, `step="any"`).
  - Optional `Payment Channel` input with suggestion chips (`GCashMB`, `QRPh`, `Maya`, `cash`).
  - Optional `Type` input with suggestion chip (`payment`).
  - Optional `Status` input with suggestion chips (`SUCCESS`, `PENDING`, `FAILED`).
  - `Add Payment` submit button (disabled until `transactionId` and either `paymentId` or `referenceNumber` are provided), `Reset` button, and toggleable `Preview JSON payload` block.
- **Result Panel:**
  - `ErrorBanner` on failure.
  - Confirmation card displaying transaction metadata (`_id`, `id`, `lockerId`, `qpin`, `updatedAt`) and all attached `Payment` record(s) (`id`, `narwhalId`, `amount`, `paymentChannel`, `type`, `status`).

---

### 3.6 Wash Support

- **Route:** `/support/wash` ([`app/support/wash/page.tsx`](app/support/wash/page.tsx))

#### API Used
- **`PATCH /transactions/:id/wash`** (`updateTransactionWash(transactionId, payload)`)
  - **Path Params:** `id` — Transaction MongoDB `_id` or reference `id` (URL-encoded)
  - **Headers:** `Content-Type: application/json`, `Authorization: Bearer <token>`
  - **Request Payload (`UpdateTransactionWashPayload`):** All fields optional; UI requires at least one field to submit:
    ```json
    {
      "merchantName": "CleanWash Laundry",
      "location": "Makati Branch",
      "load": 2,
      "price": 150,
      "totalPrice": 300,
      "extraCharge": 25,
      "totalAmount": 325
    }
    ```
    - `merchantName` (`string`, optional)
    - `location` (`string`, optional)
    - `load` (`number >= 0`, optional)
    - `price` (`number >= 0`, optional)
    - `totalPrice` (`number >= 0`, optional)
    - `extraCharge` (`number >= 0`, optional — stored as string in `orderPricing.extraCharge`)
    - `totalAmount` (`number >= 0`, optional — stored as string in `orderPricing.totalAmount`)
  - **Response (`Transaction`):** Returns updated transaction with `merchantName`, `location`, `load`, `price`, `totalPrice`, `orderPricing`, and `updatedAt`.

#### UI Needs
- **Form Panel:**
  - `Transaction ID` input (required, supports `?txId=`) + `RecentIdChips`.
  - Text inputs for `Merchant Name` and `Location`.
  - Numeric inputs (`min="0"`, `step="any"`) for `Load`, `Price`, `Total Price`, `Extra Charge`, and `Total Amount` (with `orderPricing.*` hints).
  - `Update Wash Details` submit button (disabled until `transactionId` and at least one wash field are provided), `Reset` button, and toggleable `Preview JSON payload` block.
- **Result Panel:**
  - `ErrorBanner` on failure.
  - Confirmation card showing updated transaction fields (`_id`, `id`, `lockerId`, `merchantName`, `location`, `load`, `price`, `totalPrice`, `orderPricing.extraCharge`, `orderPricing.totalAmount`, `updatedAt`).

---

## 4. Global UX & Shared UI Requirements

- **Auth Gate:** [`AppShell.tsx`](app/components/AppShell.tsx) protects all non-`/login` routes and redirects unauthenticated users to `/login?next=<path>`.
- **Command Palette (`⌘K` / `Ctrl+K`):** Quick navigation across all support pages and recently used Transaction, Locker, and Door IDs.
- **Session Activity Drawer:** Displays up to 40 recent `OperationLogEntry` items (`qube_support_logs_v1`) with tool badges, target IDs, timestamps, and success/error status.
- **Recent ID Memory:** Stores up to 6 recent IDs per category (`transactions`, `lockers`, `doors`) in `localStorage` (`qube_support_recent_ids_v1`) for one-click reuse across tools.
