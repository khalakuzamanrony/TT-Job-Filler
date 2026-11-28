import assert from 'node:assert/strict';
import test from 'node:test';
import { ccbTeletalkAdapter } from '../src/adapters/ccb-teletalk';
import { planMappings, type PlanOptions } from '../src/engine/plan';
import type { FieldPlanItem } from '../src/engine/types';
import { createEmptyProfile } from '../src/storage/defaults';
import { control, fullProfile, loadCcbFixture } from './helpers';

const DEFAULT_PLAN: PlanOptions = { includeVacancySpecific: false, preserveExisting: true };

async function plan(profile = fullProfile(), options: PlanOptions = DEFAULT_PLAN) {
  const dom = await loadCcbFixture();
  const doc = dom.window.document;
  const mappings = ccbTeletalkAdapter.getMappings(profile, doc);
  const items = planMappings(mappings, profile, doc, options);
  return { dom, doc, mappings, items };
}

function statusOf(items: FieldPlanItem[], id: string): FieldPlanItem['status'] {
  const item = items.find((entry) => entry.id === id);
  assert.ok(item, `plan is missing ${id}`);
  return item!.status;
}

test('saved values are planned as ready, unsaved ones as missing', async () => {
  const profile = fullProfile();
  profile.personal.motherNameEnglish = '';
  const { items } = await plan(profile);

  assert.equal(statusOf(items, 'personal.fullNameEnglish'), 'ready');
  assert.equal(statusOf(items, 'personal.dateOfBirth'), 'ready');
  assert.equal(statusOf(items, 'personal.fullNameBangla'), 'ready');
  assert.equal(statusOf(items, 'personal.motherNameEnglish'), 'missing-profile');
});

test('existing page values are preserved by default', async () => {
  const profile = fullProfile();
  const { doc, mappings } = await plan(profile);
  control(doc, 'name').value = 'Typed By The Applicant';
  const items = planMappings(mappings, profile, doc, DEFAULT_PLAN);
  assert.equal(statusOf(items, 'personal.fullNameEnglish'), 'already-filled');

  const overwrite = planMappings(mappings, profile, doc, {
    ...DEFAULT_PLAN,
    preserveExisting: false,
  });
  assert.equal(statusOf(overwrite, 'personal.fullNameEnglish'), 'ready');
});

test('conditional identity fields are planned even before the parent is answered', async () => {
  const { dom, items } = await plan();
  const doc = dom.window.document;
  assert.equal(doc.getElementById('nid_no_row')!.classList.contains('hidden'), true);
  assert.equal(statusOf(items, 'identity.hasNationalId'), 'ready');
  assert.equal(statusOf(items, 'identity.nationalIdNumber'), 'ready');

  // Spouse name appears only after "Married" is selected.
  assert.equal(statusOf(items, 'personal.spouseName'), 'ready');
  assert.equal(statusOf(items, 'personal.maritalStatus'), 'ready');
});

test('masters fields are planned while the "If applicable" toggle is still unchecked', async () => {
  const { items } = await plan();
  assert.equal(statusOf(items, 'education.masters.isApplicable'), 'ready');
  assert.equal(statusOf(items, 'education.masters.exam'), 'ready');
  assert.equal(statusOf(items, 'education.masters.institution'), 'ready');
});

test('vacancy-specific questions wait for confirmation', async () => {
  const withoutConfirmation = await plan();
  assert.equal(statusOf(withoutConfirmation.items, 'additional.typingSpeed'), 'needs-confirmation');
  assert.equal(
    statusOf(withoutConfirmation.items, 'additional.itProficiency'),
    'needs-confirmation',
  );

  const withConfirmation = await plan(fullProfile(), {
    ...DEFAULT_PLAN,
    includeVacancySpecific: true,
  });
  assert.equal(statusOf(withConfirmation.items, 'additional.typingSpeed'), 'ready');
  assert.equal(statusOf(withConfirmation.items, 'additional.itProficiency'), 'ready');
});

test('unsaved jobs that have no row yet are planned as pending rows', async () => {
  const { items } = await plan();
  assert.equal(statusOf(items, 'experience.0.organization'), 'ready');
  assert.equal(statusOf(items, 'experience.1.organization'), 'pending-row');
  assert.equal(statusOf(items, 'experience.1.currentlyWorking'), 'pending-row');
});

test('sections marked not applicable are skipped, not filled', async () => {
  const profile = fullProfile();
  profile.education.masters.isApplicable = false;
  profile.experience = [];
  const { items } = await plan(profile);
  assert.equal(statusOf(items, 'education.masters.isApplicable'), 'not-applicable');
  assert.equal(statusOf(items, 'experience.applicable'), 'not-applicable');
  // With no saved records there is nothing to map for job rows.
  assert.equal(items.some((item) => item.id === 'experience.0.organization'), false);
  assert.equal(items.some((item) => item.id.startsWith('experience.1.')), false);
});

test('a dropdown value that is absent is reported, never guessed', async () => {
  const profile = fullProfile();
  profile.address.present.district = 'Sylhet';
  const { items } = await plan(profile);
  assert.equal(statusOf(items, 'address.present.district'), 'no-option-match');
});

test('empty profile leaves every mapped field missing', async () => {
  const profile = createEmptyProfile();
  profile.personal.nationality = '';
  const { items } = await plan(profile);
  const ready = items.filter((item) => item.status === 'ready');
  assert.equal(ready.length, 0);
  assert.equal(items.length > 50, true);
});

test('captcha, declaration, and submit controls are blocked by the engine safety net', async () => {
  const dom = await loadCcbFixture();
  const doc = dom.window.document;
  const profile = fullProfile();
  const synthetic = [
    {
      id: 'captcha',
      label: 'Verification code',
      section: 'test',
      profilePath: 'personal.fullNameEnglish',
      selectors: ['[name="captcha_code"]'],
      kind: 'text' as const,
    },
    {
      id: 'declaration',
      label: 'Declaration',
      section: 'test',
      profilePath: 'personal.fullNameEnglish',
      selectors: ['[name="declaration"]'],
      kind: 'checkbox' as const,
    },
    {
      id: 'submit',
      label: 'Submit',
      section: 'test',
      profilePath: 'personal.fullNameEnglish',
      selectors: ['#submit'],
      kind: 'text' as const,
    },
  ];
  const items = planMappings(synthetic, profile, doc, DEFAULT_PLAN);
  for (const item of items) assert.equal(item.status, 'unsupported-control');
});

test('planning never changes the page', async () => {
  const dom = await loadCcbFixture();
  const doc = dom.window.document;
  const before = doc.getElementById('applicationForm')!.innerHTML;
  const profile = fullProfile();
  planMappings(ccbTeletalkAdapter.getMappings(profile, doc), profile, doc, {
    includeVacancySpecific: true,
    preserveExisting: true,
  });
  assert.equal(doc.getElementById('applicationForm')!.innerHTML, before);
  assert.equal(ccbTeletalkAdapter.countRows(doc), 1);
});
