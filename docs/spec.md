# Bangladesh Government Job Application Autofill — Chrome Extension

> **Project brief for AI coding assistants**
>
> Build a privacy-first browser extension that stores an applicant's reusable personal, address, education, and employment information, then fills matching fields on Bangladesh government job application forms—starting with the Bangladesh Competition Commission (CCB) Teletalk application page supplied with this project.

## 1. Product overview

### The problem

Applying for Bangladesh government jobs through online recruitment portals is repetitive and time-consuming. Applicants must enter the same personal details, addresses, academic history, and employment history into many forms.

### The solution

Create a browser extension that:

1. Lets the applicant enter their information once.
2. Saves that information locally in the browser.
3. Allows the applicant to review, edit, add, and delete saved information at any time.
4. Detects supported job application forms.
5. Matches saved profile data to the fields on the current page.
6. Fills matching fields when the applicant explicitly clicks **Autofill**.
7. Clearly reports fields that were filled, skipped, or need the applicant's attention.

The extension should be designed to support multiple Bangladesh government recruitment portals, not just one specific vacancy or page. The supplied CCB Teletalk form is the first supported form and the initial implementation reference.

## 2. Primary goals

- Reduce repetitive data entry when applying for government jobs.
- Keep one reusable applicant profile.
- Support English and Bangla applicant information.
- Make profile editing simple and accessible.
- Correctly handle dropdowns, dependent dropdowns, checkboxes, repeated job records, and conditional fields.
- Work across popular desktop browsers.
- Keep the applicant in control: **never submit an application automatically**.

## 3. Target browsers and platform

Build using the cross-browser WebExtensions standard.

### Required initial browser support

- Google Chrome
- Microsoft Edge
- Brave
- Opera
- Mozilla Firefox

Prefer a shared codebase and browser compatibility layer. Use Manifest V3 where supported, while accounting for browser-specific differences—especially Firefox's WebExtensions implementation.

Safari support may be considered in a later phase; do not claim Safari compatibility until it has been implemented and tested.

### Platform

- Desktop browsers first.
- Responsive extension popup and options/settings page.
- No backend or account registration required for the initial version.

## 4. Main user experience

### 4.1 First-time setup

When the user installs and opens the extension for the first time:

1. Show a welcome screen explaining what the extension does.
2. Ask the user to create their applicant profile.
3. Organize the profile into clear sections.
4. Allow the user to save partially completed information and finish later.
5. Show profile completion status.
6. Explain that information is stored locally and that CAPTCHA, passwords, and application submission are not handled by the extension.

Do not invent or prefill personal information. If a value is unknown, leave it empty and let the user provide it.

### 4.2 Profile management

The user must be able to:

- View all saved information.
- Add and edit information.
- Delete individual values or entire sections.
- Add multiple education records if needed.
- Add, edit, remove, and reorder job experience records.
- Save incomplete sections.
- Import/export a profile backup using a clearly documented format.
- Reset the complete profile after an explicit confirmation.

Changes must be available to the autofill feature immediately.

### 4.3 Autofill workflow

On a supported job application page:

1. Detect the application form.
2. Display the extension action in the toolbar popup and/or an unobtrusive page widget.
3. Show the detected portal/form name when possible.
4. Let the user click **Review & Autofill**.
5. Match saved profile values to form fields.
6. Show a summary of fields that can be filled and fields that cannot be matched.
7. Fill only after the user confirms.
8. Show a completion summary, including skipped or ambiguous fields.
9. Let the user inspect and correct the page before proceeding.

Do not click **Submit**, **Next**, **Pay**, or any final application action. Do not bypass CAPTCHA, OTP, identity verification, or portal security checks.

### 4.4 Update existing data

If the user changes their profile, the next autofill must use the latest saved values. The user should not need to reinstall the extension or clear browser data.

If a page field already contains a value, do not silently overwrite it. Provide a clear setting or confirmation option, with the safe default being **preserve existing values**.

## 5. Initial supported form: Bangladesh Competition Commission (CCB) Teletalk

### Reference page

- Organization: Bangladesh Competition Commission (CCB)
- Ministry: Ministry of Commerce
- Recruitment platform: Teletalk
- Example post shown in the supplied page: **Personal Assistant [ব্যক্তিগত সহকারি]**
- Page form ID: `applicationForm`
- Form action shown in the supplied source: `preview.php`
- Supplied screenshot: CCB Teletalk application form.
- Supplied HTML/source: `Pasted text(5).txt`

