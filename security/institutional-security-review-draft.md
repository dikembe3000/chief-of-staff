# Chief of Staff — Institutional Security and Deployment Review (DRAFT)

**Prepared:** December 10, 2026 (Pacific)  
**Assessment status:** **PRE-SUBMISSION DRAFT — evidence gaps open; NOT approved for protected institutional data**  
**Scope:** Chief of Staff v1.9.1 architecture and implementation, static web frontend and Supabase cloud workspace; future university Google Workspace integration as a proposal.  
**Sources:** Current public repository, documented CI runs, user-reported synthetic browser tests, existing Supabase configuration inspection and anonymous API probe. No security assessor has independently certified this report. No institutional or Google account contents were retrieved to prepare it.

## 1. Executive summary

Chief of Staff is a personally operated, browser-based productivity application hosted through public-source GitHub Pages with Supabase authentication and a JSON workspace table. The project consolidates tasks, deadlines, daily priorities, weekly planning, project reports, meeting actions and reviewed follow-ups. Development through version 1.8 passed its planned user-reported synthetic acceptance checks and an offline automated regression suite. The v1.9 integration preview is **synthetic-only**. The ChatGPT-assisted Calendar briefing workflow in v1.9.1 operates separately from the website, requiring user review and remaining subject to the institution's permitted-use policy.

The existing deployment is appropriate **only for synthetic testing** until the university approves the intended data classifications and integration design. Two release blockers for a protected-data authorization claim remain: **(a)** sanitized, per-case authenticated AAL1/AAL2 and cross-account API authorization outcomes have not been archived; **(b)** university-specific Google Workspace, protected-data, risk, operational and retention requirements have not been reviewed and approved. Additional defense-in-depth and operational findings are listed below.

## 2. System boundaries and data flows

| Component | Role | Data handled / security boundary |
|---|---|---|
| GitHub Pages (public repository) | Serves static HTML, CSS, JavaScript and local Supabase SDK | No secrets should be shipped in source; same-origin script CSP; repository is publicly readable |
| Supabase Auth | Password and TOTP authentication, access-token issuance | Application checks MFA assurance `aal2`; user sessions and access tokens remain a browser security concern |
| Supabase `public.workspaces` | One JSON workspace row per authenticated user, revision-controlled saves | Ownership and restrictive `aal2` RLS should enforce isolation; authenticated SELECT/INSERT/UPDATE only; no anon table privileges |
| Browser workspace | Task, calendar, meeting and project UI; manual backups | Dynamic HTML rendering; plaintext export; legacy localStorage recovery; potential shared-device and retention issues |
| Open-Meteo / Google Fonts | External weather/theme and font resources | CSP allows these origins; assess external metadata/privacy exposure |
| Google Workspace preview (v1.9.0) | Demonstrates Calendar and Gmail-style records | Locally generated synthetic examples only; no Google API, tokens or account connection |
| ChatGPT Calendar (Option A) | Separate, user-controlled ChatGPT connection for possible high-level briefing | **Not part of Chief of Staff OAuth**. No automatic copy into Supabase; access/use subject to institutional ChatGPT policy |
| Proposed direct Google OAuth (Option B) | Separate future integration | **Not implemented/authorized**. Needs approved OAuth client, narrowed scopes, token handling, account policy and Google Workspace review |

**No protected university calendar content has been transferred into Chief of Staff as part of this review.** The application uses separate Google and Supabase authorization boundaries. A successful institutional ChatGPT Google Calendar connection does not authorize the public GitHub Pages application to read the same account.

## 3. Verified or documented controls

