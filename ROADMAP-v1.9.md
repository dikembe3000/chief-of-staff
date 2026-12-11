# Chief of Staff — Version 1.9: Google Workspace integration

Status: **1.9.0 synthetic-only integration preview implemented; real Google connection not authorized or configured.**

## Purpose and scope

The intended eventual account is a **university-managed Google Workspace account**. Development and testing must remain synthetic-only until formal university authorization for the specific data categories and integration is granted. The current app is public-source GitHub Pages with authenticated Supabase workspace storage and a restrictive AAL2 owner-access policy. Do not put Google client secrets, refresh tokens, OAuth credentials, private Gmail or Calendar records, or real institutional records in this repository, chat, or existing workspace JSON.

## 1.9.0 — Synthetic integration preview

- New **Google Workspace preview** sidebar page available after Chief of Staff sign-in.
- Static same-origin module `integration/google-workspace-preview.js` contains synthetic-only Calendar and Gmail sample data, adapter functions for Calendar event records and Gmail metadata headers, and safe length/cap limits.
- The Gmail preview includes only sender, subject, read/unread state and a synthetic identifier; no message bodies, attachments or live messages.
- Preview items are read-only, generated in browser memory, and isolated from the current Action Center, Daily Priorities, tasks, calendar events, Supabase storage, and cloud save.
- New synthetic tests `security/google-workspace-preview.test.cjs` run alongside the existing functional regression suite.
- The `script-src 'self'` CSP, existing authentication gates, RLS policies, and private workspace import ban are unchanged.
- **No OAuth flow, Google API call, live account connection, Gmail synchronization, or calendar synchronization has been enabled.** Google mail/calendar links in the sidebar remain simple outbound navigation.

## Architecture for a future authorized read-only connection

1. **Institutional authorization first.** Determine whether the university-managed Google Workspace domain permits third-party OAuth applications, what scopes and data classifications are allowed, and whether institution-admin approval, Google OAuth verification, security assessment, DPA/vendor review or retention rules apply. Do not use a live university account as a workaround.
2. **Dedicated separate development environment.** Use an institutionally approved or disposable non-university Google test tenant with solely synthetic emails/events, separate OAuth client registration and a clearly labeled test origin. Never reuse production Supabase workspace records as a token store or staging inbox.
3. **Read-only Calendar before Gmail.** Minimize scopes and show events as a separate external source; do not copy external records into workspace JSON, trigger actions, invite attendees, or create/edit events automatically. Handle time zones, all-day items, cancellations, recurrence, and pagination.
4. **Gmail needs stricter review.** Even read-only or metadata Gmail scopes can be restricted by Google. Start from the least permissible scope, with explicit user authorization and transparent account/data scope. Avoid message bodies, attachments and labels in production storage without separate approval.
5. **OAuth deployment design must be reviewed.** Use documented Google Identity Services OAuth authorization and token handling appropriate for the site architecture; consider whether a secured backend or browser-only short-lived, in-memory tokens is permissible. No client secret in the static bundle, no silent token persistence, no account-wide shared tokens. Recheck CSP, domain/redirect registration, signout and expiry/revocation behavior, and institution security requirements.
6. **Consent before action.** After future approval, treat read-only Google data as separate context; require confirmation before creating a local task. Use stable source IDs to prevent duplication, but do not copy real message text to the existing JSON workspace without authorization.
7. **Release gate.** Obtain institutional signoff, execute synthetic end-to-end OAuth/API regression in a disposable environment, document threat model, account lifecycle, access boundaries, consent, storage/retention, error handling, token revocation, and complete the existing V1.5 authenticated API/RLS evidence.

## Synthetic browser acceptance checklist for 1.9.0

