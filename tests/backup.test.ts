import assert from 'node:assert/strict';
import test from 'node:test';
import { createEmptyProfile } from '../src/storage/defaults';
import {
  BACKUP_FORMAT,
  backupFileName,
  buildBackup,
  parseBackup,
  serializeBackup,
} from '../src/storage/backup';
import { fullProfile } from './helpers';

test('a backup round-trips the profile', () => {
  const profile = fullProfile();
  const parsed = parseBackup(serializeBackup(profile));
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;
  assert.equal(parsed.profile.personal.fullNameEnglish, profile.personal.fullNameEnglish);
  assert.equal(parsed.profile.education.hsc.resultValue, '4.50');
  assert.equal(parsed.profile.experience.length, 2);
});

test('backup envelope identifies the format and warns about encryption', () => {
  const backup = buildBackup(fullProfile());
  assert.equal(backup.format, BACKUP_FORMAT);
  assert.equal(backup.version, 1);
  assert.match(backup.note, /not encrypted/i);
});

test('backup file name is dated and json', () => {
  const name = backupFileName(new Date('2026-11-28T10:00:00Z'));
  assert.equal(name, 'bd-job-profile-20261128.json');
});

test('invalid JSON is rejected', () => {
  const parsed = parseBackup('{ not json');
  assert.equal(parsed.ok, false);
  if (!parsed.ok) assert.match(parsed.error, /valid JSON/i);
});

test('a foreign file format is rejected', () => {
  const parsed = parseBackup(JSON.stringify({ format: 'some-other-app', profile: {} }));
  assert.equal(parsed.ok, false);
  if (!parsed.ok) assert.match(parsed.error, /not a profile backup/i);
});

test('a backup from a newer version is rejected', () => {
  const parsed = parseBackup(
    JSON.stringify({ format: BACKUP_FORMAT, version: 9, profile: fullProfile() }),
  );
  assert.equal(parsed.ok, false);
  if (!parsed.ok) assert.match(parsed.error, /newer version/i);
});

test('a bare profile object is accepted and sanitized', () => {
  const raw = {
    ...fullProfile(),
    unexpected: 'drop me',
    personal: { fullNameEnglish: '  Trimmed Name  ', mystery: 'nope' },
    experience: [{ organization: 'Org', id: 'bad id!' }],
  };
  const parsed = parseBackup(JSON.stringify(raw));
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;
  assert.equal(parsed.profile.personal.fullNameEnglish, 'Trimmed Name');
  assert.equal((parsed.profile as unknown as Record<string, unknown>).unexpected, undefined);
  assert.equal(
    (parsed.profile.personal as unknown as Record<string, unknown>).mystery,
    undefined,
  );
  assert.equal(parsed.profile.experience.length, 1);
});

test('an object with no profile sections is rejected', () => {
  const parsed = parseBackup(JSON.stringify({ hello: 'world' }));
  assert.equal(parsed.ok, false);
  if (!parsed.ok) assert.match(parsed.error, /recognizable/i);
});

test('empty export of a fresh profile still validates', () => {
  const parsed = parseBackup(serializeBackup(createEmptyProfile()));
  assert.equal(parsed.ok, true);
});
