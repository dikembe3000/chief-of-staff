# Chief of Staff — Version 1.7 planning draft

Status: **Increment 1 implemented for synthetic-data testing** (2026-12-09). Remaining priorities are proposals, not yet approved requirements.

## Starting point

Version 1.6 already contains tasks, weekly planner/calendar, reporting hub, recurring tasks, AI-assisted manual meeting management, editorial standards, reviews and analytics. V1.5 security hardened the existing static GitHub Pages/Supabase architecture. Do not rebuild these modules under a different name or alter schema before the feature priorities are settled.

## Increment 1 — Action Center implementation

Added a **read-only Action Center** navigation entry in `app.js`, backed by the existing task, email follow-up, grant/project, meeting action and project report arrays. Items group by overdue, today, next seven days, later and unscheduled. Each entry navigates to its originating module. No schema migration, new database privilege or new API dependency. The UI does not change underlying records or import private data.

Manual verification is still needed: open the new navigation item, inspect the empty state; create synthetic tasks and follow-ups with past/today/future/no dates and confirm each group; add a synthetic meeting action and reporting deadline; verify source buttons return to the expected module; confirm changes save and reload, and test on narrow screens. Automated syntax, security checks and GitHub Pages deployment should be reviewed after the commit.

## Increment 2 — linked source-to-task conversion

Implemented in `app.js`:

- The Action Center now lists outstanding *individual* project-report recommendations in addition to project report deadlines, and offers a user-confirmed **Add to tasks** control for meeting actions and report recommendations.
- Each converted task retains its source type/record ID and original action ID or report-line index. Source buttons in Task Manager return to the correct meeting or project report; project reports auto-expand on navigation.
- Both source modules honor the source-link duplicate check; preexisting meeting transfer markers remain supported for backward compatibility.
- Conversion uses existing workspace JSON, existing `aal2` authentication, and existing cloud save/version controls. No SQL migration, permissions change or external API integration.

### Synthetic browser acceptance checks

1. Create a synthetic meeting, add a synthetic action with a due date, and confirm the Action Center shows it in the correct date group.
2. Click **Add to tasks**, confirm the prompt, verify exactly one task appears in Task Manager with its due date. Confirm the meeting action is marked Added, and the duplicate conversion control disappears.
3. Click **Open source** on the converted task and verify the matching meeting opens.
4. Create a synthetic reporting project and report with a due date and two recommended tasks on separate lines. Convert one recommendation from the Action Center and one using the Project Reporting Hub. Confirm both appear exactly once and keep the report deadline.
5. Click **Open source** for each converted report task; the correct report should open.
6. Refresh after a cloud save, confirm links and duplicate markers persist. Revisit Action Center and check all deadline groups.
7. Check a synthetic task with no source still navigates to Task Manager normally and that original task completion/editing still works.
8. Confirm no private workspace imports are permitted and the existing security checks pass.

## Increment 2 browser acceptance results — December 10, 2026

**User-reported: 7/7 PASS.** The following checks were completed using synthetic data:

- Created a synthetic meeting action with a deadline.
- Found the action in Action Center and converted it to a task.
- Confirmed a single task with the correct deadline (duplicate prevention).
- Followed the source link to the original meeting.
- Created a synthetic project report with recommendations.
- Converted a report recommendation and confirmed its source link and deadline.
- Refreshed after saving and confirmed persistence of links and duplicate protections.

These are **user-confirmed interactive results**, not automated browser-test evidence. No production data import or database migration was needed.

## Increment 3 — workflow and navigation refinements (implemented; browser acceptance pending)

The Action Center now offers an in-memory search of titles and sources, filters by source and deadline group, a high-priority-only toggle, and a clear-filters action. High-priority tasks sort first within each deadline category. The open-item button takes task, email follow-up and grant/project items directly to their existing edit dialog. Existing meeting and report source links continue to open their originating records. None of these view filters alter the workspace JSON or change RLS/database configuration.

### Synthetic acceptance checks

