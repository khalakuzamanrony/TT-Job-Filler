import type { FieldMapping } from './types';

/**
 * Realm-safe element checks.
 *
 * `instanceof HTMLInputElement` compares against the *current* window, which
 * breaks for elements from another document and in non-browser test hosts.
 * Tag guards work in every realm and keep the engine usable outside a page.
 */
export function isInputElement(element: Element | null | undefined): element is HTMLInputElement {
  return Boolean(element) && element!.tagName === 'INPUT';
}

export function isSelectElement(element: Element | null | undefined): element is HTMLSelectElement {
  return Boolean(element) && element!.tagName === 'SELECT';
}

export function isTextAreaElement(
  element: Element | null | undefined,
): element is HTMLTextAreaElement {
  return Boolean(element) && element!.tagName === 'TEXTAREA';
}

export function isFormControl(
  element: Element | null | undefined,
): element is HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement {
  return isInputElement(element) || isSelectElement(element) || isTextAreaElement(element);
}

/** Elements the engine must never touch, even if an adapter mapping is wrong. */
const FORBIDDEN_NAME = /(captcha|verification|verif(?:y|ication)_?code|otp|password|passwd|csrf|secret|token|declaration|agree_?terms)/i;

const FORBIDDEN_TYPES = new Set(['hidden', 'submit', 'button', 'reset', 'image', 'file']);

export function isForbiddenControl(element: Element): boolean {
  const tag = element.tagName.toLowerCase();
  if (tag === 'button' || tag === 'a') return true;
  if (element.closest('button')) return true;

  const name = `${element.getAttribute('name') ?? ''} ${element.id ?? ''}`;
  if (FORBIDDEN_NAME.test(name)) return true;

  if (isInputElement(element)) {
    const type = (element.type || 'text').toLowerCase();
    if (FORBIDDEN_TYPES.has(type)) return true;
  }
  return false;
}

export function resolveElement(doc: Document, mapping: FieldMapping): Element | null {
  if (mapping.resolve) {
    try {
      const element = mapping.resolve(doc);
      if (element) return element;
    } catch {
      // fall through to selector matching
    }
  }
  for (const selector of mapping.selectors) {
    try {
      const element = doc.querySelector(selector);
      if (element) return element;
    } catch {
      // Invalid selector in an adapter should not break the whole plan.
    }
  }
  return null;
}

/** Visibility check that also works under jsdom (no layout). */
export function isVisible(element: Element): boolean {
  if (element.hasAttribute('hidden')) return false;
  if (element.getAttribute('aria-hidden') === 'true') return false;

  let node: Element | null = element;
  while (node) {
    if (node.hasAttribute('hidden')) return false;
    const inline = node.getAttribute('style');
    if (inline && /display\s*:\s*none|visibility\s*:\s*hidden/i.test(inline)) return false;
    const view = node.ownerDocument?.defaultView;
    if (view?.getComputedStyle) {
      try {
        const style = view.getComputedStyle(node);
        if (style.display === 'none' || style.visibility === 'hidden') return false;
      } catch {
        // Detached nodes can throw; treat as visible.
      }
    }
    node = node.parentElement;
  }
  return true;
}

export function isDisabled(element: Element): boolean {
  return isFormControl(element) && element.disabled;
}

export function isReadOnly(element: Element): boolean {
  return (isInputElement(element) || isTextAreaElement(element)) && element.readOnly;
}

/** Current value of a control, as a trimmed string (checkbox -> "true"/"false"). */
export function readControlValue(element: Element): string {
  if (isInputElement(element)) {
    if (element.type === 'checkbox' || element.type === 'radio') return String(element.checked);
    return element.value.trim();
  }
  if (isSelectElement(element)) return element.value.trim();
  if (isTextAreaElement(element)) return element.value.trim();
  return '';
}

