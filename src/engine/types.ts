import type { ApplicantProfile } from '../shared/types';

export type ControlKind =
  | 'text'
  | 'textarea'
  | 'select'
  | 'checkbox'
  | 'date'
  | 'email'
  | 'tel'
  | 'number';

/** Why a field is or is not fillable. Deliberately excludes personal values. */
export type FieldStatus =
  | 'ready'
  | 'pending-row'
  | 'already-filled'
  | 'missing-profile'
  | 'no-option-match'
  | 'needs-confirmation'
  | 'control-missing'
  | 'not-visible'
  | 'not-applicable'
  | 'unsupported-control';

export interface FieldPlanItem {
  id: string;
  label: string;
  section: string;
  status: FieldStatus;
  /** Short human explanation, e.g. "Option not found on this page". */
  detail?: string;
  /** Vacancy-specific answers need a per-vacancy confirmation. */
  vacancySpecific?: boolean;
}

export type FillStatus =
  | 'filled'
  | 'already-filled'
  | 'skipped-existing'
  | 'skipped-unapproved'
  | 'missing-profile'
  | 'no-option-match'
  | 'needs-confirmation'
  | 'not-visible'
  | 'not-applicable'
  | 'unmatched'
  | 'failed';

export interface FillResultItem {
  id: string;
  label: string;
  section: string;
  status: FillStatus;
  detail?: string;
}

/**
 * One profile value -> one page control. Adapters describe the form with these;
 * the engine contains no portal-specific knowledge.
 */
export interface FieldMapping {
  /** Stable id, used for approve-by-id messaging and reporting. */
  id: string;
  label: string;
  section: string;
  /** Dot path into the applicant profile, e.g. `personal.fullNameEnglish`. */
  profilePath: string;
  /** Candidate selectors, most precise first. Never rely on one alone. */
  selectors: string[];
  kind: ControlKind;
  /** Extra normalized aliases for the page's dropdown option text. */
  optionAliases?: string[];
  /** Optional custom value resolution (e.g. confirm-mobile mirrors mobile). */
  valueFrom?: (profile: ApplicantProfile) => string;
  /** Max characters accepted by the page control. */
  maxLength?: number;
  /** Approval gate for vacancy-specific questions. */
  vacancySpecific?: boolean;
  /** Id of the controlling mapping; the control may appear only after it is set. */
  dependsOn?: string;
  /** Select whose options are populated by the page after the parent changes. */
  dependent?: boolean;
  /** Index of the repeated record this mapping belongs to, if any. */
  rowIndex?: number;
  /** Custom element resolution for repeated rows or unlabeled controls. */
  resolve?: (doc: Document) => Element | null;
  /** Force a checkbox to a fixed state (used for section-level toggles). */
  checkboxState?: (profile: ApplicantProfile) => boolean;
  /** Field intentionally has no value in the current state (e.g. no end date). */
  isNotApplicable?: (profile: ApplicantProfile) => boolean;
}
