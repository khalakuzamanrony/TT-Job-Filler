import { readFileSync } from 'node:fs';
import path from 'node:path';
import { JSDOM } from 'jsdom';
import type { ApplicantProfile } from '../src/shared/types';
import { createEmptyExperience, createEmptyProfile } from '../src/storage/defaults';

export const CCB_FIXTURE_PATH = path.resolve(
  process.cwd(),
  'tests',
  'fixtures',
  'ccb-application.html',
);

function waitForLoad(dom: JSDOM): Promise<void> {
  return new Promise((resolve) => {
    if (dom.window.document.readyState === 'complete') {
      resolve();
      return;
    }
    dom.window.addEventListener('load', () => resolve(), { once: true });
  });
}

/** Load the reconstructed CCB form and run its inline dependent-field script. */
export async function loadCcbFixture(): Promise<JSDOM> {
  const html = readFileSync(CCB_FIXTURE_PATH, 'utf8');
  const dom = new JSDOM(html, {
    runScripts: 'dangerously',
    url: 'https://ccb.teletalk.com.bd/application.php?circular=ccb-2026-01',
    pretendToBeVisual: true,
  });
  await waitForLoad(dom);
  return dom;
}

type Control = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

export function control(doc: Document, name: string): Control {
  const element = doc.querySelector(`[name="${name}"]`);
  if (!element) throw new Error(`Fixture is missing field [name="${name}"]`);
  return element as Control;
}

export function valueOf(doc: Document, name: string): string {
  const element = control(doc, name);
  if (element.tagName === 'INPUT' && (element as HTMLInputElement).type === 'checkbox') {
    return String((element as HTMLInputElement).checked);
  }
  return element.value;
}

/** A complete, realistic test profile (not a real person). */
export function fullProfile(): ApplicantProfile {
  const profile = createEmptyProfile();
  profile.personal = {
    fullNameEnglish: 'Md. Rahim Uddin',
    fullNameBangla: 'মোঃ রহিম উদ্দিন',
    fatherNameEnglish: 'Abdul Karim',
    fatherNameBangla: 'আব্দুল করিম',
    motherNameEnglish: 'Rahima Begum',
    motherNameBangla: 'রহিমা বেগম',
    dateOfBirth: '1995-04-12',
    nationality: 'Bangladeshi',
    religion: 'Islam',
    gender: 'Male',
    maritalStatus: 'Married',
    spouseName: 'Fatema Akter',
  };
  profile.identity = {
    hasNationalId: 'Yes',
    nationalIdNumber: '1995123456789',
    hasBirthRegistration: 'Yes',
    birthRegistrationNumber: '12345678901234567',
  };
  profile.contact = { mobile: '01712345678', email: 'rahim@example.com' };
  profile.address = {
    sameAsPresent: true,
    present: {
      careOf: 'Abdul Karim',
      addressLine: 'House 12, Road 4, Mirpur',
      // Older spelling on purpose: the page option is "Chattogram".
      district: 'Chittagong',
      upazila: 'Patiya',
      postOffice: 'Mirpur',
      postCode: '1216',
    },
    permanent: {
      careOf: '',
      addressLine: '',
      district: '',
      upazila: '',
      postOffice: '',
      postCode: '',
    },
  };
  profile.education = {
    ssc: {
      exam: 'S.S.C',
      rollNumber: '123456',
      group: 'Science',
      groupOther: '',
      board: 'Dhaka',
      boardOther: '',
      resultType: 'GPA',
      resultValue: '4.83',
      passingYear: '2011',
    },
    hsc: {
      exam: 'H.S.C',
      rollNumber: '654321',
      group: 'Science',
      groupOther: '',
      board: 'Chattogram',
      boardOther: '',
      resultType: 'GPA',
      resultValue: '4.50',
      passingYear: '2013',
    },
    graduation: {
      exam: 'B.Sc',
      institution: 'University of Dhaka',
      passingYear: '2017',
      subjectOrDegree: 'Computer Science',
      result: 'First Class',
      courseDuration: '4 Years',
    },
    masters: {
      isApplicable: true,
      exam: 'M.Sc',
      institution: 'University of Dhaka',
      passingYear: '2019',
      subjectOrDegree: 'Computer Science',
      result: 'First Class',
      courseDuration: '2 Years',
    },
  };
  profile.experience = [
    {
      ...createEmptyExperience(),
      id: 'exp_first',
      employmentType: 'Government',
      organization: 'Ministry of Commerce',
      designation: 'Assistant',
      address: 'Dhaka',
      startDate: '2018-01-01',
      endDate: '2020-12-31',
      currentlyWorking: false,
      description: 'Handled files and correspondence.',
    },
    {
      ...createEmptyExperience(),
      id: 'exp_second',
      employmentType: 'Private',
      organization: 'Beximco',
      designation: 'Officer',
      address: 'Dhaka',
      startDate: '2021-02-01',
      endDate: '',
      currentlyWorking: true,
      description: 'A'.repeat(320),
    },
  ];
  profile.additionalQualifications = {
    typingSpeedRequirement: 'Yes',
    itAndComputerProficiency: 'Yes',
  };
  profile.applicationDefaults = {
    quota: 'General',
    quotaDetails: '',
    dictationWriterRequired: 'No',
    departmentalStatus: 'No',
  };
  return profile;
}
