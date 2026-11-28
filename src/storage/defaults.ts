import {
  MAX_EXPERIENCE_RECORDS,
  MAX_FIELD_LENGTH,
  MAX_TEXTAREA_LENGTH,
  SCHEMA_VERSION,
  type ApplicantProfile,
  type ExperienceRecord,
} from '../shared/types';

let seq = 0;
export function newExperienceId(): string {
  seq += 1;
  return `exp_${Date.now().toString(36)}_${seq.toString(36)}`;
}

export function createEmptyExperience(): ExperienceRecord {
  return {
    id: newExperienceId(),
    employmentType: '',
    organization: '',
    designation: '',
    address: '',
    startDate: '',
    endDate: '',
    currentlyWorking: false,
    description: '',
  };
}

export function createEmptyProfile(): ApplicantProfile {
  return {
    schemaVersion: SCHEMA_VERSION,
    updatedAt: new Date().toISOString(),
    personal: {
      fullNameEnglish: '',
      fullNameBangla: '',
      fatherNameEnglish: '',
      fatherNameBangla: '',
      motherNameEnglish: '',
      motherNameBangla: '',
      dateOfBirth: '',
      nationality: 'Bangladeshi',
      religion: '',
      gender: '',
      maritalStatus: '',
      spouseName: '',
    },
    identity: {
      hasNationalId: '',
      nationalIdNumber: '',
      hasBirthRegistration: '',
      birthRegistrationNumber: '',
    },
    contact: {
      mobile: '',
      email: '',
    },
    address: {
      sameAsPresent: false,
      present: {
        careOf: '',
        addressLine: '',
        district: '',
        upazila: '',
        postOffice: '',
        postCode: '',
      },
      permanent: {
        careOf: '',
        addressLine: '',
        district: '',
        upazila: '',
        postOffice: '',
        postCode: '',
      },
    },
    education: {
      ssc: {
        exam: '',
        rollNumber: '',
        group: '',
        groupOther: '',
        board: '',
        boardOther: '',
        resultType: '',
        resultValue: '',
        passingYear: '',
      },
      hsc: {
        exam: '',
        rollNumber: '',
        group: '',
        groupOther: '',
        board: '',
        boardOther: '',
        resultType: '',
        resultValue: '',
        passingYear: '',
      },
      graduation: {
        exam: '',
        institution: '',
        passingYear: '',
        subjectOrDegree: '',
        result: '',
        courseDuration: '',
      },
      masters: {
        isApplicable: false,
        exam: '',
        institution: '',
        passingYear: '',
        subjectOrDegree: '',
        result: '',
        courseDuration: '',
      },
    },
    experience: [],
    additionalQualifications: {
      typingSpeedRequirement: '',
      itAndComputerProficiency: '',
    },
    applicationDefaults: {
      quota: '',
      quotaDetails: '',
      dictationWriterRequired: '',
      departmentalStatus: '',
    },
  };
}

type Dict = Record<string, unknown>;

const isDict = (v: unknown): v is Dict =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

/** Copy only known string keys, trimmed and length-capped. */
function str(source: unknown, key: string, max = MAX_FIELD_LENGTH): string {
  if (!isDict(source)) return '';
  const value = source[key];
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, max);
}

function bool(source: unknown, key: string, fallback = false): boolean {
  if (!isDict(source)) return fallback;
  const value = source[key];
  return typeof value === 'boolean' ? value : fallback;
}

/** Accept `YYYY-MM-DD` (also tolerate `DD/MM/YYYY` from user input). */
export function normalizeDateInput(value: string): string {
  const trimmed = value.trim();
  let match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (match) return trimmed;
  match = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(trimmed);
  if (match) {
    const [, d, m, y] = match;
    return `${y}-${m!.padStart(2, '0')}-${d!.padStart(2, '0')}`;
  }
  return trimmed;
}

function normalizeYear(value: string): string {
  const digits = value.replace(/[^\d]/g, '');
  return digits.length === 4 ? digits : value.trim();
}

function sanitizeSchool(raw: unknown) {
  return {
    exam: str(raw, 'exam'),
    rollNumber: str(raw, 'rollNumber'),
    group: str(raw, 'group'),
    groupOther: str(raw, 'groupOther'),
    board: str(raw, 'board'),
    boardOther: str(raw, 'boardOther'),
    resultType: str(raw, 'resultType'),
    resultValue: str(raw, 'resultValue'),
    passingYear: normalizeYear(str(raw, 'passingYear')),
  };
}

function sanitizeHigher(raw: unknown) {
  return {
    exam: str(raw, 'exam'),
    institution: str(raw, 'institution'),
    passingYear: normalizeYear(str(raw, 'passingYear')),
    subjectOrDegree: str(raw, 'subjectOrDegree'),
    result: str(raw, 'result'),
    courseDuration: str(raw, 'courseDuration'),
  };
}

