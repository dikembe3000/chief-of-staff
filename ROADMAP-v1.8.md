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

## Automated regression

The offline synthetic Node test suite in [security/action-center-regression.test.cjs](security/action-center-regression.test.cjs) now includes daily overview coverage: due dates, calendar blocks, source navigation, empty/undated handling and safe escaping. It runs through the existing GitHub-hosted functional regression workflow without Supabase credentials or network requests.

## Possible subsequent increments

- **1.8.2 Weekly planning support:** clearer upcoming-week commitments and scheduling affordances without automatic changes.
- **1.8.3 Review and refinement:** reduce duplicated actions, improve clarity across the daily overview and Action Center, and incorporate user findings.
- **1.8.4 Final QA:** formalize offline regression cases and perform manual mobile/accessibility/security checks.

These subsequent increments are proposals, not pre-approved requirements.

## Security constraints

**Synthetic data only.** No protected institutional or university data may be entered, migrated, imported or synchronized pending formal authorization. JSON workspace imports remain disabled. No database migration, new privilege, service-role key, external AI API, or automatic Gmail/Calendar integration is authorized. Continue enforcing `aal2`, RLS ownership, strict CSP and optimistic concurrency. Carryover detailed authenticated API test evidence from Version 1.5.5 is still outstanding in the formal audit record.
