/**
 * Constrained label-based field resolution.
 *
 * Used only as a last resort after exact `name`/`id` selectors, and always
 * scoped to a section heading so that repeated labels ("Examination",
 * "Result", "District") cannot match the wrong block. If a label is ambiguous,
 * nothing is returned — the caller reports the field instead of guessing.
 */
import { normalizeOptionText } from './options';

const HEADER_SELECTOR = 'th, td, legend, caption, h1, h2, h3, h4, h5, div, span, p, strong, b';

const CONTROL_TAGS = new Set(['BUTTON', 'INPUT', 'SELECT', 'TEXTAREA', 'OPTION', 'SVG']);

/**
 * Normalized label text with embedded controls removed. CCB puts the
 * "ADD MORE" button inside the "Job Experiences" header cell, which must not
 * turn the heading into "job experiences add more".
 */
function textOf(element: Element): string {
  let text = '';
  for (const child of Array.from(element.childNodes)) {
    if (child.nodeType === 3) {
      text += ` ${child.textContent ?? ''} `;
    } else if (child.nodeType === 1) {
      const childElement = child as Element;
      if (CONTROL_TAGS.has(childElement.tagName)) continue;
      text += ` ${textOf(childElement)} `;
    }
  }
  return normalizeOptionText(text);
}

function matchesAny(text: string, patterns: RegExp[]): boolean {
  return patterns.some((pattern) => pattern.test(text));
}

function depthOf(element: Element): number {
  let depth = 0;
  let node: Element | null = element;
  while (node) {
    depth += 1;
    node = node.parentElement;
  }
  return depth;
}

/** Deepest element whose text matches one of the section headings. */
export function findSectionHeader(doc: Document, patterns: RegExp[]): HTMLElement | null {
  const matches = Array.from(doc.querySelectorAll<HTMLElement>(HEADER_SELECTOR)).filter(
    (element) => {
      const text = textOf(element);
      if (!text || text.length > 60) return false;
      if (!matchesAny(text, patterns)) return false;
      // Skip containers that merely include a matching child heading.
      return !Array.from(element.querySelectorAll(HEADER_SELECTOR)).some((child) =>
        matchesAny(textOf(child), patterns),
      );
    },
  );
  if (matches.length === 0) return null;
  matches.sort((a, b) => depthOf(b) - depthOf(a));
  return matches[0] ?? null;
}

const DOCUMENT_POSITION_FOLLOWING = 4;

function precedes(a: Element, b: Element): boolean {
  const position = a.compareDocumentPosition(b);
  return Boolean(position & DOCUMENT_POSITION_FOLLOWING);
}

function controlsIn(container: Element): Element[] {
  return Array.from(container.querySelectorAll<HTMLElement>('input, select, textarea')).filter(
    (control) => {
      if (control.tagName === 'INPUT') {
        const type = ((control as HTMLInputElement).type || 'text').toLowerCase();
        if (['hidden', 'submit', 'button', 'reset', 'image', 'file'].includes(type)) return false;
      }
      // Disabled fields still count: the CCB Master's block is greyed out until
      // its "If applicable" toggle is checked, and the label still identifies it.
      return true;
    },
  );
}

/**
 * The control that belongs to one label. CCB uses 4-column rows (label,
 * control, label, control), so the label's own cell then its next cell is the
 * reliable scope; the whole row is only used when it holds a single control.
 */
function controlNearLabel(labelElement: Element): Element | null {
  const cell = labelElement.closest('td, th');
  if (cell) {
    const own = controlsIn(cell);
    if (own.length === 1) return own[0]!;
    const next = cell.nextElementSibling;
    if (next) {
      const adjacent = controlsIn(next);
      if (adjacent.length === 1) return adjacent[0]!;
    }
    return null;
  }
  const container =
    labelElement.closest('.form-group, .field, li, fieldset, p') ?? labelElement.parentElement;
  if (!container) return null;
  const controls = controlsIn(container);
  return controls.length === 1 ? controls[0]! : null;
}

export interface LabelSearch {
  /** Section heading(s) that scope the search. */
  section: RegExp[];
  /** Normalized label text patterns inside that section. */
  labels: RegExp[];
}

/**
 * Find the single control whose label matches inside the given section.
 * Returns null on ambiguity or when the section/label is absent.
 */
export function findControlByLabel(doc: Document, search: LabelSearch): Element | null {
  const header = findSectionHeader(doc, search.section);
  if (!header) return null;

  const nextHeader = findNextSectionHeader(doc, header);
  const labelCandidates = Array.from(
    doc.querySelectorAll<HTMLElement>('th, td, label, .control-label, .form-label, dt'),
  ).filter((element) => {
    if (element === header) return false;
    if (!precedes(header, element)) return false;
    if (nextHeader && !precedes(element, nextHeader)) return false;
    const text = textOf(element);
    if (!text || text.length > 120) return false;
    return matchesAny(text, search.labels);
  });

  const controls = new Set<Element>();
  for (const labelElement of labelCandidates) {
    const control = controlNearLabel(labelElement);
    if (control) controls.add(control);
  }
  return controls.size === 1 ? [...controls][0]! : null;
}

function findNextSectionHeader(doc: Document, header: HTMLElement): HTMLElement | null {
  const headers = Array.from(doc.querySelectorAll<HTMLElement>(HEADER_SELECTOR)).filter(
    (element) => {
      if (element === header) return false;
      if (!precedes(header, element)) return false;
      const text = textOf(element);
      return /(level|information|address|experience|qualification|verification|declaration)s?$/.test(
        text,
      );
    },
  );
  headers.sort((a, b) =>
    a.compareDocumentPosition(b) & DOCUMENT_POSITION_FOLLOWING ? -1 : 1,
  );
  return headers[0] ?? null;
}

const SECTION_HEADER_TEXT = /(information|address|level|experience|qualification|verification|declaration)s?$/;

/** True when another section heading sits between the two elements. */
function sectionHeaderBetween(doc: Document, start: Element, end: Element): boolean {
  return Array.from(doc.querySelectorAll<HTMLElement>(HEADER_SELECTOR)).some((element) => {
    if (element === start || element === end) return false;
    const text = textOf(element);
    if (!SECTION_HEADER_TEXT.test(text)) return false;
    return precedes(start, element) && precedes(element, end);
  });
}

/**
 * Last checkbox in document order that appears before the given section header,
 * with no other section heading in between (the portal's "If Applicable" /
 * "Same as Present" style toggles).
 */
export function findCheckboxBeforeSection(
  doc: Document,
  patterns: RegExp[],
): HTMLInputElement | null {
  const header = findSectionHeader(doc, patterns);
  if (!header) return null;
  const checkboxes = Array.from(
    doc.querySelectorAll<HTMLInputElement>('input[type="checkbox"]'),
  ).filter((box) => precedes(box, header) && !box.closest('[hidden]'));
  for (let index = checkboxes.length - 1; index >= 0; index -= 1) {
    const box = checkboxes[index]!;
    if (!sectionHeaderBetween(doc, box, header)) return box;
  }
  return null;
}
