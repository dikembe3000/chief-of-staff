# Version 1.5.5 — Supabase authorization verification

Use synthetic data only. Never paste credentials, recovery codes, service-role keys, or real student/personnel information into a GitHub issue, chat, or security report.

## Automated check

[Anonymous API Authorization Probe](../.github/workflows/anonymous-api-probe.yml) uses the existing **public** browser publishable key to make a read-only PostgREST request for `user_id` with `limit=1`. Expected: HTTP 401/403. HTTP 200/206 is treated as failure even when zero records are returned. It runs after changes to its workflow, weekly and on demand. No database changes are made.

## Read-only SQL verification in the existing project

The first test attempt returned PostgreSQL error 23503 because `public.workspaces.user_id` references `auth.users`; arbitrary synthetic UUIDs cannot be inserted without matching auth users. That correctly prevented the fixture setup. Do not disable foreign keys or introduce test users into the production authentication system to work around this.

The file [rls-authorization-synthetic.sql](rls-authorization-synthetic.sql) now contains a **read-only** inspection of RLS enablement, grants, policy definitions, and the foreign key. Run it in the Supabase SQL Editor; it does not create records, change settings, or retrieve workspace JSON. It checks configuration rather than proving the policies enforce ownership/MFA correctly.

For direct authenticated INSERT and cross-account tests, set up a **separate isolated Supabase project** with matching schema/policies and dedicated synthetic users with MFA. Use actual test-account sessions and disposable records; never reuse production keys, tokens or private user IDs. A simulated SQL JWT context is only a policy test, not an end-to-end MFA token validation. Record the separate project results before marking the phase complete.

## Important scope limits

- Administrator SQL transactions bypass some external HTTP conditions. Live authenticated PostgREST requests with test accounts require a **separate isolated project** and fresh synthetic user tokens; do not paste access JWTs into chats or repository files.
- Existing website regression tests covered login, MFA, save and reload with synthetic records. They do not replace database-level authorization tests.
- The GitHub workflow cannot hold or use an administrator service-role key, and no such key should be added.
- Institutional data migration and JSON imports remain disabled.
- Do not call this phase complete until manual SQL and final coverage review are documented.
