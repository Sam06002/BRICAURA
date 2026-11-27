# BRICAURA progress

| Phase | Status | Evidence and remaining work |
|---|---|---|
| 0 Audit | Completed | Started from clean `main`. Audited source, configs, migrations, CI and dependencies. See the module inventory below. |
| 1 Roadmap | Completed | Product requirements, implementation plan, architecture and decisions are in `docs/`. |
| 2 Foundation | Completed | Restored ignored local configuration to the default project, verified Auth health, and built with Node.js 22. |
| 3 UI/UX | In Progress | Replaced the engineering scaffold with the agent landing page and added dashboard loading and retry UI. Public pages render at 390px and 1440px without horizontal overflow. Signed-in list and matching widths passed at the same breakpoints. |
| 4 Database | In Progress | Default PostgreSQL 17 database was empty before migration. Applied the versioned chain and verified table permissions, RLS and rollback-only role tests. CLI migration history and generated types still need reconciliation. |
| 5 Authentication | In Progress | Added guarded password recovery, signup callback, safe return URLs and route gating. Verified real browser sign-in and signed-out redirects. A controlled inbox is needed to verify recovery email delivery. |
| 6 Backend | In Progress | Added action validation, explicit failed/missing states, transactional owner writes and stricter matching. Reads now page through API limits. Dashboard keeps only the best five matches in memory. Large-account benchmarks remain. |
| 7 Public frontend | Completed | Agent landing, sign-in and reset-request routes render and link to the expected workflows. Catalogue and editorial publishing are outside the documented CRM scope. |
| 8 Agent management | In Progress | Retained owner, property and tenant CRUD screens. Verified signed-in list layouts, browser owner creation and live Data API CRUD. Finish form-level coverage for property and tenant dialogs. |
| 9 Integrations | In Progress | Verified Supabase health, real authentication, authenticated CRM CRUD and anonymous isolation. Email recovery and external photo links require workflow checks. |
| 10 Optimisation | In Progress | Private-page noindex and public responsive checks done. Measure authenticated pages and matching on representative data. |
| 11 Security | In Progress | Fixed high production dependency finding, owner integrity and callback handling. Runtime audit clean. Full audit reports moderate ESLint tooling findings. Legacy storage reads are public. |
| 12 QA | In Progress | Lint, types, four unit regressions, PostgreSQL chain and role tests, production build, anonymous API smoke, and public browser checks passed. Real browser sign-in, private page rendering and owner creation passed on the final build. Full dialog automation and mail recovery remain. |
| 13 Deployment | In Progress | Added CI and guides. Hosted CI, migration history, mail configuration and release environment need verification. |
| 14 Final audit | Blocked | Recovery email needs a controlled inbox, migration history needs reconciliation, and representative load and remaining CRM dialog coverage are pending. |

## Module inventory and scope gaps

- The existing Next.js application has a public entry, Supabase account registration, an authenticated workspace, detail views and client-side list filters.
- Owners, properties and tenants have CRUD entry points. The owner migration now enforces account ownership and duplicate-phone handling. Retrofit the change only after reviewing legacy data on any populated environment.
- Dashboard includes inventory and follow-up metrics and ranked compatibility. Matching corrections are covered by unit tests. List queries page through response limits. Matching still compares each eligible pair.
- Photo links are an existing workflow. File management, CMS, quotations and careers have no approved requirements, repository workflow or permissions model.
- A protected workspace needs authenticated, role-specific validation. Public layout checks cover only the public screens.

## Resume from here

Verify `.env.local` still points to the default Supabase project. The separate development environment was untouched. Verify deployed schema before repeating any migration. Finish property and tenant dialog coverage and recovery email verification with a controlled inbox. Reconcile CLI migration history and benchmark large-account retrieval. The temporary QA account and its records were removed. No public deployments or pushes were performed.
