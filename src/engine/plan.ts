import type { ApplicantProfile } from '../shared/types';
import {
  controlHasValue,
  isDisabled,
  isForbiddenControl,
  isInputElement,
  isSelectElement,
  isTextAreaElement,
  isVisible,
  resolveElement,
} from './dom';
import { hasOnlyPlaceholder, matchOption } from './options';
import { optionCandidates, desiredCheckboxState, desiredTextValue } from './values';
import type { FieldMapping, FieldPlanItem, FieldStatus } from './types';

export interface PlanOptions {
  /** Include vacancy-specific answers only when the user opted in. */
  includeVacancySpecific: boolean;
  /** When false, fields with existing page values are planned for replacement. */
  preserveExisting: boolean;
}

interface PlanContext {
  profile: ApplicantProfile;
  doc: Document;
  options: PlanOptions;
  byId: Map<string, FieldMapping>;
}

function item(mapping: FieldMapping, status: FieldStatus, detail?: string): FieldPlanItem {
  const entry: FieldPlanItem = {
    id: mapping.id,
    label: mapping.label,
    section: mapping.section,
    status,
  };
  if (detail) entry.detail = detail;
  if (mapping.vacancySpecific) entry.vacancySpecific = true;
  return entry;
}

/** True when a hidden field's controlling answer is still waiting to be filled. */
function parentIsPending(mapping: FieldMapping, ctx: PlanContext): boolean {
  if (!mapping.dependsOn) return false;
  const parent = ctx.byId.get(mapping.dependsOn);
  if (!parent) return false;
  const parentElement = resolveElement(ctx.doc, parent);
  if (!parentElement) return false;

  // Section toggles ("If applicable") gate their fields when they are checked.
  if (parent.kind === 'checkbox') {
    const isChecked = isInputElement(parentElement) && parentElement.checked;
    return desiredCheckboxState(parent, ctx.profile) && !isChecked;
  }

  if (controlHasValue(parentElement)) return false;
  return desiredTextValue(parent, ctx.profile).length > 0;
}

/**
 * Build a plan without changing the page. Every mapping is inspected against
 * the current DOM; nothing is filled here.
 */
export function planMappings(
  mappings: FieldMapping[],
  profile: ApplicantProfile,
  doc: Document,
  options: PlanOptions,
): FieldPlanItem[] {
  const ctx: PlanContext = {
    profile,
    doc,
    options,
    byId: new Map(mappings.map((mapping) => [mapping.id, mapping])),
  };
  return mappings.map((mapping) => planField(mapping, ctx));
}

function planField(mapping: FieldMapping, ctx: PlanContext): FieldPlanItem {
  const { doc, profile, options } = ctx;
  if (mapping.isNotApplicable?.(profile)) {
    return item(mapping, 'not-applicable', 'Not needed for the saved answers');
  }
  const element = resolveElement(doc, mapping);

  if (!element) {
    if (mapping.rowIndex !== undefined) {
      return item(mapping, 'pending-row', 'Row will be added when autofill runs');
    }
    return item(mapping, 'control-missing', 'This field is not on the current page');
  }

  if (isForbiddenControl(element)) {
    return item(mapping, 'unsupported-control', 'Blocked for safety');
  }

  // Section-level checkboxes ("If applicable", "Same as present address").
  if (mapping.kind === 'checkbox') {
    const desired = desiredCheckboxState(mapping, profile);
    if (!desired) return item(mapping, 'not-applicable');
    if (isInputElement(element) && element.checked) {
      return item(mapping, 'already-filled');
    }
    if (isDisabled(element)) return item(mapping, 'not-visible', 'Control is disabled');
    return item(mapping, 'ready');
  }

  const value = desiredTextValue(mapping, profile);
  if (!value) return item(mapping, 'missing-profile', 'Not saved in your profile');

  if (mapping.vacancySpecific && !options.includeVacancySpecific) {
    return item(mapping, 'needs-confirmation', 'Vacancy-specific answer needs confirmation');
  }

  const visible = isVisible(element);
  if (isDisabled(element) || !visible) {
    // A dependent field that is hidden/disabled only because its controlling
    // answer is not set yet becomes fillable once the parent is applied.
    if (parentIsPending(mapping, ctx)) {
      return item(mapping, 'ready', 'Appears after the related answer is set');
    }
    return item(
      mapping,
      'not-visible',
      isDisabled(element) ? 'Control is disabled' : 'Hidden for the current answers',
    );
  }

  if (controlHasValue(element)) {
    if (!options.preserveExisting) {
      return item(mapping, 'ready', 'Will replace the existing value');
    }
    return item(mapping, 'already-filled', 'Existing value will be preserved');
  }

  if (mapping.kind === 'select') {
    if (!isSelectElement(element)) {
      return item(mapping, 'unsupported-control');
    }
    const match = matchOption(element, optionCandidates(mapping, profile));
    if (match) return item(mapping, 'ready');
    if (mapping.dependent && hasOnlyPlaceholder(element)) {
      return item(mapping, 'ready', 'Options appear after the related field is set');
    }
    return item(mapping, 'no-option-match', 'No matching option on this page');
  }

  if (!isInputElement(element) && !isTextAreaElement(element)) {
    return item(mapping, 'unsupported-control');
  }

  return item(mapping, 'ready');
}
