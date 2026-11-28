import assert from 'node:assert/strict';
import test from 'node:test';
import { ccbTeletalkAdapter } from '../src/adapters/ccb-teletalk';
import { applyMappings } from '../src/engine/apply';
import { planMappings } from '../src/engine/plan';
import type { ApplicantProfile } from '../src/shared/types';
import { control, fullProfile, loadCcbFixture, valueOf } from './helpers';

interface FillOutcome {
  doc: Document;
  rowsAdded: number;
  results: Awaited<ReturnType<typeof applyMappings>>;
}

async function fill(
  profile: ApplicantProfile,
  options: { includeVacancySpecific?: boolean; overwriteExisting?: boolean } = {},
): Promise<FillOutcome> {
  const dom = await loadCcbFixture();
  const doc = dom.window.document;
  const includeVacancySpecific = options.includeVacancySpecific ?? true;
  const overwriteExisting = options.overwriteExisting ?? false;

  const plan = planMappings(
    ccbTeletalkAdapter.getMappings(profile, doc),
    profile,
    doc,
    { includeVacancySpecific, preserveExisting: overwriteExisting },
  );
  const approved = new Set(
    plan
      .filter((item) => item.status === 'ready' || item.status === 'pending-row')
      .map((item) => item.id),
  );

  const rowsAdded = await ccbTeletalkAdapter.prepareRows(profile, doc);
  const results = await applyMappings(
    ccbTeletalkAdapter.getMappings(profile, doc),
    profile,
    doc,
    { approvedIds: approved, overwriteExisting },
  );
  return { doc, rowsAdded, results };
}

function failed(results: FillOutcome['results']) {
  return results.filter((item) => item.status === 'failed');
}

test('fills personal, identity, and contact fields and verifies them', async () => {
  const { doc, results } = await fill(fullProfile());

  assert.equal(valueOf(doc, 'name'), 'Md. Rahim Uddin');
  assert.equal(valueOf(doc, 'name_bn'), 'মোঃ রহিম উদ্দিন');
  assert.equal(valueOf(doc, 'father'), 'Abdul Karim');
  assert.equal(valueOf(doc, 'mother_bn'), 'রহিমা বেগম');
  assert.equal(valueOf(doc, 'dob'), '1995-04-12');
  assert.equal(valueOf(doc, 'nationality'), '1');
  assert.equal(valueOf(doc, 'religion'), '1');
  assert.equal(valueOf(doc, 'gender'), '1');

  assert.equal(valueOf(doc, 'nid'), '1');
  assert.equal(valueOf(doc, 'nid_no'), '1995123456789');
  assert.equal(valueOf(doc, 'breg'), '1');
  assert.equal(valueOf(doc, 'breg_no'), '12345678901234567');
  assert.equal(valueOf(doc, 'marital_status'), '2');
  assert.equal(valueOf(doc, 'spouse_name'), 'Fatema Akter');

  assert.equal(valueOf(doc, 'mobile'), '01712345678');
  assert.equal(valueOf(doc, 'confirm_mobile'), '01712345678');
  assert.equal(valueOf(doc, 'email'), 'rahim@example.com');
  assert.equal(valueOf(doc, 'quota'), '1');
  assert.equal(valueOf(doc, 'dep_status'), '0');

  assert.deepEqual(failed(results), []);
});

test('district is selected before its dependent upazila', async () => {
  const { doc } = await fill(fullProfile());
  // Profile stores the older "Chittagong"; the page offers "Chattogram".
  assert.equal(valueOf(doc, 'present_district'), '2');
  assert.equal(
    (control(doc, 'present_upazila') as HTMLSelectElement).selectedOptions[0]!.textContent,
    'Patiya',
  );
});

test('same-as-present is checked before permanent fields, without conflicts', async () => {
  const { doc, results } = await fill(fullProfile());
  assert.equal(valueOf(doc, 'same_as_present'), 'true');
  assert.equal(valueOf(doc, 'permanent_careof'), 'Abdul Karim');
  assert.equal(valueOf(doc, 'permanent_village'), 'House 12, Road 4, Mirpur');
  assert.equal(valueOf(doc, 'permanent_district'), '2');
  assert.equal(valueOf(doc, 'permanent_postcode'), '1216');
  assert.deepEqual(failed(results), []);
});

