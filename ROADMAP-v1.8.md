# Chief of Staff — Version 1.8 roadmap

Status: **Increment 1 implemented; user browser validation pending** (December 10, 2026).

Version 1.7 was completed with user-confirmed functional and accessibility checks. Version 1.8 focuses on proactive personal planning using existing *synthetic* records. The feature roadmap is proposed and may be refined after the first increment.

## 1.8.1 — Daily priorities overview

Added **Daily priorities** to the dashboard sidebar. The page aggregates data already stored in the current workspace, without changing the schema:

- **Needs attention:** overdue and due-today uncompleted tasks, email follow-ups, grant/project deadlines, untransferred meeting actions, and report deadlines/recommendations.
- **Today’s schedule:** manually entered local calendar events and planned work blocks, sorted by time; this is **not a live Google Calendar sync**.
- **Next 7 days:** upcoming commitments dated later than today but within seven days.
- **High-priority items without deadlines:** important undated tasks and meeting actions.
- Direct buttons open the source meeting/report or existing task, follow-up, grant, calendar event or planned work block.
- Top links lead to Action Center and the Weekly planner.

All lists are calculated when the page renders; no background jobs, notifications, external account integrations or stored priority snapshots. The earlier Action Center remains available independently.

## Browser acceptance checklist (synthetic records only)

1. Open **Daily priorities** in the sidebar; confirm a synthetic task due today appears in **Needs attention**.
2. Create an overdue synthetic task and a task due within seven days; verify they appear in the correct sections and a completed task does not appear.
3. Create a manual synthetic calendar event and work block for today; verify both appear in **Today’s schedule** in time order.
4. Create a high-priority task without a deadline and confirm it appears in the undated priority section.
5. Open a task, follow-up, grant/project item, calendar event and work block from their respective buttons and verify the correct editing record is shown.
6. Open a meeting action or project-report recommendation using **Open source**; verify source navigation still works.
7. Refresh after saved synthetic changes; confirm records and date grouping persist. Check an empty workspace or empty section for reasonable messages.
8. Test keyboard navigation, a narrow/mobile viewport and 200% zoom. Reconfirm MFA, locking and disabled private JSON imports.

## 1.8.1 browser acceptance results — December 10, 2026

**User-reported: 8/8 PASS**, using synthetic data:

- A task due today appeared under Needs attention.
- Overdue tasks and tasks due within seven days appeared in their correct sections.
- Manually created calendar events and work blocks appeared in today's schedule in chronological order.
- A high-priority task without a deadline appeared in its dedicated section.
- Open item navigated to the expected task, event, follow-up or work block.
- Open source navigated to the correct meeting or project report.
- Saving and refreshing preserved records and date grouping.
- The page was usable on mobile, with keyboard navigation, and at 200% browser zoom.

All eight cases were confirmed by the user. These are manual browser acceptance results, not an independent accessibility certification or security audit. **Version 1.8.1 browser acceptance is complete.**

## 1.8.2 — Weekly planning and commitment visibility

**Implemented; browser acceptance pending.** The existing Weekly planner now shows a per-day list of *dated* commitments beneath its manually entered work blocks. These include unfinished tasks, email follow-ups, grant deadlines, local calendar events, untransferred meeting actions, and project-report deadlines/recommendations. Previously converted action items are shown once as tasks instead of repeated from their source.

The main Overview retains the compact work-block planner; the detailed commitments appear when opening **Weekly planner** directly. A commitment can open its editable source. For unfinished tasks, the **Plan time** button opens a prefilled work-block form for the selected day; **no block is saved until the user presses Save**. Navigation now includes **Current week** as well as Previous/Next. All commitment lists are calculated from existing records; there are no new database fields, permissions or automatic calendar integrations.

### Synthetic browser acceptance checks

1. Open Weekly planner and confirm synthetic tasks due during the selected week appear on the appropriate day, while completed tasks are excluded.
2. Add an email follow-up, manual calendar event, and grant deadline during that week; confirm each is shown on its date.
3. Add a synthetic meeting action and a project-report recommendation with a deadline; confirm navigation back to their sources.
4. Convert a meeting action into a task; confirm it appears **once** on the planner, not twice.
5. Select **Plan time** on a task. Confirm its name and selected day populate the new work-block form. Cancel without saving and confirm no block appears.
6. Repeat **Plan time**, enter a time and Save; confirm a work block appears, and the original task deadline remains unchanged.
7. Use Previous, Next, and Current week; confirm the displayed date range and commitments update correctly.
8. Verify keyboard access, mobile/narrow display, persistence after refreshing, and that MFA/inactivity lock/private-import restrictions remain intact.

