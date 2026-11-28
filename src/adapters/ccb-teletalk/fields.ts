/**
 * CCB Teletalk field mappings.
 *
 * Field names come from the supplied project specification (which documents the
 * page's `name`/`id` attributes). Where the specification could not confirm an
 * attribute — notably graduation/master's blocks and the two "Other
 * Qualifications" questions — we use a label lookup scoped to that section and
 * report the field as unavailable when it cannot be resolved. No selector is
 * invented silently, and no dropdown falls back to its first option.
 */
import { findCheckboxBeforeSection, findControlByLabel, type LabelSearch } from '../../engine/label-fallback';
import type { ControlKind, FieldMapping } from '../../engine/types';
import type { ApplicantProfile } from '../../shared/types';
import { jobCheckboxElement, jobFieldElement, type JobFieldSpec } from './jobs';

export const SECTION = {
  basic: 'Basic Information',
  present: 'Present Address',
  permanent: 'Permanent Address',
  ssc: 'SSC / Equivalent',
  hsc: 'HSC / Equivalent',
  graduation: 'Graduation / Equivalent',
  masters: "Master's / Equivalent",
  experience: 'Job Experience',
  other: 'Other Qualifications',
} as const;

const SSC_SECTION = [/^ssc equivalent level$/, /^ssc$/];
const HSC_SECTION = [/^hsc equivalent level$/, /^hsc$/];
const GRADUATION_SECTION = [/^graduation equivalent level$/, /^graduation$/];
const MASTERS_SECTION = [/^master s? equivalent level$/, /^masters? equivalent level$/, /^masters?$/];
const JOB_SECTION = [/^job experiences?$/];
const OTHER_SECTION = [/^other qualifications/];
const PRESENT_SECTION = [/^present address/];
const PERMANENT_SECTION = [/^permanent address/];

function exact(text: string): RegExp {
  return new RegExp(`^${text}$`);
}

interface FieldSpec {
  id: string;
  label: string;
  section: string;
  profilePath: string;
  kind: ControlKind;
  /** Documented `name` attribute. */
  name?: string;
  /** Documented alternatives (e.g. singular/plural portal naming). */
  altNames?: string[];
  aliases?: string[];
  vacancySpecific?: boolean;
  dependsOn?: string;
  dependent?: boolean;
  maxLength?: number;
  labelSearch?: LabelSearch;
  notApplicable?: (profile: ApplicantProfile) => boolean;
  valueFrom?: (profile: ApplicantProfile) => string;
  checkboxState?: (profile: ApplicantProfile) => boolean;
  /** Custom resolution for repeated rows and section toggles. */
  resolve?: (doc: Document) => Element | null;
}

const ID_SAFE = /^[A-Za-z_][\w-]*$/;

function selectorsFor(spec: FieldSpec): string[] {
  const names = [spec.name, ...(spec.altNames ?? [])].filter(
    (value): value is string => Boolean(value),
  );
  const selectors: string[] = [];
  for (const name of names) {
    selectors.push(`[name="${name}"]`);
    if (ID_SAFE.test(name)) selectors.push(`#${name}`);
  }
  return selectors;
}

function build(spec: FieldSpec): FieldMapping {
  const selectors = selectorsFor(spec);
  const mapping: FieldMapping = {
    id: spec.id,
    label: spec.label,
    section: spec.section,
    profilePath: spec.profilePath,
    selectors,
    kind: spec.kind,
    resolve: (doc: Document) => {
      // Priority: documented name -> id -> custom lookup -> scoped label text.
      for (const selector of selectors) {
        try {
          const element = doc.querySelector(selector);
          if (element) return element;
        } catch {
          // ignore invalid selector
        }
      }
      const custom = spec.resolve?.(doc) ?? null;
      if (custom) return custom;
      if (spec.labelSearch) return findControlByLabel(doc, spec.labelSearch);
      return null;
    },
  };
  if (spec.aliases) mapping.optionAliases = spec.aliases;
  if (spec.vacancySpecific) mapping.vacancySpecific = true;
  if (spec.dependsOn) mapping.dependsOn = spec.dependsOn;
  if (spec.dependent) mapping.dependent = true;
  if (spec.maxLength) mapping.maxLength = spec.maxLength;
  if (spec.valueFrom) mapping.valueFrom = spec.valueFrom;
  if (spec.checkboxState) mapping.checkboxState = spec.checkboxState;
  if (spec.notApplicable) mapping.isNotApplicable = spec.notApplicable;
  return mapping;
}

