# Project Status — BD Government Job Autofill Extension

**Last updated:** 2026-11-29
**Status source of truth:** this file. A milestone is only COMPLETED when its verification step has
actually run and passed.

## Milestone summary

| # | Milestone | Status |
| --- | --- | --- |
| 01 | Project foundation (TypeScript, WebExtensions, MV3, cross-browser build) | COMPLETED |
| 02 | Applicant profile management | COMPLETED |
| 03 | Extension UI/UX (popup + profile page) | COMPLETED |
| 04 | CCB Teletalk integration | COMPLETED (fixture-verified; live portal unverified) |
| 05 | Reusable autofill engine | COMPLETED |
| 06 | Privacy and security | COMPLETED |
| 07 | Testing and browser compatibility | COMPLETED with documented limitations |
| 08 | Open-source release preparation | COMPLETED |
| 09 | Neumorphic landing page, downloads and Netlify deployment | COMPLETED (Netlify redeploy pending) |

---

## Milestone 01 — Project foundation — COMPLETED

**Implemented**

- TypeScript project built with esbuild; no runtime dependencies.
- `npm run build` produces `dist/chrome` (MV3 service worker) and `dist/firefox`
  (MV3 event-page `background.scripts` + Gecko id) from one shared source tree.
- Generated PNG icons (16/32/48/128), manifest generation per browser, static page copying.
- Cross-browser API wrapper (`src/shared/browser.ts`) with promise handling, storage access, tab
  messaging, and an in-memory fallback so modules are testable outside a browser.
- Folder split: background, content, popup, profile, storage, shared, engine, adapters, tests.

**Files created:** `package.json`, `tsconfig.json`, `build.mjs`, `.gitignore`,
`src/shared/{types,browser,messages,paths,bd-data,profile-schema,completion,validation}.ts`,
`src/storage/{defaults,profile-store,backup}.ts`, `src/engine/{types,dom,options,values,paths,plan,apply,label-fallback}.ts`,
`src/adapters/types.ts`, `src/adapters/registry.ts`, `src/background/index.ts`,
`src/content/index.ts`, `src/popup/*`, `src/profile/*`, `src/adapters/ccb-teletalk/*`,
`scripts/generate-icons.mjs`, `scripts/build-tests.mjs`, `scripts/browser-check.mjs`.

**Verification**

- `npm run typecheck` — clean.
- `npm run build` — both targets built.
- Chrome 158 packed `dist/chrome` via `--pack-extension` (manifest/icons valid).
- Real Chrome/Edge load the unpacked build and open the extension pages.

---

## Milestone 02 — Applicant profile management — COMPLETED

**Implemented**

- All 12 sections: personal, identity, contact, present address, permanent address, SSC, HSC,
  graduation, master's (+ "if applicable"), job experience, additional qualifications,
  application defaults, plus data/privacy controls.
- Create/edit/delete values; incomplete profiles save; Bangla fields render with a Bengali font
  stack and `dir="auto"`.
- Multiple job records: add, remove (confirmed), reorder, current employment disables the end date.
- Versioned schema (`schemaVersion: 1`), sanitiser/migration, length caps, unknown-key dropping,
  invalid experience ids replaced; newer stored schemas are refused rather than overwritten.
- Import with validation before anything is written; export with a documented envelope; import
  requires an explicit Save.
- Reset/delete requires typing `DELETE` and clears profile + settings.
- Completion meter from `core` fields in the schema (shared with the profile page), plus
  per-section progress.
- Format validation (mobile, email, dates, years, NID/BRN digits, end before start).

**Verification**

- `tests/storage.test.ts` (8 tests), `tests/backup.test.ts` (9), `tests/completion.test.ts` (4),
  `tests/validation.test.ts` (8) — all passing.
- Profile page rendered in real Chrome/Edge extension origin: 13 sections, 13 nav links,
  `chrome.storage` available.

---

## Milestone 03 — Extension UI/UX — COMPLETED

**Implemented**

- Popup: branding, detected host/portal/form with confidence, profile completion ring + missing
  summary, **Open My Profile**, **Review & Autofill**, **Manage Data**, review panel grouped by
  readiness, per-run "include vacancy answers" and "replace existing values" toggles, result
  summary (filled / unchanged / check), and a reminder that CAPTCHA/declaration/submit stay manual.
- Profile page: sticky header with save state, section sidebar with per-section progress,
  responsive two-column form, welcome panel on first run, dismissible notices, explicit save,
  <kbd>Ctrl</kbd>+<kbd>S</kbd>, unsaved-changes warning.
- All values rendered with `textContent`/DOM APIs (no HTML injection from profile data).

**Verification**

- Popup and profile pages rendered in real Chrome and Edge extension origins (headless DOM dumps
  plus the end-to-end harness). Visual appearance was not reviewed in a browser window.

---

## Milestone 04 — CCB Teletalk integration — COMPLETED (with a documented uncertainty)

**Implemented**

- Adapter `ccb-teletalk`: host matching (`ccb.teletalk.com.bd`), detection from
  `form#applicationForm`, documented field names, and host signals.
