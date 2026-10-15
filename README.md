# Subscription Manager (frontend)

A small React app for keeping track of recurring subscriptions: add them, see what you spend in
total and per type, and spot renewals that are coming up (cards with 3 days or less turn red).

## Features

- Add subscriptions with a name, type, price (₹), billing cycle (monthly or yearly) and an
  optional renewal date, with validation. Errors the server returns show next to the field.
- Edit a subscription in place: its card turns into a pre-filled form. Escape cancels.
- Pause, resume, cancel or reactivate a subscription from its card, or change its status when
  editing. Paused and cancelled ones aren't counted in spend, the chart, upcoming renewals or
  reminders. The header shows how much they save per month.
- Total spend per month and per year, and a pie chart of monthly spend per type. Yearly plans
  count as a twelfth of their price per month, so plans with different cycles add up correctly.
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
  [`subscription-backend`](../subscription-backend) (Spring Boot, Java 21; start it with
  `./mvnw spring-boot:run`). By default the app expects it at `http://localhost:8081`.
  8080 is avoided because XAMPP's Apache often uses it.

### Backend API contract

| Method   | Path                  | Body / response                                                                    |
| -------- | --------------------- | ---------------------------------------------------------------------------------- |
| `GET`    | `/subscriptions`      | Responds with `[{ id, name, type, price, renewalDate }]`                           |
| `POST`   | `/subscriptions`      | Body: `{ name, type, price, renewalDate }` (`renewalDate`: `YYYY-MM-DD` or `null`) |
| `DELETE` | `/subscriptions/{id}` | —                                                                                  |

The backend must allow CORS from the frontend origin (`http://localhost:3000` in development).

## Getting started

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

## Tech stack

React 19, Vite, Tailwind CSS v4 (through `@tailwindcss/vite`, with no config file), recharts,
axios, Vitest with React Testing Library, ESLint and Prettier.

## Project structure

```
index.html                 HTML entry (Vite)
src/
  main.jsx                 Mounts <App /> and imports Tailwind (index.css)
  App.jsx                  Page layout: total, filter, form, chart, cards
  api.js                   Backend calls (axios client configured from VITE_API_URL)
  utils.js                 Pure helpers: dates, currency, validation, grouping by type
  hooks/
    useSubscriptions.js    Loads the list; add/remove actions; loading and error state
    useRenewalReminders.js Opt-in browser notifications for upcoming renewals
  components/
    SubscriptionForm.jsx   Add form with validation
    SubscriptionCard.jsx   One subscription, with the renewal status and delete confirmation
    UpcomingRenewals.jsx   Next-7-days panel with the reminder control
    ListControls.jsx       Search, type filter and sort above the cards
    TypeFilter.jsx         Filter select built from the data
    SpendChart.jsx         Pie chart of spend per type (lazy-loaded)
    ErrorBanner.jsx        Error message with a Retry button
  *.test.js(x)             Vitest + React Testing Library tests (the API is mocked)
```

## Continuous integration

`.github/workflows/ci.yml` runs on every push to `main`/`master` and on every pull request. It
checks formatting, then runs lint, the tests and a production build.
