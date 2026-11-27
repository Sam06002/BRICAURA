# BRICAURA product requirements

BRICAURA is a private real-estate brokerage workspace for agents. Agents manage owner contacts, property inventory and tenant leads, track follow-ups, and match tenants to properties. Each account manages its own records. Public access consists of the homepage and authentication. The repository does not establish requirements for a public catalogue, blog, careers, quoting, a CMS or shared agency administration.

## Acceptance criteria

- Agents can sign in and manage their own records, with writes validated and failures shown.
- Properties can link to an owner in the same account. Saving owner information should keep listings consistent.
- The dashboard shows inventory counts, actionable follow-ups and explainable matches.
- Private data requires authentication and account-level policies. Keyboard and mobile interactions remain usable.
- Release requires passing lint, types, tests, build and security checks, plus verified database and authenticated workflows.
