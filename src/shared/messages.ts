import type { FieldPlanItem, FillResultItem } from '../engine/types';

/** Messages exchanged between popup, background, and content script. */
export type ExtensionMessage =
  | { type: 'STATUS' }
  | { type: 'PLAN'; includeVacancySpecific?: boolean; overwriteExisting?: boolean }
  | { type: 'APPLY'; approvedIds: string[]; overwriteExisting: boolean }
  | { type: 'PING' };

export interface PortalStatus {
  ok: true;
  detected: boolean;
  adapterId?: string;
  adapterName?: string;
  organization?: string;
  formName?: string;
  confidence?: 'high' | 'medium' | 'low';
  /** Why detection failed, shown to the user without page contents. */
  reason?: string;
  /** Number of experience rows currently on the page (adapter-specific). */
  experienceRows?: number;
}

export interface PlanResponse {
  ok: true;
  status: PortalStatus;
  items: FieldPlanItem[];
  /** Counts of experience rows that will be added when autofill runs. */
  rowsToAdd?: number;
}

export interface ApplyResponse {
  ok: true;
  items: FillResultItem[];
  rowsAdded?: number;
}

export interface ErrorResponse {
  ok: false;
  error: string;
}

export type AnyResponse = PortalStatus | PlanResponse | ApplyResponse | ErrorResponse;

export function isPlanResponse(value: unknown): value is PlanResponse {
  return Boolean(value && typeof value === 'object' && (value as PlanResponse).ok === true && Array.isArray((value as PlanResponse).items));
}

export function isApplyResponse(value: unknown): value is ApplyResponse {
  return Boolean(value && typeof value === 'object' && (value as ApplyResponse).ok === true && Array.isArray((value as ApplyResponse).items));
}

export function isStatusResponse(value: unknown): value is PortalStatus {
  return Boolean(value && typeof value === 'object' && 'detected' in (value as PortalStatus));
}
