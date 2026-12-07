# Store Management - Frontend

React 18 + Vite SPA (JavaScript) for the single-store Store Management System. Talks to the REST API described in `../docs/API.md`.

Stack: React Router v6, Axios, TanStack Query, Tailwind CSS v4, recharts, react-hot-toast.

## Install and run

```bash
npm install
npm run dev      # http://localhost:5173, proxies /api and /uploads to http://localhost:5000
npm run build    # production build in dist/
npm run preview  # serve the production build
npm run check:api  # dev-only: verifies every API path used in src/ is documented in ../docs/API.md
```

## Environment

| Variable | Default | Purpose |
|---|---|---|
| `VITE_API_URL` | `/api/v1` | API base URL (set it when the API is not served through the dev proxy) |

## Structure

```
src/api         axios client, envelope helpers, upload/download helpers
src/components  ui (Modal, Button, ...), forms (config-driven fields), table (DataTable), crud (CrudPage), layout, print
src/config      CRUD resource configs, navigation (also drives route guards), option lists
src/context     AuthContext (JWT in localStorage), SettingsContext (/settings, currency)
src/hooks       data hooks (useList, useOne, useAction), debounce, options
src/pages       one folder per feature (pos, products, stock, purchase-orders, sales, ...)
src/utils       formatting, validation, tax estimate, Code 128 encoder, roles
```

Roles are Admin, Manager and Cashier. Sidebar items, routes (`RoleRoute`) and action buttons all derive from the role lists in `src/config`.
