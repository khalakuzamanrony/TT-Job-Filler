import type { ApplicantProfile } from './types';

type AnyRecord = Record<string, unknown>;

/**
 * Read a dot path like `address.present.district` — or `experience.0.organization`
 * for a repeated record — from the profile.
 */
export function readPath(profile: ApplicantProfile, path: string): string {
  let cursor: unknown = profile;
  for (const part of path.split('.')) {
    if (cursor === null || typeof cursor !== 'object') return '';
    if (Array.isArray(cursor)) {
      const index = Number(part);
      if (!Number.isInteger(index) || index < 0) return '';
      cursor = cursor[index];
    } else {
      cursor = (cursor as AnyRecord)[part];
    }
    if (cursor === undefined || cursor === null) return '';
  }
  return typeof cursor === 'string' ? cursor : '';
}

export function hasPathValue(profile: ApplicantProfile, path: string): boolean {
  return readPath(profile, path).trim().length > 0;
}

export function joinPath(...parts: string[]): string {
  return parts.filter(Boolean).join('.');
}

export function truncate(value: string, maxLength?: number): string {
  if (!maxLength || value.length <= maxLength) return value;
  return value.slice(0, maxLength).trimEnd();
}