1. Sign in with the existing synthetic-data workspace account and open **Google Workspace preview** from the sidebar.
2. Confirm the prominent **SIMULATED DATA ONLY** notice, and the absence of any Google Connect/Authorize control.
3. Confirm three synthetic Calendar event examples and two synthetic Gmail metadata rows display, with no actual Google account name, real email or institutional content.
4. Use the Daily Priorities, Weekly Planner and Action Center links; verify existing navigation and data are unchanged.
5. Refresh and confirm the preview remains available while no synthetic Gmail/Calendar record was persisted to tasks, events, or workspace JSON.
6. Confirm the existing MFA/inactivity lock and disabled private JSON import continue to work.
7. Verify keyboard navigation, mobile/narrow width and 200% browser zoom.
8. Confirm there were no requests to Gmail or Google Calendar APIs and no Google sign-in prompts (developer-tools Network tab optional).

## 1.9.1 — ChatGPT-assisted Calendar workflow and institutional security packet

**Implemented with a strict separation between ChatGPT and the dashboard.** The Google Workspace preview page provides a **Copy ChatGPT calendar briefing request** action and an Open ChatGPT link. The copied prompt asks ChatGPT to use its own Calendar connection only if institutionally permitted, provide a generalized planning summary, and avoid sensitive attendee names, event titles and descriptions. **No live Google data or authorization tokens are retrieved, transmitted or saved by Chief of Staff.** The dashboard's Daily Briefing continues to accept only synthetic or explicitly approved generalized information; copying real institutional content into Supabase is not allowed.

Security documentation prepared for institutional review:
- [Draft security and deployment assessment](security/institutional-security-review-draft.md)
- [Authentication/RLS test evidence ledger](security/authorization-evidence-ledger.md)
- [Isolated synthetic API test instructions](security/isolated-test-lab.md)
- [Version 1.5.6 baseline review](security/v1.5.6-final-security-review.md)

**Approval packet is not yet complete:** The evidence ledger deliberately leaves isolated AAL1/AAL2, cross-account authorization and cross-account INSERT outcomes pending until observed case by case. A documented XSS/dynamic-HTML review, account recovery and data-retention policy, and institutional Google OAuth scope/permission signoff also remain open. The Google Calendar connection in ChatGPT does not authorize the separate Chief of Staff OAuth application.

### Synthetic browser acceptance

1. Sign in with the synthetic Chief of Staff workspace and open Google Workspace preview.
2. Select **Copy ChatGPT calendar briefing request**; check that the copied text contains no workspace items, tokens, institutional calendar details or identifiers.
3. Open ChatGPT manually and, if authorized by institutional policy, submit the prompt using the existing ChatGPT connector. Otherwise test a fictional calendar example.
4. Confirm Chief of Staff made no Google API calls, loaded no live calendar information and wrote nothing to the Supabase workspace.
5. Confirm no institutional data was pasted into the Daily Briefing, and MFA, inactivity lock and private-import ban still work.

## 1.9.2 — ChatGPT-assisted weekly planning (Option A)

**Implemented for synthetic or institutionally permitted planning only.** The full Weekly planner and Google Workspace preview now offer **Copy ChatGPT weekly plan request**. This copies a static, privacy-conscious prompt to the clipboard and does not read or export workspace records, calendar events, OAuth tokens, or account identifiers. The user may run it in ChatGPT using the connected Calendar app only where institutional policy permits.

The prompt requests general busy/free periods, potential conflicts, and suggested focus blocks for Teaching, Administration, Research and Service. It instructs ChatGPT not to disclose sensitive event titles, attendees or other identifying details, make Google Calendar changes, or push information to Chief of Staff. Any work block entered into the dashboard remains **manual and synthetic or explicitly approved non-identifying data**. This is not real synchronization and does not imply institutional authorization.

### Version 2.0 — Direct Google Calendar integration (Option B, proposed and approval-gated)

After institutional security, privacy and Google Workspace administrator approval, propose a dedicated OAuth client for Chief of Staff, **read-only Calendar API access**, and an in-memory Google Calendar overlay for Daily Priorities and Weekly Planner. Implement refresh/expiration, revocation, scope minimization, recurring/all-day/time-zone events, privacy filters and source-aware deduplication. Google events must not automatically persist to Supabase, create or modify tasks, or update Calendar without explicit separately reviewed consent. Develop in an isolated environment with synthetic Google accounts first. Gmail is an independent and later approval gate due to different API scope and content risks.

### Synthetic 1.9.2 acceptance checks

