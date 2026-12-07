# Inventory-POS

> A point of sale and stock room for small shops: a fast till for cashiers, stock that never oversells, profit worked out from what the goods cost, reports by day, cashier, category and hour, 80 mm receipts, staff and an audit log. Built with React 19, TypeScript, Express 5, PostgreSQL and Prisma 7.

[![Tests](https://img.shields.io/badge/Tests-56_passing-brightgreen?style=flat-square)]()
[![Node.js](https://img.shields.io/badge/Node.js-22.12+-339933?logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Express](https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white)](https://expressjs.com/)
[![Prisma](https://img.shields.io/badge/Prisma-7-2D3748?logo=prisma&logoColor=white)](https://www.prisma.io/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

---

## 🔗 Live demo

**https://inventory-pos-web.vercel.app**

The sign-in page has one-click demo buttons: **Owner** fills in the owner account, and **Cashier** moves to the next of three cashiers on every click.

| Role | Email | Password |
|---|---|---|
| Owner | `owner@demo.local` | `Owner12345!` |
| Cashier | `cashier@demo.local`, `cashier2@demo.local`, `cashier3@demo.local` | `Cashier12345!` |

The demo shop has 37 products and 45 days of sales. It resets every night at 00:15 UTC, so go ahead: sell, refund, change prices, add a cashier. Every page opens with a short guided tour; the **?** button in the top bar replays it.

---

## ✨ Features

### Till (owner and cashiers)
- Product tiles with photos, category chips and search by name, SKU or barcode
- A scanned barcode (exact SKU or barcode + Enter) goes straight into the basket
- Keyboard: `/` search, `Enter` add, `Esc` clear, `F9` charge
- Discount as a percentage or an amount; tax from the shop settings
- Cash payments work out the change and offer quick-cash buttons; card payments too
- After every sale, a receipt dialog: print it (80 mm thermal layout), open the sale or start the next one
- "My day" chip: the cashier's own sales and takings today
- On a phone: a basket bar at the bottom that opens the full basket

### Owner
- **Dashboard**:
  - Revenue, profit, sales and average basket today, compared with yesterday *up to the same time*
  - A 14-day revenue and profit chart
  - Products running low, best sellers, latest sales and stock value
- **Reports**:
  - Today, 7, 30 or 90 days, this month, or any dates, compared with the period before
  - By payment method, cashier, category and hour of the day
  - Best sellers with profit
- **Sales**:
  - Filters (dates, cashier, payment, status, search) saved in the URL, and CSV export
  - A sale page with profit per line, and refunds with a reason
- **Products**:
  - Add and edit with photo upload, live margin, low-stock threshold and an active switch
  - Stock adjustments: delivery, return, damage, count
  - Stock history per product and for the whole shop; categories
- **Staff**: add cashiers, reset passwords, suspend and restore, remove
- **Inbox**: messages from the public contact form
- **Audit log**: who did what, when, from which IP
- **Settings**: shop name, address, phone, currency, tax rate, receipt footer and logo, with a live receipt preview

### Public site
Home, About, Contact (with a spam trap), Privacy, Terms and a 404 page.

### Rules the server enforces
- A sale locks each product row (`SELECT … FOR UPDATE`): if two tills sell the last unit at the same moment, only one sale goes through
- Daily sale numbers `S-YYYYMMDD-NNNNN` come from a transaction-scoped advisory lock
- Every sale item keeps the cost at the time of sale, so profit stays right after a price change
- Refunds put the stock back and record a stock movement; cashiers can refund only their own sales from today
- A discount can never be larger than the basket
- Suspended accounts are refused on every request; demo accounts cannot be suspended, removed or have their password changed

---

## 🎨 Design

- **Palette**: "Till", defined in OKLCH: an emerald (hue 162) to lime brand gradient, its own chart colours and status tones.
- **Themes**: light and dark mode.
- **Type**: Geist Sans with tabular numbers for money; Geist Mono for codes.
- **Mobile**: every page is checked at phone width, with no horizontal scroll.

---

## 🧱 Stack

| Layer | Tech |
|---|---|
| Frontend | React 19, Vite 7, TypeScript 5.9, Tailwind CSS 4, Base UI, React Router 7, TanStack Query 5, Zustand, React Hook Form + Zod 4, Recharts 3, Sonner, Lucide |
| Backend | Node 22, Express 5 (ESM), Prisma 7 with `@prisma/adapter-pg`, Zod 4, JWT, bcrypt, Helmet, rate limits, Winston logs, Sharp for images |
| Data | PostgreSQL (Neon in production), Redis cache with an in-process fallback, Vercel Blob for images |
| Tests | Vitest + Supertest against a real Postgres database (backend, 42 tests), Vitest + jsdom (frontend, 14 tests) |
| Hosting | Vercel: the API as a serverless function with a nightly cron, the web app as a static site |

### Folder structure

```
backend/
  api/index.js            Vercel function entry (the same Express app)
  prisma/                 schema, migrations, seed (demo shop)
  src/
    config/               env (validated), prisma, redis, logger
    routes/ controllers/  HTTP layer
    services/             business rules (sales, stock, reports, demo …)
    middleware/           auth, roles, validation, rate limits, errors
    validators/ utils/    Zod schemas, dates, cache, CSV, images
  tests/                  API tests (Vitest + Supertest)
frontend/
  src/
    app/                  router, providers
    features/<area>/      pages, components and hooks per area
                          (pos, dashboard, reports, sales, products, staff,
                           inbox, audit, settings, site, auth, tour)
    components/           ui/ (design system), common/, charts/, forms/
    layouts/ services/ store/ hooks/ utils/ styles/
  tests/unit/
```

---

## 🚀 Run it locally

Needs Node 22.12+ and PostgreSQL.

```bash
# API
cd backend
cp .env.example .env          # fill DATABASE_URL, JWT_SECRET (32+ chars)
npm install
npx prisma migrate deploy
npm run seed                  # demo shop + demo accounts
npm run dev                   # http://localhost:5000

# Web app (second terminal)
cd frontend
cp .env.example .env          # VITE_API_URL=http://localhost:5000
npm install
npm run dev                   # http://localhost:3000
```

### Checks

```bash
cd backend  && npm run typecheck && npm test        # needs DATABASE_URL_TEST (a throw-away DB)
cd frontend && npm run typecheck && npm run lint && npm test && npm run build
```

---

## ☁️ Deploy (Vercel)

**API** (`backend/`, project root `backend`):
- `vercel-build` runs `prisma migrate deploy`, builds the app and seeds the demo shop.
- Env vars:
  - Required: `DATABASE_URL` (plus `DATABASE_URL_UNPOOLED`), `JWT_SECRET`, `CLIENT_URL`, `DEMO_MODE=true`, `CRON_SECRET`, `BLOB_READ_WRITE_TOKEN`.
  - Optional: `REDIS_URL` or `KV_URL`.
- The cron in `vercel.json` calls `/api/v1/internal/demo-refresh` every night.

**Web** (`frontend/`):
- A Vite static build with an SPA rewrite and security headers.
- Env vars: `VITE_API_URL`, plus optional `VITE_CONTACT_EMAIL`.

---

## 📄 License

MIT
