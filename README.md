# Store Management System

Single-store management system: products & stock, suppliers & purchase orders, a POS screen, returns, expenses, reports and an audit log.

| Part | Stack | Folder |
|---|---|---|
| Backend | **NestJS (TypeScript)**, **PostgreSQL** with plain SQL (`pg`), JWT, zod, Swagger | [`backend/`](backend) |
| Frontend | React (Vite), React Router, TanStack Query, Tailwind CSS | [`frontend/`](frontend) |
| Docs | Requirements (`Store-Management-Requirements.docx`), API contract ([`docs/API.md`](docs/API.md)) | |

## Quick start

You need Node.js 20+ and a running PostgreSQL.

```powershell
# 1. Backend
cd backend
npm install
copy .env.example .env          # then edit DATABASE_URL and JWT_SECRET
npm run db:migrate              # creates / updates the tables from database/migrations/*.sql
npm run db:seed                 # first users + demo data
npm run dev                     # NestJS in watch mode: http://localhost:5000/api/v1

# 2. Frontend (second terminal)
cd frontend
npm install
npm run dev                     # http://localhost:5173
```

Create the empty database first, e.g. `CREATE DATABASE store_management;`.

Interactive API documentation (Swagger) is at http://localhost:5000/api/docs while the backend runs outside production. For production run `npm run build` and then `npm run start:prod` in `backend`.

### Seeded logins (change them after the first login)

| Role | Email | Password |
|---|---|---|
| Admin | admin@store.com | Admin@123 |
| Manager | manager@store.com | Manager@123 |
| Cashier | cashier@store.com | Cashier@123 |

Set `SEED_DEMO=false` before seeding to get only the Admin user and default settings (no demo products or users).

## Backend structure (NestJS)

```
backend/src/
  main.ts, app.module.ts, app.factory.ts   start-up, module wiring, HTTP setup (prefix /api/v1, helmet, CORS, Swagger)
  common/        guards (JWT login, roles), exception filter, response + audit interceptors,
                 zod validation pipe, BaseCrudService, query helpers
  shared/        services used by many modules: stock movements (row locking), numbering (sequences),
                 notifications, mail, settings, uploads
  database/      connection pool, transactions and small query helpers (no ORM)
  auth/ users/ settings/ catalog/ suppliers/ products/ stock-movements/ purchase-orders/ customers/
  sales/ sales-returns/ expenses/ notifications/ audit-logs/ dashboard/ reports/ uploads/
                 one module each: controller (routes + roles) -> service (business rules and SQL)
backend/database/  migrations (*.sql), migrate.ts, seed.ts
backend/test/    end-to-end tests (Jest)
```

- Every route needs a login unless it is marked `@Public()`; `@Roles('Admin', 'Manager')` limits a route to those roles.
- Request bodies are validated with zod schemas (`@Body(zod(schema))`); every response is `{ status, data, meta? }` or `{ status: 'error', message, errors? }`.
- A new feature = a new folder with `<name>.module.ts`, `.controller.ts`, `.service.ts`, `.schemas.ts`, added to `AppModule`.

## Database and SQL

- Queries are written in SQL inside each module. Values are always passed as parameters (`$1`, `$2` ...), never joined into the SQL text.
- Use `db.transaction(async (tx) => ...)` when several writes must succeed together, and only `tx` inside it.
- To change the schema, add a new numbered file in `backend/database/migrations/` and run `npm run db:migrate`. Do not edit a file that was already applied.

## Languages and currency

- The app is in **English and Arabic** (full right-to-left layout). Use the language button at the top of every page; the choice is remembered in the browser. New screens: wrap texts in `t("English text")` and add the Arabic to a file in `frontend/src/i18n/ar/`; `npm run check:i18n` (in `frontend`) lists texts that have no Arabic yet.
- Prices use the Saudi riyal (**SR**, shown as **ر.س** in Arabic). Change the currency, tax rate and receipt footer in **Settings** (the receipt footer is stored text, so write it in the language you want printed).

## How it works

- **Roles**: Admin (everything), Manager (daily operations and reports), Cashier (POS, adding products and stock, customers, return requests).
- **Stock** changes only through stock movements (sale, purchase, return, adjustment, count) and can never go below zero. Product rows are locked in a fixed order inside each transaction, so simultaneous sales of the last item cannot oversell or deadlock.
- **Prices and tax** are always calculated on the server from the product records.
- **Money** is stored as `numeric` (never floating point); invoice / return / PO numbers come from PostgreSQL sequences.
- **Images** go to `backend/uploads` by default, or to Cloudinary when the `CLOUDINARY_*` variables are set.
- **Password reset** emails a 6-digit code (SMTP settings in `.env`); without SMTP the code is printed in the server console.

## Tests

The backend has end-to-end tests (Jest) for login, roles, POS, returns, voids, purchase orders, stock, reports, Excel import and concurrency. They run against a real PostgreSQL:

```powershell
cd backend
$env:TEST_DATABASE_URL = "postgresql://postgres:postgres@localhost:5432/store_test?schema=public"
npm run db:migrate          # with DATABASE_URL pointing at the same test database
npm run db:seed
npm test
```

Use a throwaway database: the tests create real sales, products and users.
