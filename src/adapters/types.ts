import type { FieldMapping } from '../engine/types';
import type { ApplicantProfile } from '../shared/types';

export interface PageLocation {
  hostname: string;
  pathname: string;
  href?: string;
}

export type DetectionConfidence = 'high' | 'medium' | 'low';

export interface DetectionResult {
  detected: boolean;
  confidence: DetectionConfidence;
  formName?: string;
  /** User-facing reason when not detected. */
  reason?: string;
}

/**
 * Contract every recruitment portal implements. The engine and UI know nothing
 * about a specific portal; adding a portal means adding an adapter here.
 */
export interface PortalAdapter {
  id: string;
  name: string;
  organization: string;
  supportedHosts: string[];

  matches(location: PageLocation): boolean;
  detect(doc: Document, location?: PageLocation): DetectionResult;

  /** Build the page-specific mappings for this profile, in fill order. */
  getMappings(profile: ApplicantProfile, doc: Document): FieldMapping[];

  /** Repeated-record support (job experience). */
  countRows(doc: Document): number;
  prepareRows(profile: ApplicantProfile, doc: Document): Promise<number>;
  maxRows: number;
}
