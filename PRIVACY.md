# Privacy policy

BD Job Autofill fills application forms in your browser. It does not run a server and does not
collect, transmit, sell, or share any data.

## What is stored

One applicant profile and extension preferences, written to the extension's local storage on your
device:

- personal details (names, date of birth, religion, gender, marital status),
- identity details (NID / birth registration numbers, when you enable them),
- contact details (mobile, email),
- present and permanent addresses,
- education records (SSC, HSC, graduation, master's),
- job experience entries and additional qualification answers,
- application defaults (quota, departmental status),
- preferences such as preserving existing page values.

Storage happens only when you save the profile page. There is no account and no sync.

## What is never stored or filled

- CAPTCHA / verification codes, OTPs, and passwords
- legal declaration consent
- payment details
- vacancy-specific hidden tokens
- form submissions

## Network activity

The extension makes **no network requests**. It has no analytics, telemetry, crash reporting,
advertising, or remote configuration. The only host permission is
`https://ccb.teletalk.com.bd/*`; the content script runs only there, reads the form, and fills the
fields you approve. Values are written to the page in your browser and are not sent anywhere by the
extension.

## Permissions

| Permission | Why |
| --- | --- |
| `storage` | Save the profile and preferences locally |
| `activeTab` | Let the popup talk to the page you are on when you click the toolbar icon |
| `https://ccb.teletalk.com.bd/*` | Detect and fill the supported application form |

No other permissions or hosts are requested.

## Encryption

Local extension storage is **not encrypted at rest**. Anyone with access to this browser profile can
read the saved data. Exported backups are plain JSON and are equally readable — store and share them
with care.

## Your control

- Profile page → **Data & Privacy** → **Export backup** to download your data as JSON.
- **Import backup** to restore it (validated first; requires an explicit save).
- **Delete all data** (type `DELETE`) to erase the profile and preferences from local storage.
- Removing the extension deletes its storage according to the browser's own rules.

## Third parties

None. There are no third-party scripts, SDKs, fonts, or services bundled or loaded by the extension.

## Changes

Material changes to this policy will be noted in [CHANGELOG.md](CHANGELOG.md) and in the README.

## Disclaimer

This is an independent, unofficial project. It is not affiliated with, endorsed by, or supported by
the Bangladesh Competition Commission, Teletalk Bangladesh Ltd., or any government body. Always
review every field after autofill and submit the form yourself.
