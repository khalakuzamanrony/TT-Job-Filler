/**
 * Declarative profile form definition.
 *
 * The profile page renders these sections directly, and the completion meter
 * counts the fields marked `core`. Keeping one definition prevents the form and
 * the progress calculation from drifting apart.
 */
import {
  BD_DISTRICTS,
  COURSE_DURATION_SUGGESTIONS,
  DEGREE_SUGGESTIONS,
  DEPARTMENTAL_STATUS_SUGGESTIONS,
  EMPLOYMENT_TYPE_SUGGESTIONS,
  QUOTA_SUGGESTIONS,
  RESULT_TYPE_SUGGESTIONS,
} from './bd-data';

export type ProfileFieldKind =
  | 'text'
  | 'textarea'
  | 'select'
  | 'checkbox'
  | 'date'
  | 'tel'
  | 'email'
  | 'number';

export interface ProfileFieldDef {
  /** Dot path inside `ApplicantProfile`, e.g. `personal.fullNameEnglish`. */
  path: string;
  label: string;
  kind: ProfileFieldKind;
  options?: string[];
  datalist?: string[];
  placeholder?: string;
  help?: string;
  maxLength?: number;
  /** Counted towards the completion percentage. */
  core?: boolean;
  /** Bangla-bearing field: rendered RTL-friendly. */
  bangla?: boolean;
  /** Hide until another path has a specific value. */
  showWhen?: { path: string; equals: string };
}

export interface ProfileSectionDef {
  id: string;
  title: string;
  description?: string;
  fields?: ProfileFieldDef[];
  /** Non-schema blocks rendered by dedicated code. */
  custom?: 'experience' | 'data';
}

const YES_NO = ['Yes', 'No'];

const GENDER = ['Male', 'Female', 'Other'];
const RELIGION = ['Islam', 'Hinduism', 'Buddhism', 'Christianity', 'Other'];
const MARITAL = ['Unmarried', 'Married', 'Divorced', 'Widowed'];
const GROUP = ['Science', 'Humanities', 'Business Studies', 'General', 'Others'];
const BOARD = [
  'Dhaka',
  'Rajshahi',
  'Chattogram',
  'Cumilla',
  'Jashore',
  'Khulna',
  'Barishal',
  'Sylhet',
  'Rangpur',
  'Mymensingh',
  'Dinajpur',
  'Madrasah',
  'Technical',
  'Others',
];
const SSC_EXAM = [
  'S.S.C',
  'Dakhil',
  'S.S.C Vocational',
  'O Level / Cambridge',
  'S.S.C Equivalent',
  'Dakhil Vocational',
];
const HSC_EXAM = [
  'H.S.C',
  'Alim',
  'H.S.C Vocational',
  'A Level / Cambridge',
  'H.S.C Equivalent',
  'Alim Vocational',
];

function addressFields(prefix: 'present' | 'permanent'): ProfileFieldDef[] {
  const base = `address.${prefix}`;
  return [
    {
      path: `${base}.careOf`,
      label: 'Care of',
      kind: 'text',
      placeholder: 'Guardian or contact person',
      maxLength: 100,
    },
    {
      path: `${base}.addressLine`,
      label: 'Village / Road / House / Flat',
      kind: 'text',
      maxLength: 200,
      ...(prefix === 'present' ? { core: true } : {}),
    },
    {
      path: `${base}.district`,
      label: 'District',
      kind: 'text',
      datalist: [...BD_DISTRICTS],
      placeholder: 'e.g. Dhaka',
      ...(prefix === 'present' ? { core: true } : {}),
    },
    {
      path: `${base}.upazila`,
      label: 'Upazila / P.S.',
      kind: 'text',
      placeholder: 'e.g. Savar',
      help: 'Must match the option names on the portal (one is loaded after the district).',
      ...(prefix === 'present' ? { core: true } : {}),
    },
    {
      path: `${base}.postOffice`,
      label: 'Post office',
      kind: 'text',
      ...(prefix === 'present' ? { core: true } : {}),
    },
    {
      path: `${base}.postCode`,
      label: 'Post code',
      kind: 'text',
      maxLength: 10,
    },
  ];
}

