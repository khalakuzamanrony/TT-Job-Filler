/**
 * Repeated "Job Experience" rows on the CCB Teletalk form.
 *
 * The documented field pattern is `job[<index>][<field>]`, e.g.
 * `job[0][organization]`. Indexes are re-created by the portal when rows are
 * added, so every lookup re-queries the DOM instead of caching nodes.
 */
import { delay, isVisible, waitFor } from '../../engine/dom';
import { normalizeOptionText } from '../../engine/options';

export const JOB_NAME_PREFIX = 'job[';

export interface JobFieldSpec {
  /** Field names used in `job[i][field]`. */
  names: string[];
  /** Normalized label texts used as a last-resort lookup inside the row. */
  labels: string[];
}

export function jobRowIndexes(doc: Document): number[] {
  const indexes = new Set<number>();
  for (const element of Array.from(doc.querySelectorAll<HTMLElement>('[name^="job["]'))) {
    const name = element.getAttribute('name') ?? '';
    const match = /^job\[(\d+)\]\[/.exec(name);
    if (match) indexes.add(Number(match[1]));
  }
  if (indexes.size === 0) {
    for (const element of Array.from(
      doc.querySelectorAll<HTMLElement>('[data-job-index], .job-row, .job-experience-row'),
    )) {
      const raw =
        element.getAttribute('data-job-index') ??
        element.getAttribute('data-index') ??
        element.id.match(/(\d+)/)?.[1] ??
        '';
      const index = Number(raw);
      if (Number.isInteger(index) && index >= 0) indexes.add(index);
    }
  }
  return [...indexes].sort((a, b) => a - b);
}

export function jobRowContainer(doc: Document, index: number): Element | null {
  const direct =
    doc.querySelector(`[data-job-index="${index}"]`) ??
    doc.querySelector(`.job-row[data-index="${index}"]`) ??
    doc.getElementById(`job_row_${index}`);
  if (direct) return direct;

  const named = doc.querySelector(`[name="job[${index}][organization]"], [name^="job[${index}]["]`);
  if (named) {
    const container = named.closest('tr, .job-row, .job-experience-row, fieldset, .card, .border');
    if (container) return container;
  }
  const containers = Array.from(
    doc.querySelectorAll<HTMLElement>('.job-row, .job-experience-row, [data-job-index]'),
  );
  return containers[index] ?? null;
}

function controlInRow(row: Element, labels: string[], selector: string): Element | null {
  const candidates = Array.from(row.querySelectorAll<HTMLElement>(selector)).filter(
    (element) => isVisible(element) || element.getAttribute('type') === 'hidden',
  );
  if (candidates.length === 0) return null;

  // Prefer a control whose row/cell label matches one of the expected labels.
  for (const label of labels) {
    const labelElement = Array.from(row.querySelectorAll<HTMLElement>('th, td, label, span, div'))
      .filter((element) => normalizeOptionText(element.textContent ?? '') === label)
      .sort(
        (a, b) =>
          (a.textContent?.length ?? 0) - (b.textContent?.length ?? 0),
      )[0];
    if (!labelElement) continue;
    const cell = labelElement.closest('td, th, .form-group, .field, .row, div') ?? labelElement.parentElement;
    const scoped = cell?.querySelector<HTMLElement>(selector) ?? null;
    if (scoped) return scoped;
    const nextCell = labelElement.closest('td, th')?.nextElementSibling ?? null;
    const nextControl = nextCell?.querySelector<HTMLElement>(selector) ?? null;
    if (nextControl) return nextControl;
  }

  return candidates.length === 1 ? candidates[0]! : null;
}

/** Locate one repeated-row field, by name first and row label second. */
export function jobFieldElement(
  doc: Document,
  index: number,
  spec: JobFieldSpec,
): Element | null {
  for (const name of spec.names) {
    const byName = doc.querySelector(`[name="job[${index}][${name}]"]`);
    if (byName) return byName;
    const byId =
      doc.getElementById(`job_${index}_${name}`) ?? doc.getElementById(`job[${index}][${name}]`);
    if (byId) return byId;
  }
  const row = jobRowContainer(doc, index);
  if (!row) return null;
  return controlInRow(row, spec.labels, 'input:not([type="hidden"]), select, textarea');
}

export function jobCheckboxElement(doc: Document, index: number, names: string[]): Element | null {
  for (const name of names) {
    const direct = doc.querySelector(`[name="job[${index}][${name}]"]`);
    if (direct) return direct;
  }
  const row = jobRowContainer(doc, index);
  if (!row) return null;
  const boxes = Array.from(row.querySelectorAll<HTMLInputElement>('input[type="checkbox"]'));
  if (boxes.length === 1) return boxes[0]!;
  for (const box of boxes) {
    const text = normalizeOptionText(
      `${box.getAttribute('name') ?? ''} ${box.id} ${
        box.closest('td, .form-group, label, div')?.textContent ?? ''
      }`,
    );
    if (text.includes('current')) return box;
  }
  return null;
}

const ADD_MORE_TEXT = /^(\+ ?)?add more$/;

export function findAddMoreControl(doc: Document): HTMLElement | null {
  const candidates = Array.from(
    doc.querySelectorAll<HTMLElement>('button, a, input[type="button"], span, div, td, label'),
  );
  const matches = candidates.filter((element) => {
    const text = normalizeOptionText(element.textContent ?? element.getAttribute('value') ?? '');
    if (!ADD_MORE_TEXT.test(text)) return false;
    if (element.tagName === 'INPUT' && (element as HTMLInputElement).type === 'submit') return false;
    const clickable =
      element.matches('button, a, input') ||
      element.hasAttribute('onclick') ||
      /btn|button|add/i.test(element.className);
    return Boolean(clickable);
  });
  matches.sort((a, b) => (a.textContent?.length ?? 0) - (b.textContent?.length ?? 0));
  return matches[0] ?? null;
}

/**
 * Click ADD MORE until the portal has at least `needed` rows.
 * Returns the number of rows actually added. Never clicks anything else.
 */
export async function ensureJobRows(doc: Document, needed: number, maxRows: number): Promise<number> {
  const target = Math.max(0, Math.min(needed, maxRows));
  let added = 0;
  let guard = 0;
  while (jobRowIndexes(doc).length < target && guard < maxRows) {
    guard += 1;
    const control = findAddMoreControl(doc);
    if (!control) break;
    const before = jobRowIndexes(doc).length;
    control.click();
    const ok = await waitFor<boolean>(
      doc,
      () => (jobRowIndexes(doc).length > before ? true : null),
      2500,
    );
    if (!ok) break;
    added += 1;
    await delay(60);
  }
  return added;
}
