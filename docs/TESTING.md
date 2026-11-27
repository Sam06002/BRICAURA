# Testing

```sh
npm ci
npm run lint
npm run typecheck
npm test
npm run build
npm audit --omit=dev --audit-level=high
git diff --check
```

The unit suite covers budget scoring boundaries, locality token matching and same-origin redirects and reads under API row caps. The SQL suite in `tests/database.sql` uses two fixture identities inside a rolled-back transaction. Run it on a disposable Supabase-compatible test database after applying the repository migrations. It covers owner reuse, synchronized contact changes, owner detachment, failed-write rollback and account read isolation. The local migration verification used temporary PostgreSQL with Auth and Storage stubs.

Brave checks covered public and signed-in layouts at 390px and 1440px and real login and owner creation through the app. A disposable account exercised authenticated owner, property and tenant CRUD through Supabase and confirmed that the public role could not see fixture rows. Before release, verify password recovery using a controlled inbox and complete browser coverage for the CRM dialogs. Validate the effect of Supabase API row limits on representative large accounts. The CI workflow runs the Node checks without remote Supabase credentials.
