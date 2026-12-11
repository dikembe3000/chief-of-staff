# Chief of Staff — Authorization and RLS evidence ledger

**State:** OPEN — sanitized per-case execution evidence not yet archived.

**Purpose:** Complete the authorization-control evidence requested in the Version 1.5.6 security review before submitting the institutional approval packet. The repository contains a test procedure and browser harness, not proof that every test was executed.

## Rules for execution

- Use only the **separate disposable Supabase test project**, not the production project.
- Use synthetic Auth users A/B and, for cross-account INSERT, a fresh synthetic Auth user C without a workspace row.
- Do not copy user UUIDs, passwords, access tokens, cookie values, TOTP QR/seed/codes, or workspace JSON into the report, ChatGPT, GitHub or screenshots.
- Do not alter production SQL, RLS, grants or authentication settings. The existing tests are allowed against the disposable lab only.
- Record the result **only after observing the real API response**, not merely after inspecting SQL or receiving a successful MFA enrollment message.
- For filtered SELECT/UPDATE requests, verify **actual returned row counts**. A successful HTTP status with zero rows may be the correct denial; a 409 duplicate-key or foreign-key error does not establish an INSERT RLS denial.

Use [the existing test lab instructions](isolated-test-lab.md) and [isolated test client](isolated-test-client.html). The client already has a **Copy sanitized results** function; do not share full browser console logs.

## Evidence matrix

| ID | Scenario | Required observed evidence | Result | Reviewer notes |
|---|---|---|---|---|
| AUTH-01 | Anonymous SELECT | HTTP 401/403 or clear denial; identify test vs production probe | **Pending — isolated** | Production anonymous probe previously passed |
| AUTH-02 | A before MFA: own INSERT | Auth token is aal1, RLS/permission denial, not duplicate or FK error | **Pending** | Perform before A has a row |
| AUTH-03 | A after MFA: own INSERT | aal2, own row inserted, one returned | **Pending** | |
| AUTH-04 | A after MFA: own SELECT | aal2, own row retrieved, one returned | **Pending** | |
| AUTH-05 | A after MFA: own UPDATE | aal2, own row updated, one returned | **Pending** | |
| AUTH-06 | A after signing back in at aal1: own SELECT | Existing row confirmed from AUTH-04; denied/zero rows | **Pending** | |
| AUTH-07 | A at aal1: own UPDATE | Existing row confirmed; denied/zero affected rows | **Pending** | |
| AUTH-08 | B at aal2: own INSERT/SELECT/UPDATE | All three succeed on B's own row | **Pending** | |
| AUTH-09 | A at aal2: SELECT B row | B's row exists; zero rows returned or denied | **Pending** | |
| AUTH-10 | A at aal2: UPDATE B row | B's row exists; zero affected or denied | **Pending** | |
| AUTH-11 | B at aal2: SELECT/UPDATE A row | A's row exists; zero affected/returned or denied | **Pending** | |
| AUTH-12 | A and B at aal2: own DELETE | Table privilege denied, no row deleted | **Pending** | |
| AUTH-13 | A at aal2: INSERT for C | C is a valid synthetic Auth user with **no** workspace row; RLS denial (42501) | **Pending** | Duplicate-key 23505 and FK 23503 are inconclusive |
| AUTH-14 | Signed-out SELECT | Clear denial; no previous session token reused | **Pending** | |

**Production configuration evidence already documented (not a substitute for the matrix):**
- RLS enabled, anonymous table privileges absent, authenticated only SELECT/INSERT/UPDATE.
- Four reviewed policies: own SELECT, own INSERT, own UPDATE, restrictive MFA `aal2` for all.
- Automated anonymous production read probe returned HTTP 401.
- Two synthetic users enrolled TOTP and reached aal2, user-reported; this proves MFA setup, not cross-account authorization outcomes.

## Sanitized reviewer submission format

For each entry, report *only*: `AUTH-ID | PASS/FAIL/INCONCLUSIVE | aal1/aal2/anonymous | affected/returned row count or SQLSTATE | date/time | isolated project`. Do not include test account identifiers. Missing or inconclusive entries remain open; do not silently mark PASS.

If a test unexpectedly succeeds, stop, do not enter protected data, and escalate before further live-account integrations.

## Signoff criteria

A designated reviewer must confirm: (1) all expected denies and allowed operations were tested; (2) A/B bidirectional isolation and C-target INSERT were meaningful, not PK/FK false positives; (3) evidence comes from the disposable lab; (4) production RLS was not modified; (5) any differences between lab configuration and production have been assessed. Close the evidence item only after results are archived and independently reviewed.

This ledger is intentionally **not** signed or represented as a completed security assessment.