function selectLooksEmpty(select: HTMLSelectElement): boolean {
  const value = select.value.trim();
  if (value === '') return true;
  const option = select.selectedOptions[0];
  if (!option) return true;
  const text = (option.textContent ?? '').trim();
  return /^(select|please select|choose|-+|-+ *select *-+)$/i.test(text) || /^--/.test(text);
}

export function controlHasValue(element: Element): boolean {
  if (isInputElement(element) && element.type === 'checkbox') return element.checked;
  if (isSelectElement(element)) return !selectLooksEmpty(element);
  return readControlValue(element).length > 0;
}

/**
 * Set a control's value in a way frameworks observe (React value tracker safe).
 * The native setter is found on the element's own prototype chain, so this works
 * for controls from any document or realm.
 */
export function setNativeValue(element: Element, value: string): void {
  let prototype: object | null = Object.getPrototypeOf(element);
  while (prototype) {
    const descriptor = Object.getOwnPropertyDescriptor(prototype, 'value');
    if (descriptor?.set) {
      descriptor.set.call(element, value);
      return;
    }
    prototype = Object.getPrototypeOf(prototype);
  }
  (element as HTMLInputElement).value = value;
}

export function dispatchValueEvents(element: Element): void {
  const view = element.ownerDocument?.defaultView;
  if (!view) return;
  const EventCtor = view.Event;
  for (const type of ['input', 'change']) {
    element.dispatchEvent(new EventCtor(type, { bubbles: true, composed: true }));
  }
}

export function dispatchKeyEvents(element: Element): void {
  const view = element.ownerDocument?.defaultView;
  if (!view) return;
  element.dispatchEvent(new view.Event('keydown', { bubbles: true }));
  element.dispatchEvent(new view.Event('keyup', { bubbles: true }));
}

/** Convert ISO `YYYY-MM-DD` into whatever a text date control displays. */
export function formatDateForControl(element: Element, isoDate: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) return isoDate;
  const [, year, month, day] = match;
  if (isInputElement(element) && element.type === 'date') return isoDate;
  const placeholder = (element.getAttribute('placeholder') ?? '').toUpperCase();
  if (placeholder.includes('DD/MM/YYYY') || placeholder.includes('DD-MM-YYYY')) {
    const separator = placeholder.includes('-') ? '-' : '/';
    return `${day}${separator}${month}${separator}${year}`;
  }
  if (placeholder.includes('MM/DD/YYYY')) return `${month}/${day}/${year}`;
  return isoDate;
}

/** Bounded wait driven by DOM mutations, then polling as a safety net. */
export function waitFor<T>(
  doc: Document,
  predicate: () => T | null,
  timeoutMs = 2000,
  intervalMs = 60,
): Promise<T | null> {
  const immediate = predicate();
  if (immediate !== null && immediate !== undefined) return Promise.resolve(immediate);

  return new Promise<T | null>((resolve) => {
    let finished = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let observer: MutationObserver | undefined;
    const deadline = Date.now() + timeoutMs;

    const cleanup = (value: T | null) => {
      if (finished) return;
      finished = true;
      if (timer) clearTimeout(timer);
      observer?.disconnect();
      resolve(value);
    };

    const check = () => {
      if (finished) return;
      let value: T | null = null;
      try {
        value = predicate();
      } catch {
        value = null;
      }
      if (value !== null && value !== undefined) {
        cleanup(value);
        return;
      }
      if (Date.now() >= deadline) {
        cleanup(null);
        return;
      }
      timer = setTimeout(check, intervalMs);
    };

    const view = doc.defaultView;
    if (view?.MutationObserver && doc.body) {
      try {
        observer = new view.MutationObserver(() => check());
        observer.observe(doc.body, {
          childList: true,
          subtree: true,
          attributes: true,
          characterData: true,
        });
      } catch {
        observer = undefined;
      }
    }
    timer = setTimeout(check, intervalMs);
  });
}

export function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Page character limits are measured in characters, not bytes. */
export function clampValue(value: string, maxLength?: number): string {
  if (!maxLength || value.length <= maxLength) return value;
  return value.slice(0, maxLength);
}
