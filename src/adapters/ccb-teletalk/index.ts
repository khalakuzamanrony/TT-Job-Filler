import type { FieldMapping } from '../../engine/types';
import { MAX_EXPERIENCE_RECORDS, type ApplicantProfile } from '../../shared/types';
import type { DetectionResult, PageLocation, PortalAdapter } from '../types';
import { buildCcbMappings } from './fields';
import { ensureJobRows, jobRowIndexes } from './jobs';

const HOSTS = ['ccb.teletalk.com.bd', 'www.ccb.teletalk.com.bd'];

/** Field names documented in the project specification for this form. */
const KNOWN_FIELDS = [
  'name',
  'name_bn',
  'father',
  'mother',
  'dob',
  'marital_status',
  'present_district',
  'present_upazila',
  'ssc_exam',
  'hsc_exam',
  'mobile',
];

function hasKnownField(doc: Document, name: string): boolean {
  return Boolean(doc.querySelector(`[name="${name}"]`));
}

export const ccbTeletalkAdapter: PortalAdapter = {
  id: 'ccb-teletalk',
  name: 'CCB Teletalk Application Form',
  organization: 'Bangladesh Competition Commission (CCB)',
  supportedHosts: HOSTS,
  maxRows: MAX_EXPERIENCE_RECORDS,

  matches(location: PageLocation): boolean {
    return HOSTS.includes(location.hostname.toLowerCase());
  },

  detect(doc: Document, location?: PageLocation): DetectionResult {
    const form = doc.getElementById('applicationForm');
    const formName = 'CCB Teletalk Application Form';
    const hostMatch = location ? HOSTS.includes(location.hostname.toLowerCase()) : false;
    const knownCount = KNOWN_FIELDS.filter((name) => hasKnownField(doc, name)).length;

    let score = 0;
    if (form) score += 3;
    if (hostMatch) score += 2;
    score += Math.min(knownCount, 5);

    const detected = Boolean(form) || knownCount >= 4;
    if (!detected) {
      return {
        detected: false,
        confidence: 'low',
        reason: 'This page does not look like the CCB Teletalk application form.',
      };
    }

    return {
      detected: true,
      confidence: score >= 7 ? 'high' : score >= 5 ? 'medium' : 'low',
      formName,
    };
  },

  getMappings(profile: ApplicantProfile, _doc: Document): FieldMapping[] {
    return buildCcbMappings(profile);
  },

  countRows(doc: Document): number {
    return jobRowIndexes(doc).length;
  },

  async prepareRows(profile: ApplicantProfile, doc: Document): Promise<number> {
    if (profile.experience.length === 0) return 0;
    return ensureJobRows(doc, profile.experience.length, MAX_EXPERIENCE_RECORDS);
  },
};
