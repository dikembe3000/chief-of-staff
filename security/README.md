# Version 1.5.5 — Supabase authorization verification

Use synthetic data only. Never paste credentials, recovery codes, service-role keys, or real student/personnel information into a GitHub issue, chat, or security report.

## Automated check

[Anonymous API Authorization Probe](../.github/workflows/anonymous-api-probe.yml) uses the existing **public** browser publishable key to make a read-only PostgREST request for `user_id` with `limit=1`. Expected: HTTP 401/403. HTTP 200/206 is treated as failure even when zero records are returned. It runs after changes to its workflow, weekly and on demand. No database changes are made.

## Manual checks requiring Supabase administrator access

Open the Supabase SQL Editor for the correct project. Inspect the [synthetic, rollback-only SQL test](rls-authorization-synthetic.sql) before executing it. Confirm that the `workspaces` columns and policies match assumptions and that the three synthetic UUIDs do not already exist. Run the **complete script as one transaction**, including the final `ROLLBACK;`. Do not run isolated INSERT lines. If the editor shows an error, inspect it, do not retry with real user IDs, and explicitly issue `ROLLBACK;` in the same transaction/session if necessary.

The test sets a transaction-local authenticated role and synthetic claims to simulate AAL1 and AAL2. This is an RLS policy simulation, not an authenticated HTTP request or a test of Supabase's MFA token issuance. The test currently assumes inserting synthetic workspace rows does not require matching `auth.users` rows; if a foreign-key constraint prevents setup, stop and instead create a separate, isolated Supabase test project. Do not change the production schema or create synthetic auth users in production merely to make the test pass.

The test must fail if anonymous grants exist; authenticated DELETE permission exists; RLS is off; AAL1 can SELECT, UPDATE or INSERT; a different owner can SELECT, UPDATE or INSERT; or AAL2 cannot SELECT, UPDATE or INSERT its own records. The transaction rolls back all setup and changes.

## Important scope limits

- Administrator SQL transactions bypass some external HTTP conditions. Live authenticated PostgREST requests with test accounts require a **separate isolated project** and fresh synthetic user tokens; do not paste access JWTs into chats or repository files.
- Existing website regression tests covered login, MFA, save and reload with synthetic records. They do not replace database-level authorization tests.
- The GitHub workflow cannot hold or use an administrator service-role key, and no such key should be added.
- Institutional data migration and JSON imports remain disabled.
- Do not call this phase complete until manual SQL and final coverage review are documented.
