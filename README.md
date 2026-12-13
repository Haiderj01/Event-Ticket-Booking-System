# Event Ticket Booking System

A full-stack ticket booking app built with the MERN stack and a TypeScript backend.
Users can browse upcoming events, search and filter them, book seats, and cancel
their own bookings. Admins can create, edit, delete and add seats to events.

Built test-first: every backend behaviour started as a failing test, followed by
the smallest implementation that made it pass.

## Features

- **Auth** — register/login with JWT; roles are assigned by the server, never by the client.
- **Events** — admin CRUD, unique normalised codes, upcoming-only listing, filtering by
  name/venue/category/date/price.
- **Booking** — atomic seat reservation (no overselling under concurrent requests),
  price snapshot at booking time, compensating rollback if the booking cannot be stored.
- **My bookings** — newest first, with a server-computed `canCancel` flag.
- **Cancellation** — owner-only, atomic status flip, seats restored exactly once.
- **Admin tools** — add seats to an event, edit or delete events.

## Screenshots

| Login | Dashboard |
|---|---|
| ![Login page](docs/screenshots/01-login.jpg) | ![Upcoming events dashboard](docs/screenshots/02-dashboard.jpg) |

| Search and filters | Booking modal |
|---|---|
| ![Filtered event search](docs/screenshots/03-search.jpg) | ![Ticket quantity and live total](docs/screenshots/04-book-modal.jpg) |

| My bookings | Admin panel |
|---|---|
| ![Bookings with cancel actions](docs/screenshots/05-my-bookings.jpg) | ![Admin event table](docs/screenshots/06-admin.jpg) |

## Tech stack

| Layer | Choice |
|---|---|
| Backend | Node.js, Express 5, TypeScript, Mongoose |
| Database | MongoDB (local or Atlas) |
| Auth | JWT (`jsonwebtoken`) + bcrypt (`bcryptjs`, cost 10) |
| Validation | zod |
| Backend tests | Jest + ts-jest + Supertest + `mongodb-memory-server` |
| Frontend | React 19, Vite 6, TypeScript, Tailwind CSS 4, React Router 7 |
| Frontend tests | Vitest + React Testing Library |

## Project structure

```
prompts/              # raw OpenCode session export (redacted via --sanitize)
docs/screenshots/     # screenshots used by the table above
server/
  src/
    app.ts            # Express app (no listen) — reused by Supertest
    server.ts         # loads env, connects DB, listens
    config/           # env validation + DB connection
    models/           # User, Event, Booking
    repositories/     # data access only
    services/         # business rules (constructor-injected dependencies)
    controllers/      # HTTP in/out
    routes/           # route definitions + guards
    middleware/       # authenticate, requireRole, validate, errorHandler
    validators/       # zod schemas
    errors/           # AppError
    scripts/seed.ts   # idempotent admin seed
  tests/
    unit/             # services with fake repositories
    integration/      # Supertest against a real app + in-memory MongoDB
client/
  src/
    api/              # axios client + one module per resource
    auth/             # session storage + 401 event bus
    context/          # AuthProvider / useAuth
    components/       # Navbar, cards, modals, toast, guards' UI pieces
    pages/            # Login, Register, Dashboard, My Bookings, Admin
    routes/           # ProtectedRoute, AdminRoute
    test/             # shared factories
```

## Local setup

### Prerequisites

- Node.js 20 or newer
- A MongoDB database: local (`mongodb://127.0.0.1:27017/event_booking`) or a MongoDB Atlas URI
- npm

### 1. Backend

```bash
cd server
npm install
cp .env.example .env
# edit .env: set MONGODB_URI and JWT_SECRET, and choose ADMIN_EMAIL / ADMIN_PASSWORD
npm run seed      # creates the admin account (safe to run repeatedly)
npm run dev       # http://localhost:5001
```

`server/.env`:

```dotenv
PORT=5001
MONGODB_URI=mongodb://127.0.0.1:27017/event_booking   # or your Atlas URI
JWT_SECRET=replace-with-a-long-random-string
JWT_EXPIRES_IN=1d
CLIENT_ORIGIN=http://localhost:5173
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=choose-a-strong-password
```

