# Contributing

Thanks for helping improve BD Job Autofill. This project fills government job application forms
locally, so correctness and privacy matter more than feature count.

## Ground rules

These are not style preferences — they are the product's safety contract:

1. **Never fill or read a CAPTCHA / verification code, OTP, or password.**
2. **Never tick a legal declaration or click Submit / Next / Pay.** Those stay manual.
3. **Never send profile data anywhere.** No network calls, analytics, telemetry, remote config, or
   third-party scripts. The extension has no runtime dependencies and should keep it that way.
4. **Never guess.** If a selector or dropdown option does not match, report it as unmatched; do not
   fall back to the first `<option>` or to a fuzzy value.
5. **Preserve existing page values by default.** Overwriting is opt-in per run.
6. **Do not invent selectors.** Build mappings from real portal HTML, not assumptions.

## Development setup

```bash
npm install
npm run build          # dist/chrome + dist/firefox
npm run build:dev      # unminified with inline source maps
npm run typecheck
npm test
```

Load the result:

| Browser | Steps |
| --- | --- |
| Chrome / Edge / Brave / Opera | `chrome://extensions` → Developer mode → **Load unpacked** → `dist/chrome` |
| Firefox | `about:debugging#/runtime/this-firefox` → **Load Temporary Add-on** → `dist/firefox/manifest.json` |

Chrome 137+ ignores `--load-extension`; use the **Load unpacked** button. `dist/` itself has no
manifest — always load the browser-specific subfolder.

## Project layout

```
src/engine/       portal-agnostic plan/apply engine (no portal specifics)
src/adapters/     one folder per portal; CCB Teletalk is the reference adapter
src/storage/      profile store, sanitising, migrations, backup format
src/popup/        toolbar UI
src/profile/      profile management page
src/content/      messaging + detection glue
src/shared/       types, schema, validation, completion, browser API wrapper
tests/            node:test suites (jsdom) + test fixtures
scripts/          icons, test bundling, CDP end-to-end check, screenshots, packaging
```

Keep portal knowledge inside `src/adapters/<portal>/`. If a change requires touching the engine,
popup, or profile UI to support one portal, that is usually a sign the adapter contract should grow
instead.

## Adding a portal

1. Add `src/adapters/<portal>/` exporting a `PortalAdapter`: `matches()`, `detect()`,
   `getMappings()`, `countRows()`, `prepareRows()`.
2. Describe fields as `FieldMapping`s. Prefer real `name`/`id` attributes; use the section-scoped
   label resolver only where attributes are undocumented.
3. Register the adapter in `src/adapters/registry.ts`.
4. Add the host to `host_permissions` and `content_scripts.matches` in `build.mjs`, and to
   `supportedHosts`.
5. Add a saved page fixture under `tests/fixtures/` (remove personal data) and tests for detection,
   planning, and applying.
6. Report anything that cannot be resolved instead of filling a best guess.

## Tests

```bash
npm test
```

Every behaviour change needs a test. Tests use `node --test` with `jsdom`; no browser is required.
If you change DOM helpers, also run the real-browser check:

```bash
npm run check:browser
# or point it at another Chromium:
node scripts/browser-check.mjs "C:\Path\To\msedge.exe"
```

The harness loads `dist/chrome`, seeds a profile, serves `tests/fixtures/ccb-application.html` at the
real portal URL, and drives PLAN/APPLY.

## Code style

- TypeScript, strict mode, no `any` in new code.
- No runtime dependencies; dev dependencies need a good reason.
- Write into the DOM with `textContent` / DOM APIs, never `innerHTML` with profile data.
- Use realm-safe tag checks (`element.tagName === 'INPUT'`), not `instanceof`, so code works across
  frames and in jsdom.
- Keep the popup report free of personal values — labels and reasons only.
- Comments explain *why*, not *what*.

## Commits and pull requests

- Keep PRs focused; one concern per PR.
- Run `npm run verify` before opening a PR (typecheck + tests + both builds).
- Describe the portal/field you touched, and state exactly what you verified (tests, real browser,
  fixture only).
- Do not claim a browser or live portal is supported unless you actually ran it there.
- Update `PROJECT_STATUS.md` when a milestone status changes, and `CHANGELOG.md` for user-visible
  changes.

## Reporting bugs

Open an issue with the browser and version, the portal URL, which fields failed, and the popup's
report text. **Never paste real personal data, NID numbers, or a filled application.** A screenshot
of the empty form or a redacted description is enough.

Security or privacy problems: see [SECURITY.md](SECURITY.md).