The offline functional regression suite now includes weekly-planner date filtering, source navigation, duplicate prevention, compact overview behavior and output escaping. These tests do not replace the manual browser checks.

## 1.8.2 browser acceptance results — December 10, 2026

**User-reported: 8/8 PASS**, using synthetic records:

- Tasks and other commitments appeared on the correct week day.
- Completed tasks did not appear among upcoming commitments.
- Meeting actions and project-report recommendations linked to their source records.
- Converted meeting actions appeared exactly once.
- **Plan time** prefilled the work-block form with the correct task name and day.
- Canceling Plan time created no work block; saving created a block without changing the task deadline.
- Previous, Next and Current week navigation worked correctly.
- Weekly Planner remained usable on mobile and with keyboard navigation.

These are user-confirmed manual browser checks, not an independent accessibility certification. **Version 1.8.2 acceptance is complete.** No private data, schema change or new API permissions were needed.

## 1.8.3 — Faster follow-through across planning views

**Implemented; synthetic browser acceptance pending.** Version 1.8.3 adds a direct **Complete task** action for open task entries in Daily priorities, Action Center and the full Weekly planner. The action requires explicit confirmation, honors the existing ready/conflict-blocked checks, and updates the original task and completion date instead of creating another record. The task disappears from open-commitment lists once completed.

**Plan time** now records an optional `taskId` reference on *newly saved* work blocks, so the Weekly planner can display which task a scheduled work block relates to. Daily priorities and Action Center show a planned-block count for linked tasks. Existing unlinked work blocks remain valid. A linked block stays on the planner after its task is completed and remains separately editable; completion does not delete planned time or change deadlines. Creating a work block still requires the user to press **Save**, and cancel or signout clears the unsaved source link. This is a backward-compatible optional workspace JSON property, not a new database column or migration.

### Synthetic browser acceptance checks

1. Create an unfinished synthetic task with a deadline. Open Daily priorities, Action Center and Weekly planner; confirm the task has a **Complete task** action in the relevant views.
2. In Daily priorities select **Plan time** for the synthetic task. Cancel the form and confirm no work block is created.
3. Repeat **Plan time**, choose a time and Save. Verify a work block appears in Weekly planner with its source task label, and that the original deadline remains unchanged.
4. Verify the source task shows its linked planned-block count in Daily priorities and Action Center, including after saving and refreshing.
5. Select **Complete task**, confirm the prompt, and verify the original task is completed and disappears from open priority lists and weekly due-commitment lists.
6. Confirm the linked work block remains on the planner after task completion and can still be opened for editing.
7. Verify the completion confirmation can be canceled without changing a task; confirm other existing task/follow-up/source navigation remains intact.
8. Check mobile layout and keyboard navigation. Confirm existing MFA, inactivity lock and disabled private JSON imports remain unchanged.

The offline synthetic regression suite has been expanded to test completion and linked-block behavior. It is not an end-to-end browser test or a formal security audit.

## 1.8.3 browser acceptance results — December 10, 2026

**User-reported: 8/8 PASS**, using synthetic-only test records:

- Complete task buttons appeared in Daily Priorities, Action Center and Weekly Planner.
- Plan time opened a prefilled form; Cancel created no work block.
- Saving a work block linked it to its source task without changing the original deadline.
- Daily Priorities and Action Center displayed the linked planned-block count.
- Complete task required confirmation and removed completed tasks from open commitments.
- Linked work blocks remained in Weekly Planner after task completion.
- Canceling task completion left the task unchanged.
- Mobile layout, keyboard navigation, MFA and disabled private imports continued to work.

These are **user-confirmed manual browser checks**, not an independent security or accessibility certification. Together with the previously passing 22-case offline synthetic regression suite, the planned Version 1.8.3 acceptance checks are complete. Version 1.8.4 final regression review remains the next milestone; V1.5 security-review evidence gaps and institutional authorization requirements remain open separately.

## 1.8.4 — Final quality-assurance regression

**Automated implementation complete; manual browser sign-off pending (December 10, 2026).**

