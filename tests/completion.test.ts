import assert from 'node:assert/strict';
import test from 'node:test';
import { computeCompletion, isProfileEmpty } from '../src/shared/completion';
import { createEmptyProfile } from '../src/storage/defaults';
import { fullProfile } from './helpers';

test('a fresh profile is empty and 0% complete', () => {
  const profile = createEmptyProfile();
  assert.equal(isProfileEmpty(profile), true);
  const completion = computeCompletion(profile);
  assert.equal(completion.filled, 0);
  assert.equal(completion.percent, 0);
  assert.equal(completion.missing.length, completion.total);
  assert.ok(completion.total >= 30);
});

test('a complete profile reaches 100%', () => {
  const completion = computeCompletion(fullProfile());
  assert.deepEqual(completion.missing, []);
  assert.equal(completion.percent, 100);
  assert.equal(completion.filled, completion.total);
});

test('missing fields are reported with their section', () => {
  const profile = fullProfile();
  profile.personal.fullNameEnglish = '';
  profile.address.present.district = '';
  const completion = computeCompletion(profile);
  assert.equal(completion.percent < 100, true);
  const paths = completion.missing.map((field) => field.path);
  assert.ok(paths.includes('personal.fullNameEnglish'));
  assert.ok(paths.includes('address.present.district'));
  const personal = completion.sections.find((section) => section.id === 'personal');
  assert.ok(personal);
  assert.ok(personal!.filled < personal!.total);
});

test('a profile with any value is not empty', () => {
  const profile = createEmptyProfile();
  profile.personal.fullNameEnglish = 'X';
  assert.equal(isProfileEmpty(profile), false);
});
