# Contributing

1. Fork and clone the repository.
2. Install dependencies with `npm ci`.
3. Create a focused branch.
4. Add tests for behavior changes.
5. Run `npm run validate`.
6. Open a pull request with a [Conventional Commits](https://www.conventionalcommits.org/)
   title (`feat: ...`, `fix: ...`, `docs: ...`, etc.) — the "PR Title" check
   enforces this. Mark breaking changes with `!` after the type/scope
   (`feat!: ...`) or a `BREAKING CHANGE:` footer.

Do not use TypeORM `synchronize: true` in production examples. Schema changes
should be represented by migrations in consuming applications.

## Release flow

PRs are merged into `main` with **squash merge**, using the PR title as the
resulting commit message. Pushing to `main` runs the full validate suite
again and then `semantic-release`, which reads every commit message since
the last release to decide the version bump (`feat` → minor, `fix`/`perf` →
patch, a breaking change → major), publishes to npm, tags the release, and
updates `CHANGELOG.md`. This is why the PR title format matters: an
unparseable title produces no release at all.