const YES_NO_ALIASES = ['Yes', 'No', 'হ্যাঁ', 'না'];

/** Basic information + identity + contact, in fill order. */
const BASIC_SPECS: FieldSpec[] = [
  {
    id: 'personal.fullNameEnglish',
    label: "Applicant's Name (English)",
    section: SECTION.basic,
    profilePath: 'personal.fullNameEnglish',
    kind: 'text',
    name: 'name',
  },
  {
    id: 'personal.fullNameBangla',
    label: 'Applicant name (Bangla)',
    section: SECTION.basic,
    profilePath: 'personal.fullNameBangla',
    kind: 'text',
    name: 'name_bn',
  },
  {
    id: 'personal.fatherNameEnglish',
    label: "Father's name (English)",
    section: SECTION.basic,
    profilePath: 'personal.fatherNameEnglish',
    kind: 'text',
    name: 'father',
  },
  {
    id: 'personal.fatherNameBangla',
    label: 'Father name (Bangla)',
    section: SECTION.basic,
    profilePath: 'personal.fatherNameBangla',
    kind: 'text',
    name: 'father_bn',
  },
  {
    id: 'personal.motherNameEnglish',
    label: "Mother's name (English)",
    section: SECTION.basic,
    profilePath: 'personal.motherNameEnglish',
    kind: 'text',
    name: 'mother',
  },
  {
    id: 'personal.motherNameBangla',
    label: 'Mother name (Bangla)',
    section: SECTION.basic,
    profilePath: 'personal.motherNameBangla',
    kind: 'text',
    name: 'mother_bn',
  },
  {
    id: 'personal.dateOfBirth',
    label: 'Date of birth',
    section: SECTION.basic,
    profilePath: 'personal.dateOfBirth',
    kind: 'date',
    name: 'dob',
  },
  {
    id: 'personal.nationality',
    label: 'Nationality',
    section: SECTION.basic,
    profilePath: 'personal.nationality',
    kind: 'select',
    name: 'nationality',
    aliases: ['Bangladeshi', 'Bangladesh'],
  },
  {
    id: 'personal.religion',
    label: 'Religion',
    section: SECTION.basic,
    profilePath: 'personal.religion',
    kind: 'select',
    name: 'religion',
    aliases: ['Islam', 'Hinduism', 'Islam (ইসলাম)', 'Hindu (হিন্দু)', 'Buddhism', 'Christianity', 'Other'],
  },
  {
    id: 'personal.gender',
    label: 'Gender',
    section: SECTION.basic,
    profilePath: 'personal.gender',
    kind: 'select',
    name: 'gender',
    aliases: ['Male', 'Female', 'Other', 'পুরুষ', 'মহিলা'],
  },
  {
    id: 'identity.hasNationalId',
    label: 'National ID available',
    section: SECTION.basic,
    profilePath: 'identity.hasNationalId',
    kind: 'select',
    name: 'nid',
    aliases: YES_NO_ALIASES,
  },
  {
    id: 'identity.nationalIdNumber',
    label: 'National ID number',
    section: SECTION.basic,
    profilePath: 'identity.nationalIdNumber',
    kind: 'text',
    name: 'nid_no',
    dependsOn: 'identity.hasNationalId',
    maxLength: 30,
  },
  {
    id: 'identity.hasBirthRegistration',
    label: 'Birth registration available',
    section: SECTION.basic,
    profilePath: 'identity.hasBirthRegistration',
    kind: 'select',
    name: 'breg',
    aliases: YES_NO_ALIASES,
  },
  {
    id: 'identity.birthRegistrationNumber',
    label: 'Birth registration number',
    section: SECTION.basic,
    profilePath: 'identity.birthRegistrationNumber',
    kind: 'text',
    name: 'breg_no',
    dependsOn: 'identity.hasBirthRegistration',
    maxLength: 30,
  },
  {
    id: 'personal.maritalStatus',
    label: 'Marital status',
    section: SECTION.basic,
    profilePath: 'personal.maritalStatus',
    kind: 'select',
    name: 'marital_status',
    aliases: ['Unmarried', 'Married', 'Divorced', 'Widowed', 'অবিবাহিত', 'বিবাহিত', 'তালাকপ্রাপ্ত', 'বিধবা'],
  },
  {
    id: 'personal.spouseName',
    label: "Spouse's name",
    section: SECTION.basic,
    profilePath: 'personal.spouseName',
    kind: 'text',
    name: 'spouse_name',
    dependsOn: 'personal.maritalStatus',
  },
  {
    id: 'contact.mobile',
    label: 'Mobile number',
    section: SECTION.basic,
    profilePath: 'contact.mobile',
    kind: 'tel',
    name: 'mobile',
    maxLength: 20,
  },
  {
    id: 'contact.mobile.confirm',
    label: 'Confirm mobile number',
    section: SECTION.basic,
    profilePath: 'contact.mobile',
    kind: 'tel',
    name: 'confirm_mobile',
    maxLength: 20,
    valueFrom: (profile) => profile.contact.mobile,
  },
  {
    id: 'contact.email',
    label: 'Email',
    section: SECTION.basic,
    profilePath: 'contact.email',
    kind: 'email',
    name: 'email',
  },
  {
    id: 'applicationDefaults.quota',
    label: 'Quota',
    section: SECTION.basic,
    profilePath: 'applicationDefaults.quota',
    kind: 'select',
    name: 'quota',
  },
  {
    id: 'applicationDefaults.quotaDetails',
    label: 'Quota details',
    section: SECTION.basic,
    profilePath: 'applicationDefaults.quotaDetails',
    kind: 'text',
    name: 'quota_details',
    dependsOn: 'applicationDefaults.quota',
  },
  {
    id: 'applicationDefaults.dictationWriterRequired',
    label: 'Dictation writer required',
    section: SECTION.basic,
    profilePath: 'applicationDefaults.dictationWriterRequired',
    kind: 'select',
    name: 'is_dictation_required',
    aliases: YES_NO_ALIASES,
  },
  {
    id: 'applicationDefaults.departmentalStatus',
    label: 'Departmental status',
    section: SECTION.basic,
    profilePath: 'applicationDefaults.departmentalStatus',
    kind: 'select',
    name: 'dep_status',
  },
];