test('SSC and HSC fields are mapped including the dependent result value', async () => {
  const { doc } = await fill(fullProfile());

  assert.equal(valueOf(doc, 'ssc_exam'), '1');
  assert.equal(valueOf(doc, 'ssc_roll'), '123456');
  assert.equal(valueOf(doc, 'ssc_group'), '1');
  assert.equal(valueOf(doc, 'ssc_board'), '1');
  assert.equal(valueOf(doc, 'ssc_result_type'), '1');
  assert.equal(valueOf(doc, 'ssc_result'), '4.83');
  assert.equal(valueOf(doc, 'ssc_year'), '2011');

  assert.equal(valueOf(doc, 'hsc_exam'), '1');
  assert.equal(valueOf(doc, 'hsc_board'), '3');
  assert.equal(valueOf(doc, 'hsc_result'), '4.50');
  assert.equal(valueOf(doc, 'hsc_year'), '2013');
});

test('graduation and masters are filled through the scoped label lookup', async () => {
  const { doc } = await fill(fullProfile());

  assert.equal(valueOf(doc, 'g_exam_field'), '1');
  assert.equal(valueOf(doc, 'g_university_field'), '1');
  assert.equal(valueOf(doc, 'g_year_field'), '2017');
  assert.equal(valueOf(doc, 'g_subject_field'), '1');
  assert.equal(valueOf(doc, 'g_result_field'), '1');
  assert.equal(valueOf(doc, 'g_duration_field'), '2');

  assert.equal(valueOf(doc, 'masters_applicable'), 'true');
  assert.equal(valueOf(doc, 'm_exam_field'), '1');
  assert.equal(valueOf(doc, 'm_university_field'), '1');
  assert.equal(valueOf(doc, 'm_year_field'), '2019');
  assert.equal(valueOf(doc, 'm_duration_field'), '1');
});

test('a second job row is created with ADD MORE and filled', async () => {
  const profile = fullProfile();
  const { doc, rowsAdded } = await fill(profile);

  assert.equal(rowsAdded, 1);
  assert.equal(valueOf(doc, 'job[0][employed_on]'), '1');
  assert.equal(valueOf(doc, 'job[0][organization]'), 'Ministry of Commerce');
  assert.equal(valueOf(doc, 'job[0][designation]'), 'Assistant');
  assert.equal(valueOf(doc, 'job[0][address]'), 'Dhaka');
  assert.equal(valueOf(doc, 'job[0][job_start_date]'), '2018-01-01');
  assert.equal(valueOf(doc, 'job[0][job_end_date]'), '2020-12-31');
  assert.equal(valueOf(doc, 'job[0][is_current]'), 'false');

  assert.equal(valueOf(doc, 'job[1][employed_on]'), '2');
  assert.equal(valueOf(doc, 'job[1][organization]'), 'Beximco');
  assert.equal(valueOf(doc, 'job[1][designation]'), 'Officer');
  assert.equal(valueOf(doc, 'job[1][job_start_date]'), '2021-02-01');
  // Currently working: no end date is invented.
  assert.equal(valueOf(doc, 'job[1][job_end_date]'), '');
  assert.equal(valueOf(doc, 'job[1][is_current]'), 'true');

  assert.equal(valueOf(doc, 'job[0][job_description]'), 'Handled files and correspondence.');
  assert.equal(valueOf(doc, 'job[1][job_description]').length, 300);
});

test('captcha, declaration, and submit are never touched', async () => {
  const { doc, results } = await fill(fullProfile());
  assert.equal(valueOf(doc, 'captcha_code'), '');
  assert.equal(valueOf(doc, 'declaration'), 'false');
  assert.equal(
    (doc.defaultView as unknown as { __submitCount?: number }).__submitCount ?? 0,
    0,
  );

  const ids = results.map((item) => item.id).join(' ');
  assert.equal(ids.includes('captcha'), false);
  assert.equal(ids.includes('declaration'), false);
});

