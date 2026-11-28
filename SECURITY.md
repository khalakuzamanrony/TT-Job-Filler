# Security policy

## Reporting a vulnerability

Please **do not** open a public issue for security or privacy problems.

Use the repository's **Security → Report a vulnerability** tab (GitHub private security advisories).
If that is unavailable, contact the maintainer listed on the repository profile and ask for a private
channel before sharing details.

Include the affected version, browser, a description of the impact, and reproduction steps. Please
use synthetic data — never send a real NID number, mobile number, address, or filled application.

This is a volunteer project, so responses are best-effort. Please allow time for a fix before public
disclosure.

## Supported versions

Only the latest release is supported. Rebuild from `main` for fixes.

## Scope

In scope:

- The profile never leaving the browser (network exfiltration, injected remote content).
- Reading or filling CAPTCHA / OTP / password fields.
- Ticking the legal declaration or triggering Submit / Next / Pay.
- XSS or HTML injection through imported backups, profile fields, or portal content.
- Storage access beyond the declared permissions, or host permissions wider than the supported
  portal.
- Overwriting page values that were not explicitly approved.
- Leaking profile values into logs, popup reports, or error messages.

Out of scope:

- Local attackers who can read the browser profile directory. Extension storage is **not encrypted
  at rest**; this is documented in the README and the UI.
- The portal's own security, availability, or handling of submitted data.
- Exported backup files being stored or shared insecurely by the user.
- Extensions or software outside this repository.

## Design guarantees

- Permissions are limited to `storage` and `activeTab`; the only host is
  `https://ccb.teletalk.com.bd/*`.
- There is no network code path, no analytics, no accounts, and no remote configuration.
- The engine blocks verification/CAPTCHA, OTP, password, hidden, file, and submit controls, and
  declaration/terms checkboxes, even if an adapter erroneously maps them.
- Profile values are never written to the console or included in popup reports.

See [PRIVACY.md](PRIVACY.md) for the full data-handling description.