The post name, post code, circular reference, and other vacancy-specific hidden values belong to the recruitment page. Do not save these as permanent applicant profile data or modify them during autofill.

### 5.1 Basic information

The form contains the following applicant fields:

| Form label | Source field name / ID | Profile field |
|---|---|---|
| Applicant's Name | `name` | `personal.fullNameEnglish` |
| আবেদনকারীর নাম (বাংলায়) | `name_bn` | `personal.fullNameBangla` |
| Father's Name | `father` | `personal.fatherNameEnglish` |
| পিতার নাম (বাংলায়) | `father_bn` | `personal.fatherNameBangla` |
| Mother's Name | `mother` | `personal.motherNameEnglish` |
| মাতার নাম (বাংলায়) | `mother_bn` | `personal.motherNameBangla` |
| Date of Birth | `dob` | `personal.dateOfBirth` |
| Nationality | `nationality` | `personal.nationality` |
| Religion | `religion` | `personal.religion` |
| Gender | `gender` | `personal.gender` |
| National ID available? | `nid` | `identity.hasNationalId` |
| National ID Number | `nid_no` | `identity.nationalIdNumber` |
| Birth Registration available? | `breg` | `identity.hasBirthRegistration` |
| Birth Registration Number | `breg_no` | `identity.birthRegistrationNumber` |
| Marital Status | `marital_status` | `personal.maritalStatus` |
| Spouse Name (conditional) | `spouse_name` | `personal.spouseName` |
| Mobile Number | `mobile` | `contact.mobile` |
| Confirm Mobile Number | `confirm_mobile` | `contact.mobile` |
| Email | `email` | `contact.email` |
| Quota | `quota` | `application.quota` |
| Quota Details (conditional) | `quota_details` | `application.quotaDetails` |
| Dictation writer required? (conditional) | `is_dictation_required` | `application.dictationWriterRequired` |
| Departmental Status | `dep_status` | `application.departmentalStatus` |

Notes:

- The mobile confirmation field should receive the same saved mobile number as the mobile field.
- Only fill conditional fields when the related option makes them visible and relevant.
- The source page may show different options depending on the vacancy. Match dropdown options by their actual `value` and visible label, not by assuming that option order is stable.
- The source currently shows nationality as Bangladeshi by default. The extension should still map it safely and should not change it if the user has no saved preference.

### 5.2 Present address

| Form label | Source field name / ID | Profile field |
|---|---|---|
| Care Of | `present_careof` | `address.present.careOf` |
| Village / Road / House / Flat | `present_village` | `address.present.addressLine` |
| District | `present_district` | `address.present.district` |
| Upazila / P.S. | `present_upazila` | `address.present.upazila` |
| Post Office | `present_post` | `address.present.postOffice` |
| Post Code | `present_postcode` | `address.present.postCode` |

### 5.3 Permanent address

| Form label | Source field name / ID | Profile field |
|---|---|---|
| Care Of | `permanent_careof` | `address.permanent.careOf` |
| Village / Road / House / Flat | `permanent_village` | `address.permanent.addressLine` |
| District | `permanent_district` | `address.permanent.district` |
| Upazila / P.S. | `permanent_upazila` | `address.permanent.upazila` |
| Post Office | `permanent_post` | `address.permanent.postOffice` |
| Post Code | `permanent_postcode` | `address.permanent.postCode` |
| Same as Present Address | `same_as_present` | `address.sameAsPresent` |

Behavior:

- Store present and permanent addresses separately.
- If `sameAsPresent` is enabled, fill the page's **Same as Present Address** checkbox when available.
- If the portal copies the present address automatically after checking the box, do not fight the portal behavior by filling conflicting permanent values.
- If the checkbox is unavailable, fill permanent address fields from the saved profile.
- District selection controls the available Upazila/P.S. options. Select the district first, wait for the dependent options to update, and then select the matching Upazila/P.S.

### 5.4 SSC / equivalent education

