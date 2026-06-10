# HelpDesk Lite

HelpDesk Lite is an internal support ticketing platform that helps employees report issues and gives support teams the tools to track, prioritize, and resolve them. The application covers the full ticket journey — from submission and categorization through assignment, status workflow, comments, dashboards, and notifications — with role-based access for employees, support agents, and managers.

![Main employee view Screenshot](images/Screenshot_٢٠٢٦٠٦١٠_٠٧١١١٧.png)

**What it does today**

- **Employees** submit tickets with attachments, track progress on a personal dashboard, and receive updates when agents act on their requests.
- **Support agents** work a searchable ticket queue with filters, bulk assignment, lifecycle controls, and internal notes hidden from requesters.
- **Managers** monitor workload, ticket aging, resolution trends, and critical escalations across the team.

The solution is a .NET 10 Web API with a React frontend, PostgreSQL persistence, and JWT-based authentication. Configuration is driven by `appsettings.Development.json` for local development.

## Suggested future enhancements

| Area             | Ideas                                                                      |
| ---------------- | -------------------------------------------------------------------------- |
| Authentication   | Refresh token rotation, SSO/OIDC integration, password reset, MFA          |
| SLA & escalation | Response/resolution timers, auto-escalation rules, breach alerts           |
| Notifications    | Real SMTP/email provider, WebSocket or SignalR live updates, digest emails |
| Analytics        | Advanced reporting, export to CSV/PDF, BI integration                      |
| Knowledge base   | Full KB article management, search, and deflection metrics                 |
| Operations       | Audit log UI, ticket merge/split, canned responses, custom fields          |
| Platform         | Multi-tenant support, API rate limiting, horizontal scaling                |

---

## Stack

| Layer      | Technology                                        |
| ---------- | ------------------------------------------------- |
| Backend    | ASP.NET Core Web API (.NET 10)                    |
| ORM        | Entity Framework Core + PostgreSQL                |
| Auth       | JWT + RBAC (Employee, SupportAgent, ManagerAdmin) |
| Frontend   | React + TypeScript + Vite + TailwindCSS           |
| State      | React Query + Context API                         |
| Validation | FluentValidation                                  |
| Passwords  | ASP.NET Identity `PasswordHasher`                 |

## Quick start

### 1. PostgreSQL

Ensure PostgreSQL is running, then create the database (default dev credentials are in `appsettings.Development.json`):

```bash
sudo systemctl start postgresql   # Linux, if needed
createdb -U postgres helpdesk_lite
```

Or in `psql`:

```sql
CREATE DATABASE helpdesk_lite;
```

**Configuration** — edit `backend/src/HelpDeskLite.Api/appsettings.Development.json`:

| Setting                               | Default (development)                                                               |
| ------------------------------------- | ----------------------------------------------------------------------------------- |
| `ConnectionStrings:DefaultConnection` | `Host=localhost;Port=5432;Database=helpdesk_lite;Username=postgres;Password=123456` |
| `Jwt:SigningKey`                      | Dev-only signing key (min 32 characters)                                            |

Production secrets should use environment variables or user secrets, not committed JSON.

### 2. Database migration

```bash
cd backend
dotnet ef database update -p src/HelpDeskLite.Infrastructure -s src/HelpDeskLite.Api
```

**Create new migrations:**

```bash
dotnet ef migrations add <Name> -p src/HelpDeskLite.Infrastructure -s src/HelpDeskLite.Api
```

EF Core reads the connection string from the API startup project (`appsettings.Development.json` when `ASPNETCORE_ENVIRONMENT=Development`).

### 3. Run API

```bash
cd backend/src/HelpDeskLite.Api
dotnet run
```

- Swagger: https://localhost:5001/swagger
- Health: https://localhost:5001/api/health

### 4. Run frontend

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173 (API URL defaults to `https://localhost:5001` in `frontend/src/api/client.ts`).

### HTTPS dev certificate

```bash
dotnet dev-certs https --trust
```

---

## Epic 1: Authentication & User Access

JWT authentication with role-based authorization. All protected API routes require a valid Bearer token unless marked public.

![Login Page Screenshot](images/Screenshot_٢٠٢٦٠٦١٠_٠٧٢١٣٠.png)

### Roles

| Role           | Description                                                         |
| -------------- | ------------------------------------------------------------------- |
| `Employee`     | Submit and view own tickets; public comments only                   |
| `SupportAgent` | Full queue access, assignment, status updates, internal notes       |
| `ManagerAdmin` | All agent capabilities plus manager dashboards and status overrides |

### Authorization policies