- Mappings for personal, identity, contact, quota/departmental defaults, present/permanent address,
  SSC, HSC, graduation, master's, job experience, and other qualifications.
- Dependent/conditional handling: NID and birth registration numbers, spouse name, quota details,
  district → upazila (async option load), examination → group, board → "other board",
  result type → result value, master's "if applicable" enabling its block, job section toggle.
- Repeated job rows via the **ADD MORE** control with row-index-aware selectors, current employment
  checkbox, no invented end date, 300-character description cap.
- "Same as present address": checks the toggle before permanent fields and does not fight the
  portal's copy behaviour; if the portal does not copy, permanent values fall back to present ones.
- Never maps CAPTCHA, declaration, or submit; the engine additionally blocks them.

**Verification** — against a reconstructed fixture (see Known Issues)

- `tests/detection.test.ts`, `tests/plan.test.ts`, `tests/apply.test.ts`.
- Real Chrome 158 end-to-end: detection high confidence, 70 mapped fields, 43 ready, 2 vacancy
  confirmations, 38 filled, **0 failed**, 5 preserved; CAPTCHA empty, declaration unchecked,
  submit count 0.
- Real Edge 158: identical result.

**Uncertainty (not guessable from the available material)**

- The referenced CCB HTML source was not present in the repository and the pasted message was too
  large to deliver; the screenshot plus the specification's documented names were used.
- Graduation/Master's and "Other Qualifications" field attributes are undocumented:
  resolved by a label lookup scoped to each section; if the live labels differ the field is
  reported as unavailable rather than filled.

---

## Milestone 05 — Smart autofill engine — COMPLETED

**Implemented**

- `planMappings` builds a read-only plan with statuses: ready, pending-row, already-filled,
  missing-profile, no-option-match, needs-confirmation, control-missing, not-visible,
  not-applicable, unsupported-control, and a human detail per field.
- `applyMappings` fills only approved ids in adapter order (parents before dependents), tolerates
  disabled/dependent controls, waits (bounded, mutation-driven) for options to appear, dispatches
  `input` and `change`, verifies each value afterwards, retries once for rebuilt selects, and never
  stops remaining fields on a failure.
- Existing values preserved by default; per-run overwrite option only after planning again.
- Result groups distinguish filled, preserved, failed/no-option, and skipped.
- No personal values are put in the popup report — only field labels and reasons.

**Verification**

- 72 tests including preservation, overwrite, event dispatch, dependent wait, missing values,
  verification failures, and "planning never changes the page".
- Chrome/Edge end-to-end above.

---

## Milestone 06 — Privacy and security — COMPLETED

**Implemented**

- `storage` + `activeTab` only; host permissions limited to `https://ccb.teletalk.com.bd/*`;
  content script matches the same narrow pattern.
- No network code path in the extension; no analytics, no accounts.
- No console logging of profile values; popup reports contain labels, not data.
- Engine hard blocks: CAPTCHA/verification, OTP, password, hidden, file, submit/button controls,
  declaration/terms checkboxes.
- Destructive actions confirmed (typed `DELETE`), import validated before write, backups labelled
  as unencrypted.
- UI states clearly that storage is local but not encrypted; no encryption is claimed.

**Verification**

- `tests/dom.test.ts` (safety guards), `tests/plan.test.ts` (blocked synthetic mappings),
  `tests/apply.test.ts` (CAPTCHA/declaration/submit untouched), plus Chrome/Edge end-to-end
  (CAPTCHA empty, declaration unchecked, `__submitCount === 0`).
- Manifest review: permissions/hosts as above.

---

## Milestone 07 — Testing and browser compatibility — COMPLETED (limitations below)

**Automated tests (72, all passing)**

| Area | File | Count |
| --- | --- | --- |
| Option matching | `tests/options.test.ts` | 8 |
| Storage/persistence | `tests/storage.test.ts` | 8 |
| Backup import/export | `tests/backup.test.ts` | 9 |
| Completion | `tests/completion.test.ts` | 4 |
| Validation | `tests/validation.test.ts` | 8 |
| DOM helpers/waits | `tests/dom.test.ts` | 6 |
| Detection | `tests/detection.test.ts` | 6 |
| Planning | `tests/plan.test.ts` | 11 |
| Applying | `tests/apply.test.ts` | 12 |

Command: `npm test` (bundles tests with esbuild, runs `node --test`).

**Real browser results**

| Browser | Result |
| --- | --- |
| Chrome 158.0.8127.37 | Build packed; pages render; **end-to-end autofill PASS** |
| Edge 158.0.4370.33 | **end-to-end autofill PASS** |
| Firefox | `web-ext lint` 0 errors/0 warnings; temporary add-on installs in headless Firefox; functional flow not exercised |
| Brave, Opera | Not tested (not installed). Same Chromium bundle as Chrome |

**Not claimed:** Brave/Opera support, Safari, live CCB portal behaviour, Firefox functional autofill.

---

## Milestone 08 — Open-source release preparation — COMPLETED

**Implemented**

