# Subscription Manager (backend)

REST API for the [Subscription Manager frontend](../subscription-frontend). Spring Boot 4,
Java 21, with an H2 database stored in a file under `./data`.

## Running it

```bash
./mvnw spring-boot:run        # Windows: mvnw.cmd spring-boot:run
```

The API listens on **http://localhost:8081**. That's not 8080, because 8080 is often taken by
XAMPP's Apache. To use another port, set `PORT`, for example `PORT=9090 ./mvnw spring-boot:run`.

Point the frontend at it with `VITE_API_URL=http://localhost:8081` in the frontend's
`.env.local`. That is already the frontend's default.

### Configuration

| Setting                    | Default                 | What it does                                  |
| -------------------------- | ----------------------- | --------------------------------------------- |
| `PORT`                     | `8081`                  | HTTP port                                     |
| `APP_CORS_ALLOWED_ORIGINS` | `http://localhost:3000` | Comma-separated browser origins allowed to call the API |

### Data

- Data lives in `./data/subscriptions.mv.db` and survives restarts. Stop the app and delete
  `data/` to start over.
- Every commit is written to disk immediately (`WRITE_DELAY=0`), so nothing is lost if the
  process is killed instead of shut down cleanly.
- To browse the database, open the H2 console at http://localhost:8081/h2-console. Use the JDBC
  URL `jdbc:h2:file:./data/subscriptions` and the user `sa` with no password. It only accepts
  connections from this machine.
- Tables are created and updated automatically from the entity (`ddl-auto=update`). That's
  convenient for local use. Add Flyway or Liquibase migrations before deploying anywhere real.

## API

All bodies are JSON. Errors use [RFC 9457 problem details](https://www.rfc-editor.org/rfc/rfc9457)
(`application/problem+json`).

| Method   | Path                  | Success                                | Errors          |
| -------- | --------------------- | -------------------------------------- | --------------- |
| `GET`    | `/subscriptions`      | `200` list, oldest first               |                 |
| `GET`    | `/subscriptions/{id}` | `200` one subscription                 | `404`           |
| `POST`   | `/subscriptions`      | `201` created, with a `Location` header | `400`           |
| `POST`   | `/subscriptions/import` | `201` all created, as a list. All or nothing, at most 500. | `400` (item errors keyed like `[2].price`) |
| `PUT`    | `/subscriptions/{id}` | `200` updated (full replace)           | `400`, `404`    |
| `DELETE` | `/subscriptions/{id}` | `204`                                  | `404`           |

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

The tests start the whole app against an in-memory database and exercise every endpoint, the
validation rules, the error format and CORS.

## Continuous integration

`.github/workflows/ci.yml` runs `./mvnw verify` on Java 21 for every push to `main` and every pull
request.
