# Subscription Manager (backend)

REST API for the [Subscription Manager frontend](../frontend). Spring Boot 4,
Java 21, PostgreSQL with Flyway migrations, and Docker.

## Running it

You need Docker. To run the whole app (database, API and frontend):

```bash
docker compose up -d --build
```

Then open **http://localhost:3080**. Stop it with `docker compose down`; your data stays in a Docker
volume.

To work on the backend, run only the database in Docker and the API from source (Java 21 or later):

```bash
docker compose up -d db
./mvnw spring-boot:run        # Windows: mvnw.cmd spring-boot:run
```

The API then listens on **http://localhost:8081**, which is the frontend dev server's default. That's
not 8080, because 8080 is often taken by XAMPP's Apache.

### Configuration

| Setting                    | Default                 | What it does                                  |
| -------------------------- | ----------------------- | --------------------------------------------- |
| `PORT`                     | `8081`                  | HTTP port                                     |
| `APP_CORS_ALLOWED_ORIGINS` | `http://localhost:3000` | Comma-separated browser origins allowed to call the API |
| `DB_URL`                   | `jdbc:postgresql://localhost:5433/subscriptions` | Database address     |
| `DB_USER`, `DB_PASSWORD`   | `subscriptions`         | Database login                                |
| `JWT_SECRET`               | random, in `./data/jwt.key` | Signs login tokens. At least 32 characters. Set it when deploying. |
| `JWT_LIFETIME`             | `24h`                   | How long a login lasts                        |
| `LOGIN_LIMIT_PER_EMAIL`    | `5`                     | Wrong passwords allowed for one email from one network address |
| `LOGIN_LIMIT_PER_ADDRESS`  | `50`                    | Wrong passwords allowed from one network address in total |
| `LOGIN_LIMIT_WINDOW`       | `15m`                   | How long those are counted, and the longest wait |

With Docker Compose, set `DB_PASSWORD` and `JWT_SECRET` in a `.env` file in the folder above, next
to `compose.yaml` (Git ignores it).
`WEB_PORT` (3080) and `DB_PORT` (5433) change the ports on your machine, which only accept
connections from it.

### Accounts

- Passwords are stored as BCrypt hashes. Signing in returns a JWT signed with HS256; its subject
  is the user's id.
- Each subscription belongs to one user. Someone else's subscription answers `404`, the same as a
  missing one.
- The first account created takes over any subscriptions saved before accounts existed.
- After 5 wrong passwords for an email, signing in from the same network address answers `429` until
  15 minutes after the first one. Other addresses still work, so nobody can lock someone else out.
  The counts are in memory: they reset on restart and aren't shared between several instances.
- Before putting this online: use HTTPS, and set `JWT_SECRET` and `DB_PASSWORD`. Behind another
  proxy, make sure nginx sees each visitor's own address, or everyone shares one limit.

### Data

- PostgreSQL 16 keeps its data in the Docker volume `subscription-manager_db`. To start over, run
  `docker compose down -v`, which **deletes all data**.
- [Flyway](https://flywaydb.org) creates and updates the tables when the API starts. To change them,
  add a new file such as `V2__add_notes.sql` in `src/main/resources/db/migration`. Never edit one
  that has already run. Hibernate only checks that the tables match the entities.
- To look around the database: `docker compose exec db psql -U subscriptions`.

### Moving from the old H2 file

Earlier versions kept data in `data/subscriptions.mv.db`. Stop the old backend, then run this once
on Windows:

```powershell
powershell -ExecutionPolicy Bypass -File scripts\move-h2-data.ps1
```

It starts the app and copies accounts and subscriptions into PostgreSQL, all or nothing. It only
reads the old file, and stops if PostgreSQL already has data. Everyone has to sign in again.

## API

Browse and try every request at **http://localhost:3080/api/swagger-ui.html** (running from source:
http://localhost:8081/swagger-ui.html).

Everything under `/subscriptions` needs an `Authorization: Bearer <token>` header; without a valid
token the answer is `401`. All bodies are JSON. Errors use [RFC 9457 problem details](https://www.rfc-editor.org/rfc/rfc9457)
(`application/problem+json`).

| Method   | Path                  | Success                                | Errors          |
| -------- | --------------------- | -------------------------------------- | --------------- |
| `POST`   | `/auth/register`      | `201` `{ token, user: { id, email } }` | `400`, `409` email in use |
| `POST`   | `/auth/login`         | `200` `{ token, user: { id, email } }` | `400`, `401`, `429` too many attempts |
| `GET`    | `/subscriptions`      | `200` list, oldest first               |                 |
| `GET`    | `/subscriptions/{id}` | `200` one subscription                 | `404`           |
| `POST`   | `/subscriptions`      | `201` created, with a `Location` header | `400`           |
| `POST`   | `/subscriptions/import` | `201` all created, as a list. All or nothing, at most 500. | `400` (item errors keyed like `[2].price`) |
| `PUT`    | `/subscriptions/{id}` | `200` updated (full replace)           | `400`, `404`    |
| `DELETE` | `/subscriptions/{id}` | `204`                                  | `404`           |

Both `/auth` endpoints take `{ "email": "...", "password": "..." }`. New passwords need at least 8
characters.

### Subscription

```json
{
  "id": 1,
  "name": "Netflix",
  "type": "OTT",
  "price": 649.0,
  "renewalDate": "2026-11-01",
  "billingCycle": "MONTHLY",
  "status": "ACTIVE"
}
```

| Field          | In requests                                                       |
| -------------- | ----------------------------------------------------------------- |
| `name`         | Required, up to 100 characters (trimmed)                          |
| `type`         | Optional, up to 50 characters. Empty means uncategorized.         |
| `price`        | Required, 0 or more, at most 2 decimals                           |
| `renewalDate`  | Optional, `YYYY-MM-DD` or `null`. It can be in the past; clients move it forward by billing periods. |
| `billingCycle` | Optional, `MONTHLY` (default) or `YEARLY`                         |
| `status`       | Optional, `ACTIVE` (default), `PAUSED` or `CANCELLED`             |

`id` is assigned by the server and ignored in request bodies.

### Validation errors

```json
{
  "status": 400,
  "title": "Validation failed",
  "detail": "One or more fields are invalid.",
  "errors": { "name": "Name is required", "price": "Price can't be negative" }
}
```

## Tests

```bash
./mvnw test
```

The tests need Docker running. They start the whole app against a temporary PostgreSQL
([Testcontainers](https://testcontainers.com)) and exercise every endpoint, the
validation rules, sign-in and its limit, that users can't reach each other's data, the error format and CORS.

## Continuous integration

[`ci.yml`](../.github/workflows/ci.yml) runs `./mvnw verify` on Java 21 for every push to `main` and every pull
request.
