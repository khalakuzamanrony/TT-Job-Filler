import type { ApplicantProfile } from '../shared/types';
import { clampValue } from './dom';
import { readPath } from './paths';
import type { FieldMapping } from './types';

export function desiredTextValue(mapping: FieldMapping, profile: ApplicantProfile): string {
  const raw = mapping.valueFrom
    ? mapping.valueFrom(profile)
    : readPath(profile, mapping.profilePath);
  return clampValue((raw ?? '').trim(), mapping.maxLength);
}

export function desiredCheckboxState(mapping: FieldMapping, profile: ApplicantProfile): boolean {
  if (mapping.checkboxState) return mapping.checkboxState(profile);
  const value = readPath(profile, mapping.profilePath).trim().toLowerCase();
  return value === 'yes' || value === 'true';
}

export function optionCandidates(mapping: FieldMapping, profile: ApplicantProfile): string[] {
  const value = desiredTextValue(mapping, profile);
  const candidates = [value, ...(mapping.optionAliases ?? [])];
  return candidates.map((item) => item.trim()).filter(Boolean);
}