| Form label | Source field name / ID | Profile field |
|---|---|---|
| Examination | `ssc_exam` | `education.ssc.exam` |
| Roll No | `ssc_roll` | `education.ssc.rollNumber` |
| Group / Subject | `ssc_group` | `education.ssc.group` |
| Other Group / Subject | `ssc_group_other` | `education.ssc.groupOther` |
| Board | `ssc_board` | `education.ssc.board` |
| Other Board | `ssc_board_other` | `education.ssc.boardOther` |
| Result Type | `ssc_result_type` | `education.ssc.resultType` |
| GPA / Result Value | `ssc_result` | `education.ssc.resultValue` |
| Passing Year | `ssc_year` | `education.ssc.passingYear` |

The source page includes examination choices such as S.S.C, Dakhil, S.S.C Vocational, O Level/Cambridge, S.S.C Equivalent, and Dakhil Vocational. It also includes board, group/subject, result type, and passing year dropdowns.

### 5.5 HSC / equivalent education

| Form label | Source field name / ID | Profile field |
|---|---|---|
| Examination | `hsc_exam` | `education.hsc.exam` |
| Roll No | `hsc_roll` | `education.hsc.rollNumber` |
| Group / Subject | `hsc_group` | `education.hsc.group` |
| Other Group / Subject | `hsc_group_other` | `education.hsc.groupOther` |
| Board | `hsc_board` | `education.hsc.board` |
| Other Board | `hsc_board_other` | `education.hsc.boardOther` |
| Result Type | `hsc_result_type` | `education.hsc.resultType` |
| GPA / Result Value | `hsc_result` | `education.hsc.resultValue` |
| Passing Year | `hsc_year` | `education.hsc.passingYear` |

### 5.6 Graduation / equivalent education

The screenshot shows a Graduation/Equivalent Level section. Store and map the following fields:

| Form label | Profile field |
|---|---|
| Examination | `education.graduation.exam` |
| University / Institution | `education.graduation.institution` |
| Passing Year | `education.graduation.passingYear` |
| Subject / Degree | `education.graduation.subjectOrDegree` |
| Result | `education.graduation.result` |
| Course Duration | `education.graduation.courseDuration` |

Use the actual field names and option values from the live page/source when implementing the adapter. Do not guess IDs or select values.

### 5.7 Master's / equivalent education

The screenshot shows a Master's/Equivalent Level section with an **If Applicable** checkbox.

| Form label | Profile field |
|---|---|
| Examination | `education.masters.exam` |
| University / Institution | `education.masters.institution` |
| Passing Year | `education.masters.passingYear` |
| Subject / Degree | `education.masters.subjectOrDegree` |
| Result | `education.masters.result` |
| Course Duration | `education.masters.courseDuration` |
| If Applicable | `education.masters.isApplicable` |

Behavior:

- Preserve the user's optional/inapplicable choice.
- If the section is not applicable, do not fill its fields.
- Do not assume that a blank field means a particular qualification.

### 5.8 Job experience

The form supports a repeated job experience section and displays an **ADD MORE** control.

Each job record should be stored as an item in `experience[]`.

| Form label | Source field pattern | Profile field |
|---|---|---|
| Employed on | `job[0][employed_on]` | `experience[].employmentType` |
| Organization | `job[0][organization]` | `experience[].organization` |
| Designation / Post | `job[0][designation]` | `experience[].designation` |
| Address | `job[0][address]` | `experience[].address` |
| Job Start Date | `job[0][job_start_date]` | `experience[].startDate` |
| Job End Date | `job[0][job_end_date]` | `experience[].endDate` |
| Currently Working | `job[0][is_current]` or page-specific checkbox | `experience[].currentlyWorking` |
| Job Description | `job[0][job_description]` | `experience[].description` |

Implementation requirements:

- Support zero, one, or multiple experience records.
- Detect how many experience rows currently exist.
- Use the page's **ADD MORE** control to create additional rows when necessary.
- Wait for each new row to appear before filling it.
- Map each profile experience record to the corresponding row.
- For current employment, select/check the current-working option and do not invent an end date.
- Respect the page's character limit for job descriptions (the supplied source shows a 300-character limit).
- Never duplicate the same record accidentally.

The exact HTML names/IDs for repeated rows may change by index. Build row-aware mapping rather than hardcoding only `job[0]`.

### 5.9 Other qualifications / experiences

The supplied CCB form asks:

1. Whether the applicant has a minimum computer typing speed of **30 words per minute in English and 25 words per minute in Bangla**.
2. Whether the applicant has proficiency in information technology and computer operation.

Profile fields:

- `additionalQualifications.typingSpeedRequirement`
- `additionalQualifications.itAndComputerProficiency`