The app refuses to boot without the required variables. Port `5001` is used in the
examples because macOS AirPlay Receiver commonly occupies `5000`; any free port works.

### 2. Frontend

```bash
cd client
npm install
cp .env.example .env   # VITE_API_URL=http://localhost:5001/api
npm run dev            # http://localhost:5173
```

### 3. Admin account

The seed script reads `ADMIN_EMAIL` / `ADMIN_PASSWORD` from `server/.env`. It creates
the admin if missing, promotes an existing account with that email, and is idempotent
(running it again logs `Admin already exists`). Log in with those credentials to see
the admin UI.

## Running the tests

```bash
cd server
npm test               # Jest + Supertest, 20 suites / 126 tests
npm run test:coverage  # same run with a coverage report in server/coverage

cd ../client
npm test               # Vitest + RTL, 17 files / 66 tests
```

The backend tests use `mongodb-memory-server`, so no database or `.env` is needed.
The first run downloads a MongoDB binary for the current OS. The frontend tests run in
jsdom; the suite installs an in-memory `localStorage` when Node's global shadows
jsdom's implementation.

### Latest test reports

Backend:

```
Test Suites: 20 passed, 20 total
Tests:       126 passed, 126 total

Statements   : 99.14% ( 466/470 )
Branches     : 95.53% ( 107/112 )
Functions    : 98.01% ( 99/101 )
Lines        : 99.34% ( 455/458 )

services/   : 99.21% statements, 97.36% branches, 100% lines
middleware/ : 100% statements, branches, functions and lines
```

Frontend:

```
Test Files  17 passed (17)
Tests       66 passed (66)
```

## API summary

Base path `/api`. JSON in/out. Protected routes require
`Authorization: Bearer <jwt>`. Dates are ISO-8601 UTC; money is a number with 2 dp.

### Errors

Every error has the same shape:

```json
{ "error": { "code": "DUPLICATE_EVENT_CODE", "message": "Event code 'CON-001' already exists", "details": [] } }
```

| HTTP | Code | When |
|---|---|---|
| 400 | `VALIDATION_ERROR` | bad body/query/param (`details` lists fields) |
| 400 | `INVALID_TICKET_COUNT` | tickets not a whole number ≥ 1 |
| 400 | `INVALID_SEAT_COUNT` | seats not a whole number ≥ 1 |
| 401 | `UNAUTHENTICATED` | missing/invalid/expired token, bad login |
| 403 | `FORBIDDEN` | non-admin on an admin route, cancelling someone else's booking |
| 404 | `NOT_FOUND` | event/booking not found |
| 409 | `DUPLICATE_EVENT_CODE` | event code exists (create or update) |
| 409 | `EMAIL_TAKEN` | register with an existing email |
| 409 | `INSUFFICIENT_SEATS` | more tickets than seats available |
| 409 | `EVENT_STARTED` | booking/cancelling an event that already started |
| 409 | `ALREADY_CANCELLED` | cancelling an already cancelled booking |

### Auth

| Method | Path | Access | Body / result |
|---|---|---|---|
| POST | `/api/auth/register` | public | `{ name, email, password }` → `201 { user, token }` |
| POST | `/api/auth/login` | public | `{ email, password }` → `200 { user, token }` |

### Events

| Method | Path | Access | Notes |
|---|---|---|---|
| GET | `/api/events` | authenticated | Upcoming only, ascending by `dateTime` |
| GET | `/api/events/search` | authenticated | `q`, `venue`, `category`, `dateFrom`, `dateTo`, `minPrice`, `maxPrice` (AND-combined, all optional; invalid ranges → 400) |
| POST | `/api/events` | admin | `{ code, name, venue, category, dateTime, price, seatsAvailable }` → `201 { event }` |
| PUT | `/api/events/:id` | admin | Partial update → `200 { event }` |
| DELETE | `/api/events/:id` | admin | → `200 { message: "Event deleted" }` |
| POST | `/api/events/:id/add-seats` | admin | `{ seats }` → `200 { event }` |
| POST | `/api/events/:id/book` | authenticated | `{ tickets }` → `201 { booking }` |

Event shape (the `soldOut` / `started` flags are computed server-side):

