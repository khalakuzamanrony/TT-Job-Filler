/** Reference data used for dropdown suggestions in the profile UI. */

export const BD_DISTRICTS: readonly string[] = [
  'Bagerhat', 'Bandarban', 'Barguna', 'Barishal', 'Bhola', 'Bogura', 'Brahmanbaria',
  'Chandpur', 'Chapainawabganj', 'Chattogram', 'Chuadanga', "Cox's Bazar", 'Cumilla',
  'Dhaka', 'Dinajpur', 'Faridpur', 'Feni', 'Gaibandha', 'Gazipur', 'Gopalganj',
  'Habiganj', 'Jamalpur', 'Jashore', 'Jhalokati', 'Jhenaidah', 'Joypurhat',
  'Khagrachhari', 'Khulna', 'Kishoreganj', 'Kurigram', 'Kushtia', 'Lakshmipur',
  'Lalmonirhat', 'Madaripur', 'Magura', 'Manikganj', 'Meherpur', 'Moulvibazar',
  'Munshiganj', 'Mymensingh', 'Naogaon', 'Narail', 'Narayanganj', 'Narsingdi',
  'Natore', 'Netrokona', 'Nilphamari', 'Noakhali', 'Pabna', 'Panchagarh',
  'Patuakhali', 'Pirojpur', 'Rajbari', 'Rajshahi', 'Rangamati', 'Rangpur',
  'Satkhira', 'Shariatpur', 'Sherpur', 'Sirajganj', 'Sunamganj', 'Sylhet',
  'Tangail', 'Thakurgaon',
];

/**
 * Older English spellings still used by some Teletalk portals. Used only to
 * make dropdown matching tolerant; the profile keeps the user's own spelling.
 */
export const DISTRICT_SPELLING_VARIANTS: Record<string, string[]> = {
  chattogram: ['chittagong'],
  cumilla: ['comilla'],
  jashore: ['jessore'],
  bogura: ['bogra'],
  barishal: ['barisal'],
  'cox s bazar': ['coxs bazar', 'cox bazar'],
};

export const QUOTA_SUGGESTIONS = [
  'General',
  'Freedom Fighter',
  'District Quota',
  'Tribal',
  'Ansar / VDP',
  'Physically Handicapped',
  'Orphan',
  'Not applicable',
];

export const EMPLOYMENT_TYPE_SUGGESTIONS = [
  'Government',
  'Semi-Government',
  'Autonomous',
  'Private',
  'NGO',
  'Self-employed',
  'Not employed',
];

export const DEGREE_SUGGESTIONS = [
  'B.Sc',
  'B.A',
  'B.Com',
  'B.S.S',
  'LL.B',
  'B.Sc Engineering',
  'Bachelor Degree',
  'M.Sc',
  'M.A',
  'M.Com',
  'M.S.S',
  'LL.M',
  'Master Degree',
];

export const COURSE_DURATION_SUGGESTIONS = ['2 Years', '3 Years', '4 Years', '5 Years'];

export const RESULT_TYPE_SUGGESTIONS = ['GPA', 'CGPA', 'Division', 'Grade', 'Class'];

export const DEPARTMENTAL_STATUS_SUGGESTIONS = ['No', 'Yes', 'Not applicable'];