These are vacancy-specific questions. Do not treat them as universal profile facts for every job portal. Present them for user confirmation when the question or vacancy changes.

### 5.10 Verification and final declaration

The form includes:

- CAPTCHA / verification code.
- A declaration checkbox confirming the submitted information is correct.
- A Submit button.

Rules:

- **Never read, solve, store, generate, or autofill CAPTCHA values.**
- Never interact with CAPTCHA challenge images or verification tokens.
- Never automatically tick the declaration checkbox; the applicant must personally review and confirm the declaration.
- Never click Submit.
- The extension may fill ordinary profile fields and then stop, leaving verification and final confirmation to the applicant.

## 6. Data model

Use a clear, versioned profile schema. Suggested initial structure:

```json
{
  "schemaVersion": 1,
  "personal": {
    "fullNameEnglish": "",
    "fullNameBangla": "",
    "fatherNameEnglish": "",
    "fatherNameBangla": "",
    "motherNameEnglish": "",
    "motherNameBangla": "",
    "dateOfBirth": "",
    "nationality": "Bangladeshi",
    "religion": "",
    "gender": "",
    "maritalStatus": "",
    "spouseName": ""
  },
  "identity": {
    "hasNationalId": "",
    "nationalIdNumber": "",
    "hasBirthRegistration": "",
    "birthRegistrationNumber": ""
  },
  "contact": {
    "mobile": "",
    "email": ""
  },
  "address": {
    "sameAsPresent": false,
    "present": {
      "careOf": "",
      "addressLine": "",
      "district": "",
      "upazila": "",
      "postOffice": "",
      "postCode": ""
    },
    "permanent": {
      "careOf": "",
      "addressLine": "",
      "district": "",
      "upazila": "",
      "postOffice": "",
      "postCode": ""
    }
  },
  "education": {
    "ssc": {},
    "hsc": {},
    "graduation": {},
    "masters": {
      "isApplicable": false
    }
  },
  "experience": [],
  "additionalQualifications": {},
  "applicationDefaults": {
    "quota": "",
    "quotaDetails": "",
    "dictationWriterRequired": "",
    "departmentalStatus": ""
  }
}
```

This is a starting schema, not a reason to force users to complete every property. Optional values should remain empty or be omitted. Add migration logic when the schema changes.

Do not store vacancy-specific hidden form values, CAPTCHA values, OTPs, passwords, payment details, or portal session tokens in the applicant profile.

## 7. Form detection and field matching

### 7.1 Detection strategy

For the first CCB adapter, detect the form using reliable signals such as:

- Form ID: `applicationForm`
- Recognizable page host/path for the CCB Teletalk recruitment site.
- Known field names such as `name`, `name_bn`, `present_district`, `ssc_exam`, and `hsc_exam`.

Do not rely only on page title or visible text.

### 7.2 Matching priority

Use this matching order:

1. Exact `name` attribute.
2. Exact `id` attribute.
3. Explicit adapter mapping.
4. Associated label text and normalized label matching.
5. Carefully constrained fallback matching.

Never fill a field based only on a weak or ambiguous label match. Mark it as **Needs review** instead.

### 7.3 Input support

Support:

- Text inputs
- Email inputs
- Telephone inputs
- Number inputs
- Date inputs
- Textareas
- Select dropdowns
- Checkboxes

For dropdowns:

- Match using the actual option value where known.
- Otherwise match normalized visible option text.
- Do not select the first option as a fallback.
- If no confident match exists, leave the field unchanged and report it.

### 7.4 Dynamic fields and portal behavior

Some fields are conditional or depend on another selection. Examples:

- National ID number appears after the National ID choice.
- Birth registration number appears after the Birth Registration choice.
- Spouse name appears after marital status is selected.
- Upazila/P.S. options depend on the selected district.
- Education group/subject options may depend on examination type.
- GPA/result inputs may appear after selecting a GPA result type.
- Additional job experience fields appear after clicking **ADD MORE**.

Implementation must:

1. Set the controlling field.
2. Dispatch the appropriate input/change events.
3. Wait for the page to update its dependent controls.
4. Re-query the dependent element.
5. Select the correct dependent value.
6. Verify the resulting field value.

Use safe, bounded waits or DOM observation rather than arbitrary long delays. Do not assume that a dependent dropdown is ready immediately.

### 7.5 Framework compatibility

