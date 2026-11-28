# BD Job Autofill

**[Live landing page →](https://bd-jobfiller.netlify.app/)** — download both builds and read the
install guide without cloning anything.

[![CI](https://github.com/khalakuzamanrony/TT-Job-Filler/actions/workflows/ci.yml/badge.svg)](https://github.com/khalakuzamanrony/TT-Job-Filler/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Manifest V3](https://img.shields.io/badge/manifest-v3-informational.svg)](https://developer.chrome.com/docs/extensions/develop/migrate)
[![No telemetry](https://img.shields.io/badge/telemetry-none-success.svg)](PRIVACY.md)

A privacy-first browser extension that fills Bangladesh government job application forms from a
reusable applicant profile stored **only** in your browser. No account, no server, no analytics.

> **Unofficial project.** Not affiliated with, endorsed by, or supported by the Bangladesh
> Competition Commission, Teletalk Bangladesh Ltd., or any government body. Always review every
> field and submit the form yourself.

![Applicant profile page](docs/screenshots/profile.png)

| Toolbar popup | Supported form (CCB Teletalk) |
| --- | --- |
| ![Popup showing a detected portal and profile completion](docs/screenshots/popup.png) | ![Empty CCB Teletalk application form](docs/screenshots/ccb-application-form.png) |

## What it does

- Stores one applicant profile: personal details, identity, contact, present/permanent address,
  SSC, HSC, graduation, master's, job experience, and application defaults.
- Detects a supported application form and shows what it can fill before touching the page.
- Fills only the fields you approve, then verifies each value on the page.
- Handles dependent dropdowns (district → upazila, examination → group, result type → value),
  conditional fields (NID/Birth registration, spouse name, quota details), the
  "same as present address" toggle, and repeated job rows created with **ADD MORE**.
- Preserves anything already typed on the page by default.
- Reports fields that were filled, skipped, preserved, unmatched, or need your attention.

## What it never does

- No server, account, analytics, or telemetry. The profile never leaves the browser.
- Never reads, solves, or fills the CAPTCHA / verification code.
- Never ticks the legal declaration or clicks **Submit**, **Next**, or **Pay**.
- Never stores passwords, OTPs, payment details, or vacancy-specific hidden tokens.
- Never overwrites a field that already has a value unless you explicitly enable that option.

Local extension storage is **not encrypted at rest**. Anyone with access to this browser profile can
read the saved data; export backups with the same care. See [PRIVACY.md](PRIVACY.md).

## Install

### From a release

1. Download the zip for your browser from the [latest release](../../releases/latest):
   `bd-job-autofill-v<version>-chrome.zip` (Chrome, Edge, Brave, Opera) or
   `bd-job-autofill-v<version>-firefox.zip`.
2. Unzip it into a folder you plan to keep.
3. Load it unpacked (table below). The zips are built by CI from the tagged source.

There is no store listing yet, so the build is installed unpacked and will not auto-update.

### From source

```bash
npm install
npm run build        # builds dist/chrome and dist/firefox
npm run build:dev    # same, unminified with inline source maps
npm run package      # store-ready zips in dist/
```

Load the unpacked build:

| Browser | Steps |
| --- | --- |
| Chrome 137+ | `chrome://extensions` → enable **Developer mode** → **Load unpacked** → `dist/chrome` |
| Edge | `edge://extensions` → **Developer mode** → **Load unpacked** → `dist/chrome` |
| Brave | `brave://extensions` → **Developer mode** → **Load unpacked** → `dist/chrome` |
| Opera | `opera://extensions` → **Developer mode** → **Load unpacked** → `dist/chrome` |
| Firefox | `about:debugging#/runtime/this-firefox` → **Load Temporary Add-on** → `dist/firefox/manifest.json` |

Chrome/Edge/Brave/Opera all use the same Chromium MV3 build. Firefox uses the same code with an MV3
event-page background (`background.scripts`) and its own Gecko application id.

`dist/` itself contains no manifest — always load the browser-specific subfolder. Branded Chrome no
longer honours `--load-extension` on the command line (Chrome 137+); use **Load unpacked**.

## Using it

1. The profile page opens after install (or use **Open My Profile** in the toolbar popup).
2. Fill in what you need — partial profiles are fine; the completion meter only tracks the fields
   portals need most. Save with the **Save profile** button (<kbd>Ctrl</kbd>+<kbd>S</kbd>).
3. Open a supported application form.
4. Click the toolbar icon. It shows the detected portal, form, and profile completeness.
5. Click **Review & Autofill**. The review groups fields into *ready*, *already filled*,
   *missing from your profile*, *option not found*, *needs confirmation* (vacancy-specific
   questions), and *not on this page*.
6. Optionally confirm vacancy-specific answers or enable replacing existing values, then click
   **Fill N fields**.
7. Check the page, complete the CAPTCHA, read the declaration, and submit manually.

Changes are available to autofill immediately after saving the profile.

### Import / export / delete

Profile page → **Data & Privacy**:

- **Export backup** downloads a JSON file (unencrypted; it contains your personal data).
- **Import backup** validates the file first, loads it into the form, and requires an explicit
  **Save profile** before it replaces stored data.
- **Delete all data** requires typing `DELETE`, and removes profile and preferences.

Backup format:

```json
{
  "format": "bd-govt-job-autofill-profile",
  "version": 1,
  "exportedAt": "2026-11-28T00:00:00.000Z",
  "note": "Contains personal data. Store this file securely; it is not encrypted.",
  "profile": { "schemaVersion": 1, "personal": {}, "…": "…" }
}
```

A bare profile object is also accepted on import. Unknown keys are dropped, strings are trimmed and
length-capped, and profiles written by a newer schema/version are rejected rather than guessed at.

## Supported portals

| Portal | Form | Status |
| --- | --- | --- |
| Bangladesh Competition Commission (CCB) Teletalk — `https://ccb.teletalk.com.bd/*` | `#applicationForm` | Implemented; verified against a reconstructed fixture, live portal not yet exercised |

Only one host is requested: `https://ccb.teletalk.com.bd/*`.

## Project structure

```
src/
  background/          MV3 service worker / Firefox event page (opens profile on install)
  content/             content script: detection, planning, applying (portal-agnostic)
  engine/              reusable autofill engine
    dom.ts             realm-safe control helpers, event dispatch, bounded waits
    options.ts         dropdown option matching (aliases, spelling variants, no guessing)
    label-fallback.ts  scoped label resolver used when a portal's ids are unknown
    plan.ts            read-only field plan
    apply.ts           approved fills + verification
    types.ts           FieldMapping / plan / result types
  adapters/
    types.ts           PortalAdapter contract
    registry.ts        adapter list + detection
    ccb-teletalk/      CCB field mappings, job rows, detection
  popup/               toolbar UI
  profile/             profile management page (options UI)
  storage/             profile store, schema sanitising, migrations, backup format
  shared/              types, profile form schema, completion, validation, browser API wrapper
tests/                 unit + integration tests (jsdom) and the reconstructed CCB fixture
scripts/               icons, test bundler, real-browser end-to-end check, screenshots, packaging
site/                  static landing page (React + Vite + ui-neumorphism)
docs/                  product specification, screenshots
```

## Landing page

The marketing site lives in [`site/`](site/README.md) and is deployed at
**https://bd-jobfiller.netlify.app/**. Its download buttons serve the same packaged zips from
`site/dist/downloads/` and open the install guide immediately after a download starts.

Run it locally from the repository root:

```bash
npm run site:dev       # dev server; builds the extension zips first if needed
npm run site:build     # fresh extension zips + static build in site/dist
```

### Netlify settings

A root [`netlify.toml`](netlify.toml) contains the complete configuration. If you prefer the Netlify
UI, use exactly these values:

| Setting | Value |
| --- | --- |
| Base directory | *(leave empty — the repository root)* |
| Build command | `npm ci && npm run build && npm run package && npm ci --prefix site && VITE_REPO_URL="$REPOSITORY_URL" npm run build --prefix site` |
| Publish directory | `site/dist` |
| Environment variable | `NODE_VERSION=22` |

The publish directory is the **built** site. Pointing Netlify at `site/` or setting the publish
directory to `site` serves the raw JSX source — the browser then shows only the “Skip to content”
link because `/src/main.jsx` cannot run in a static browser. Always publish `site/dist`.

`VITE_REPO_URL` is optional; when present it fills the GitHub, release and policy links. The
`netlify.toml` build command passes Netlify’s own `$REPOSITORY_URL` automatically. Locally the site
infers the repository only when served from `<user>.github.io/<repo>/`, so those links are hidden
otherwise.

The published site is static and self-contained: no external fonts, CDNs or analytics. The two
ZIPs in `site/dist/downloads/` are byte-identical to the release artifacts.

## Adding another portal

1. Create `src/adapters/<portal>/` exporting a `PortalAdapter`:
   `matches()`, `detect()`, `getMappings()`, `countRows()`, `prepareRows()`.
2. Describe fields as `FieldMapping`s (documented `name`/`id` selectors first, then a scoped label
   lookup), with `dependsOn` for conditional fields and `dependent: true` for dropdowns whose
   options load after another field changes.
3. Add it to `src/adapters/registry.ts` and to `content_scripts.matches` /
   `host_permissions` in `build.mjs`.
4. Add the portal's host to `supportedHosts` and write adapter tests against a saved page fixture.

The engine, popup, and profile UI require no changes. See [CONTRIBUTING.md](CONTRIBUTING.md).

## Verification

```bash
npm run typecheck      # tsc --noEmit (src + tests)
npm test               # 72 tests: storage, backup, validation, options, DOM, adapter, plan, apply
npm run build          # both browser builds
npm run package        # store zips
npm run check:browser  # real Chrome end-to-end (loads dist/chrome, drives PLAN/APPLY)
npm run lint:firefox   # web-ext lint on dist/firefox
npm run site:build     # extension zips + landing page build (site/dist)
```

`npm run check:browser` accepts a browser path as an argument, e.g.
`node scripts/browser-check.mjs "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"`.

The end-to-end check loads the built extension, seeds a profile through `chrome.storage`, intercepts
`https://ccb.teletalk.com.bd/application.php` and serves the test fixture, then sends **PLAN** and
**APPLY** through the extension's own messaging API and reads the results from the page.

CI runs typecheck, tests, both builds, `web-ext lint`, and packaging on every push and pull request.
Pushing a tag named after the package version (for example `v1.0.0`) creates a GitHub release with
both zips attached.

## Browser compatibility results

| Browser | Build | Verification |
| --- | --- | --- |
| Chrome 158.0.8127.37 (Windows) | `dist/chrome` | Packed by Chrome; profile/popup render; **full end-to-end autofill PASS** (70 mappings, 43 ready, 38 filled, 0 failed, 5 preserved) |
| Edge 158.0.4370.33 (Windows) | `dist/chrome` | **full end-to-end autofill PASS** (same results) |
| Firefox | `dist/firefox` | `web-ext lint`: 0 errors / 0 warnings; temporary add-on installs successfully in headless Firefox (id `bd-job-autofill@codebuff.local`). Functional autofill flow not exercised in Firefox |
| Brave, Opera | `dist/chrome` | Not tested — browsers not available on the build machine. Do not claim support until tested |

`npm run check:browser` was run against Chrome and Edge. Chrome ignores `--load-extension` since
version 137, so the harness installs the unpacked build with the DevTools
`Extensions.loadUnpacked` command. Screenshots in this README were captured from the real build with
`npm run screenshots`, using synthetic profile data.

## Known limitations and open questions

- **The live CCB portal has not been exercised** (it needs a real circular, session, and CAPTCHA).
  The end-to-end check runs a reconstructed fixture at the real URL. The adapter was built from the
  field names documented in the [project specification](docs/spec.md), the supplied screenshot, and
  the test fixture — not from the live page's HTML.
- Where the specification does not document an attribute — notably the Graduation/Master's blocks
  and the two "Other Qualifications" questions — the adapter resolves fields by a label lookup
  scoped to that section, and reports the field as "not on this page" when it cannot be resolved.
  Nothing is guessed and no dropdown falls back to its first option.
- Education result controls differ between Teletalk forms; the adapter maps
  `ssc_result_type`/`ssc_result` (and the HSC equivalents) and treats a "text" mapping as a select
  if the page actually renders a dropdown.
- District/Upazila option labels must match the profile text (punctuation and the
  Chittagong/Chattogram-style renames are tolerated). Bangla option labels are supported when the
  profile value is entered in Bangla.
- Only one adapter is implemented so far.
- The popup has no injected page widget; the spec allowed popup and/or widget.
- No client-side encryption is implemented, and the UI says so.
- Firefox functional autofill, Brave, and Opera are not verified yet.

## Contributing

Contributions are welcome — especially real portal HTML fixtures, adapter work, and browser testing.
Read [CONTRIBUTING.md](CONTRIBUTING.md) first. The safety rules (no CAPTCHA/OTP/password, no
auto-submit, no network, no guessing) are requirements, not preferences.

- [Code of conduct](CODE_OF_CONDUCT.md)
- [Security policy](SECURITY.md) — report vulnerabilities privately, never in a public issue
- [Privacy policy](PRIVACY.md)
- [Changelog](CHANGELOG.md)
- [Project status](PROJECT_STATUS.md) — what is verified and what is not

## License

[MIT](LICENSE) © 2026 BD Job Autofill contributors.
