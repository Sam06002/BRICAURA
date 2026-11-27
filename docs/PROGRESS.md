# BRICAURA release candidate progress

Review baseline `479f51dd407fc9f7e127b6767ed086682ea1e15e`. The default Supabase project is the integration target.

| Priority | Status | Evidence |
|---|---|---|
| 0 Migration history | Completed | Verified the five previous SQL Editor versions in the remote ledger. Applied and registered only the new profile/storage and phone-key migrations. |
| 0 Database types | Completed | Generated physical table and foreign-key definitions from the migrated PostgreSQL catalog and integrated them with the CRM domain types. |
| 0 Auth email | Blocked | Sign-in, signed-out redirects and registration metadata are covered. Email confirmation and recovery delivery require an approved test inbox. |
| 0 Browser CRUD | Completed | One disposable default-project account exercised owner, property and tenant creation, editing and deletion through Playwright at mobile width via the workspace navigation. Four browser tests passed. The temporary account and its fixture rows were removed. |
| 0 Hosted CI | Completed for reviewed commit | [Run 45979963994](https://github.com/Sam06002/BRICAURA/actions/runs/45979963994) passed. Latest changes are local and need a hosted run after push. |
| 1 Access and errors | Completed | Profile grants prevent role and identity edits, and the provisioning trigger is hardened. Private storage access is scoped to account folders. CRM server actions log operation and error code while showing sanitized errors to users. |
| 1 Account isolation | Completed | PostgreSQL role tests cover denied reads, writes, deletes and cross-account owner links, plus atomic failed writes and agency persistence. Verified locally and in a rolled-back transaction in the default project. |
| 1 Matching and benchmark | In Progress | One memoized result per pair, optional hard filters and candidate prefiltering. The synthetic 1,000 × 2,000 benchmark took about 4.0 seconds flexible and 1.0 second with strict type and budget. Large accounts still need browser and database load testing. |
| 2 Data quality and accessibility | Completed for tested scope | E.164 normalization, compatible legacy phone keys, agency persistence, consolidated auth paths, budget and availability checks, accessible mobile navigation, and targeted regressions. |

The release candidate still needs controlled-email verification, hosted CI on the new revision, and representative load validation before release. No bulk fixtures were inserted into the default Supabase database. The development project and branch were untouched.