function schoolFields(level: 'ssc' | 'hsc'): ProfileFieldDef[] {
  const base = `education.${level}`;
  return [
    {
      path: `${base}.exam`,
      label: 'Examination',
      kind: 'select',
      options: level === 'ssc' ? SSC_EXAM : HSC_EXAM,
      core: true,
    },
    {
      path: `${base}.rollNumber`,
      label: 'Roll number',
      kind: 'text',
      maxLength: 20,
      core: true,
    },
    {
      path: `${base}.group`,
      label: 'Group / subject',
      kind: 'select',
      options: GROUP,
      core: true,
    },
    {
      path: `${base}.groupOther`,
      label: 'Other group / subject',
      kind: 'text',
      showWhen: { path: `${base}.group`, equals: 'Others' },
    },
    {
      path: `${base}.board`,
      label: 'Board',
      kind: 'select',
      options: BOARD,
      core: true,
    },
    {
      path: `${base}.boardOther`,
      label: 'Other board',
      kind: 'text',
      showWhen: { path: `${base}.board`, equals: 'Others' },
    },
    {
      path: `${base}.resultType`,
      label: 'Result type',
      kind: 'select',
      options: RESULT_TYPE_SUGGESTIONS,
      help: 'Match the label used by the portal, e.g. GPA or Division.',
      core: true,
    },
    {
      path: `${base}.resultValue`,
      label: 'GPA / result value',
      kind: 'text',
      maxLength: 20,
      core: true,
    },
    {
      path: `${base}.passingYear`,
      label: 'Passing year',
      kind: 'text',
      maxLength: 4,
      placeholder: 'e.g. 2015',
      core: true,
    },
  ];
}

function higherFields(level: 'graduation' | 'masters'): ProfileFieldDef[] {
  const base = `education.${level}`;
  return [
    {
      path: `${base}.exam`,
      label: 'Examination',
      kind: 'text',
      datalist: DEGREE_SUGGESTIONS,
      placeholder: 'e.g. B.Sc',
      core: level === 'graduation',
    },
    {
      path: `${base}.institution`,
      label: 'University / institution',
      kind: 'text',
      placeholder: 'e.g. University of Dhaka',
      core: level === 'graduation',
    },
    {
      path: `${base}.passingYear`,
      label: 'Passing year',
      kind: 'text',
      maxLength: 4,
      core: level === 'graduation',
    },
    {
      path: `${base}.subjectOrDegree`,
      label: 'Subject / degree',
      kind: 'text',
      placeholder: 'e.g. Computer Science',
    },
    {
      path: `${base}.result`,
      label: 'Result',
      kind: 'text',
      placeholder: 'e.g. 3.75 or 1st Class',
      core: level === 'graduation',
    },
    {
      path: `${base}.courseDuration`,
      label: 'Course duration',
      kind: 'text',
      datalist: COURSE_DURATION_SUGGESTIONS,
    },
  ];
}

