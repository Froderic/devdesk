# DevDesk

DevDesk is a full-stack, Jira-style ticket tracker (Spring Boot API + React front end). It uses optimistic locking end to end (API + UI) so that concurrent edits to the same ticket can't silently overwrite each other. It also includes JWT authentication with role-based access, Redis caching, an enforced ticket status workflow, and CI on every push.

**Live demo:** https://devdesk-wooseok.pages.dev

> ⏳ The demo runs on free hosting that sleeps when idle. The first sign-in can take up to a minute while the server wakes up; after that it's fast.

| Role      | Email                  | Password      |
| --------- | ---------------------- | ------------- |
| Developer | `dev@devdesk.dev`      | `password123` |
| Reporter  | `reporter@devdesk.dev` | `password123` |

The admin account is kept private so the demo data stays intact. Admin-only actions (deleting tickets, creating projects) are shown in the screenshots below.

**API docs (Swagger):** https://devdesk-production.up.railway.app/swagger-ui.html

---

## Screenshots

| Tickets                                      | Ticket detail and history                            |
| -------------------------------------------- | ---------------------------------------------------- |
| ![Ticket list](docs/screenshots/tickets.png) | ![Ticket detail](docs/screenshots/ticket-detail.png) |

| Edit conflict (409)                                  | Dashboard                                    |
| ---------------------------------------------------- | -------------------------------------------- |
| ![Edit conflict](docs/screenshots/edit-conflict.png) | ![Dashboard](docs/screenshots/dashboard.png) |

---

## Features

**Backend**

- **Role-based access control** with three roles: Reporter (view and create tickets), Developer (also edit, change status, assign), Admin (also create projects and delete)
- **Ticket lifecycle** with an enforced status workflow: `OPEN → IN_PROGRESS → IN_REVIEW → RESOLVED → CLOSED`
- **Optimistic locking**: concurrent edits are detected and rejected with `409 Conflict` instead of silently overwriting each other
- **Audit log**: status and assignee changes are recorded with who made them and when
- **Redis caching** for tickets, projects and project stats, with eviction on every write
- **JWT authentication**: the caller's identity always comes from the token, never from the request body
- **Pagination and filtering** (`status`, `projectId`) on the ticket list
- **Swagger UI / OpenAPI 3** documentation

**Front end**

- Sign-in with protected routes; the session survives a page refresh and ends automatically on an expired token
- Ticket list with pagination, status filter and a "New ticket" dialog
- Ticket detail with change history, an edit dialog (title, description, status, priority, assignee) and admin-only delete
- **Conflict handling in the UI**: if someone else changed the ticket first, the edit dialog explains the conflict and offers "Reload latest"
- Role-aware UI: actions you're not allowed to take are hidden
- Dashboard with per-project status counts and a bar chart
- A "waking up the server" notice for the free-tier cold start

---

## Tech Stack

| Layer            | Technology                                                                              |
| ---------------- | --------------------------------------------------------------------------------------- |
| Backend          | Java 21, Spring Boot 4.0.10, Spring Security, Spring Data JPA                           |
| Database / cache | PostgreSQL 16, Redis 7                                                                  |
| Auth             | JWT (jjwt 0.12.6)                                                                       |
| API docs         | springdoc-openapi (Swagger UI)                                                          |
| Front end        | React 19, TypeScript, Vite, React Router, MUI (Material UI), MUI X Charts               |
| Backend tests    | JUnit 5, Mockito, Testcontainers                                                        |
| Front-end tests  | Vitest, React Testing Library                                                           |
| CI               | GitHub Actions (backend and front-end jobs in parallel)                                 |
| Hosting          | Railway (API, Docker), Neon (PostgreSQL), Upstash (Redis), Cloudflare Pages (front end) |

---

## Architecture Decisions

### Caching: what gets cached, and how is it invalidated?

- Reads far outnumber writes, so single tickets, projects and project stats are cached in Redis (10-minute TTL).
- Every write evicts the affected key.
- Project stats: any ticket change evicts _all_ stats entries rather than per-project key as that's less logic, and stats aren't critical.

### Concurrent edits: why optimistic locking, not pessimistic?

