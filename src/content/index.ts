import { currentLocation, detectPortal } from '../adapters/registry';
import type { PageLocation } from '../adapters/types';
import { applyMappings } from '../engine/apply';
import { planMappings } from '../engine/plan';
import { onRuntimeMessage } from '../shared/browser';
import type {
  ApplyResponse,
  ErrorResponse,
  ExtensionMessage,
  PlanResponse,
  PortalStatus,
} from '../shared/messages';
import { profileStore } from '../storage/profile-store';

function locationOf(): PageLocation | undefined {
  return currentLocation();
}

function buildStatus(): PortalStatus {
  const detection = detectPortal(document, locationOf());
  if (!detection) {
    return {
      ok: true,
      detected: false,
      reason: 'No supported application form was detected on this page.',
    };
  }
  return {
    ok: true,
    detected: true,
    adapterId: detection.adapter.id,
    adapterName: detection.adapter.name,
    organization: detection.adapter.organization,
    formName: detection.result.formName ?? detection.adapter.name,
    confidence: detection.result.confidence,
    experienceRows: detection.adapter.countRows(document),
  };
}

async function buildPlan(
  includeVacancySpecific: boolean,
  overwriteExisting?: boolean,
): Promise<PlanResponse | ErrorResponse> {
  const status = buildStatus();
  const detection = detectPortal(document, locationOf());
  if (!detection) return { ok: true, status, items: [] };

  const { profile } = await profileStore.load();
  const settings = await profileStore.loadSettings();
  // The popup's per-run choice wins; otherwise use the saved preference.
  const preserveExisting =
    typeof overwriteExisting === 'boolean'
      ? !overwriteExisting
      : settings.preserveExistingValues;
  const mappings = detection.adapter.getMappings(profile, document);
  const items = planMappings(mappings, profile, document, {
    includeVacancySpecific,
    preserveExisting,
  });

  return {
    ok: true,
    status,
    items,
    rowsToAdd: Math.max(0, profile.experience.length - detection.adapter.countRows(document)),
  };
}

async function runAutofill(
  approvedIds: string[],
  overwriteExisting: boolean,
): Promise<ApplyResponse | ErrorResponse> {
  const detection = detectPortal(document, locationOf());
  if (!detection) return { ok: false, error: 'unsupported_page' };

  const { profile } = await profileStore.load();
  const approved = new Set(approvedIds);

  // Create repeated job rows only when the user approved experience fields.
  let rowsAdded = 0;
  const touchesExperience = approvedIds.some((id) => id.startsWith('experience.'));
  if (touchesExperience) {
    rowsAdded = await detection.adapter.prepareRows(profile, document);
  }

  // Rebuild mappings: row indexes and disabled states may have changed.
  const mappings = detection.adapter.getMappings(profile, document);
  const items = await applyMappings(mappings, profile, document, {
    approvedIds: approved,
    overwriteExisting,
  });

  return { ok: true, items, rowsAdded };
}

onRuntimeMessage(async (message: unknown) => {
  const typed = message as ExtensionMessage | null;
  if (!typed || typeof typed !== 'object') return undefined;

  switch (typed.type) {
    case 'PING':
      return { ok: true, detected: buildStatus().detected };
    case 'STATUS':
      return buildStatus();
    case 'PLAN':
      return buildPlan(Boolean(typed.includeVacancySpecific), typed.overwriteExisting);
    case 'APPLY':
      return runAutofill(typed.approvedIds ?? [], Boolean(typed.overwriteExisting));
    default:
      return undefined;
  }
});
