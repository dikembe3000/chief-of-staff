# Chief of Staff

Static GitHub Pages dashboard with Supabase authentication and JSON workspace storage. The repository is public; never commit workspace backups, passwords, secret keys or service-role credentials. The browser publishable key is intentionally public.

## Security

Password and TOTP MFA are required by the application. Database row-level security must independently enforce ownership and aal2. Authenticated table privileges should be limited to SELECT, INSERT and UPDATE; anonymous access must be denied. The browser uses a CSP and separate app.js. Supabase JS 2.89.0 is hosted locally at `vendor/supabase.js` with its MIT license in `vendor/LICENSE`; its checksum is checked in a read-only scheduled GitHub Actions audit. JavaScript is restricted to same-origin loading by the Content Security Policy. Google Fonts and Open-Meteo remain external services.

The inactivity timeout defaults to 30 minutes and can be adjusted per browser session. Save or export changes before leaving the workspace unattended. Backups are plaintext and must be stored securely. Legacy browser backup export requires authenticated workspace access in the UI; legacy localStorage is not encrypted and remains accessible to the browser owner.

## Data management

Use synthetic records only pending university authorization. Private JSON imports and automatic migration are disabled. Do not enter protected student, personnel, research, financial or medical records. Gmail and Calendar are links only.

## Recovery

Keep secure backups of credentials and authenticator access. Use the Supabase administrator account to review recovery options and MFA factors after verifying identity. Do not disable database MFA enforcement. Self-service password recovery is not implemented.

## Verification

User-reported tests passed for anonymous read denial, simulated aal1/aal2 read controls, least-privilege grants, MFA and cross-browser persistence. Automated dependency and secrets scans passed in Version 1.5.3/1.5.4; the Version 1.5.2 browser regression checklist passed 18/18 user-reported cases. Version 1.5.5 production grants/RLS policy inspection and anonymous API probe passed. Two synthetic users reached `aal2` in an isolated test project; detailed authenticated API write and cross-account test outcome evidence is not yet archived. University authorization for private institutional data remains pending.