test('vacancy-specific answers are only filled after confirmation', async () => {
  const withoutConfirmation = await fill(fullProfile(), { includeVacancySpecific: false });
  assert.equal(valueOf(withoutConfirmation.doc, 'typing_speed_probe'), '');
  assert.equal(valueOf(withoutConfirmation.doc, 'it_probe'), '');

  const withConfirmation = await fill(fullProfile(), { includeVacancySpecific: true });
  assert.equal(valueOf(withConfirmation.doc, 'typing_speed_probe'), '1');
  assert.equal(valueOf(withConfirmation.doc, 'it_probe'), '1');
});

test('existing page values are preserved unless overwrite is chosen', async () => {
  const dom = await loadCcbFixture();
  const doc = dom.window.document;
  const profile = fullProfile();
  const name = control(doc, 'name') as HTMLInputElement;
  name.value = 'Entered By Applicant';

  const planKeep = planMappings(
    ccbTeletalkAdapter.getMappings(profile, doc),
    profile,
    doc,
    { includeVacancySpecific: true, preserveExisting: true },
  );
  assert.equal(
    planKeep.find((item) => item.id === 'personal.fullNameEnglish')?.status,
    'already-filled',
  );
  const keepResults = await applyMappings(
    ccbTeletalkAdapter.getMappings(profile, doc),
    profile,
    doc,
    {
      approvedIds: new Set(
        planKeep.filter((item) => item.status === 'ready').map((item) => item.id),
      ),
      overwriteExisting: false,
    },
  );
  assert.equal(name.value, 'Entered By Applicant');
  assert.equal(
    keepResults.some((item) => item.status === 'skipped-existing'),
    true,
  );

  const planOverwrite = planMappings(
    ccbTeletalkAdapter.getMappings(profile, doc),
    profile,
    doc,
    { includeVacancySpecific: true, preserveExisting: false },
  );
  await applyMappings(ccbTeletalkAdapter.getMappings(profile, doc), profile, doc, {
    approvedIds: new Set(
      planOverwrite.filter((item) => item.status === 'ready').map((item) => item.id),
    ),
    overwriteExisting: true,
  });
  assert.equal(name.value, 'Md. Rahim Uddin');
});

test('filling dispatches input and change events for portal scripts', async () => {
  const dom = await loadCcbFixture();
  const doc = dom.window.document;
  const profile = fullProfile();
  const post = control(doc, 'present_post');
  let inputs = 0;
  let changes = 0;
  post.addEventListener('input', () => {
    inputs += 1;
  });
  post.addEventListener('change', () => {
    changes += 1;
  });

  const plan = planMappings(
    ccbTeletalkAdapter.getMappings(profile, doc),
    profile,
    doc,
    { includeVacancySpecific: true, preserveExisting: false },
  );
  await applyMappings(ccbTeletalkAdapter.getMappings(profile, doc), profile, doc, {
    approvedIds: new Set(
      plan.filter((item) => item.status === 'ready' || item.status === 'pending-row').map((item) => item.id),
    ),
    overwriteExisting: false,
  });

  assert.equal(post.value, 'Mirpur');
  assert.equal(inputs, 1);
  assert.equal(changes, 1);
});

test('missing profile values are never fabricated on the page', async () => {
  const profile = fullProfile();
  profile.identity.nationalIdNumber = '';
  profile.personal.fullNameEnglish = '';
  const { doc, results } = await fill(profile);
  assert.equal(valueOf(doc, 'nid_no'), '');
  assert.equal(valueOf(doc, 'name'), '');
  assert.equal(control(doc, 'name').getAttribute('value'), null);
  assert.equal(
    results.some((item) => item.id === 'personal.fullNameEnglish'),
    false,
  );
});

test('a second run does not duplicate job rows', async () => {
  const dom = await loadCcbFixture();
  const doc = dom.window.document;
  const profile = fullProfile();
  const first = await ccbTeletalkAdapter.prepareRows(profile, doc);
  const second = await ccbTeletalkAdapter.prepareRows(profile, doc);
  assert.equal(first, 1);
  assert.equal(second, 0);
  assert.equal(ccbTeletalkAdapter.countRows(doc), 2);
});
