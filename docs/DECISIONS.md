# Decisions

- Keep the existing Next.js and Supabase stack and the private brokerage scope documented in the repository.
- Use the existing default BRICAURA project for integration during this work. Leave the separate development environment untouched.
- Scope access to the individual agent until a shared-agency requirement and permission model are approved.
- Retain legacy owner contact data during additive migrations. Review conflicts before changing existing links.

- The default database ledger records existing SQL Editor migrations. Future schema changes use new migration versions.
- The profile trigger alone provisions account identities and roles. Agents can edit profile presentation fields, including their agency name.
- The empty legacy photo bucket became private. Existing external photo references keep their own hosting and sharing rules.
- Matching retains flexible scoring by default. Explicit type, budget and move-in requirements are session filters in the matchmaker. Both directions share one computed result per accepted pair.
- New contacts use E.164 for recognized phone formats. The owner uniqueness index handles legacy Indian mobile and explicit international formats without rewriting records.
