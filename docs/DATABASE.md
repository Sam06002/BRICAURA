# Database

BRICAURA uses the Supabase public schema. Auth creates a user profile. Owners, properties and tenants use `created_by` for row-level isolation. Properties can link to an owner in the same account and retain contact fields after the owner is removed. PostgreSQL resolves owner links during property writes, normalizes phone formatting for per-account uniqueness, and synchronizes owner edits to linked properties in the same transaction. The app uses external photo references. The legacy property photo bucket is private and limits object reads and writes to the authenticated user’s own folder.

## Migrations

Use `supabase/migrations` in filename order. The baseline is for a fresh database. On an existing database, inspect catalog and migration history and reconcile the baseline before applying later migrations. The owner-integrity migration aborts if existing cross-account links or duplicate phones need review. Back up populated databases and verify their target reference before writes.

The default integration database was empty when inspected. The complete migration chain was applied atomically through the Supabase SQL Editor. The SQL Editor does not register CLI migration history. The original five migrations were verified and reconciled in the live ledger. The subsequent hardening and dashboard migrations are recorded with their schema changes. Check the ledger before future pushes. The separate development project and any branches were excluded from this operation.

Use the test script only on disposable fixtures. An authenticated agent should see only their own CRM rows. The public key has no elevated access.

Generate `types/database.generated.ts` with `node scripts/generate-database-types.mjs` against a migrated test database using standard psql connection variables. Domain types narrow checked PostgreSQL text columns for the application.

Tenant and property records store optional `last_contact_at` and `visit_on` values. Logging contact records the server timestamp. Visit dates are calendar dates. The dashboard evaluates due dates in Asia/Kolkata and uses the creation timestamp for staleness until a contact is logged.
