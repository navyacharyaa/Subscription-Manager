<div align="center">

# Subscription Manager

**Know what you pay for, what it really costs, and what renews next.**

[![CI](https://github.com/navyacharyaa/Subscription-Manager/actions/workflows/ci.yml/badge.svg)](https://github.com/navyacharyaa/Subscription-Manager/actions/workflows/ci.yml)
![Java 21](https://img.shields.io/badge/Java-21-ED8B00?logo=openjdk&logoColor=white)
![Spring Boot 4](https://img.shields.io/badge/Spring_Boot-4-6DB33F?logo=springboot&logoColor=white)
![React 19](https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white)
![PostgreSQL 16](https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&logoColor=white)
![Docker Compose](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)

[Quick start](#-quick-start) · [Features](#-features) · [How it works](#-how-it-works) · [Structure](#-project-structure) · [Testing](#-testing)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/dashboard-dark.png" />
  <img src="docs/dashboard-light.png" width="900" alt="The dashboard, with monthly spend, budget, upcoming renewals and charts" />
</picture>

</div>

## ✨ Features

|     |                                                                                             |
| --- | ------------------------------------------------------------------------------------------- |
| 📊  | **See the real cost.** Monthly and yearly spend, spending by category and projected charges |
| 🎯  | **Set a budget** and see how much of it is left                                             |
| 🔔  | **No surprise charges.** Upcoming renewals, with reminders 3 days ahead                     |
| ⏸️  | **Pause or cancel** a subscription and see what that saves                                  |
| 🔎  | **Find anything** with search, filters and sorting                                          |
| 📁  | **Bring your data.** CSV import and export                                                  |
| 🔐  | **Private accounts.** Each person sees only their own subscriptions                         |
| 🌗  | **Light and dark themes**, on a layout that also works on phones                            |

<div align="center">
<img src="docs/phone.png" width="260" alt="The app on a phone, in the dark theme" />
</div>

## 🚀 Quick start

All you need is [Docker](https://www.docker.com/products/docker-desktop/).

```bash
git clone https://github.com/navyacharyaa/Subscription-Manager.git
cd Subscription-Manager
docker compose up -d --build
```

Open **http://localhost:3080** and create an account. That's it.

`docker compose down` stops the app and keeps your data.

## 🧠 How it works

```mermaid
flowchart LR
    Browser(["🌐 Browser"]) --> nginx
    subgraph Docker Compose
        nginx["nginx<br/>React app"] -- /api --> API["Spring Boot<br/>REST API"]
        API --> DB[("PostgreSQL")]
    end
```

| Part                   | Built with                                                       |
| ---------------------- | ---------------------------------------------------------------- |
| [`frontend`](frontend) | React 19, Vite, Tailwind CSS, Recharts, Axios                    |
| [`backend`](backend)   | Java 21, Spring Boot 4, Spring Security, Spring Data JPA, Flyway |
| Database               | PostgreSQL 16                                                    |
| Delivery               | Docker Compose, nginx, GitHub Actions                            |

**Some details worth a look**

- 🔑 **Sign-in:** passwords are stored as BCrypt hashes, and signing in returns a signed JWT that
  lasts 24 hours.
- 🕵️ **Privacy:** someone else's subscription answers `404`, exactly like one that doesn't exist, so
  the API never reveals what other people have.
- 🚧 **Password guessing:** after 5 wrong passwords, signing in has to wait up to 15 minutes. It's
  counted per email and network address, so nobody can lock someone else out.
- 📖 **API docs:** every request can be tried in the browser with Swagger, at
  http://localhost:3080/api/swagger-ui.html.
- 🗃️ **Database changes** are versioned with Flyway and run when the backend starts.
- 📦 **One address:** nginx serves the app and passes `/api` to the backend, which isn't exposed.

## 📂 Project structure

```text
Subscription-Manager/
├── backend/                     Spring Boot REST API
│   └── src/
│       ├── main/java/…/backend/
│       │   ├── auth/            accounts, sign-in, tokens, sign-in limit
│       │   ├── subscription/    subscriptions: API, rules and database access
│       │   └── web/             security, error answers, API docs
│       ├── main/resources/
│       │   └── db/migration/    database changes (Flyway)
│       └── test/                API tests
├── frontend/                    React app
│   ├── src/
│   │   ├── components/          pages, dialogs, charts and shared UI
│   │   ├── hooks/               reusable logic: session, budget, theme, reminders
│   │   ├── api.js               requests to the backend
│   │   └── App.jsx              puts it all together
│   └── nginx.conf               serves the app and passes on /api
├── docs/                        screenshots
├── .github/workflows/ci.yml     tests on every push to main and pull request
└── compose.yaml                 runs everything with Docker
```

## 🧪 Testing

```bash
(cd backend && ./mvnw verify)              # needs Docker running
(cd frontend && npm ci && npm run test:ci)
```

- **Backend:** API tests run against a real PostgreSQL, started by Testcontainers.
- **Frontend:** over 200 tests with Vitest and React Testing Library.
- **On every push to `main` and every pull request**, GitHub Actions runs both and checks that the
  whole Docker setup starts.

Each folder's README covers its configuration and development setup.