1. On **Weekly planner**, find **Copy ChatGPT weekly plan request** and copy the request successfully.
2. In **Google Workspace preview**, find the same weekly planning option and its Version 2.0 notice.
3. Confirm the copied request contains general planning instructions only, not saved tasks, live events, attendee names, secrets or Google access tokens.
4. Confirm the prompt explicitly prohibits automatic Google Calendar changes and transfer to Chief of Staff.
5. Create a synthetic work block manually as a result of a fictional plan; verify that nothing is synchronized automatically.
6. Verify prior task/meeting scheduling, browser persistence, keyboard accessibility, mobile presentation, MFA and private import restrictions.

## 1.9.3 — Morning briefing to planner: temporary synthetic preview

**Implemented; interactive acceptance pending.** The existing morning Chief of Staff Briefing automation is currently **disabled** (last observed run: December 8, 2026). Its stored prompt includes next-seven-day calendar commitments, Gmail actions, top priorities, deadlines and proposed focus blocks. The existing automation output is **not** transferred into the Chief of Staff website. No institutional calendar, Gmail or briefing contents have been imported.

To safely test the presentation and workflow, a **Preview synthetic morning briefing** button is available in Google Workspace preview. It opens Weekly Planner and overlays **fictional briefing entries** (sample event, focus block and task) in memory. The Daily Briefing full page also presents fictional sample priorities while the preview is active. A **Clear sample preview** button removes the overlay, and signing out removes it as well. It is never assigned to the workspace state, saved to Supabase, used to create a task/event/block, or retained after page reload. The synthetic fixture is in `integration/google-workspace-preview.js`; supporting regression tests are in the existing functional suite.

### Browser acceptance checks

1. Open **Google Workspace preview**, choose **Preview synthetic morning briefing**, and confirm Weekly Planner shows entries clearly marked **SIMULATED — NOT SAVED**.
2. In **Daily briefing**, verify the same demonstration has a labeled sample headline and sample priorities separate from existing saved briefings.
3. Navigate weeks and return to the current week; only matching synthetic sample dates appear.
4. Verify local saved tasks/events/blocks remain unchanged and no sample items were automatically added to them.
5. Select **Clear sample preview**; confirm the sample entries disappear but existing workspace records remain intact.
6. Reload the app and sign out/in; confirm the sample overlay is gone. Check MFA and private import refusal continue to function.
7. Check mobile, keyboard navigation and 200% zoom.
8. Do **not** paste a real morning automation response containing protected university information into Chief of Staff. Actual data transfer remains an institutional approval-gated future integration.

**Future authorized design:** Prefer a well-defined, minimal briefing schema and explicitly reviewed per-field transfer to a separated data service over pasting unstructured email/calendar content into Supabase JSON. Define consent, source ID deduplication, conflict handling, retention, authorization and rollback before enabling live sync.

### 1.9.3 browser acceptance results — December 10, 2026

**User-reported: 6/6 PASS** on the synthetic morning-briefing preview:

- Opened Google Workspace preview and enabled the synthetic morning-briefing demonstration.
- Confirmed fictional events and focus blocks appeared on their correct Weekly Planner dates.
- Confirmed the sample headline and priorities appeared in Daily Briefing.
- Confirmed synthetic entries were visibly labeled as simulated and not saved.
- Cleared the preview without affecting existing workspace records.
- Confirmed refreshing or signing out removed the temporary preview.

These results verify the **synthetic-only preview workflow**; they do not verify importing a real ChatGPT automation response or connecting university Calendar/Gmail data to Chief of Staff. The existing morning briefing automation was observed disabled at the previous check; no schedule or connection permissions were changed. Institutional authorization, detailed AAL1/AAL2 isolated API evidence, and remaining application security review are still open.

## Constraints and known follow-ups

- V1.5.6 detailed isolated authenticated API evidence and a final dynamic HTML audit remain open.
- Existing integrations to Gmail and Calendar are **not live connections**; this project does not have institutional approval for protected account content.
- Review and upgrade pinned dependencies and their hash audits deliberately, not by blind merge.
