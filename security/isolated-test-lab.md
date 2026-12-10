# Version 1.5.5 — Isolated Supabase API security test lab

## Scope and safety

Use a **new disposable Supabase project** that is separate from the deployed Chief of Staff database. No production migration, private records, production user IDs, service-role keys, access tokens, passwords or MFA recovery codes are necessary. Do not put credentials in GitHub issues, workflows, commits, or ChatGPT messages. Do not modify the production project's RLS or authentication configuration. The public Chief of Staff website continues to use the original production URL.

This lab is for actual Auth/PostgREST behavior testing. The SQL setup file is ONLY for the isolated project and **creates a table and policies**; unlike the production read-only SQL check, it must never be run against the live project.

## Optional no-install MFA enrollment page

The repository provides a separate [isolated MFA test page](isolated-test-client.html) hosted at https://dikembe3000.github.io/chief-of-staff/security/isolated-test-client.html. It imports the already-reviewed local Supabase browser library. Enter the **isolated** project's HTTPS URL and its publishable key, then log in with **test accounts only**. Never enter production credentials or an admin/service-role key.

The page refuses the known production project URL, uses `persistSession: false` and `autoRefreshToken: false`, and has no mechanism to write `workspaces` records; it exists to enroll and challenge TOTP factors only. It does not log or upload credentials to GitHub. As with any browser tool, tokens can remain in page memory until the tab closes; sign out and close the tab after testing.

For each account: sign in, use **Enroll new authenticator** if the account has no verified factor, scan the displayed QR privately, enter the one-time code and click **Verify TOTP**. Confirm the displayed current assurance is `aal2`. Sign out and repeat with the other account. For AAL1 checks later, sign in again but do **not** complete the TOTP challenge; confirm the displayed assurance is `aal1`.

## One-time isolated setup

1. In [Supabase Dashboard](https://supabase.com/dashboard), select **New project**; choose a clearly identifiable test name such as `chief-of-staff-security-test`. Use a separate database password and never share it. Costs and resource limits depend on Supabase's current plan.
2. Confirm the new project is selected by inspecting its Project URL in **Project Settings / API**. Never select the production project whose URL is hardcoded in `app.js`. Save the test project's URL and its **publishable** key for later testing only; these are public-client configuration, not admin credentials.
3. In the NEW project's SQL Editor, run the complete [isolated-test-project-setup.sql](isolated-test-project-setup.sql) once. The SQL creates `public.workspaces`, links `user_id` to `auth.users(id)`, enables RLS, grants only authenticated SELECT/INSERT/UPDATE, and installs the four reviewed ownership/MFA policies. The final SELECT should display three `true` values. If the table exists or the script fails, stop and review rather than retrying partially.
4. Under the NEW project's Authentication settings, configure email/password authentication and TOTP MFA. For repeatable testing, create **two dedicated synthetic user accounts**, A and B, in the test project's Authentication users page. Use unique non-production addresses you control, distinct passwords, and no institutional information. Avoid enabling open public signup solely for the tests if dashboard creation is available.
5. Each test user must enroll a distinct TOTP factor and complete MFA so that its access token reports `aal2`. Use Supabase Auth's supported factor enrollment and challenge/verify workflow. Confirm `getAuthenticatorAssuranceLevel()` reports the expected current level. Do not supply TOTP secrets or codes to anyone else.
6. Use the test project's URL and publishable key in a separate, disposable API test client, **never the deployed production website**. Do not put live test-account passwords or access tokens into the repository, GitHub Actions variables, or logs.

## Required test order

Create the **AAL2 fixture first**: sign in as synthetic account A, finish TOTP, INSERT its own workspace, and verify that one row exists. Then sign out and sign in again **without completing MFA**, and verify the new session really reports `aal1` before checking that SELECT and UPDATE cannot see/change that existing row. Otherwise a zero-row result could be mistaken for RLS enforcement when the workspace simply does not exist. Sign out and finish MFA again to continue the authorized and cross-account cases. Create B's record only after B has completed MFA; confirm it exists from B's own session before testing A's access to it.

## Test matrix to record (do not claim passes until executed)

| Test | Request identity | Endpoint action | Expected outcome |
|---|---|---|---|
| 1 | No session | SELECT `workspaces` | HTTP 401/403 |
| 2 | Account A, `aal1` | SELECT A workspace | Empty or denied |
| 3 | Account A, `aal1` | INSERT A workspace | Denied by MFA RLS |
| 4 | Account A, `aal1` | UPDATE A workspace | Denied / 0 rows |
| 5 | Account A, `aal2` | INSERT A workspace with its real test user ID | Succeeds |
| 6 | Account A, `aal2` | SELECT A workspace | Own synthetic row returned |
| 7 | Account A, `aal2` | UPDATE A workspace | One own synthetic row updated |
| 8 | Account A, `aal2` | SELECT B workspace | No rows |
| 9 | Account A, `aal2` | UPDATE B workspace | Zero rows |
| 10 | Account A, `aal2` | INSERT workspace with B's user ID | Denied |
| 11 | Account A, `aal2` | DELETE A workspace | HTTP 401/403 (privilege denied) |
| 12 | Account B, `aal2` | INSERT/SELECT/UPDATE its own workspace | Succeeds |
| 13 | Account B, `aal2` | SELECT/UPDATE A workspace | No rows changed or returned |
| 14 | Account A signed out | SELECT A workspace | Denied |

**Avoid false passes:** Supabase REST can return HTTP 200 with an **empty** list for an RLS-filtered SELECT, and PATCH can return 204 with **zero rows affected**. For SELECT or UPDATE tests, explicitly inspect selected rows or use `Prefer: return=representation` (or client `.select()`) and verify the returned row count and ownership. For INSERT, expect a failure result for unauthorized writes. Never treat HTTP status alone as sufficient proof for row-filtered requests.

Set only synthetic `data` values (such as `{"security_test":"A"}`). The table has `user_id` as primary key, so each account should INSERT only once; reuse UPDATE for subsequent writes. Clean up by deleting the **entire disposable test project**, not by granting DELETE permission or weakening its policies. Distinguish synthetic account setup from tested authorization.

## Evidence to share safely

Share a table of **PASS/FAIL** per test, optionally with response status and row counts. Do not share access tokens, passwords, user IDs, TOTP seed/QR, full API responses, or administrator keys. We can review the findings and decide whether Version 1.5.5 is complete.

## Existing production checks

The existing production project already passed its read-only RLS/grants check and the anonymous API probe. [Read-only production inspection](rls-authorization-synthetic.sql) remains separately available. **Never run the isolated setup SQL against production.**