1. In Action Center, select **Task manager** as Source and confirm only tasks remain; use **Clear filters** to reset.
2. Select **Overdue**, **Today**, **Next 7 days**, **Later**, and **No deadline** in turn using synthetic items and verify date grouping.
3. Enable **High priority only** and confirm normal-priority tasks are hidden; disable and confirm they return.
4. Search for part of a synthetic task title, then select a different source filter and confirm both constraints work.
5. Choose **Open item** for a task, an email follow-up and a grant/project, and verify the correct existing item opens for editing without changing its content.
6. Choose **Open source** for a meeting and a report recommendation, verifying source navigation still works.
7. Confirm converted meeting/report items still show once and their source links persist after reload.
8. Confirm that a blank workspace shows sensible empty-state messages and that filters reset on signout.
9. Recheck the Action Center on a narrow viewport and confirm existing MFA, conflict handling, and private-import restrictions remain intact.

## Increment 3 browser acceptance results — December 10, 2026

**User-reported: 8/8 PASS.** Confirmed with synthetic data:

- Source filtering displayed only matching items.
- Deadline-category filtering displayed the expected records.
- High-priority-only filtering excluded normal-priority items.
- Search returned the expected synthetic task.
- Open item navigated to an existing task or follow-up for editing.
- Linked meetings and project reports opened their source records.
- Clear filters restored all items.
- Refresh preserved existing task links and deadlines.

This is user-confirmed browser acceptance evidence, not an independent automated browser test. No data migration or production security-policy change was required.

## Increment 4 — automated quality assurance (implemented)

Implemented `security/action-center-regression.test.cjs` and the GitHub-hosted `.github/workflows/v1.7-functional-regression.yml` workflow. It runs the selected production Action Center, task-origin and transfer functions in an offline Node VM using synthetic fixtures only; no Supabase connection, account tokens, or production data are involved. The workflow runs on relevant pushes, weekly and on manual dispatch.

**Nine automated test cases cover:**

- ISO deadline grouping (overdue, today, week ahead, later, no deadline)
- Date-filter correctness without changing stored state
- Combined source, priority and search filtering
- Empty workspace behavior
- Meeting conversion, linking and duplicate prevention
- Project-report conversion and source/index preservation
- Source navigation for meetings and reports
- Escaping potentially unsafe user-entered task titles
- Blocking transfers when the workspace is locked or conflict-blocked

GitHub Actions **run 48610382190 passed** after an initial regression-assertion error was corrected. The production app did not need a functional change for this fix.

### Remaining manual browser acceptance checks

1. Open Action Center on a desktop screen and a narrow/mobile-size browser; confirm there is no horizontal clipping and actions remain usable.
2. Navigate with keyboard only (Tab, Shift+Tab, Enter, Space): verify navigation, filters, checkboxes, links and dialogs show visible focus and operate as expected.
3. Use browser zoom at 200%, confirming all navigation and edit controls remain accessible.
4. Use synthetic-only records to test task add/edit/complete, recurring tasks, calendar navigation, meeting/report conversion, search/filter and cloud persistence across refresh.
5. Sign out and sign in, confirming MFA still gates workspace access and Action Center filters reset.
6. Verify rejected private JSON import, correct inactivity lock behavior and safe conflict recovery. Avoid inducing conflicts with data you cannot afford to lose.
7. Confirm plaintext backup exports are understood and stored securely; never paste them into GitHub or chat.

This automated suite is *not* a full end-to-end test or accessibility certification. The V1.5.6 security review and its incomplete detailed authenticated API evidence remain separate release-gate considerations.

## Increment 4 manual quality-assurance results — December 10, 2026

**User-reported: 7/7 PASS**, using synthetic test data:

- Desktop and narrow/mobile display showed no horizontal clipping.
- Keyboard navigation worked with Tab, Shift+Tab, Enter, and Space.
- Browser controls remained usable at 200% zoom.
- Tasks, recurring items, meeting actions, and reporting links worked correctly.
- Edits persisted after saving and reloading.
- Signout/login required MFA again and reset Action Center filters.
- Private JSON imports remained blocked and inactivity locking worked.

Together with the previously recorded **9/9 passing automated offline regression tests** (GitHub Actions run 48610382190), this closes the planned Version 1.7.4 acceptance checks. These browser checks are **user-confirmed**, not an independent accessibility audit or production penetration test. All planned V1.7 feature and QA increments have passed their respective user acceptance checks. Follow-up findings from the Version 1.5.6 security review, including archival of detailed authenticated API authorization evidence and formal university authorization before protected data use, remain open and are not waived.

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