Extended the offline, synthetic Node regression suite from 22 to **30 cases** to cover cross-view task completion, canceled confirmations, retention of linked blocks, prevention of duplicate source conversions after a task has been completed, handling of missing task references, escaped linked-task labels, read-only rendering, and key application security invariants. GitHub Actions **run 48674827333 passed** (30/30). Secret scanning also passed for this commit. The continuous test workflow is now labeled **Version 1.8 Functional Regression**, while retaining its existing file path and triggers.

### Manual browser sign-off checklist (synthetic data only)

1. Recheck Daily priorities, Action Center and Weekly planner with several dated, undated and completed synthetic tasks. Confirm due dates and correct counts across all three views.
2. Create a synthetic task, schedule a linked work block, refresh, and confirm the link and planned-block count persist. Edit the work block to confirm source linkage is retained.
3. Cancel a task completion prompt; confirm the task remains open and no date/status is changed. Then complete it and confirm it disappears from each open-items view.
4. Confirm completed tasks still retain their linked work blocks, and that those blocks remain editable in Weekly planner even if the source task is removed.
5. Convert meeting and report actions to tasks; confirm duplicate prevention before and after task completion.
6. Check navigation and editing of task, grant, follow-up, event, work block, meeting and project report records. Check empty states.
7. Test the latest app at mobile/narrow width, keyboard-only, and 200% zoom, looking for clipping, focus and dialog problems.
8. Sign out and sign back in to verify MFA. Confirm inactivity lock and private JSON import refusal. Do **not** intentionally induce production cloud conflicts or upload protected institutional data.

**Release scope:** This pass adds automated QA coverage, not new features or database changes. The static GitHub Pages deployment and standard security workflows are separately tracked; manual checks are still needed before marking Version 1.8 fully accepted.

**Security qualification:** These tests do not constitute a penetration test, accessibility certification or university authorization to use protected records. The Version 1.5 security review still needs documented per-case authenticated API/RLS test evidence. Private institutional data imports remain disabled.

## 1.8.4 manual acceptance results — December 10, 2026

**User-reported: 8/8 PASS**, testing synthetic data:

- Daily Priorities, Action Center and Weekly Planner showed consistent open tasks and deadlines.
- Linked work blocks and task relationships persisted through saving and refreshing.
- Canceling task completion left the task unchanged; confirming completion removed it from open views.
- Completed tasks retained editable linked work blocks.
- Converted meeting and project-report actions did not generate duplicates, even after completion.
- Navigation to tasks, follow-ups, grants, events, meetings and reports continued to work.
- Mobile layout, keyboard navigation and 200% browser zoom worked.
- MFA, inactivity locking and disabled private workspace imports remained enforced.

**Version 1.8 planned development and acceptance testing complete:** 8/8 checks for each of 1.8.1, 1.8.2, 1.8.3 and 1.8.4 were user-confirmed, and the 30-case offline synthetic functional regression suite passed. These are user-reported browser tests, not independent penetration testing or formal accessibility certification. The outstanding Version 1.5 authenticated authorization/RLS evidence and formal university approval for protected data remain separate, open requirements.

## Automated regression

The offline synthetic Node test suite in [security/action-center-regression.test.cjs](security/action-center-regression.test.cjs) now includes daily overview coverage: due dates, calendar blocks, source navigation, empty/undated handling and safe escaping. It runs through the existing GitHub-hosted functional regression workflow without Supabase credentials or network requests.

## Possible subsequent increments

- **1.8.2 Weekly planning support:** clearer upcoming-week commitments and scheduling affordances without automatic changes.
- **1.8.3 Review and refinement:** reduce duplicated actions, improve clarity across the daily overview and Action Center, and incorporate user findings.
- **1.8.4 Final QA:** formalize offline regression cases and perform manual mobile/accessibility/security checks.

These subsequent increments are proposals, not pre-approved requirements.

## Security constraints

**Synthetic data only.** No protected institutional or university data may be entered, migrated, imported or synchronized pending formal authorization. JSON workspace imports remain disabled. No database migration, new privilege, service-role key, external AI API, or automatic Gmail/Calendar integration is authorized. Continue enforcing `aal2`, RLS ownership, strict CSP and optimistic concurrency. Carryover detailed authenticated API test evidence from Version 1.5.5 is still outstanding in the formal audit record.
