import assert from 'node:assert/strict';
import test from 'node:test';
import { createMemoryArea } from '../src/shared/browser';
import { createEmptyExperience, createEmptyProfile } from '../src/storage/defaults';
import {
  PROFILE_KEY,
  ProfileStore,
  SETTINGS_KEY,
} from '../src/storage/profile-store';
import { fullProfile } from './helpers';

test('saves and reloads a profile from local storage', async () => {
  const area = createMemoryArea();
  const store = new ProfileStore(area);
  const saved = await store.save(fullProfile());

  assert.equal(saved.schemaVersion, 1);
  const loaded = await store.load();
  assert.equal(loaded.issue, undefined);
  assert.equal(loaded.profile.personal.fullNameEnglish, 'Md. Rahim Uddin');
  assert.equal(loaded.profile.personal.fullNameBangla, 'মোঃ রহিম উদ্দিন');
  assert.equal(loaded.profile.experience.length, 2);
  assert.equal(loaded.profile.address.present.district, 'Chittagong');
});

test('incomplete profiles can be saved', async () => {
  const store = new ProfileStore(createMemoryArea());
  const profile = createEmptyProfile();
  profile.personal.fullNameEnglish = 'Only A Name';
  const saved = await store.save(profile);
  assert.equal(saved.personal.fullNameEnglish, 'Only A Name');
  assert.equal(saved.education.ssc.exam, '');
  assert.equal(saved.experience.length, 0);
});

test('values are trimmed and length-capped on save', async () => {
  const store = new ProfileStore(createMemoryArea());
  const profile = createEmptyProfile();
  profile.personal.fullNameEnglish = `   ${'x'.repeat(600)}   `;
  profile.experience = [
    { ...createEmptyExperience(), description: 'y'.repeat(6000) },
  ];
  const saved = await store.save(profile);
  assert.equal(saved.personal.fullNameEnglish.length, 500);
  assert.equal(saved.experience[0]!.description.length, 5000);
});

test('invalid experience ids are replaced', async () => {
  const store = new ProfileStore(createMemoryArea());
  const profile = createEmptyProfile();
  profile.experience = [{ ...createEmptyExperience(), id: 'not a valid id!' }];
  const saved = await store.save(profile);
  assert.notEqual(saved.experience[0]!.id, 'not a valid id!');
  assert.match(saved.experience[0]!.id, /^exp_/);
});

test('unreadable stored data is reported, not loaded', async () => {
  const area = createMemoryArea();
  await area.set({ [PROFILE_KEY]: { something: 'else' } });
  const loaded = await new ProfileStore(area).loadDetailed();
  assert.equal(loaded.issue, 'invalid-stored-profile');
  assert.equal(loaded.profile.personal.fullNameEnglish, '');
});

test('data from a newer schema is not overwritten blindly', async () => {
  const area = createMemoryArea();
  await area.set({
    [PROFILE_KEY]: { schemaVersion: 99, personal: { fullNameEnglish: 'Future' } },
  });
  const loaded = await new ProfileStore(area).loadDetailed();
  assert.equal(loaded.issue, 'newer-schema');
  assert.equal(loaded.profile.personal.fullNameEnglish, '');
});

test('settings default to preserving existing values', async () => {
  const area = createMemoryArea();
  const store = new ProfileStore(area);
  assert.deepEqual(await store.loadSettings(), { preserveExistingValues: true });

  await store.saveSettings({ preserveExistingValues: false });
  assert.deepEqual(await store.loadSettings(), { preserveExistingValues: false });

  const raw = await area.get(SETTINGS_KEY);
  assert.deepEqual(raw[SETTINGS_KEY], { preserveExistingValues: false });
});

test('clear removes the profile and settings', async () => {
  const area = createMemoryArea();
  const store = new ProfileStore(area);
  await store.save(fullProfile());
  await store.saveSettings({ preserveExistingValues: false });

  await store.clear();

  const stored = await area.get([PROFILE_KEY, SETTINGS_KEY]);
  assert.deepEqual(stored, {});
  const loaded = await store.load();
  assert.equal(loaded.profile.personal.fullNameEnglish, '');
});