function addressSpecs(
  prefix: 'present' | 'permanent',
  section: string,
  sectionPatterns: RegExp[],
): FieldSpec[] {
  const sameAsPresent = (profile: ApplicantProfile): boolean => profile.address.sameAsPresent;
  const pick = (profile: ApplicantProfile, key: keyof ApplicantProfile['address']['present']) =>
    profile.address.sameAsPresent
      ? profile.address.present[key]
      : profile.address.permanent[key];

  const careOf = `address.${prefix}.careOf`;
  const addressLine = `address.${prefix}.addressLine`;
  const district = `address.${prefix}.district`;
  const upazila = `address.${prefix}.upazila`;
  const postOffice = `address.${prefix}.postOffice`;
  const postCode = `address.${prefix}.postCode`;

  const specs: FieldSpec[] = [
    {
      id: careOf,
      label: 'Care of',
      section,
      profilePath: careOf,
      kind: 'text',
      name: `${prefix}_careof`,
      ...(prefix === 'permanent' ? { valueFrom: (p: ApplicantProfile) => pick(p, 'careOf') } : {}),
    },
    {
      id: addressLine,
      label: 'Village / Road / House / Flat',
      section,
      profilePath: addressLine,
      kind: 'text',
      name: `${prefix}_village`,
      ...(prefix === 'permanent' ? { valueFrom: (p: ApplicantProfile) => pick(p, 'addressLine') } : {}),
    },
    {
      id: district,
      label: 'District',
      section,
      profilePath: district,
      kind: 'select',
      name: `${prefix}_district`,
      labelSearch: { section: sectionPatterns, labels: [exact('district')] },
      ...(prefix === 'permanent' ? { valueFrom: (p: ApplicantProfile) => pick(p, 'district') } : {}),
    },
    {
      id: upazila,
      label: 'Upazila / P.S.',
      section,
      profilePath: upazila,
      kind: 'select',
      name: `${prefix}_upazila`,
      dependsOn: district,
      dependent: true,
      labelSearch: { section: sectionPatterns, labels: [exact('upazila p s'), exact('upazila')] },
      ...(prefix === 'permanent' ? { valueFrom: (p: ApplicantProfile) => pick(p, 'upazila') } : {}),
    },
    {
      id: postOffice,
      label: 'Post office',
      section,
      profilePath: postOffice,
      kind: 'text',
      name: `${prefix}_post`,
      ...(prefix === 'permanent' ? { valueFrom: (p: ApplicantProfile) => pick(p, 'postOffice') } : {}),
    },
    {
      id: postCode,
      label: 'Post code',
      section,
      profilePath: postCode,
      kind: 'text',
      name: `${prefix}_postcode`,
      maxLength: 10,
      ...(prefix === 'permanent' ? { valueFrom: (p: ApplicantProfile) => pick(p, 'postCode') } : {}),
    },
  ];

  if (prefix === 'permanent') {
    // Fill the toggle before the permanent fields so the portal's own
    // "copy present address" behaviour wins when it exists.
    specs.unshift({
      id: 'address.sameAsPresent',
      label: 'Same as present address',
      section,
      profilePath: 'address.sameAsPresent',
      kind: 'checkbox',
      resolve: (doc) => findCheckboxBeforeSection(doc, sectionPatterns),
      checkboxState: sameAsPresent,
    });
  }
  return specs;
}

