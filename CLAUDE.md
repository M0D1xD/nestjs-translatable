# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

`nestjs-translatable` — a NestJS + TypeORM library providing database-aware
translatable JSON columns (Laravel Translatable-style), with locale resolution,
automatic response localization, and parameterized SQL for sorting/filtering by
translated value. Ships as a compiled npm package (`dist/`, built from `src/`).

## Commands

```bash
npm test                  # vitest run — fast, DB-free unit tests (test/)
npm test -- test/translation.service.spec.ts   # single file
npm test -- -t "name"     # single test by name
npm run lint               # eslint src test --max-warnings=0
npm run typecheck          # tsc -p tsconfig.json --noEmit
npm run format / format:check
npm run build               # tsc -p tsconfig.build.json -> dist/
npm run validate            # format:check + lint + typecheck + test + build (run before considering work done)
```

Integration tests against real databases live in `example/` (a separate
package with its own vitest config, excluded from the root `npm test` run):

```bash
docker compose up -d        # Postgres on :5433, MySQL on :3307 (root docker-compose.yml)
cd example && npm install && npm test
docker compose down          # or `down -v` to also drop volumes
```

`example/` also contains a runnable demo app (`npm run start:dev`) wiring
`TranslatableModule` against real Postgres, useful for manually exercising
locale resolution and route decorators via curl.

## Architecture

### Request lifecycle

`TranslatableModule.forRoot()`/`forRootAsync()` is a **global** dynamic module.
It registers `TranslationContextMiddleware` on all routes (`configure()`) and
`TranslationInterceptor` as a global `APP_INTERCEPTOR`. Per request:

1. **`TranslationContextMiddleware`** resolves the locale (custom
   `localeResolvers` → `?lang=` query param → `x-language` header →
   `Accept-Language` → configured default), normalizes it against
   `supportedLocales` (exact match → base-language match → default, unless
   `strictLocales: false`), and runs the rest of the request inside
   **`TranslationContextService`**, an `AsyncLocalStorage`-backed store holding
   `{ locale, fallbackLocale, responseMode }` for the duration of the request.
2. Handlers run normally; entities read from TypeORM still hold raw
   `TranslationMap` objects (e.g. `{ en: '...', nl: '...' }`) at this point.
3. **`TranslationInterceptor`** (global) reads per-route metadata
   (`TRANSLATION_ROUTE_OPTIONS`, set via `@SkipTranslation()`,
   `@RawTranslations()`, `@LocalizedTranslations()`, `@TranslationsWithRaw()`)
   and, unless skipped, pipes the response through
   **`TranslationResponseTransformer`**, which recursively walks the response
   object graph (arrays, nested objects, circular refs guarded via `WeakMap`;
   `Date`/`Buffer`/`Promise` passed through untouched) and replaces any
   property registered as a translatable column with its resolved value for
   the current locale (or both raw+resolved in `'both'` mode).

### Metadata: how columns become "translatable"

`@TranslatableColumn()` (`src/decorators/translatable-column.decorator.ts`)
composes TypeORM's `@Column()` and additionally registers the property in
`src/metadata/translation-metadata.storage.ts` — a `WeakMap<constructor, Map<key,
metadata>>` that walks the prototype chain (`getTranslatableColumns`), so
subclassed entities inherit translatable columns from their parents. This
storage is the single source of truth consulted by both
`TranslationService` and `TranslationResponseTransformer`.

### Locale resolution logic (`LocalePolicy`)

`LocalePolicy` owns request locale normalization and the candidate order used
when resolving a value for a locale: exact locale → base language (`en-US` →
`en`) → configured fallback locale → module default locale. If none match,
`fallbackStrategy` decides what happens to a miss: `'default-locale'` (already
covered above), `'first-available'` (return any non-null translation),
`'null'`, or `'throw'`. Middleware, `TranslationService.resolve`, and SQL query
adapters all use this policy so in-process reads and SQL sort/filter agree on
candidates (SQL cannot implement `first-available` / `throw`).

`TranslationService.set`/`setMany`/`remove` write into the translation map
without clobbering other locales, and validate: locale must be in
`supportedLocales` (unless `strictLocales: false`), and must not contain `.`
or `$` (unsafe for MongoDB embedded-document paths). They throw if the target
property no longer holds an object — this is the guard against the
`mutateResponses: true` footgun (see below).

### `mutateResponses` footgun

`TranslationResponseTransformer` normally clones response objects. With
`mutateResponses: true` it returns the _same_ entity instances, overwriting
translatable columns in place with the localized scalar — only safe for
entity instances freshly fetched per-request and discarded afterward, never
for cached/reused instances. `TranslationService.set/remove` detect and throw
on entities corrupted this way rather than silently discarding other locales.

### SQL query adapters (sorting/filtering by translated value)

Normal entity reads are localized post-hydration by the interceptor, but
`ORDER BY`/`WHERE` on a translated value must happen in SQL.
`TranslationQueryService` (`src/query/translation-query.service.ts`) picks a
`TranslationQueryAdapter` based on `builder.connection.options.type`
(`postgres` / `mysql`/`mariadb`), asks `LocalePolicy.resolutionCandidates` for
the COALESCE key list, parameterizes locale values (never string-interpolated),
and validates `alias`/`property` as safe SQL identifiers before building the
expression. There is intentionally no MongoDB adapter — TypeORM's SQL
`QueryBuilder` doesn't apply there; Mongo apps should use aggregation
operators like `$ifNull` directly.

### Dependency injection convention

Every constructor parameter in this package uses an explicit `@Inject(Token)`
instead of relying on TypeScript's implicit `design:paramtypes` metadata.
Reason: that implicit metadata requires the _consuming_ app's build to emit
`emitDecoratorMetadata`, which esbuild/SWC-based toolchains (Vite, Vitest,
`@nestjs/cli --builder swc` without the metadata plugin) commonly don't —
silently dropping later constructor parameters instead of throwing. Keep new
providers/services consistent with this (explicit `@Inject`, even for classes).

### Column type declaration

The storage type (`jsonb`/`json`/`simple-json` for Mongo) must be passed
explicitly to `@TranslatableColumn()` because decorators execute before Nest
module configuration is initialized, so it can't be inferred from the
configured driver at decoration time.
