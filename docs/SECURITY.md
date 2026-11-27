# Security

Supabase Auth identifies the agent. Dashboard middleware and server layout require a user session. Table policies enforce account isolation independently of the UI. The owner link also has a same-account foreign key. Server actions validate editable fields and exclude ownership and timestamp fields. Private routes request no indexing. Authentication callbacks accept same-origin paths.

The legacy storage bucket is private with folder ownership checks. The current photo workflow stores HTTP or HTTPS references. External sharing is governed by the host. Profile role, account identity and email cannot be written through authenticated profile requests, and the profile provisioning function has an empty search path and restricted execution.

The production npm audit reported no vulnerabilities after updating the PostCSS dependency and moving scaffolding tools out of runtime dependencies. The full audit has reported moderate development-tool dependencies. Live sign-in and role isolation passed. Recovery mail remains a release gate. Public signup and account-level roles reflect the existing CRM scope.
