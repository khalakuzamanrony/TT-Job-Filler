import { sanitizeProfile } from './defaults';
import type { ApplicantProfile } from '../shared/types';

export const BACKUP_FORMAT = 'bd-govt-job-autofill-profile';
export const BACKUP_VERSION = 1;

export interface ProfileBackup {
  format: string;
  version: number;
  exportedAt: string;
  note: string;
  profile: ApplicantProfile;
}

export function buildBackup(profile: ApplicantProfile): ProfileBackup {
  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    note: 'Contains personal data. Store this file securely; it is not encrypted.',
    profile,
  };
}

export function serializeBackup(profile: ApplicantProfile): string {
  return `${JSON.stringify(buildBackup(profile), null, 2)}\n`;
}

export function backupFileName(date = new Date()): string {
  const stamp = date.toISOString().slice(0, 10).replace(/-/g, '');
  return `bd-job-profile-${stamp}.json`;
}

export type BackupParseResult =
  | { ok: true; profile: ApplicantProfile }
  | { ok: false; error: string };

/**
 * Validate an imported backup before anything is written to storage.
 * Unknown keys are dropped; values are trimmed and length-capped.
 */
export function parseBackup(text: string): BackupParseResult {
  if (typeof text !== 'string' || text.trim().length === 0) {
    return { ok: false, error: 'The selected file is empty.' };
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { ok: false, error: 'The file is not valid JSON.' };
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, error: 'The file does not contain a profile object.' };
  }

  const record = parsed as Record<string, unknown>;
  if (typeof record.format === 'string' && record.format !== BACKUP_FORMAT) {
    return { ok: false, error: 'This is not a profile backup created by this extension.' };
  }
  if (typeof record.version === 'number' && record.version > BACKUP_VERSION) {
    return { ok: false, error: 'This backup was created by a newer version of the extension.' };
  }

  const candidate = 'profile' in record ? record.profile : record;
  const profile = sanitizeProfile(candidate);
  if (!profile) {
    return { ok: false, error: 'The file does not contain a recognizable applicant profile.' };
  }
  return { ok: true, profile };
}
