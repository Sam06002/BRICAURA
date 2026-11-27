# Architecture

Next.js App Router renders the public entry and authenticated dashboard. Client dialogs and list views call server actions. Supabase SSR clients manage Auth sessions and use user-scoped PostgREST access. PostgreSQL row-level policies enforce ownership. Matching is a deterministic TypeScript calculation shared across dashboard and detail views.

The database models profiles, owners, properties and tenant leads. Properties retain denormalized contact fields for legacy and unlinked records. Photo references are external links in the current UI. The storage bucket in the baseline schema is legacy.