Set values in a way that triggers the page's expected events:

- Update the native input/select value.
- Dispatch bubbling `input` and `change` events when appropriate.
- Verify the final value after the page's own handlers run.

Do not modify hidden fields or application metadata. Do not interfere with the recruitment portal's validation logic.

## 8. Extension interface

### 8.1 Toolbar popup

The popup should provide:

- Extension name and status.
- Detected website/form name.
- Profile completion indicator.
- **Open My Profile** action.
- **Review & Autofill** action when a supported form is detected.
- **Manage Data** action.
- A clear result message after autofill.

### 8.2 Profile/options page

Use a clean, modern, accessible interface. Group fields into sections:

1. Personal Information
2. Identity Information
3. Contact Information
4. Present Address
5. Permanent Address
6. SSC / Equivalent
7. HSC / Equivalent
8. Graduation / Equivalent
9. Master's / Equivalent
10. Job Experience
11. Additional Qualifications
12. Data & Privacy Settings

Requirements:

- Clear labels and helpful placeholders.
- Bangla text must render correctly.
- Show required/optional status where useful.
- Save changes with an explicit Save action or reliable autosave indicator.
- Confirm destructive actions.
- Support adding and removing repeated experience entries.
- Make the page usable at common desktop and narrow popup widths.

### 8.3 Autofill review

Before filling, show a compact review:

- Fields ready to fill.
- Fields that already contain data and will be preserved.
- Fields missing from the profile.
- Fields whose dropdown option could not be matched.
- Conditional or vacancy-specific questions requiring confirmation.

Allow the user to proceed with confidently matched fields while leaving uncertain fields untouched.

## 9. Privacy and security requirements

Applicant information can include highly sensitive personal data, including national ID and birth registration numbers.

Required safeguards:

- Store data locally in the browser by default.
- Do not transmit applicant data to any server.
- Do not add analytics or telemetry that includes personal information.
- Request the minimum browser permissions required.
- Prefer host permissions limited to supported recruitment sites instead of unrestricted access to all websites.
- Never collect passwords, OTPs, CAPTCHA values, payment credentials, or portal session tokens.
- Never automatically submit applications or make payments.
- Do not log personal values to the console.
- Provide clear Delete Profile and Export Backup controls.
- Explain that browser-local storage is not automatically equivalent to encrypted storage.
- Consider optional client-side encryption using Web Crypto and a user-controlled passphrase. If implemented, never transmit the passphrase or encryption key.
- Do not claim that data is encrypted unless encryption is actually implemented and tested.

## 10. Suggested technical architecture

Use a maintainable, modular WebExtensions architecture.

Suggested components:

- `manifest.json` — browser extension manifest.
- `background/` — service worker/background event handling.
- `content/` — supported-page detection, DOM inspection, and autofill.
- `adapters/ccb-teletalk/` — CCB-specific selectors and field mapping.
- `popup/` — toolbar popup UI.
- `options/` or `profile/` — profile management UI.
- `storage/` — profile persistence, schema validation, migration, import/export.
- `shared/` — types, constants, utilities, and browser compatibility helpers.
- `tests/` — unit tests and browser-level tests.

Recommended engineering principles:

- TypeScript.
- Shared WebExtensions-compatible code.
- Browser API compatibility wrapper where necessary.
- Strongly typed profile schema.
- Adapter-based form support so new recruitment portals can be added without rewriting the core.
- Separate profile data from portal-specific mapping.
- Validate imported profile JSON before saving.
- Keep content scripts narrowly scoped.
- Use automated tests for mapping and dynamic form behavior.

The exact UI framework and build tooling may be selected during implementation, but avoid unnecessary backend infrastructure for the first release.

## 11. Adapter-based expansion

The long-term product should support multiple recruitment portals.

Create a common adapter interface with operations conceptually equivalent to:

- `canHandlePage()` — determine whether the adapter supports the current page.
- `getFormDefinition()` — describe supported fields and their profile mappings.
- `inspectForm()` — find available, missing, and ambiguous fields.
- `fillForm()` — fill only approved, confidently matched fields.
- `verifyFilledFields()` — confirm that values were accepted by the page.

The CCB Teletalk adapter is the first implementation. Future portals should be added as separate adapters with their own tested mappings.

Do not assume that all Teletalk recruitment pages use identical field structures. Detect and map each form carefully.