function sanitizeExperience(raw: unknown): ExperienceRecord[] {
  if (!Array.isArray(raw)) return [];
  return raw.slice(0, MAX_EXPERIENCE_RECORDS).map((item) => {
    const id = str(item, 'id');
    return {
      id: /^[A-Za-z0-9_-]{1,64}$/.test(id) ? id : newExperienceId(),
      employmentType: str(item, 'employmentType'),
      organization: str(item, 'organization'),
      designation: str(item, 'designation'),
      address: str(item, 'address'),
      startDate: normalizeDateInput(str(item, 'startDate')),
      endDate: normalizeDateInput(str(item, 'endDate')),
      currentlyWorking: bool(item, 'currentlyWorking'),
      description: str(item, 'description', MAX_TEXTAREA_LENGTH),
    };
  });
}

/**
 * Coerce arbitrary parsed JSON into a safe profile. Unknown keys are dropped,
 * values are trimmed/capped, and missing sections fall back to empty defaults.
 * Returns null when the input is not a recognizable profile object.
 */
export function sanitizeProfile(raw: unknown): ApplicantProfile | null {
  if (!isDict(raw)) return null;
  const base = createEmptyProfile();

  const knownSections = [
    'personal',
    'identity',
    'contact',
    'address',
    'education',
    'experience',
    'additionalQualifications',
    'applicationDefaults',
  ];
  const looksLikeProfile =
    knownSections.some((section) => isDict(raw[section])) ||
    typeof raw.schemaVersion === 'number';
  if (!looksLikeProfile) return null;

  const personal = raw.personal;
  const identity = raw.identity;
  const contact = raw.contact;
  const address = raw.address;
  const education = raw.education;
  const masters = isDict(education) ? education.masters : undefined;

  return {
    schemaVersion: SCHEMA_VERSION,
    updatedAt:
      typeof raw.updatedAt === 'string' && !Number.isNaN(Date.parse(raw.updatedAt))
        ? raw.updatedAt
        : new Date().toISOString(),
    personal: {
      fullNameEnglish: str(personal, 'fullNameEnglish'),
      fullNameBangla: str(personal, 'fullNameBangla'),
      fatherNameEnglish: str(personal, 'fatherNameEnglish'),
      fatherNameBangla: str(personal, 'fatherNameBangla'),
      motherNameEnglish: str(personal, 'motherNameEnglish'),
      motherNameBangla: str(personal, 'motherNameBangla'),
      dateOfBirth: normalizeDateInput(str(personal, 'dateOfBirth')),
      nationality: str(personal, 'nationality'),
      religion: str(personal, 'religion'),
      gender: str(personal, 'gender'),
      maritalStatus: str(personal, 'maritalStatus'),
      spouseName: str(personal, 'spouseName'),
    },
    identity: {
      hasNationalId: str(identity, 'hasNationalId'),
      nationalIdNumber: str(identity, 'nationalIdNumber'),
      hasBirthRegistration: str(identity, 'hasBirthRegistration'),
      birthRegistrationNumber: str(identity, 'birthRegistrationNumber'),
    },
    contact: {
      mobile: str(contact, 'mobile', 20),
      email: str(contact, 'email', 254),
    },
    address: {
      sameAsPresent: bool(address, 'sameAsPresent'),
      present: sanitizeAddress(isDict(address) ? address.present : undefined),
      permanent: sanitizeAddress(isDict(address) ? address.permanent : undefined),
    },
    education: {
      ssc: sanitizeSchool(isDict(education) ? education.ssc : undefined),
      hsc: sanitizeSchool(isDict(education) ? education.hsc : undefined),
      graduation: sanitizeHigher(isDict(education) ? education.graduation : undefined),
      masters: {
        ...sanitizeHigher(masters),
        isApplicable: bool(masters, 'isApplicable'),
      },
    },
    experience: sanitizeExperience(raw.experience),
    additionalQualifications: {
      typingSpeedRequirement: str(raw.additionalQualifications, 'typingSpeedRequirement'),
      itAndComputerProficiency: str(raw.additionalQualifications, 'itAndComputerProficiency'),
    },
    applicationDefaults: {
      quota: str(raw.applicationDefaults, 'quota'),
      quotaDetails: str(raw.applicationDefaults, 'quotaDetails'),
      dictationWriterRequired: str(raw.applicationDefaults, 'dictationWriterRequired'),
      departmentalStatus: str(raw.applicationDefaults, 'departmentalStatus'),
    },
  };
}

function sanitizeAddress(raw: unknown) {
  return {
    careOf: str(raw, 'careOf'),
    addressLine: str(raw, 'addressLine'),
    district: str(raw, 'district'),
    upazila: str(raw, 'upazila'),
    postOffice: str(raw, 'postOffice'),
    postCode: str(raw, 'postCode', 10),
  };
}

/**
 * Storage migrations. Currently a single version exists; a future schema bump
 * must add a step here rather than rejecting older backups.
 */
export function migrateProfile(raw: unknown): ApplicantProfile | null {
  if (isDict(raw) && typeof raw.schemaVersion === 'number' && raw.schemaVersion > SCHEMA_VERSION) {
    // A profile written by a newer extension build: refuse rather than guess.
    return null;
  }
  return sanitizeProfile(raw);
}

export function touchProfile(profile: ApplicantProfile): ApplicantProfile {
  return { ...profile, schemaVersion: SCHEMA_VERSION, updatedAt: new Date().toISOString() };
}
