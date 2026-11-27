# Deployment

Use Node.js 22 or later. Install with `npm ci`, run the checks in the testing guide, and build with `npm run build`. Set the target Supabase URL and matching publishable key before building because Next.js includes public environment variables in the browser bundle. Keep environment files outside Git.

For an approved release, verify the exact Supabase project reference, reconcile migration history, back up the database and apply only pending migrations. Configure the public HTTPS site URL and explicit Supabase Auth callback allow-list for signup and password recovery. Check sign-in, the recovery email flow and signed-in CRUD on the intended environment. Confirm error reporting, SSL and backups on the chosen host before making the app public.

`npm start` runs the production build. Retain the previous deployable artifact and its environment configuration for app rollback. Prefer a reviewed forward fix for database changes. Restore a backup only after confirming the recovery point and affected writes. No public deployment, hosting changes or DNS configuration were made in this work.
