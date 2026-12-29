# Subscription Manager (frontend)

A small React app for keeping track of recurring subscriptions: add them, see what you spend in
total and per type, and spot renewals that are coming up (cards with 3 days or less turn red).

## Features

- Accounts: register or sign in with an email and password. Each user sees only their own
  subscriptions. A login lasts a day; after that you're asked to sign in again.
- Add subscriptions with a name, type, price (₹), billing cycle (monthly or yearly) and an
  optional renewal date, with validation. Errors the server returns show next to the field.
- Edit a subscription in place: its card turns into a pre-filled form. Escape cancels.
- Pause, resume, cancel or reactivate a subscription from its card, or change its status when
  editing. Paused and cancelled ones aren't counted in spend, the chart, upcoming renewals or
  reminders. The header shows how much they save per month.
- Total spend per month and per year, and a pie chart of monthly spend per type. Yearly plans
  count as a twelfth of their price per month, so plans with different cycles add up correctly.
- An optional monthly budget with a progress bar. It warns from 90% used and when you go over.
  It's saved per user in this browser only (local storage), not on the server.
- CSV export and import. Export downloads every subscription. Import shows a preview first,
  with valid rows, rows with errors and their line numbers, and duplicates of existing
  subscriptions, which are skipped. It saves all or nothing. Columns are matched by header name;
  only `name` and `price` are required. Values a spreadsheet would treat as formulas are
  neutralised on export.
- An "Upcoming renewals" panel listing everything due in the next 7 days, with the total amount
  due
- Renewal dates move forward automatically. Once a stored date has passed, the app shows the next
  one, a whole number of billing periods later. Month ends are handled: a plan billed on the
  31st renews on Feb 28, then Mar 31. The stored date itself is left unchanged.
- Optional browser reminders, 3 days before each renewal, once per billing period. They only
  fire while the page is open, because there's no push backend.
- Search by name or type, filter by type or status, and sort by next renewal, price or name. Filter options
  come from your data, and types are matched case-insensitively.
- Renewal countdown on each card ("Renews today", "Renews tomorrow", "Renews in 12 days")
- Delete with an inline confirmation
- Loading, empty and error states (with retry)

## Requirements

- Node.js 24 (see `.nvmrc`)
- The subscription backend running and reachable. It lives in the sibling repo
  [`subscription-backend`](../subscription-backend) (Spring Boot, PostgreSQL; its README
  explains how to start it). By default the app expects it at `http://localhost:8081`.
  8080 is avoided because XAMPP's Apache often uses it.

### Backend API contract

| Method   | Path                  | Body / response                                                                    |
| -------- | --------------------- | ---------------------------------------------------------------------------------- |
| `POST`   | `/auth/register`      | Body: `{ email, password }`. Responds with `{ token, user: { id, email } }`        |
| `POST`   | `/auth/login`         | Same as `/auth/register`                                                           |
| `GET`    | `/subscriptions`      | Responds with `[{ id, name, type, price, renewalDate }]`                           |
| `POST`   | `/subscriptions`      | Body: `{ name, type, price, renewalDate }` (`renewalDate`: `YYYY-MM-DD` or `null`) |
| `DELETE` | `/subscriptions/{id}` | —                                                                                  |

The `/subscriptions` endpoints need the token in an `Authorization: Bearer` header. It's kept in local
storage, so a script injected into the page could read it.

The backend must allow CORS from the frontend origin (`http://localhost:3000` in development).

## Getting started

To just run the whole app, use Docker from the backend repo: `docker compose up -d --build`. To work on
the frontend:

```bash
npm install
cp .env.example .env.local   # then edit VITE_API_URL if your backend isn't on :8081
npm run dev                  # http://localhost:3000
```

### Configuration

| Variable       | Default                 | Description                                  |
| -------------- | ----------------------- | -------------------------------------------- |
| `VITE_API_URL` | `http://localhost:8081` | Base URL of the backend (no trailing slash). |

Vite reads these values when the dev server starts and when you build, so restart `npm run dev`
or rebuild after changing them. The dev server uses port 3000 so that backend CORS settings for
`http://localhost:3000` keep working.

## Scripts

| Command                 | What it does                                      |
| ----------------------- | ------------------------------------------------- |
| `npm run dev`           | Vite dev server with hot reload (`npm start` too) |
| `npm test`              | Vitest in watch mode                              |
| `npm run test:ci`       | Tests once (what CI runs)                         |
| `npm run test:coverage` | Tests once with a coverage report in `coverage/`  |
| `npm run lint`          | ESLint; fails on any warning                      |
| `npm run format`        | Format everything with Prettier                   |
| `npm run format:check`  | Check formatting without changing files           |
| `npm run build`         | Production build in `dist/`                       |
| `npm run preview`       | Serve the production build locally                |

## Docker

The `Dockerfile` builds the app and serves it with nginx, which also passes `/api` on to the backend, so
the browser only talks to one address. The backend repo's `compose.yaml` starts it.

## Tech stack

React 19, Vite, Tailwind CSS v4 (through `@tailwindcss/vite`, with no config file), recharts,
axios, Vitest with React Testing Library, ESLint and Prettier.

## Project structure

```
index.html                 HTML entry (Vite)
src/
  main.jsx                 Mounts <App /> and imports Tailwind (index.css)
  App.jsx                  Page layout: totals, budget, form, chart, controls, cards
  api.js                   Backend calls (axios client configured from VITE_API_URL)
  session.js               Who is signed in: the token and user, kept in local storage
  utils.js                 Pure helpers: dates, currency, validation, grouping by type
  csv.js                   CSV writing, parsing and import checks
  hooks/
    useSubscriptions.js    Loads the list; add/update/remove/import; loading and errors
    useRenewalReminders.js Opt-in browser notifications for upcoming renewals
    useBudget.js           Monthly budget, kept in local storage
  components/
    auth/AuthPage.jsx      Sign in and create account
    SubscriptionForm.jsx   Add and edit form with validation and server field errors
    SubscriptionCard.jsx   One subscription: renewal status, edit, pause/cancel, delete
    UpcomingRenewals.jsx   Next-7-days panel with the reminder control
    ListControls.jsx       Search, type and status filters, and sort above the cards
    TypeFilter.jsx         Filter select built from the data
    BudgetMeter.jsx        Monthly budget bar, warnings and the budget editor
    DataTools.jsx          CSV export, and import with a preview
    SpendChart.jsx         Pie chart of spend per type (lazy-loaded)
    ErrorBanner.jsx        Error message with a Retry button
  *.test.js(x)             Vitest + React Testing Library tests (the API is mocked)
```

## Continuous integration

`.github/workflows/ci.yml` runs on every push to `main`/`master` and on every pull request. It
checks formatting, then runs lint, the tests and a production build.
