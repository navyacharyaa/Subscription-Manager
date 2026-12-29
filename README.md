# Subscription Manager

Keep track of recurring subscriptions: what you pay for, what it costs per month and per year, and
what renews next. Each user has their own account and sees only their own data.

## Features

- Accounts with email and password
- Monthly and yearly spend, a budget, spending by category and projected charges
- Upcoming renewals, with reminders 3 days ahead
- Pause, resume or cancel a subscription and see what that saves
- Search, filters, sorting, and CSV import and export
- Light and dark themes, and a layout that works on phones

## Run it

You need [Docker](https://www.docker.com/products/docker-desktop/).

```bash
docker compose up -d --build
```

Open **http://localhost:3080** and create an account. `docker compose down` stops the app and keeps
your data.

## How it works

```mermaid
flowchart LR
    Browser --> nginx
    subgraph Docker Compose
        nginx["nginx: React app"] -- /api --> API["Spring Boot API"]
        API --> DB[("PostgreSQL")]
    end
```

| Folder                 | What it is     | Built with                                                       |
| ---------------------- | -------------- | ---------------------------------------------------------------- |
| [`frontend`](frontend) | The web app    | React 19, Vite, Tailwind CSS, Recharts, Vitest                    |
| [`backend`](backend)   | The REST API   | Java 21, Spring Boot 4, Spring Security (JWT), Flyway, PostgreSQL |

- Passwords are stored as BCrypt hashes. Signing in returns a signed token that lasts 24 hours.
- Someone else's subscription answers `404`, the same as one that doesn't exist.
- Backend tests run against a real PostgreSQL through Testcontainers.
- GitHub Actions runs all tests on every push to `main` and every pull request, and checks that the
  Docker setup starts.

Each folder's README covers its configuration, development setup and tests.
