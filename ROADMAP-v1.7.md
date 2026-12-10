# Chief of Staff — Version 1.7 planning draft

Status: **Increment 1 implemented for synthetic-data testing** (2026-12-09). Remaining priorities are proposals, not yet approved requirements.

## Starting point

Version 1.6 already contains tasks, weekly planner/calendar, reporting hub, recurring tasks, AI-assisted manual meeting management, editorial standards, reviews and analytics. V1.5 security hardened the existing static GitHub Pages/Supabase architecture. Do not rebuild these modules under a different name or alter schema before the feature priorities are settled.

## Increment 1 — Action Center implementation

Added a **read-only Action Center** navigation entry in `app.js`, backed by the existing task, email follow-up, grant/project, meeting action and project report arrays. Items group by overdue, today, next seven days, later and unscheduled. Each entry navigates to its originating module. No schema migration, new database privilege or new API dependency. The UI does not change underlying records or import private data.

Manual verification is still needed: open the new navigation item, inspect the empty state; create synthetic tasks and follow-ups with past/today/future/no dates and confirm each group; add a synthetic meeting action and reporting deadline; verify source buttons return to the expected module; confirm changes save and reload, and test on narrow screens. Automated syntax, security checks and GitHub Pages deployment should be reviewed after the commit.

## Candidate priorities for Version 1.7

1. **Integrated action center (implemented; awaiting browser regression).** One synthetic-only view collects outstanding tasks, meeting action items, reporting deadlines and recurring obligations, with links to their existing modules. Avoid duplicate storage; derive from existing workspace arrays. Prioritize overdue, due today, this week and unscheduled items.
2. **Cross-module linking and follow-through.** Make it easy to convert synthetic meeting or project-report action items to tasks with an explicit confirmation and duplicate prevention. Preserve the origin link for navigation and history where formats already support it.
3. **Workflow improvements.** Clearer project and meeting navigation, search/filter, and more obvious conflict/recovery messaging; keep current accessibility and responsive layouts.
4. **Quality controls.** Extend browser regression checks for dashboard aggregation, duplicate prevention, auth/MFA gates, data validation, rendering and cloud save conflicts.

These are proposals awaiting user selection. Do **not** claim they were previously agreed.

## Design constraints (non-negotiable)

- Synthetic test data only; no protected institutional records until formal university approval.
- No private JSON/workspace imports; no direct access to Gmail/Calendar or privileged university systems.
- No service-role keys in public code or GitHub Actions; no new database privileges.
- Preserve RLS policies, `aal2` access, strict CSP, audited local Supabase SDK, and optimistic concurrency.
- Do not embed external AI services or introduce new permissions without separate review.
- Make no schema migration or irreversible change without a verified backup and separate review.

## Proposed acceptance criteria for increment 1

- Read-only action-center view aggregates existing tasks and dates from synthetic workspace records.
- Each item identifies its source module and has a safe way to navigate to the originating record; no private external data is fetched.
- Date grouping and deduplication work at week boundaries and with empty workspaces.
- No workspace JSON shape change needed to display the action center.
- Existing 18-case regression suite, secret scanning, dependency audit and security baseline remain passing.
- Manual responsive/accessibility checks on mobile-sized and desktop-sized browsers.

## Release steps

1. Select one V1.7 capability and write behavior-focused acceptance criteria.
2. Implement the smallest additive change, preferably without touching authentication or RLS.
3. Run GitHub-hosted checks and synthetic browser tests.
4. Document limits, obtain feedback, then implement the next increment.

## Carryover security evidence

The V1.5.6 review is documented in [security/v1.5.6-final-security-review.md](security/v1.5.6-final-security-review.md). User confirmed MFA enrollment and said API tests went well, but the audit record still lacks per-case sanitized AAL1/AAL2 and cross-account results. This evidence task remains open independent of V1.7 planning.
