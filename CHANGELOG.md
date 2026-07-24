# [1.2.0](https://github.com/M0D1xD/nestjs-translatable/compare/v1.1.0...v1.2.0) (2026-07-24)


### Features

* add option to register TranslationInterceptor manually ([c612976](https://github.com/M0D1xD/nestjs-translatable/commit/c61297645cc987b62386ea3e26cd659c9e0bfb26))
* introduce @TranslatableProperty decorator for DTOs ([7494935](https://github.com/M0D1xD/nestjs-translatable/commit/74949351867924ac4cffce5a0b385b3c4f57ee44))

# [1.1.0](https://github.com/M0D1xD/nestjs-translatable/compare/v1.0.0...v1.1.0) (2026-07-24)


### Features

* **migration:** generate no-data-loss migrations for translatable columns ([8578acf](https://github.com/M0D1xD/nestjs-translatable/commit/8578acfeaebf48d6c24f9b83c63f2d6eb7b819d5))

# 1.0.0 (2026-07-23)


### Bug Fixes

* add missing newline at end of locale.decorator.ts file ([457804a](https://github.com/M0D1xD/nestjs-translatable/commit/457804a2a3795fc43d80d7d402ccd7629884ba08))
* resolve locale correctly and honor per-route locale overrides ([e64207d](https://github.com/M0D1xD/nestjs-translatable/commit/e64207dcc3194adb1434adada3a82d0bf89f39fc))


### Features

* add translatable column decorator with locale resolution and query adapters ([ecd9ff8](https://github.com/M0D1xD/nestjs-translatable/commit/ecd9ff86215cd7c003124dedf686906df4a63b54))
* **example:** add demo NestJS app with Postgres/MySQL integration tests ([976132e](https://github.com/M0D1xD/nestjs-translatable/commit/976132e9a1205edbf5b6aae9b77ba38e7f9c5935))

# Changelog

All notable changes are documented here.

## 0.1.0

- Initial `@TranslatableColumn()` decorator.
- Request locale context and global response interceptor.
- Translation read/write service with configurable fallbacks.
- PostgreSQL and MySQL query-expression adapters.
- MongoDB-compatible embedded translation maps.
