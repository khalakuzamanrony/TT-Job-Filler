# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] — 2026-11-28

First open-source release.

### Added

- Applicant profile page with 13 sections (personal, identity, contact, present/permanent address,
  SSC, HSC, graduation, master's, job experience, other qualifications, application defaults, data
  and privacy), per-section completion, validation, explicit save, and Bangla field support.
- Multiple job-experience records with add, remove, reorder, and current-employment handling.
- Versioned profile schema with sanitisation, length caps, unknown-key dropping, and refusal of
  newer schema versions instead of overwriting them.
- Validated JSON backup import, documented export envelope, and a typed `DELETE` reset that clears
  profile and preferences.
- Portal adapter contract and generic engine that produces a read-only plan before writing anything,
  fills only approved fields, dispatches `input`/`change`, waits for dependent options, and verifies
  every value afterwards.
- CCB Teletalk (`ccb.teletalk.com.bd`) adapter covering all application sections, dependent
  district → upazila and exam → group dropdowns, conditional NID/birth-registration/spouse/quota
  fields, the "same as present address" toggle, the master's "if applicable" toggle, and repeated
  **ADD MORE** job rows.
- Toolbar popup: detected portal/form, profile completeness, grouped review (ready, already filled,
  missing, option not found, needs confirmation, not on this page), optional per-run replacement of
  existing values, and a result summary.
- Privacy guard rails: no network code, no analytics, `storage` + `activeTab` only, and hard blocks
  on CAPTCHA/OTP/password/file/submit controls and the legal declaration.
- Dual build: `dist/chrome` (MV3 service worker) and `dist/firefox` (MV3 event page + Gecko id) from
  one source tree.
- 72 unit and integration tests on `node:test` + jsdom with a reconstructed CCB form fixture.
- DevTools-protocol end-to-end check in a real browser, plus real UI screenshots for the docs.
- Dependency-free release packaging (`npm run package`) producing store-ready zips.
- GitHub issue/PR templates, CI workflow, tag-triggered release workflow, and project docs.

### Verified

- Chrome 158 and Edge 158 end-to-end autofill pass (70 mappings, 0 failed, 5 preserved) with the
  CAPTCHA empty, the declaration unchecked, and no submission.
- Firefox: `web-ext lint` reports 0 errors/warnings; temporary add-on install verified.

### Known limitations

- The live CCB portal has not been exercised (it requires a real circular, session, and CAPTCHA);
  end-to-end runs use the reconstructed fixture at the real URL.
- Firefox functional autofill, Brave, and Opera are not verified yet.
- Graduation/Master's and "Other Qualifications" attributes are undocumented upstream and rely on a
  section-scoped label fallback.
- Local storage is not encrypted at rest.
