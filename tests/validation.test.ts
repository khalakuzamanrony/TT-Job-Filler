import assert from 'node:assert/strict';
import test from 'node:test';
import { createEmptyProfile } from '../src/storage/defaults';
import { validateProfile } from '../src/shared/validation';
import { fullProfile } from './helpers';

test('the reference profile is valid', () => {
  assert.deepEqual(validateProfile(fullProfile()), []);
});

test('an empty profile is valid (partial saves are allowed)', () => {
  assert.deepEqual(validateProfile(createEmptyProfile()), []);
});

test('mobile numbers must look Bangladeshi', () => {
  const profile = fullProfile();
  profile.contact.mobile = '12345';
  const issues = validateProfile(profile);
  assert.equal(issues.some((issue) => issue.path === 'contact.mobile'), true);
});

test('email format is checked', () => {
  const profile = fullProfile();
  profile.contact.email = 'not-an-email';
  assert.equal(
    validateProfile(profile).some((issue) => issue.path === 'contact.email'),
    true,
  );
});

test('NID must be present when the user says they have one', () => {
  const profile = fullProfile();
  profile.identity.nationalIdNumber = '';
  assert.equal(
    validateProfile(profile).some((issue) => issue.path === 'identity.nationalIdNumber'),
    true,
  );

  profile.identity.hasNationalId = 'No';
  assert.deepEqual(validateProfile(profile), []);
});

test('date of birth cannot be in the future or invalid', () => {
  const profile = fullProfile();
  profile.personal.dateOfBirth = '2999-01-01';
  assert.equal(
    validateProfile(profile).some((issue) => issue.path === 'personal.dateOfBirth'),
    true,
  );
  profile.personal.dateOfBirth = '1995-02-31';
  assert.equal(
    validateProfile(profile).some((issue) => issue.path === 'personal.dateOfBirth'),
    true,
  );
});

test('job end date cannot be before its start date', () => {
  const profile = fullProfile();
  profile.experience[0]!.endDate = '2017-01-01';
  const issues = validateProfile(profile);
  assert.equal(
    issues.some((issue) => issue.path === 'experience.0.endDate'),
    true,
  );
});

test('passing years must be four digits', () => {
  const profile = fullProfile();
  profile.education.ssc.passingYear = '11';
  assert.equal(
    validateProfile(profile).some((issue) => issue.path === 'education.ssc.passingYear'),
    true,
  );
});