| Control | Evidence basis | Current status |
|---|---|---|
| Production RLS enabled; anon has no workspace table privileges; authenticated only SELECT/INSERT/UPDATE | Earlier user-executed read-only SQL and reviewed policies | **Configuration verified (historical/user-reported)** |
| Production restrictive MFA policy and per-user ownership policies | Reviewed policy definitions | **Configuration reviewed**, detailed live API evidence pending |
| Anonymous production REST SELECT denied (HTTP 401) | GitHub Actions anonymous API probe | **Passed** |
| MFA enrollment for two isolated synthetic users | User-reported TOTP enrollment at `aal2` | **User-reported PASS; not proof of API isolation** |
| Same-origin scripts, restricted CSP object/base URI | Current `index.html` and security baseline workflow | **Source / CI check PASS** |
| Locally vendored Supabase library with pinned checksum and license | Version 1.5.6 review, recurring workflow | **PASS at review**, changes require coordinated update |
| Private JSON import refuses changes | Current application code; repeated user browser checks | **PASS (source/user-reported)** |
| Optimistic revision-based cloud writes | Application code (revision and blocked-on-conflict handling) | **Implemented; production conflict recovery not exhaustively tested** |
| Source-linked task conversion and no duplicates | v1.7/1.8 browser checks and synthetic tests | **PASS for tested synthetic scenarios** |
| v1.8 functional regression | 30-case synthetic Node suite | **PASS** |
| v1.9 preview tests | 6-case offline synthetic module tests | **PASS** |
| Secret scanning and continuous dependency checks | GitHub Actions | **PASS on inspected runs** |
| Narrow screen, keyboard, 200% zoom, MFA and lock | Repeated user-reported synthetic browser checks | **PASS (user-reported)** |

## 4. Open security findings and disposition

| ID | Severity / priority | Finding | Remediation or evidence needed | Status |
|---|---|---|---|---|
| SEC-01 | **Release blocker** | Missing archived authenticated API AAL1/AAL2 and cross-account authorization case results | Execute and record matrix in [authorization-evidence-ledger.md](authorization-evidence-ledger.md), including meaningful C-target INSERT and bidirectional A/B checks, then reviewer signoff | **OPEN** |
| SEC-02 | **Release blocker for institutional use** | No institution-specific data and Google OAuth authorization | Institutional security/privacy and Workspace administrator approval, including allowed data categories and direct OAuth scopes | **OPEN** |
| SEC-03 | High | Dynamic `innerHTML` rendering needs full sink-to-source audit | Review every interpolation/sink and unsafe-string path; test untrusted values/IDs, including calendar, meetings and reports; prioritize external data boundary | **OPEN** |
| SEC-04 | High | Plaintext backups, legacy browser storage and session persistence need a formal data handling policy | Document encryption, sharing, retention/deletion, managed-device eligibility, browser controls and incident response | **OPEN** |
| SEC-05 | High | No end-user password recovery; MFA factor replacement is an administrator-led process | Define identity verification, lost-factor recovery, account provisioning/deprovisioning and ownership contacts | **OPEN** |
| SEC-06 | Medium | External requests to Google Fonts/Open-Meteo | Verify privacy/security approvals or replace with approved local resources where necessary | **OPEN** |
| SEC-07 | Medium | Dependency drift and several Dependabot PRs | Review compatibility, security advisories and vendored SDK checksum in dedicated tests; don't merge blindly | **OPEN** |
| SEC-08 | Low / usability | Import JSON remains visible but refused | Remove/disable misleading control while preserving hard denial; run browser regression | **OPEN** |
| SEC-09 | High for direct Google OAuth | OAuth/token model not implemented or approved | Separate approved test Google account, OAuth client, minimal Calendar scope, token expiry/revocation, CSP updates and no unapproved token persistence | **OPEN** |
| SEC-10 | Medium | Full cloud conflict and restoration drills lack archived repeatable evidence | Conduct isolated synthetic recovery tests and document successful restore/rollback procedures | **OPEN** |

**Classification note:** Priorities represent proposed review triage, not institutional impact ratings or a formal penetration-test finding.

## 5. Authorization validation plan