function schoolSpecs(level: 'ssc' | 'hsc'): FieldSpec[] {
  const section = level === 'ssc' ? SECTION.ssc : SECTION.hsc;
  const sectionPatterns = level === 'ssc' ? SSC_SECTION : HSC_SECTION;
  const examAliases =
    level === 'ssc'
      ? ['S.S.C', 'SSC', 'Secondary School Certificate', 'Dakhil', 'S.S.C Vocational', 'S.S.C Equivalent', 'O Level', 'O Level / Cambridge']
      : ['H.S.C', 'HSC', 'Higher Secondary Certificate', 'Alim', 'H.S.C Vocational', 'H.S.C Equivalent', 'A Level', 'A Level / Cambridge'];
  const base = `education.${level}`;
  return [
    {
      id: `${base}.exam`,
      label: 'Examination',
      section,
      profilePath: `${base}.exam`,
      kind: 'select',
      name: `${level}_exam`,
      aliases: examAliases,
      labelSearch: { section: sectionPatterns, labels: [exact('examination')] },
    },
    {
      id: `${base}.rollNumber`,
      label: 'Roll number',
      section,
      profilePath: `${base}.rollNumber`,
      kind: 'text',
      name: `${level}_roll`,
      maxLength: 20,
      labelSearch: { section: sectionPatterns, labels: [exact('roll no'), exact('roll number')] },
    },
    {
      id: `${base}.group`,
      label: 'Group / subject',
      section,
      profilePath: `${base}.group`,
      kind: 'select',
      name: `${level}_group`,
      dependent: true,
      aliases: ['Science', 'Humanities', 'Business Studies', 'General', 'Others', 'Other'],
      labelSearch: { section: sectionPatterns, labels: [exact('group subject')] },
    },
    {
      id: `${base}.groupOther`,
      label: 'Other group / subject',
      section,
      profilePath: `${base}.groupOther`,
      kind: 'text',
      name: `${level}_group_other`,
      dependsOn: `${base}.group`,
    },
    {
      id: `${base}.board`,
      label: 'Board',
      section,
      profilePath: `${base}.board`,
      kind: 'select',
      name: `${level}_board`,
      aliases: [
        'Dhaka',
        'Rajshahi',
        'Chattogram',
        'Chittagong',
        'Cumilla',
        'Comilla',
        'Jashore',
        'Jessore',
        'Khulna',
        'Barishal',
        'Barisal',
        'Sylhet',
        'Rangpur',
        'Mymensingh',
        'Dinajpur',
        'Technical',
        'Madrasah',
        'Others',
      ],
      labelSearch: { section: sectionPatterns, labels: [exact('board')] },
    },
    {
      id: `${base}.boardOther`,
      label: 'Other board',
      section,
      profilePath: `${base}.boardOther`,
      kind: 'text',
      name: `${level}_board_other`,
      dependsOn: `${base}.board`,
    },
    {
      id: `${base}.resultType`,
      label: 'Result type',
      section,
      profilePath: `${base}.resultType`,
      kind: 'select',
      name: `${level}_result_type`,
      aliases: ['GPA', 'CGPA', 'GPA (4.00 Scale)', 'GPA (5.00 Scale)', 'Division', 'Grade', 'Class'],
      labelSearch: { section: sectionPatterns, labels: [exact('result type')] },
    },
    {
      id: `${base}.resultValue`,
      label: 'GPA / result value',
      section,
      profilePath: `${base}.resultValue`,
      kind: 'text',
      name: `${level}_result`,
      dependsOn: `${base}.resultType`,
      maxLength: 20,
      labelSearch: { section: sectionPatterns, labels: [exact('result'), exact('gpa result value')] },
    },
    {
      id: `${base}.passingYear`,
      label: 'Passing year',
      section,
      profilePath: `${base}.passingYear`,
      kind: 'select',
      name: `${level}_year`,
      maxLength: 4,
      labelSearch: { section: sectionPatterns, labels: [exact('passing year')] },
    },
  ];
}

