import { readPath } from './paths';
import type { ApplicantProfile } from './types';

export interface ValidationIssue {
  path: string;
  message: string;
}

const MOBILE = /^01[3-9]\d{8}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

function isValidIsoDate(value: string): boolean {
  const match = ISO_DATE.exec(value.trim());
  if (!match) return false;
  const [, year, month, day] = match;
  const date = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));
  return (
    date.getUTCFullYear() === Number(year) &&
    date.getUTCMonth() === Number(month) - 1 &&
    date.getUTCDate() === Number(day)
  );
}

function checkYear(value: string, path: string, label: string, issues: ValidationIssue[]): void {
  if (!value.trim()) return;
  const year = Number(value);
  const currentYear = new Date().getFullYear();
  if (!/^\d{4}$/.test(value.trim()) || year < 1950 || year > currentYear + 1) {
    issues.push({ path, message: `${label} must be a four-digit year.` });
  }
}

/**
 * Format-level validation only. Empty fields are always allowed so an
 * unfinished profile can be saved; wrong-looking values are rejected because
 * they would be rejected by the portal too.
 */
export function validateProfile(profile: ApplicantProfile): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  const dob = readPath(profile, 'personal.dateOfBirth');
  if (dob) {
    if (!isValidIsoDate(dob)) {
      issues.push({ path: 'personal.dateOfBirth', message: 'Date of birth must be a valid date.' });
    } else if (new Date(dob) > new Date()) {
      issues.push({ path: 'personal.dateOfBirth', message: 'Date of birth cannot be in the future.' });
    }
  }

  const mobile = readPath(profile, 'contact.mobile');
  if (mobile && !MOBILE.test(mobile.replace(/[\s-]/g, ''))) {
    issues.push({
      path: 'contact.mobile',
      message: 'Use an 11-digit Bangladeshi mobile number, e.g. 01712345678.',
    });
  }

  const email = readPath(profile, 'contact.email');
  if (email && !EMAIL.test(email)) {
    issues.push({ path: 'contact.email', message: 'Enter a valid email address.' });
  }

  const nidNumber = readPath(profile, 'identity.nationalIdNumber');
  if (nidNumber && !/^\d{10,17}$/.test(nidNumber.replace(/\s/g, ''))) {
    issues.push({
      path: 'identity.nationalIdNumber',
      message: 'National ID numbers are 10 to 17 digits.',
    });
  }
  if (readPath(profile, 'identity.hasNationalId') === 'Yes' && !nidNumber) {
    issues.push({
      path: 'identity.nationalIdNumber',
      message: 'Add the National ID number, or set "National ID available?" to No.',
    });
  }

  const brn = readPath(profile, 'identity.birthRegistrationNumber');
  if (brn && !/^\d{10,20}$/.test(brn.replace(/\s/g, ''))) {
    issues.push({
      path: 'identity.birthRegistrationNumber',
      message: 'Birth registration numbers are 10 to 20 digits.',
    });
  }
  if (readPath(profile, 'identity.hasBirthRegistration') === 'Yes' && !brn) {
    issues.push({
      path: 'identity.birthRegistrationNumber',
      message: 'Add the birth registration number, or set the option to No.',
    });
  }

  for (const [level, label] of [
    ['ssc', 'SSC'],
    ['hsc', 'HSC'],
    ['graduation', 'Graduation'],
    ['masters', "Master's"],
  ] as const) {
    checkYear(
      readPath(profile, `education.${level}.passingYear`),
      `education.${level}.passingYear`,
      `${label} passing year`,
      issues,
    );
  }

  profile.experience.forEach((record, index) => {
    for (const [field, label] of [
      ['startDate', 'Start date'],
      ['endDate', 'End date'],
    ] as const) {
      const value = record[field];
      if (value && !isValidIsoDate(value)) {
        issues.push({
          path: `experience.${index}.${field}`,
          message: `${label} for job ${index + 1} must be a valid date.`,
        });
      }
    }
    if (record.startDate && record.endDate && record.endDate < record.startDate) {
      issues.push({
        path: `experience.${index}.endDate`,
        message: `Job ${index + 1}: end date cannot be before the start date.`,
      });
    }
  });

  return issues;
}
