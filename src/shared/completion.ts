import { readPath } from './paths';
import { PROFILE_SECTIONS } from './profile-schema';
import type { ApplicantProfile } from './types';

export interface MissingField {
  path: string;
  label: string;
  sectionId: string;
  sectionTitle: string;
}

export interface SectionProgress {
  id: string;
  title: string;
  filled: number;
  total: number;
}

export interface CompletionResult {
  percent: number;
  filled: number;
  total: number;
  missing: MissingField[];
  sections: SectionProgress[];
}

/**
 * Completion is based on the fields a portal needs most (marked `core` in the
 * profile schema). Optional sections such as "Application Defaults" and
 * vacancy-specific answers never drag the figure down.
 */
export function computeCompletion(profile: ApplicantProfile): CompletionResult {
  const missing: MissingField[] = [];
  const sections: SectionProgress[] = [];
  let filled = 0;
  let total = 0;

  for (const section of PROFILE_SECTIONS) {
    const fields = (section.fields ?? []).filter((field) => field.core);
    if (fields.length === 0) continue;
    let sectionFilled = 0;
    for (const field of fields) {
      total += 1;
      if (readPath(profile, field.path).trim()) {
        filled += 1;
        sectionFilled += 1;
      } else {
        missing.push({
          path: field.path,
          label: field.label,
          sectionId: section.id,
          sectionTitle: section.title,
        });
      }
    }
    sections.push({
      id: section.id,
      title: section.title,
      filled: sectionFilled,
      total: fields.length,
    });
  }

  const percent = total === 0 ? 100 : Math.round((filled / total) * 100);
  return { percent, filled, total, missing, sections };
}

/**
 * True when nothing beyond the schema defaults has been saved yet (first-run
 * detection). A default nationality does not make a profile "filled in".
 */
export function isProfileEmpty(profile: ApplicantProfile): boolean {
  for (const section of PROFILE_SECTIONS) {
    for (const field of section.fields ?? []) {
      const value = readPath(profile, field.path).trim();
      if (!value) continue;
      if (field.path === 'personal.nationality' && value === 'Bangladeshi') continue;
      return false;
    }
  }
  return profile.experience.length === 0;
}
