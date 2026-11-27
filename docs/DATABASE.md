# Database

BRICAURA uses the Supabase public schema. Auth creates a user profile. Owners, properties and tenants use `created_by` for row-level isolation. Properties can link to an owner in the same account and retain contact fields after the owner is removed. PostgreSQL resolves owner links during property writes, normalizes phone formatting for per-account uniqueness, and synchronizes owner edits to linked properties in the same transaction. The app uses external photo references. The baseline retains the legacy property photo bucket and its public reads.

## Migrations

Use `supabase/migrations` in filename order. The baseline is for a fresh database. On an existing database, inspect catalog and migration history and reconcile the baseline before applying later migrations. The owner-integrity migration aborts if existing cross-account links or duplicate phones need review. Back up populated databases and verify their target reference before writes.

The default integration database was empty when inspected. The complete migration chain was applied atomically through the Supabase SQL Editor. The SQL Editor does not register CLI migration history. Verify live objects and reconcile the corresponding versions before using a CLI push. The separate development project and any branches were excluded from this operation.

Use the test script only on disposable fixtures. An authenticated agent should see only their own CRM rows. The public key has no elevated access.