export const PROFILE_SECTIONS: ProfileSectionDef[] = [
  {
    id: 'personal',
    title: 'Personal Information',
    description: 'Names exactly as they appear on your national ID or certificates.',
    fields: [
      { path: 'personal.fullNameEnglish', label: 'Full name (English)', kind: 'text', core: true, maxLength: 100 },
      {
        path: 'personal.fullNameBangla',
        label: 'Full name (Bangla)',
        kind: 'text',
        bangla: true,
        placeholder: 'পূর্ণ নাম (বাংলায়)',
        core: true,
        maxLength: 120,
      },
      { path: 'personal.fatherNameEnglish', label: "Father's name (English)", kind: 'text', core: true, maxLength: 100 },
      {
        path: 'personal.fatherNameBangla',
        label: "Father's name (Bangla)",
        kind: 'text',
        bangla: true,
        placeholder: 'পিতার নাম (বাংলায়)',
        core: true,
        maxLength: 120,
      },
      { path: 'personal.motherNameEnglish', label: "Mother's name (English)", kind: 'text', core: true, maxLength: 100 },
      {
        path: 'personal.motherNameBangla',
        label: "Mother's name (Bangla)",
        kind: 'text',
        bangla: true,
        placeholder: 'মাতার নাম (বাংলায়)',
        core: true,
        maxLength: 120,
      },
      { path: 'personal.dateOfBirth', label: 'Date of birth', kind: 'date', core: true },
      {
        path: 'personal.nationality',
        label: 'Nationality',
        kind: 'text',
        datalist: ['Bangladeshi'],
        placeholder: 'Bangladeshi',
      },
      { path: 'personal.religion', label: 'Religion', kind: 'select', options: RELIGION, core: true },
      { path: 'personal.gender', label: 'Gender', kind: 'select', options: GENDER, core: true },
      { path: 'personal.maritalStatus', label: 'Marital status', kind: 'select', options: MARITAL, core: true },
      {
        path: 'personal.spouseName',
        label: "Spouse's name",
        kind: 'text',
        showWhen: { path: 'personal.maritalStatus', equals: 'Married' },
      },
    ],
  },
  {
    id: 'identity',
    title: 'Identity Information',
    description: 'National ID and birth registration. Used only to fill identity fields.',
    fields: [
      { path: 'identity.hasNationalId', label: 'National ID available?', kind: 'select', options: YES_NO, core: true },
      { path: 'identity.nationalIdNumber', label: 'National ID number', kind: 'text', maxLength: 30, core: true },
      {
        path: 'identity.hasBirthRegistration',
        label: 'Birth registration available?',
        kind: 'select',
        options: YES_NO,
      },
      {
        path: 'identity.birthRegistrationNumber',
        label: 'Birth registration number',
        kind: 'text',
        maxLength: 30,
      },
    ],
  },
  {
    id: 'contact',
    title: 'Contact Information',
    fields: [
      { path: 'contact.mobile', label: 'Mobile number', kind: 'tel', maxLength: 20, core: true, placeholder: '01XXXXXXXXX' },
      { path: 'contact.email', label: 'Email', kind: 'email' },
    ],
  },
  {
    id: 'present-address',
    title: 'Present Address',
    fields: addressFields('present'),
  },
  {
    id: 'permanent-address',
    title: 'Permanent Address',
    description: 'Reused automatically when "Same as present address" is set.',
    fields: [
      { path: 'address.sameAsPresent', label: 'Same as present address', kind: 'checkbox' },
      ...addressFields('permanent'),
    ],
  },
  {
    id: 'ssc',
    title: 'SSC / Equivalent',
    fields: schoolFields('ssc'),
  },
  {
    id: 'hsc',
    title: 'HSC / Equivalent',
    fields: schoolFields('hsc'),
  },
  {
    id: 'graduation',
    title: 'Graduation / Equivalent',
    description: 'Fill this section only if you have a bachelor-level qualification.',
    fields: higherFields('graduation'),
  },
  {
    id: 'masters',
    title: "Master's / Equivalent",
    description: 'Leave "If applicable" unchecked when this section does not apply.',
    fields: [
      { path: 'education.masters.isApplicable', label: 'If applicable', kind: 'checkbox' },
      ...higherFields('masters'),
    ],
  },
  {
    id: 'experience',
    title: 'Job Experience',
    description: 'Added to the portal row by row, in this order.',
    custom: 'experience',
  },
  {
    id: 'additional',
    title: 'Additional Qualifications',
    description:
      'These are vacancy-specific questions. The extension asks for your confirmation on every new vacancy.',
    fields: [
      {
        path: 'additionalQualifications.typingSpeedRequirement',
        label: 'Minimum computer typing speed (30 WPM English / 25 WPM Bangla)?',
        kind: 'select',
        options: YES_NO,
      },
      {
        path: 'additionalQualifications.itAndComputerProficiency',
        label: 'Proficiency in information technology and computer operation?',
        kind: 'select',
        options: YES_NO,
      },
    ],
  },
  {
    id: 'defaults',
    title: 'Application Defaults',
    description: 'Saved answers for common portal questions. You can override them per application.',
    fields: [
      { path: 'applicationDefaults.quota', label: 'Quota', kind: 'text', datalist: QUOTA_SUGGESTIONS },
      { path: 'applicationDefaults.quotaDetails', label: 'Quota details', kind: 'text' },
      {
        path: 'applicationDefaults.dictationWriterRequired',
        label: 'Dictation writer required?',
        kind: 'select',
        options: YES_NO,
      },
      {
        path: 'applicationDefaults.departmentalStatus',
        label: 'Departmental status',
        kind: 'text',
        datalist: DEPARTMENTAL_STATUS_SUGGESTIONS,
      },
    ],
  },
  {
    id: 'data',
    title: 'Data & Privacy',
    custom: 'data',
  },
];

/** Sections shown in the profile sidebar that contain real inputs. */
export const PROFILE_SECTION_IDS = PROFILE_SECTIONS.map((section) => section.id);

export { EMPLOYMENT_TYPE_SUGGESTIONS };
