import type { ApplicantProfile } from '../shared/types';
import {
  clampValue,
  controlHasValue,
  delay,
  dispatchValueEvents,
  formatDateForControl,
  isDisabled,
  isForbiddenControl,
  isInputElement,
  isReadOnly,
  isSelectElement,
  isTextAreaElement,
  isVisible,
  readControlValue,
  resolveElement,
  setNativeValue,
  waitFor,
} from './dom';
import { matchOption, type OptionMatch } from './options';
import { desiredCheckboxState, desiredTextValue, optionCandidates } from './values';
import type { FieldMapping, FillResultItem, FillStatus } from './types';

export interface ApplyOptions {
  /** Ids the user approved in the review step. */
  approvedIds: Set<string>;
  /** Safe default is false: never replace an existing page value. */
  overwriteExisting: boolean;
}

function result(
  mapping: FieldMapping,
  status: FillStatus,
  detail?: string,
): FillResultItem {
  const entry: FillResultItem = {
    id: mapping.id,
    label: mapping.label,
    section: mapping.section,
    status,
  };
  if (detail) entry.detail = detail;
  return entry;
}

/** Re-read after the page's own handlers may have rewritten the control. */
async function verifyText(
  doc: Document,
  mapping: FieldMapping,
  expected: string,
): Promise<boolean> {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    if (attempt > 0) await delay(80);
    const element = resolveElement(doc, mapping);
    if (!element) return false;
    const actual = readControlValue(element);
    if (actual === expected) return true;
    // Date inputs normalize to ISO; only compare what the page accepted.
    if (isInputElement(element) && element.type === 'date' && actual === expected) return true;
  }
  return false;
}

async function applyTextLike(
  mapping: FieldMapping,
  profile: ApplicantProfile,
  doc: Document,
  options: ApplyOptions,
): Promise<FillResultItem> {
  if (mapping.isNotApplicable?.(profile)) return result(mapping, 'not-applicable');

  const value = desiredTextValue(mapping, profile);
  if (!value) return result(mapping, 'missing-profile');

  let element = resolveElement(doc, mapping);
  if (!element) return result(mapping, 'unmatched', 'Field not found');
  if (isForbiddenControl(element)) return result(mapping, 'failed', 'Blocked for safety');
  if (isDisabled(element)) return result(mapping, 'failed', 'Control is disabled');
  if (isReadOnly(element)) return result(mapping, 'failed', 'Control is read-only');
  if (!isVisible(element) && !mapping.dependsOn) {
    return result(mapping, 'not-visible', 'Hidden for the current answers');
  }

  if (controlHasValue(element) && !options.overwriteExisting) {
    return result(mapping, 'skipped-existing', 'Existing value preserved');
  }

  if (mapping.kind === 'select') {
    if (!isSelectElement(element)) {
      return result(mapping, 'failed', 'Unexpected control type');
    }
    const candidates = optionCandidates(mapping, profile);

    // Dependent dropdowns populate only after their parent changes; wait for
    // the option, but never select a fallback.
    let match: OptionMatch | null = matchOption(element, candidates);
    if (!match && mapping.dependent) {
      match = await waitFor<OptionMatch>(
        doc,
        () => {
          const fresh = resolveElement(doc, mapping);
          if (!isSelectElement(fresh)) return null;
          return matchOption(fresh, candidates);
        },
        2500,
      );
    }
    if (!match) return result(mapping, 'no-option-match', 'No matching option on this page');

    const fresh = resolveElement(doc, mapping);
    if (!isSelectElement(fresh)) return result(mapping, 'failed', 'Field disappeared');
    setNativeValue(fresh, match.value);
    dispatchValueEvents(fresh);

    const accepted = await waitFor<boolean>(
      doc,
      () => {
        const check = resolveElement(doc, mapping);
        if (!isSelectElement(check)) return null;
        return check.value === match!.value ? true : null;
      },
      600,
    );
    if (!accepted) {
      // Some portals rebuild the select on change; try once more on the new node.
      const retry = resolveElement(doc, mapping);
      if (isSelectElement(retry)) {
        setNativeValue(retry, match.value);
        dispatchValueEvents(retry);
      }
    }
    const verified = await verifyText(doc, mapping, match.value);
    return verified
      ? result(mapping, 'filled', `Selected "${match.text}"`)
      : result(mapping, 'failed', 'The page did not keep the selected option');
  }

  if (!isInputElement(element) && !isTextAreaElement(element)) {
    return result(mapping, 'failed', 'Unexpected control type');
  }

  const isDate = mapping.kind === 'date' || (isInputElement(element) && element.type === 'date');
  const finalValue = isDate
    ? formatDateForControl(element, value)
    : clampValue(value, mapping.maxLength);

  setNativeValue(element, finalValue);
  dispatchValueEvents(element);

  const verified = await verifyText(doc, mapping, finalValue);
  return verified ? result(mapping, 'filled') : result(mapping, 'failed', 'The page rejected the value');
}

async function applyCheckbox(
  mapping: FieldMapping,
  profile: ApplicantProfile,
  doc: Document,
  options: ApplyOptions,
): Promise<FillResultItem> {
  const desired = desiredCheckboxState(mapping, profile);
  if (!desired) return result(mapping, 'not-applicable');

  const element = resolveElement(doc, mapping);
  if (!element) return result(mapping, 'unmatched', 'Field not found');
  if (isForbiddenControl(element)) return result(mapping, 'failed', 'Blocked for safety');
  if (!isInputElement(element)) {
    return result(mapping, 'failed', 'Unexpected control type');
  }
  if (isDisabled(element)) return result(mapping, 'failed', 'Control is disabled');
  if (!isVisible(element)) return result(mapping, 'not-visible', 'Hidden for the current answers');

  if (element.checked) return result(mapping, 'already-filled', 'Already selected');

  // Click so the portal's dependent behaviour (e.g. copying an address) runs.
  element.click();
  if (!element.checked) {
    element.checked = true;
    dispatchValueEvents(element);
  }
  await delay(0);
  return element.checked
    ? result(mapping, 'filled')
    : result(mapping, 'failed', 'The page did not accept the selection');
}

/**
 * Fill only the approved mappings, in adapter order (parents before dependents),
 * and verify each value afterwards. A failure never stops later fields.
 */
export async function applyMappings(
  mappings: FieldMapping[],
  profile: ApplicantProfile,
  doc: Document,
  options: ApplyOptions,
): Promise<FillResultItem[]> {
  const results: FillResultItem[] = [];
  for (const mapping of mappings) {
    if (!options.approvedIds.has(mapping.id)) continue;
    try {
      const outcome =
        mapping.kind === 'checkbox'
          ? await applyCheckbox(mapping, profile, doc, options)
          : await applyTextLike(mapping, profile, doc, options);
      results.push(outcome);
    } catch {
      results.push(result(mapping, 'failed', 'Unexpected error while filling this field'));
    }
  }
  return results;
}