Use the disposable, isolated Supabase project only, matching the reviewed production policies and grants. Record **the actual observation**, not whether a test button was clicked. Cover:
- Before MFA (`aal1`): own INSERT denied; after a real row exists, own SELECT and UPDATE denied/zero rows.
- After MFA (`aal2`): own INSERT, SELECT and UPDATE each return the expected row.
- Accounts A/B: both directions of cross-account SELECT and UPDATE are zero-row/denied.
- Account C (valid synthetic Auth account with no workspace row): A cannot INSERT a row for C; **RLS/permission denial** must be the cause. Duplicate-key / missing-FK failures are inconclusive.
- DELETE remains denied even for the authenticated row owner.
- Anonymous and signed-out access denied.

The complete matrix, expected observations and sanitized evidence format are in [authorization-evidence-ledger.md](authorization-evidence-ledger.md). This review **does not mark these cases complete**. The existing lab supports user-operated synthetic tests without sharing credentials. Never run the isolated setup SQL on production.

## 6. Google Workspace deployment plan

**Option A — Existing ChatGPT connector:** Use a manually invoked, privacy-conscious briefing request in ChatGPT. Even when Google Calendar is accessible within ChatGPT, do not assume an institution-wide authorization to read/process all events, or permission to transfer details into the Chief of Staff app. The dashboard provides a copyable safe request and synthetic examples; it does not retrieve or store live data.

**Option B — Future direct app integration:** After institutional approval, register a separate Google OAuth application in a separate test environment with synthetic accounts. Begin with the least-privileged Calendar read-only access permitted by Google Workspace admin policy. Evaluate whether a server-side authorization-code/PKCE design is required by university policy; never ship confidential client secrets in the GitHub Pages app. No refresh/access tokens or event contents should be added to the existing JSON workspace by default. Review revocation, session expiry, account boundaries, CSP and data retention. Gmail should remain a **separate later approval gate**, because its API scope classifications are more restrictive.

## 7. Recommended approval gates

**Gate A — Synthetic release candidate:** Freeze features, pass automated builds/scans and manual regressions; clean up misleading controls and documentation; test synthetic recovery. This gate enables **synthetic-only** deployment, not institutional data processing.

**Gate B — Security evidence completeness:** Close SEC-01 with per-case isolated client evidence and reviewer signoff; complete SEC-03 and the relevant operational controls (SEC-04/05/07/10). Do not label unresolved controls certified.

**Gate C — Institutional authorization:** Obtain written signoff addressing the exact data categories, access groups, Google Workspace OAuth scopes, ChatGPT connector permitted uses, third-party processing, privacy and retention policies, and a contact for incident response and lifecycle management.

**Gate D — Controlled direct integration:** Separate OAuth test tenant and synthetic end-to-end tests; only then consider enabling approved read-only Calendar data on a designated host. Deploy with logging, revocation and rollback plans. Gmail requires its own review.

## 8. Assumptions, evidence limitations and approval record

- No independent penetration test, formal accessibility audit, or institutional privacy approval has been performed by this project review.
- Existing functional tests use synthetic fixtures, not full browser automation of all flows.
- GitHub Actions and user-reported checks demonstrate selected controls but cannot guarantee confidentiality, availability or error-free operation.
- Detailed RLS API verification is still **pending**, despite previous qualitative "all good" feedback.
- This report does not authorize storing protected institutional records or turning on university Google Calendar OAuth.

| Review role | Reviewer | Date | Status |
|---|---|---|---|
| Project owner | To be assigned | — | Pending |
| Security/IT | To be assigned | — | Pending |
| Privacy / data stewardship | To be assigned | — | Pending |
| Google Workspace administrator | To be assigned | — | Pending |
| Deployment authority | To be assigned | — | Pending |

**Disposition:** Suitable as a **draft submission packet**, but not a signed security clearance. The authorization ledger and operational findings must be addressed before seeking approval to handle protected institutional information.
