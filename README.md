# Subscription Manager (frontend)

A small React app for keeping track of recurring subscriptions: add them, see what you spend in
total and per type, and spot renewals that are coming up (cards with 3 days or less turn red).

## Features

- Add subscriptions with a name, type, price (₹) and optional renewal date, with validation
- Total spend and a pie chart of spend per type
- Filter by type. The options come from your data, and types are matched case-insensitively.
- Renewal countdown ("Renews tomorrow", "Overdue by 2 days", …)
- Delete with an inline confirmation
- Loading, empty and error states (with retry)

## Requirements

- Node.js 24 (see `.nvmrc`)
- The subscription backend API running and reachable. By default the app expects it at
  `http://localhost:8080`.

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
cp .env.example .env.local   # then edit REACT_APP_API_URL if your backend isn't on :8080
npm start                    # http://localhost:3000
```

### Configuration

| Variable            | Default                 | Description                                  |
| ------------------- | ----------------------- | -------------------------------------------- |
| `REACT_APP_API_URL` | `http://localhost:8080` | Base URL of the backend (no trailing slash). |

Create React App reads these values at build time, so you have to restart `npm start` or rebuild
after changing them.

## Scripts

| Command                 | What it does                                     |
| ----------------------- | ------------------------------------------------ |
| `npm start`             | Dev server with hot reload                       |
| `npm test`              | Tests in watch mode                              |
| `npm run test:ci`       | Tests once (what CI runs)                        |
| `npm run test:coverage` | Tests once with a coverage report in `coverage/` |
| `npm run lint`          | ESLint; fails on any warning                     |
| `npm run format`        | Format everything with Prettier                  |
| `npm run format:check`  | Check formatting without changing files          |
| `npm run build`         | Production build in `build/`                     |

## Project structure

```
src/
  index.js               Entry point
  Subscription.js        Main screen: form, filter, chart, subscription cards
  api.js                 Backend calls (axios client configured from REACT_APP_API_URL)
  utils.js               Pure helpers: dates, currency, validation, grouping by type
  *.test.js              Jest + React Testing Library tests (the API is mocked)
```

## Continuous integration

`.github/workflows/ci.yml` runs on every push to `main`/`master` and on every pull request. It
checks formatting, then runs lint, the tests and a production build.