Policies are applied at the controller/action level. Higher roles inherit lower-tier access.

| Policy               | Roles allowed                        | Typical use                           |
| -------------------- | ------------------------------------ | ------------------------------------- |
| `EmployeePolicy`     | Employee, SupportAgent, ManagerAdmin | Ticket list, create, view own tickets |
| `SupportAgentPolicy` | SupportAgent, ManagerAdmin           | Queue, assign, status change, reports |
| `ManagerPolicy`      | ManagerAdmin only                    | Manager dashboard metrics             |

Resource-level checks (e.g. employees cannot view another user's ticket) are enforced in application services.

### Authentication endpoints

| Method | Path                | Auth   | Description                                                                     |
| ------ | ------------------- | ------ | ------------------------------------------------------------------------------- |
| `POST` | `/api/auth/login`   | Public | Authenticate with email and password; returns JWT access token and user profile |
| `POST` | `/api/auth/logout`  | Bearer | Invalidate session server-side (audit log)                                      |
| `GET`  | `/api/auth/me`      | Bearer | Return the current authenticated user's profile                                 |
| `POST` | `/api/auth/refresh` | Public | Reserved — returns `501 Not Implemented` (refresh token rotation planned)       |

### Seed users (Development)

| Email                   | Password     | Role         |
| ----------------------- | ------------ | ------------ |
| employee@helpdesk.local | Employee123! | Employee     |
| agent@helpdesk.local    | Agent123!    | SupportAgent |
| admin@helpdesk.local    | Admin123!    | ManagerAdmin |

### API examples

**Login**

```bash
curl -k -X POST https://localhost:5001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"employee@helpdesk.local","password":"Employee123!"}'
```

**Response:**

```json
{
  "success": true,
  "data": {
    "accessToken": "eyJ...",
    "expiresAt": "2026-05-21T21:00:00Z",
    "user": {
      "id": "...",
      "email": "employee@helpdesk.local",
      "fullName": "Demo Employee",
      "role": "Employee"
    }
  }
}
```

**Current user**

```bash
TOKEN="<accessToken>"
curl -k https://localhost:5001/api/auth/me \
  -H "Authorization: Bearer $TOKEN"
```

**Logout**

```bash
curl -k -X POST https://localhost:5001/api/auth/logout \
  -H "Authorization: Bearer $TOKEN"
```

### Authorization test matrix

| User         | Login | GET /api/tickets | GET /api/tickets/{otherUserTicket} |
| ------------ | ----- | ---------------- | ---------------------------------- |
| Employee     | OK    | Own only         | 403                                |
| SupportAgent | OK    | All              | OK                                 |
| ManagerAdmin | OK    | All              | OK                                 |

### Security notes

- Passwords are hashed with `PasswordHasher<User>` — never stored in plaintext
- JWT access tokens (default 15 minutes); role claim `role` is preserved (`MapInboundClaims = false`)
- Refresh token entity and storage are prepared; `/api/auth/refresh` returns 501 until implemented
- SSO: `IExternalAuthProvider` stub + `ExternalSubjectId` on `User`
- Use HTTPS in production

### Solution structure

```
backend/
  src/
    HelpDeskLite.Api/           Controllers, Middleware, Authorization
    HelpDeskLite.Application/   DTOs, Interfaces, Validators
    HelpDeskLite.Domain/        Entities, Enums, Exceptions
    HelpDeskLite.Infrastructure/ EF Core, JWT, Services, Seed
frontend/
  src/
    api/        Axios client + React Query hooks
    auth/       AuthContext
    pages/      Login, Dashboard, Tickets, Notifications
    components/ ProtectedRoute, Layout, NotificationBell
```

---

## Epic 2: Ticket Submission

Employees can submit tickets at **http://localhost:5173/tickets/new** with:

- Subject, category, description, priority
- Optional file attachments (configurable size/type limits in `FileStorage` settings)
- Live knowledge base suggestions while typing the description

![Add Ticket Page Screenshot](images/Screenshot_٢٠٢٦٠٦١٠_٠٧٢٧٠١.png)

**API endpoints:**

| Method | Path                                          | Description                           |
| ------ | --------------------------------------------- | ------------------------------------- |
| `POST` | `/api/tickets`                                | Create ticket (`multipart/form-data`) |
| `GET`  | `/api/categories`                             | List active categories                |
| `GET`  | `/api/knowledgebase/suggestions?description=` | KB article suggestions                |

---

## Epic 3: Ticket Lifecycle Management

Support agents and managers manage tickets through a full lifecycle on the ticket detail page (`/tickets/{id}`).

**Statuses:** New → Assigned → In Progress → Waiting for User → Resolved → Closed (invalid transitions blocked; managers can override).

![Ticket Management View Screenshot](images/Screenshot_٢٠٢٦٠٦١٠_٠٧٢٩٤٩.png)

**API endpoints:**

| Method  | Path                         | Who                                             |
| ------- | ---------------------------- | ----------------------------------------------- |
| `GET`   | `/api/tickets`               | Employee (own) / staff (all)                    |
| `GET`   | `/api/tickets/{id}`          | Owner (employee) or staff                       |
| `GET`   | `/api/tickets/{id}/history`  | Timeline (internal notes hidden from employees) |
| `PATCH` | `/api/tickets/{id}/status`   | Support agent / manager                         |
| `PATCH` | `/api/tickets/{id}/assign`   | Support agent / manager                         |
| `POST`  | `/api/tickets/{id}/comments` | All (employees: public only)                    |
| `GET`   | `/api/users/agents`          | Staff (assignee dropdown)                       |

**Test as agent:** `agent@helpdesk.local` / `Agent123!` — open a ticket, change status, assign, add internal/public comments.

---

## Epic 4: Dashboard & Visibility

Role-based dashboards with KPIs, searchable ticket queues, and manager reporting.

<<<<<<< HEAD
![Admin Dashboard View Screenshot](images/Screenshot_٢٠٢٦٠٦١٠_٠٧٣٢٤٣.png)

| Role          | Route                  | Features                                                     |
| ------------- | ---------------------- | ------------------------------------------------------------ |
| Employee      | `/dashboard`           | Open tickets, status overview, recent activity, quick create |
| Support agent | `/dashboard`, `/queue` | Queue KPIs, filters, search, sort, pagination, bulk assign   |
| Manager       | `/dashboard`, `/queue` | Workload, aging, resolution trends, delayed tickets          |
=======
Admin Dashboard:
![Admin Dashboard View Screenshot](images/Screenshot_٢٠٢٦٠٦١٠_٠٧٣٢٤٣.png)

Agent queue with ticket search functionality:
![Queue View Screenshot](images/Screenshot_٢٠٢٦٠٦١٠_٠٧٤٥٣١.png)
| Role | Route | Features |
| ------------- | ---------------------- | ------------------------------------------------------------ |
| Employee | `/dashboard` | Open tickets, status overview, recent activity, quick create |
| Support agent | `/dashboard`, `/queue` | Queue KPIs, filters, search, sort, pagination, bulk assign |
| Manager | `/dashboard`, `/queue` | Workload, aging, resolution trends, delayed tickets |
>>>>>>> 71b410e (Update Readme file with screenshots from the website)

**API endpoints:**

| Method | Path                           | Who                     |
| ------ | ------------------------------ | ----------------------- |
| `GET`  | `/api/dashboard/employee`      | All authenticated users |
| `GET`  | `/api/dashboard/support-queue` | Support agent / manager |
| `GET`  | `/api/dashboard/manager`       | Manager only            |
| `GET`  | `/api/tickets/search`          | All (scoped by role)    |
| `GET`  | `/api/tickets/filter`          | Alias of search         |
| `POST` | `/api/tickets/bulk-assign`     | Support agent / manager |
| `GET`  | `/api/reports/workload`        | Support agent / manager |
| `GET`  | `/api/reports/ticket-aging`    | Support agent / manager |

Dashboards refresh every 30 seconds via React Query polling.

---

## Epic 5: Notifications

In-app and email notification infrastructure for ticket lifecycle events.

**Triggers:** ticket created (confirmation + critical → managers), status changed/resolved/closed, assigned, comment added (internal → staff only).

![alt text](images/Screenshot_٢٠٢٦٠٦١٠_٠٧٣٥٤٦.png)

**API endpoints:**

| Method   | Path                              | Description        |
| -------- | --------------------------------- | ------------------ |
| `GET`    | `/api/notifications`              | Paginated history  |
| `GET`    | `/api/notifications/unread-count` | Badge count        |
| `PATCH`  | `/api/notifications/{id}/read`    | Mark one read      |
| `PATCH`  | `/api/notifications/read-all`     | Mark all read      |
| `DELETE` | `/api/notifications/{id}`         | Delete one         |
| `DELETE` | `/api/notifications`              | Delete all         |
| `GET`    | `/api/notifications/preferences`  | User preferences   |
| `PUT`    | `/api/notifications/preferences`  | Update preferences |

Email is stubbed via `ConsoleEmailService` (logs + audit). Unread badge polls every 30 seconds.