- Truly simultaneous edits to one ticket are rare, so detecting conflicts beats locking rows.
- Client sends the version it last saw, and a stale version is rejected with `409`. `@Version` catches the race where two requests pass that check at the same moment (Spring's `ObjectOptimisticLockingFailureException`, also mapped to `409`).
- The UI turns a `409` into a "Reload latest" prompt instead of overwriting.

### Where does the caller's identity come from?

- Only from the JWT (`@AuthenticationPrincipal`), never the request body. Reporter, change author and project creator are all taken from the token.
- Stateless JWT (HS256, 24 h): no server-side session store. Trade-off: tokens can't be revoked before expiry.
- Login returns the same `401` for an unknown email and a wrong password, so the API doesn't reveal which emails exist.

### Where are the status transition rules enforced?

- In the `TicketStatus` enum itself (`canTransitionTo()`), so the rules live in one place.
- The service rejects invalid transitions with `400`. The UI doesn't duplicate the rules; it shows the server's message. Trade-off: invalid moves are caught on save, not prevented in the dropdown.

### Project stats: why a list of records instead of a map?

- One `GROUP BY` query (a JPQL constructor expression into a record) instead of one count query per status. Statuses with zero tickets are missing from `GROUP BY`, so the service fills them in, in workflow order.
- The first version returned `Map<TicketStatus, Long>`. After a Redis round trip, the generic JSON serializer handed back `Integer` values, and the second request failed with a `500`. A list of typed `{status, count}` records keeps its declared `Long` type and survives the cache.

### How does a $0 deployment sleep when idle?

- Railway's free plan puts the API to sleep after a few minutes with no _outbound_ traffic. The connection pool's keepalives counted as activity, so Hikari is set to drain when idle (minimum-idle 0, 30 s idle timeout, no keepalive). Neon can then suspend its compute too.
- Trade-off: a cold start of about 30 s, handled by a "waking up" notice on the sign-in page.
- TLS ends at Railway's proxy, so the app trusts `X-Forwarded-*` headers there (`forward-headers-strategy`) to build `https` URLs.

### Front end

- React + TypeScript: the types mirror the API's response shapes, so a mismatch fails the build instead of breaking in the browser.
- MUI: a backend-focused project, so assembling polished, accessible components beat hand-written CSS.
- Auth lives in one React context, the single source of truth for the signed-in user. A `401` from any request logs the user out.
- One layout route wraps every protected page in a single auth check, so a new page can't be added unprotected by accident.

---

## Deployment Architecture

```
Browser
   │  HTTPS
   ├──► Cloudflare Pages ── static React build (global CDN)
   │
   └──► Railway ── Spring Boot API (Docker container, sleeps when idle)
            │
            ├──► Neon ── serverless PostgreSQL 16 (TLS)
            └──► Upstash ── Redis (TLS)
```

- **CORS** allows only the Cloudflare Pages origin.
- **Secrets** (database password, Redis URL, JWT secret) live only in Railway's environment variables. The same jar runs locally and in production; Spring's relaxed binding lets environment variables override `application.yml`.
- **Build-time config:** the front end's `VITE_API_URL` is set in Cloudflare and baked into the build.

Previously deployed on AWS (EC2, RDS and ElastiCache in a single VPC).

---

## API Overview

Interactive documentation: [Swagger UI](https://devdesk-production.up.railway.app/swagger-ui.html), or `/swagger-ui.html` locally.

| Method | Endpoint                             | Description                                         | Access             |
| ------ | ------------------------------------ | --------------------------------------------------- | ------------------ |
| POST   | `/api/auth/login`                    | Log in, returns a JWT                               | Public             |
| POST   | `/api/users`                         | Register (new users are Reporters)                  | Public             |
| GET    | `/api/users`                         | List users                                          | Developer, Admin   |
| GET    | `/api/users/{id}`                    | Get a user                                          | Developer, Admin   |
| PATCH  | `/api/users/me/change-password`      | Change your own password (requires the current one) | Any signed-in user |
| DELETE | `/api/users/{id}`                    | Delete a user                                       | Admin              |
| POST   | `/api/projects`                      | Create a project                                    | Admin              |
| GET    | `/api/projects`                      | List projects (paginated)                           | Any signed-in user |
| GET    | `/api/projects/{id}`                 | Get a project (cached)                              | Any signed-in user |
| GET    | `/api/projects/{id}/stats`           | Ticket counts by status (cached)                    | Any signed-in user |
| DELETE | `/api/projects/{id}`                 | Delete a project                                    | Admin              |
| POST   | `/api/tickets`                       | Create a ticket                                     | Any signed-in user |
| GET    | `/api/tickets`                       | List tickets (paginated, filterable)                | Any signed-in user |
| GET    | `/api/tickets/{id}`                  | Get a ticket (cached)                               | Any signed-in user |
| PATCH  | `/api/tickets/{id}`                  | Update a ticket (requires `version`)                | Developer, Admin   |
| PATCH  | `/api/tickets/{id}/assign`           | Assign a ticket                                     | Developer, Admin   |
| DELETE | `/api/tickets/{id}`                  | Delete a ticket and its history                     | Admin              |
| GET    | `/api/tickets/{ticketId}/audit-logs` | Ticket change history                               | Any signed-in user |

**Filtering:** `GET /api/tickets?status=OPEN&projectId=1&page=0&size=10`

---

## Running Locally

**Prerequisites:** Java 21, Docker Desktop, Node.js 24

```bash
git clone https://github.com/Froderic/devdesk.git
cd devdesk

# PostgreSQL and Redis
docker compose up -d

# API on http://localhost:8080 (Windows: .\mvnw.cmd spring-boot:run)
./mvnw spring-boot:run
```

On first start, a seeder creates two projects, sample tickets and three users: `admin@devdesk.dev`, `dev@devdesk.dev` and `reporter@devdesk.dev`, all with password `password123` (local only).

```bash
# Front end on http://localhost:5173
cd frontend
npm ci
npm run dev
```

### Production configuration

| Variable                                                                            | Purpose                                         |
| ----------------------------------------------------------------------------------- | ----------------------------------------------- |
| `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME`, `SPRING_DATASOURCE_PASSWORD` | PostgreSQL connection                           |
| `SPRING_DATA_REDIS_URL`                                                             | Redis connection (`rediss://` for TLS)          |
| `JWT_SECRET`                                                                        | Base64 signing key                              |
| `CORS_ALLOWED_ORIGINS`                                                              | Comma-separated front-end origins               |
| `SEED_ENABLED`                                                                      | Seed demo data on an empty database             |
| `SERVER_FORWARD_HEADERS_STRATEGY`                                                   | `framework` when behind a TLS-terminating proxy |
| `VITE_API_URL` (front end, build time)                                              | API base URL                                    |

---

## Testing

```bash
# Backend (Docker must be running for Testcontainers)
./mvnw test

# Front end
cd frontend
npx vitest run
```

- **Backend unit tests** (JUnit 5 + Mockito) for every service and the JWT service: happy paths, not-found cases, invalid status transitions, duplicate emails, version conflicts, expired tokens
- **Backend integration tests** (Testcontainers) against real PostgreSQL 16 and Redis 7 containers
- **Service-layer line coverage: 87%**

- **Front-end tests** (Vitest + React Testing Library + user-event): sign-in flow and status helpers

## CI

GitHub Actions runs two jobs in parallel on every push and pull request to `main`:

- **Backend:** JDK 21, cached Maven dependencies, `mvn test`
- **Front end:** Node 24, `npm ci`, lint (Oxlint), Vitest, type-checked production build

---

## Known Issues / Future Improvements

- **JWTs can't be revoked before they expire** (24 h). A token blocklist or short-lived access tokens with refresh tokens would fix this.
- **A Redis outage breaks cached reads** (500 instead of falling back to the database). Planned: a `CacheErrorHandler` that logs and falls through.
- **Deleting a project that still has tickets fails** (foreign key constraint).
- **No ownership rules:** any developer can edit any ticket.
- **Single front-end bundle over 500 kB:** lazy-loading the chart-heavy dashboard would shrink the first load.
- **Free-tier cold start** of about 30 seconds after inactivity.
