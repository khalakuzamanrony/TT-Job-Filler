/**
 * Applicant profile data model.
 *
 * Every value is a plain string (or boolean / array of records) so that partial,
 * in-progress profiles are always valid. Nothing here is vacancy-specific: post
 * names, circular numbers, and hidden form tokens are deliberately absent.
 */

export const SCHEMA_VERSION = 1;

export interface PersonalInfo {
  fullNameEnglish: string;
  fullNameBangla: string;
  fatherNameEnglish: string;
  fatherNameBangla: string;
  motherNameEnglish: string;
  motherNameBangla: string;
  /** ISO `YYYY-MM-DD` */
  dateOfBirth: string;
  nationality: string;
  religion: string;
  gender: string;
  maritalStatus: string;
  spouseName: string;
}

export interface IdentityInfo {
  /** "Yes" | "No" | "" */
  hasNationalId: string;
  nationalIdNumber: string;
  /** "Yes" | "No" | "" */
  hasBirthRegistration: string;
  birthRegistrationNumber: string;
}

export interface ContactInfo {
  mobile: string;
  email: string;
}

export interface AddressParts {
  careOf: string;
  addressLine: string;
  district: string;
  upazila: string;
  postOffice: string;
  postCode: string;
}

export interface AddressInfo {
  sameAsPresent: boolean;
  present: AddressParts;
  permanent: AddressParts;
}

/** SSC / HSC (and equivalent) education record. */
export interface SchoolEducation {
  exam: string;
  rollNumber: string;
  group: string;
  groupOther: string;
  board: string;
  boardOther: string;
  resultType: string;
  resultValue: string;
  passingYear: string;
}

/** Graduation / Master's record. */
export interface HigherEducation {
  exam: string;
  institution: string;
  passingYear: string;
  subjectOrDegree: string;
  result: string;
  courseDuration: string;
}

export interface MastersEducation extends HigherEducation {
  /** When false the section is left untouched. */
  isApplicable: boolean;
}

export interface EducationInfo {
  ssc: SchoolEducation;
  hsc: SchoolEducation;
  graduation: HigherEducation;
  masters: MastersEducation;
}

export interface ExperienceRecord {
  /** Stable id used by the UI to key repeated rows. */
  id: string;
  employmentType: string;
  organization: string;
  designation: string;
  address: string;
  /** ISO `YYYY-MM-DD` */
  startDate: string;
  /** ISO `YYYY-MM-DD`; ignored while `currentlyWorking` is true. */
  endDate: string;
  currentlyWorking: boolean;
  description: string;
}

export interface AdditionalQualifications {
  /** Vacancy-specific question; asked again on every new vacancy. */
  typingSpeedRequirement: string;
  itAndComputerProficiency: string;
}

export interface ApplicationDefaults {
  quota: string;
  quotaDetails: string;
  dictationWriterRequired: string;
  departmentalStatus: string;
}

export interface ApplicantProfile {
  schemaVersion: number;
  updatedAt: string;
  personal: PersonalInfo;
  identity: IdentityInfo;
  contact: ContactInfo;
  address: AddressInfo;
  education: EducationInfo;
  experience: ExperienceRecord[];
  additionalQualifications: AdditionalQualifications;
  applicationDefaults: ApplicationDefaults;
}

export interface ProfileSettings {
  /**
   * Safe default: never overwrite a value the portal already contains.
   */
  preserveExistingValues: boolean;
}

export const DEFAULT_SETTINGS: ProfileSettings = {
  preserveExistingValues: true,
};

/** Longest accepted string for a single input value. */
export const MAX_FIELD_LENGTH = 500;
/** Longest accepted free-text value (job description, notes). */
export const MAX_TEXTAREA_LENGTH = 5000;
export const MAX_EXPERIENCE_RECORDS = 10;