function higherSpecs(level: 'graduation' | 'masters'): FieldSpec[] {
  const section = level === 'graduation' ? SECTION.graduation : SECTION.masters;
  const sectionPatterns = level === 'graduation' ? GRADUATION_SECTION : MASTERS_SECTION;
  const base = `education.${level}`;
  const namePrefix = level === 'graduation' ? 'graduation' : 'masters';
  const altNamePrefix = level === 'graduation' ? 'grad' : 'master';
  const dependsOn = level === 'masters' ? 'education.masters.isApplicable' : undefined;

  const field = (
    key: string,
    label: string,
    kind: ControlKind,
    nameSuffix: string,
    labelText: string,
    extra: Partial<FieldSpec> = {},
  ): FieldSpec => ({
    id: `${base}.${key}`,
    label,
    section,
    profilePath: `${base}.${key}`,
    kind,
    name: `${namePrefix}_${nameSuffix}`,
    altNames: [`${altNamePrefix}_${nameSuffix}`, `${namePrefix}_${key === 'institution' ? 'institution' : key}`],
    labelSearch: { section: sectionPatterns, labels: [exact(labelText)] },
    ...(dependsOn ? { dependsOn } : {}),
    ...extra,
  });

  return [
    field('exam', 'Examination', 'select', 'exam', 'examination'),
    field('institution', 'University / institution', 'select', 'university', 'university inst', {
      altNames: [`${namePrefix}_university`, `${namePrefix}_institution`, `${altNamePrefix}_university`],
    }),
    field('passingYear', 'Passing year', 'select', 'year', 'passing year', {
      altNames: [`${namePrefix}_passing_year`, `${altNamePrefix}_year`],
      maxLength: 4,
    }),
    field('subjectOrDegree', 'Subject / degree', 'select', 'subject', 'subject degree', {
      altNames: [`${namePrefix}_subject_or_degree`, `${altNamePrefix}_subject`],
    }),
    field('result', 'Result', 'select', 'result', 'result', {
      altNames: [`${namePrefix}_result`, `${altNamePrefix}_result`],
    }),
    field('courseDuration', 'Course duration', 'select', 'duration', 'course duration', {
      altNames: [`${namePrefix}_course_duration`, `${altNamePrefix}_duration`],
    }),
  ];
}

const JOB_FIELDS = {
  employedOn: { names: ['employed_on'], labels: ['employed on'] } as JobFieldSpec,
  organization: { names: ['organization'], labels: ['organization'] } as JobFieldSpec,
  designation: { names: ['designation', 'designation_post'], labels: ['designation post', 'designation'] } as JobFieldSpec,
  address: { names: ['address'], labels: ['address'] } as JobFieldSpec,
  startDate: { names: ['job_start_date', 'start_date'], labels: ['job start date'] } as JobFieldSpec,
  endDate: { names: ['job_end_date', 'end_date'], labels: ['job end date'] } as JobFieldSpec,
  description: { names: ['job_description', 'description'], labels: ['job description'] } as JobFieldSpec,
  currentlyWorking: { names: ['is_current', 'currently_working', 'current'], labels: ['currently working'] } as JobFieldSpec,
};

