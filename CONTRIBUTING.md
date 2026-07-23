# Contributing

1. Fork and clone the repository.
2. Install dependencies with `npm ci`.
3. Create a focused branch.
4. Add tests for behavior changes.
5. Run `npm run validate`.
6. Open a pull request.

Do not use TypeORM `synchronize: true` in production examples. Schema changes
should be represented by migrations in consuming applications.
