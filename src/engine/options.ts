/**
 * Dropdown option matching.
 *
 * The extension never knows option order or internal values for certain, so it
 * matches the applicant's stored text against the *visible* option label after
 * normalization, then against explicit aliases. It never falls back to the
 * first option: an uncertain match is reported instead of guessed.
 */

const PLACEHOLDER_PATTERNS: RegExp[] = [
  /^select$/i,
  /^please select$/i,
  /^-+ *select *-+$/i,
  /^choose$/i,
  /^none$/i,
  /^-+$/,
  /^--+$/,
];

export function normalizeOptionText(input: string): string {
  return input
    .normalize('NFKC')
    .replace(/[\u200b-\u200d\ufeff\u00a0]/g, ' ')
    .toLowerCase()
    .replace(/[.,;:()[\]{}'"“”‘’/\\|_–—-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Well-known district spelling changes (Chittagong -> Chattogram) so a saved
 * district still matches a portal that uses the older spelling. Applied only
 * while matching values, never to the user's saved text.
 */
const SPELLING_VARIANTS: Record<string, string> = {
  chittagong: 'chattogram',
  comilla: 'cumilla',
  jessore: 'jashore',
  bogra: 'bogura',
  barisal: 'barishal',
  'cox s bazar': 'cox s bazar',
  'coxs bazar': 'cox s bazar',
  'cox bazar': 'cox s bazar',
};

interface TextForms {
  /** Punctuation stripped, spaces collapsed. */
  normalized: string;
  /** All spaces removed ("S.S.C" -> "ssc"). */
  compact: string;
  /** Compact form after applying known spelling variants. */
  canonical: string;
}

function formsOf(input: string): TextForms {
  const normalized = normalizeOptionText(input);
  const compact = normalized.replace(/\s+/g, '');
  const canonical = (SPELLING_VARIANTS[normalized] ?? normalized).replace(/\s+/g, '');
  return { normalized, compact, canonical };
}

function sameText(a: TextForms, b: TextForms): boolean {
  if (!a.normalized || !b.normalized) return false;
  return a.normalized === b.normalized || a.compact === b.compact || a.canonical === b.canonical;
}

export function isPlaceholderOption(option: HTMLOptionElement): boolean {
  const text = (option.textContent ?? '').trim();
  if (text === '' && option.value === '') return true;
  return PLACEHOLDER_PATTERNS.some((pattern) => pattern.test(text));
}

export interface OptionMatch {
  value: string;
  text: string;
}

function usableOptions(select: HTMLSelectElement): HTMLOptionElement[] {
  return Array.from(select.options).filter(
    (option) => !option.disabled && !isPlaceholderOption(option),
  );
}

/**
 * Match a stored value (plus aliases) against a select's options.
 * Returns null when there is no match and the fuzzy match is ambiguous.
 */
export function matchOption(
  select: HTMLSelectElement,
  candidates: Array<string | undefined>,
): OptionMatch | null {
  const wanted = candidates
    .map((value) => (value ?? '').trim())
    .filter(Boolean)
    .map(formsOf);
  if (wanted.length === 0) return null;

  const options = usableOptions(select);

  // 1. Same visible option text (ignoring punctuation and known spellings).
  for (const candidate of wanted) {
    const hit = options.find((option) => sameText(formsOf(option.textContent ?? ''), candidate));
    if (hit) return { value: hit.value, text: (hit.textContent ?? '').trim() };
  }

  // 2. Same option value.
  for (const candidate of wanted) {
    const hit = options.find((option) => sameText(formsOf(option.value), candidate));
    if (hit) return { value: hit.value, text: (hit.textContent ?? '').trim() };
  }

  // 3. Unique containment ("dhaka" vs "dhaka metro"), never ambiguous.
  for (const candidate of wanted) {
    if (candidate.compact.length < 4) continue;
    const hits = options.filter((option) => {
      const optionForms = formsOf(option.textContent ?? '');
      if (optionForms.compact.length < 4) return false;
      return (
        optionForms.compact.includes(candidate.compact) ||
        candidate.compact.includes(optionForms.compact)
      );
    });
    if (hits.length === 1) {
      const hit = hits[0]!;
      return { value: hit.value, text: (hit.textContent ?? '').trim() };
    }
  }

  return null;
}

/** A select is "unpopulated" when only a placeholder choice exists. */
export function hasOnlyPlaceholder(select: HTMLSelectElement): boolean {
  return usableOptions(select).length === 0;
}

/** Visible labels of a select's real options, for reporting. */
export function selectOptionLabels(select: HTMLSelectElement, limit = 8): string[] {
  return usableOptions(select)
    .map((option) => (option.textContent ?? '').trim())
    .filter(Boolean)
    .slice(0, limit);
}
