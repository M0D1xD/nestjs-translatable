# Example backend

A runnable NestJS application that wires up `TranslatableModule` against a
real PostgreSQL database, plus integration tests that exercise it (and the
MySQL query adapter) over the databases started by the repository's root
`docker-compose.yml`.

## Run the databases

From the repository root:

```bash
docker compose up -d
```

This starts PostgreSQL on `localhost:5433` and MySQL on `localhost:3307`
(non-default ports, so they won't collide with databases you may already
have running locally). Both `docker-compose.yml` healthchecks wait for the
database to actually accept connections, not just for the process to start.

## Install and test

```bash
cd examples/backend
npm install
npm test
```

`npm test` runs three suites:

- `test/db-connection.spec.ts` — connects directly to both containers and
  confirms they're reachable.
- `test/products.e2e-spec.ts` — boots the real Nest application (HTTP layer,
  `TranslationContextMiddleware`, `TranslationInterceptor`, TypeORM) against
  PostgreSQL and drives it with real HTTP requests via `supertest`, checking
  locale resolution from `?lang=`, `x-language`, and `Accept-Language`,
  `RawTranslations`/`TranslationsWithRaw`/`SkipTranslation` route modes,
  `TranslationService.set`, and `TranslationQueryService.addSelect`/`orderBy`
  against a live query builder.
- `test/mysql-integration.spec.ts` — round-trips a translatable JSON column
  and runs a localized `addSelect` against real MySQL.

The tests retry the initial connection for up to ~20 seconds to absorb the
container's cold-start time; if they still fail, confirm the containers are
healthy with `docker compose ps`.

## Run the API

```bash
npm run start:dev
```

Then, with the seed data you create via `POST /products`:

```bash
curl -X POST localhost:3000/products \
  -H 'content-type: application/json' \
  -d '{"name": {"en": "Chair", "nl": "Stoel"}, "price": "49.99"}'

curl 'localhost:3000/products?lang=nl'
curl localhost:3000/products/raw
curl 'localhost:3000/products/with-raw?lang=nl'
```

## Tear down

```bash
docker compose down        # stop containers, keep data
docker compose down -v     # stop containers and delete the volumes
```