## 12. Testing and acceptance criteria

### Profile management

- [ ] A new user can create a profile.
- [ ] The user can save incomplete profile data.
- [ ] The user can edit and delete individual values.
- [ ] The user can add and remove multiple job experience records.
- [ ] Data remains available after closing and reopening the browser.
- [ ] Export and import work with validation.
- [ ] Invalid or outdated profile schemas are handled safely.

### CCB form autofill

- [ ] The extension detects the supplied CCB Teletalk application form.
- [ ] Basic English and Bangla fields map correctly.
- [ ] Date of birth is formatted correctly for a date input.
- [ ] Identity-dependent fields are handled correctly.
- [ ] Mobile and confirm-mobile receive the same profile number.
- [ ] Present and permanent addresses map correctly.
- [ ] Same-as-present behavior works without conflicting values.
- [ ] District is selected before the dependent Upazila/P.S.
- [ ] SSC, HSC, Graduation, and applicable Master's fields map correctly.
- [ ] GPA/result controls are handled according to the selected result type.
- [ ] Multiple job experience rows are created and filled correctly.
- [ ] Current employment is handled without inventing an end date.
- [ ] Vacancy-specific questions are shown for user review.
- [ ] Unmatched fields remain untouched and are reported.
- [ ] Existing page values are preserved by default.
- [ ] CAPTCHA is untouched.
- [ ] Declaration checkbox is not automatically checked.
- [ ] Submit is never clicked.

### Browser compatibility

- [ ] Install and run in Chrome.
- [ ] Install and run in Edge.
- [ ] Install and run in Brave.
- [ ] Install and run in Opera.
- [ ] Install and run in Firefox.
- [ ] Document any browser-specific limitations.

### Reliability and safety

- [ ] Autofill does not run on unrelated websites.
- [ ] No profile data is sent to an external server.
- [ ] No sensitive data appears in console logs.
- [ ] Autofill result summary accurately reports filled and skipped fields.
- [ ] A failed field does not prevent other safe fields from being filled.
- [ ] The extension never submits the application.

## 13. Implementation phases

### Phase 1 — Foundation

- Set up the extension project and cross-browser build.
- Implement profile schema and local storage.
- Build profile/options UI.
- Add import/export and data deletion.

### Phase 2 — CCB adapter

- Inspect the supplied CCB form structure.
- Implement field mapping.
- Implement conditional and dependent dropdown handling.
- Implement repeated job experience rows.
- Add review-before-fill and fill-result summary.

### Phase 3 — Quality and compatibility

- Add unit and browser tests.
- Test on Chrome, Edge, Brave, Opera, and Firefox.
- Verify privacy and permission boundaries.
- Fix browser-specific behavior.

### Phase 4 — More recruitment portals

- Identify other Bangladesh government recruitment portals.
- Build one adapter at a time.
- Reuse the same applicant profile wherever field meanings match.
- Keep portal-specific and vacancy-specific questions separate.

## 14. Instructions to the AI coding assistant

You are the senior engineer responsible for designing and implementing this extension.

Follow these rules:

1. Read this entire specification before changing or creating files.
2. Inspect the supplied screenshot and HTML source. Treat the actual page structure as the reference for the first adapter.
3. Do not invent selectors, field names, dropdown values, or portal behavior. Inspect the source or live DOM and document uncertainty.
4. Separate reusable applicant data from vacancy-specific fields and portal-specific implementation.
5. Prioritize data safety and accurate field matching over filling every field.
6. Never automate CAPTCHA, OTP, declarations, payments, or final submission.
7. Do not ask the user to provide personal data until the profile UI is ready to collect it securely and locally.
8. When profile information is missing, show an empty field and let the user enter it. Do not fabricate values.
9. Implement in small, testable phases. After each phase, run relevant checks and report what passed, failed, or remains incomplete.
10. Do not claim a browser is supported until the extension has been built and tested in that browser.
11. Keep the code modular so new recruitment portal adapters can be added later.
12. Before implementation, present a concise architecture and development plan, including any important uncertainties discovered in the supplied source.

### First task

Start by inspecting the repository (if one exists), the supplied screenshot, and the complete CCB HTML source. Then propose the architecture, folder structure, profile schema, CCB field-mapping strategy, browser compatibility plan, and implementation milestones. Do not start collecting the applicant's personal information in chat; the extension itself should provide the profile form.