function experienceSpecs(profile: ApplicantProfile): FieldMapping[] {
  const mappings: FieldMapping[] = [
    build({
      id: 'experience.applicable',
      label: 'Job experience section applies',
      section: SECTION.experience,
      profilePath: 'experience',
      kind: 'checkbox',
      resolve: (doc) => findCheckboxBeforeSection(doc, JOB_SECTION),
      checkboxState: (p) => p.experience.length > 0,
    }),
  ];

  profile.experience.forEach((record, index) => {
    const prefix = `experience.${index}`;
    const rowField = (
      key: keyof typeof JOB_FIELDS,
      label: string,
      kind: ControlKind,
      profilePath: string,
      extra: Partial<FieldMapping> = {},
    ): FieldMapping => {
      const mapping: FieldMapping = {
        id: `${prefix}.${key}`,
        label: `${label} (job ${index + 1})`,
        section: SECTION.experience,
        profilePath,
        selectors: [],
        kind,
        rowIndex: index,
        resolve: (doc) => jobFieldElement(doc, index, JOB_FIELDS[key]),
        dependsOn: 'experience.applicable',
        ...extra,
      };
      return mapping;
    };

    mappings.push(
      rowField('employedOn', 'Employed on', 'select', `${prefix}.employmentType`),
      rowField('organization', 'Organization', 'text', `${prefix}.organization`),
      rowField('designation', 'Designation / post', 'text', `${prefix}.designation`),
      rowField('address', 'Address', 'text', `${prefix}.address`),
      rowField('startDate', 'Job start date', 'date', `${prefix}.startDate`, {
        dependsOn: 'experience.applicable',
      }),
      rowField('endDate', 'Job end date', 'date', `${prefix}.endDate`, {
        dependsOn: 'experience.applicable',
        // Current employment has no end date: leave the portal's field alone.
        isNotApplicable: (p: ApplicantProfile) => Boolean(p.experience[index]?.currentlyWorking),
      }),
      rowField('description', 'Job description', 'textarea', `${prefix}.description`, { maxLength: 300 }),
    );

    const checkbox: FieldMapping = {
      id: `${prefix}.currentlyWorking`,
      label: `Currently working (job ${index + 1})`,
      section: SECTION.experience,
      profilePath: `${prefix}.currentlyWorking`,
      selectors: [],
      kind: 'checkbox',
      rowIndex: index,
      resolve: (doc) => jobCheckboxElement(doc, index, JOB_FIELDS.currentlyWorking.names),
      dependsOn: 'experience.applicable',
      checkboxState: (p) => Boolean(p.experience[index]?.currentlyWorking),
    };
    // Place the checkbox before the end date so "currently working" is set first.
    mappings.splice(mappings.length - 2, 0, checkbox);
  });

  return mappings;
}

const OTHER_SPECS: FieldSpec[] = [
  {
    id: 'additional.typingSpeed',
    label: 'Minimum typing speed (30 WPM English / 25 WPM Bangla)',
    section: SECTION.other,
    profilePath: 'additionalQualifications.typingSpeedRequirement',
    kind: 'select',
    vacancySpecific: true,
    aliases: YES_NO_ALIASES,
    // No documented attribute name: resolved by the question's label only.
    labelSearch: { section: OTHER_SECTION, labels: [/typing speed/, /words per minute/] },
  },
  {
    id: 'additional.itProficiency',
    label: 'IT and computer operation proficiency',
    section: SECTION.other,
    profilePath: 'additionalQualifications.itAndComputerProficiency',
    kind: 'select',
    vacancySpecific: true,
    aliases: YES_NO_ALIASES,
    labelSearch: { section: OTHER_SECTION, labels: [/information technology/, /computer operation/] },
  },
];

export function buildCcbMappings(profile: ApplicantProfile): FieldMapping[] {
  const specs: FieldSpec[] = [
    ...BASIC_SPECS,
    ...addressSpecs('present', SECTION.present, PRESENT_SECTION),
    ...addressSpecs('permanent', SECTION.permanent, PERMANENT_SECTION),
    ...schoolSpecs('ssc'),
    ...schoolSpecs('hsc'),
    ...higherSpecs('graduation'),
    {
      id: 'education.masters.isApplicable',
      label: "Master's section applies",
      section: SECTION.masters,
      profilePath: 'education.masters.isApplicable',
      kind: 'checkbox',
      resolve: (doc) => findCheckboxBeforeSection(doc, MASTERS_SECTION),
      checkboxState: (p) => p.education.masters.isApplicable,
    },
    ...higherSpecs('masters'),
    ...OTHER_SPECS,
  ];

  return [...specs.map(build), ...experienceSpecs(profile)];
}