```json
{ "id": "...", "code": "CON-001", "name": "...", "venue": "...", "category": "concert",
  "dateTime": "2027-01-15T18:30:00.000Z", "price": 49.99, "seatsAvailable": 120,
  "soldOut": false, "started": false }
```

### Bookings

| Method | Path | Access | Notes |
|---|---|---|---|
| GET | `/api/bookings/me` | authenticated | The caller's bookings, newest first, with `canCancel` |
| POST | `/api/bookings/:id/cancel` | authenticated (owner) | → `200 { booking }` with seats restored |

## Design decisions

**Atomic seat updates.** Booking uses a single conditional update:

```ts
Event.findOneAndUpdate(
  { _id, dateTime: { $gt: now }, seatsAvailable: { $gte: tickets } },
  { $inc: { seatsAvailable: -tickets } },
  { new: true },
);
```

There is no read-modify-write window, so parallel requests cannot oversell. The test
suite fires 10 parallel bookings for 2 tickets at an event with 5 seats and asserts
exactly 2 succeed and 1 seat remains. If booking creation fails after seats were
reserved, a compensating `$inc` returns them.

**Cancellation is idempotent under concurrency.** The status change is one
`findOneAndUpdate({ _id, status: 'confirmed' }, ...)`; a second/parallel cancel gets
`409 ALREADY_CANCELLED` and seats are restored exactly once. Ownership is checked
against the token's user id, never a request body field.

**Price snapshots.** `totalPrice` is computed as `event.price × tickets` at booking
time and stored with `eventName` / `eventDateTime`. Editing or deleting the event later
does not change what the user booked.

**Deleting events.** Delete is allowed for admins; bookings keep their snapshot fields,
so booking history still renders. Returning seats on cancellation is a no-op for an
event that no longer exists.

**Past-dated events are allowed** to be created (the spec does not forbid it, and it
makes the "cannot book a started event" rule testable through the API). They never
appear in the upcoming list and cannot be booked. Search is explicitly *not* limited
to upcoming events, per the filter contract, and each result carries `started`.

**Client input is never trusted.** The register schema strips unknown fields, so a
`role` in the body is ignored. Prices, totals and user ids are derived on the server.

**Search safety.** `q` and `venue` are escaped before use in a MongoDB regex, so
input like `.*` or `C++` is matched literally instead of acting as a pattern.

**Layering.** Controller → Service → Repository → Model. Services receive
repositories, the password hasher, the token signer and a `Clock` via the constructor,
which keeps business rules unit-testable without a database.

## My AI Usage

- **Tool:** opencode (coding agent, desktop app) with the Big Pickle model.
- **How it was used:**
  - **Backend** — scaffolding the monorepo, writing failing Jest/Supertest tests first,
    then the smallest implementation to make them pass, refactoring, and updating tests
    for branch coverage. The agent worked one TDD phase at a time with human approval
    between phases.
  - **Frontend** — the same red/green loop for React: Vitest/RTL tests for auth storage,
    route guards, cards, filters, modals and pages first, then the components. It also
    produced the Tailwind styling from `FRONTEND.md` and wired the API modules.
  - **Docs** — drafting this README, the API summary and the design-decision notes.
  - **Screenshots** — the in-app browser drove the running app to capture the images above.
- **Prompt history:** the full raw session is exported in
  [`prompts/opencode-session-2026-12-13.json`](prompts/opencode-session-2026-12-13.json)
  using `opencode session export --sanitize`. It is unedited apart from the tool's own
  sanitizer and the redaction of one local file path.
- **Reflection:** AI made the red/green loop fast and kept error handling and tests
  consistent across features. It still needed review: for behaviour not covered by a
  test it can produce plausible code rather than correct code, so every phase was
  verified with the real test suite, type-checking (and a production build for the
  client) and manual checks against the running app. The concurrency rules were
  reviewed and proven by the parallel-booking and double-cancel tests rather than
  assumed. Two examples where review mattered: the agent accidentally overwrote an
  existing validator test (restored, then extended), and browser form validation in
  jsdom silently blocked a submit until the forms were switched to explicit
  `noValidate` handling.