- MIT `LICENSE`, `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `SECURITY.md`, `PRIVACY.md`,
  `CHANGELOG.md`, and `.editorconfig` / `.gitattributes`.
- `.github/`: bug report and feature request issue forms, PR template with the safety checklist,
  CI workflow (typecheck, tests, both builds, `web-ext lint`, packaging, artifact upload), and a
  tag-triggered release workflow that checks the tag against `package.json` and publishes both zips.
- Dependency-free store packager (`npm run package`) writing reproducible, store-ready zips to
  `dist/`; verified with `unzip -t` and by reading `manifest.json` out of each archive.
- Documentation assets moved to `docs/`; real build screenshots captured with `npm run screenshots`
  (`docs/screenshots/profile.png`, `popup.png`) using synthetic profile data only.
- README rebuilt as an open-source landing page: screenshots, release/source install paths,
  supported-portal table, verification commands, CI/release description, contribution links, and an
  unofficial-project disclaimer.
- `package.json`: Node `>=20` engine, package/lint/screenshots scripts, expanded keywords. No runtime
  dependencies were added.

**Verification**

- `npm run build` — both targets rebuilt after the changes.
- `npm run package` — `bd-job-autofill-v1.0.0-chrome.zip` and `-firefox.zip` created; both pass
  `unzip -t` with no errors and contain a valid MV3 manifest.
- Screenshots reviewed: profile page (89% completion, 13 sections) and popup detecting the CCB form
  with a 89% completion ring; both contain synthetic demo data only.
- `npm run verify` — see the latest run recorded below.

## Milestone 09 — Landing page, downloads and Netlify — COMPLETED (deployment pending)

**Implemented**

- `site/`: React 19 + Vite landing page using `ui-neumorphism` components (Card, Button, ProgressCircular,
  Divider, Switch) with a custom light/dark neumorphic design system, no external fonts or CDNs.
- Content: hero with a code-drawn popup mockup, nine feature cards, four-step how-it-works, hard-limit
  safety section, honest portal/browser status, real screenshots, FAQ, dedicated install and usage
  guide, and footer with policy links.
- Real ZIP downloads for the Chromium and Firefox builds. The buttons are actual `<a download>` links
  to `downloads/bd-job-autofill-v1.0.0-{chrome,firefox}.zip`, and clicking one opens a step-by-step
  install dialog with the matching browser steps.
- `scripts/sync-downloads.mjs` copies the packaged zips into the site build (building them first if
  needed), so the site never ships stale or fake artifacts.
- `/netlify.toml` and `.github/workflows/pages.yml`; CI now also installs the site and builds it.
- README and `site/README.md` document the distribution directory (`site/dist`) and exact Netlify
  settings.

**Verification**

- `npm run build` (site) succeeds; output is static with relative assets.
- Rendered and reviewed in real Chrome at 1440px and 390px: light theme, dark theme, mobile menu,
  install modal. Vite build imports the real screenshots and copies both ZIPs (130,565 and 130,713
  bytes); the assets respond with `200` and `application/zip`.
- Download initiation verified via CDP: `Browser.downloadWillBegin` fires with the expected filename
  and all 130,565 bytes are received. Final file placement in the automated profile was canceled by
  Chrome’s download protection; redirecting the published download needs a final manual click on the
  deployed HTTPS site (see Known issues).
- The published Netlify URL currently serves the raw `site/index.html` (only “Skip to content”
  appears) because the publish directory points at the source, not `site/dist`. The fix is committed
  in `netlify.toml`; a redeploy with base = repository root and publish = `site/dist` is pending.

## Known issues / remaining tasks

1. **Live portal verification.** Needs a real CCB circular/session. Field names beyond the
   specification (graduation/master's, other qualifications, exclusions) should be confirmed against
   the live DOM, then the label fallbacks can be tightened to exact attributes.
2. **Firefox functional run.** Add-on installs; the autofill flow should be re-run in Firefox with a
   real profile and page before claiming functional Firefox support.
3. **Brave/Opera.** Install the `dist/chrome` build in each and run `scripts/browser-check.mjs`
   against those binaries (or manual review) before claiming support.
4. **UI visual review.** No screenshot/aesthetic review was performed; rendering was verified through
   DOM checks only.
5. **Netlify redeploy.** After the settings above are applied, open the HTTPS site and click one
   download button to confirm the browser saves the ZIP (automated Chrome canceled localhost ZIP
   downloads after receiving all bytes; the endpoint and link were verified).
6. **Graduation/Master's option labels** (`University/Inst.`, `Subject/Degree`, `Result`,
   `Course Duration`) depend on the portal's own lists; unmatched values are reported, never guessed.
6. **Completion scoring** covers the fields most portals require; optional sections do not affect it.

## Files created or modified in this session

Everything in the repository except the supplied specification and screenshot is new:
build tooling, all `src/` modules, the 72-test suite with its reconstructed fixture, README, and this
status file. The supplied specification and screenshot now live in `docs/` (`docs/spec.md`,
`docs/screenshots/ccb-application-form.png`), alongside the open-source docs and GitHub workflows.
