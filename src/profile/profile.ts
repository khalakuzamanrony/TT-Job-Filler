import { EMPLOYMENT_TYPE_SUGGESTIONS } from '../shared/bd-data';
import { computeCompletion, isProfileEmpty } from '../shared/completion';
import {
  PROFILE_SECTIONS,
  type ProfileFieldDef,
  type ProfileSectionDef,
} from '../shared/profile-schema';
import {
  DEFAULT_SETTINGS,
  MAX_EXPERIENCE_RECORDS,
  type ApplicantProfile,
  type ExperienceRecord,
  type ProfileSettings,
} from '../shared/types';
import { validateProfile, type ValidationIssue } from '../shared/validation';
import { backupFileName, parseBackup, serializeBackup } from '../storage/backup';
import { createEmptyExperience, createEmptyProfile } from '../storage/defaults';
import { profileStore } from '../storage/profile-store';

/* -- tiny DOM helpers ------------------------------------------------------ */

function byId<T extends HTMLElement = HTMLElement>(id: string): T {
  const element = document.getElementById(id);
  if (!element) throw new Error(`Missing element #${id}`);
  return element as T;
}

function node<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

type RawRecord = Record<string, unknown>;

function rawGet(root: unknown, path: string): unknown {
  let cursor: unknown = root;
  for (const part of path.split('.')) {
    if (cursor === null || typeof cursor !== 'object') return undefined;
    cursor = (cursor as RawRecord)[part];
  }
  return cursor;
}

function rawSet(root: RawRecord, path: string, value: unknown): void {
  const parts = path.split('.');
  let cursor: RawRecord = root;
  for (let index = 0; index < parts.length - 1; index += 1) {
    const key = parts[index]!;
    const next = cursor[key];
    if (next === null || typeof next !== 'object') cursor[key] = {};
    cursor = cursor[key] as RawRecord;
  }
  cursor[parts[parts.length - 1]!] = value;
}

/* -- state ----------------------------------------------------------------- */

interface UiState {
  profile: ApplicantProfile;
  settings: ProfileSettings;
  dirty: boolean;
}

const state: UiState = {
  profile: createEmptyProfile(),
  settings: { ...DEFAULT_SETTINGS },
  dirty: false,
};

const el = {
  notices: byId('notices'),
  welcome: byId('welcome'),
  welcomeStart: byId<HTMLButtonElement>('welcome-start'),
  sections: byId('sections'),
  nav: byId('section-nav'),
  saveState: byId('save-state'),
  saveTop: byId<HTMLButtonElement>('save-button'),
  saveBottom: byId<HTMLButtonElement>('save-button-bottom'),
  exportButton: byId<HTMLButtonElement>('export-button'),
  importButton: byId<HTMLButtonElement>('import-button'),
  importFile: byId<HTMLInputElement>('import-file'),
  completionPercent: byId('completion-percent'),
  completionDetail: byId('completion-detail'),
  completionFill: byId('completion-fill'),
  completionProgress: byId('completion-progress'),
  deleteDialog: byId<HTMLDialogElement>('delete-dialog'),
  deleteInput: byId<HTMLInputElement>('delete-confirm-input'),
  deleteConfirm: byId<HTMLButtonElement>('delete-confirm-button'),
};

/* -- notices --------------------------------------------------------------- */

function notice(
  message: string,
  tone: 'info' | 'warn' | 'error' = 'info',
  timeoutMs = 0,
): void {
  while (el.notices.children.length >= 3) el.notices.firstElementChild?.remove();
  const box = node('div', `notice ${tone}`);
  box.append(node('span', undefined, message));
  const close = node('button', undefined, '×');
  close.type = 'button';
  close.setAttribute('aria-label', 'Dismiss message');
  close.addEventListener('click', () => box.remove());
  box.append(close);
  el.notices.append(box);
  if (timeoutMs > 0) window.setTimeout(() => box.remove(), timeoutMs);
}

function setSaveState(text: string, kind: 'dirty' | 'saved' | 'idle' = 'idle'): void {
  el.saveState.textContent = text;
  el.saveState.className = `save-state${kind === 'idle' ? '' : ` ${kind}`}`;
}

function markDirty(): void {
  if (state.dirty) return;
  state.dirty = true;
  setSaveState('Unsaved changes', 'dirty');
}

/* -- completion ------------------------------------------------------------ */

function updateCompletion(): void {
  const completion = computeCompletion(state.profile);
  el.completionPercent.textContent = `${completion.percent}%`;
  el.completionDetail.textContent = isProfileEmpty(state.profile)
    ? 'No details saved yet'
    : `${completion.filled} of ${completion.total} key details`;
  el.completionFill.style.width = `${completion.percent}%`;
  el.completionProgress.setAttribute('aria-valuenow', String(completion.percent));

  for (const link of Array.from(el.nav.querySelectorAll<HTMLAnchorElement>('a'))) {
    const id = link.dataset.sectionId ?? '';
    const progress = completion.sections.find((section) => section.id === id);
    const count = link.querySelector<HTMLElement>('.count');
    if (!progress || !count) continue;
    count.textContent = `${progress.filled}/${progress.total}`;
    count.classList.toggle('complete', progress.filled === progress.total);
  }

  for (const section of PROFILE_SECTIONS) {
    const badge = el.sections.querySelector<HTMLElement>(`[data-badge-for="${section.id}"]`);
    if (!badge) continue;
    const progress = completion.sections.find((entry) => entry.id === section.id);
    if (!progress) continue;
    badge.textContent =
      progress.filled === progress.total ? 'Complete' : `${progress.filled}/${progress.total}`;
  }
}

function renderNav(): void {
  el.nav.replaceChildren();
  for (const section of PROFILE_SECTIONS) {
    const link = node('a');
    link.href = `#${section.id}`;
    link.dataset.sectionId = section.id;
    link.append(node('span', undefined, section.title), node('span', 'count', ''));
    el.nav.append(link);
  }
}

/* -- field rendering ------------------------------------------------------- */

function fieldId(path: string): string {
  return `field-${path.replace(/[^A-Za-z0-9]+/g, '-')}`;
}

function attributeValue(profile: ApplicantProfile, path: string): string {
  const value = rawGet(profile, path);
  return typeof value === 'string' ? value : '';
}

function renderField(def: ProfileFieldDef, profile: ApplicantProfile): HTMLElement {
  if (def.kind === 'checkbox') {
    const wrapper = node('div', 'field');
    wrapper.dataset.field = def.path;
    const label = node('label', 'checkbox-field');
    const input = node('input');
    input.type = 'checkbox';
    input.id = fieldId(def.path);
    input.checked = rawGet(profile, def.path) === true;
    input.dataset.path = def.path;
    const text = node('span');
    text.append(
      node('span', undefined, def.label),
      ...(def.help ? [node('span', 'hint', def.help)] : []),
    );
    label.append(input, text);
    wrapper.append(label);
    return wrapper;
  }

  const wrapper = node('div', `field${def.kind === 'textarea' ? ' full' : ''}${def.bangla ? ' bangla' : ''}`);
  wrapper.dataset.field = def.path;
  if (def.showWhen) {
    wrapper.dataset.showWhenPath = def.showWhen.path;
    wrapper.dataset.showWhenEquals = def.showWhen.equals;
  }

  const label = node('label', undefined, def.label);
  label.htmlFor = fieldId(def.path);
  wrapper.append(label);

  const value = attributeValue(profile, def.path);

  if (def.kind === 'select') {
    const select = node('select');
    select.id = fieldId(def.path);
    select.dataset.path = def.path;
    const empty = node('option', undefined, 'Select…');
    empty.value = '';
    select.append(empty);
    for (const option of def.options ?? []) {
      const element = node('option', undefined, option);
      element.value = option;
      select.append(element);
    }
    select.value = value;
    if (select.value !== value) select.value = '';
    wrapper.append(select);
  } else if (def.kind === 'textarea') {
    const textarea = node('textarea');
    textarea.id = fieldId(def.path);
    textarea.dataset.path = def.path;
    textarea.value = value;
    if (def.maxLength) textarea.maxLength = def.maxLength;
    if (def.placeholder) textarea.placeholder = def.placeholder;
    wrapper.append(textarea);
  } else {
    const input = node('input');
    input.type =
      def.kind === 'date' || def.kind === 'tel' || def.kind === 'email' || def.kind === 'number'
        ? def.kind
        : 'text';
    input.id = fieldId(def.path);
    input.dataset.path = def.path;
    input.value = value;
    if (def.maxLength) input.maxLength = def.maxLength;
    if (def.placeholder) input.placeholder = def.placeholder;
    if (def.bangla) input.dir = 'auto';
    if (def.datalist?.length) {
      const listId = `dl-${def.path.replace(/[^A-Za-z0-9]+/g, '-')}`;
      const list = node('datalist');
      list.id = listId;
      for (const suggestion of def.datalist) {
        const option = node('option');
        option.value = suggestion;
        list.append(option);
      }
      input.setAttribute('list', listId);
      wrapper.append(input, list);
    } else {
      wrapper.append(input);
    }
  }

  if (def.help) wrapper.append(node('p', 'help', def.help));
  return wrapper;
}

function renderSectionHead(section: ProfileSectionDef): HTMLElement {
  const head = node('div', 'section-head');
  const text = node('div');
  text.append(node('h2', undefined, section.title));
  if (section.description) text.append(node('p', undefined, section.description));
  head.append(text);
  const coreFields = section.fields?.filter((field) => field.core).length ?? 0;
  if (coreFields > 0) {
    const badge = node('span', 'section-badge', '');
    badge.dataset.badgeFor = section.id;
    head.append(badge);
  }
  return head;
}

function renderSections(): void {
  el.sections.replaceChildren();
  for (const section of PROFILE_SECTIONS) {
    const wrapper = node('section', 'section');
    wrapper.id = section.id;
    wrapper.append(renderSectionHead(section));
    const body = node('div', 'section-body');

    if (section.custom === 'experience') {
      renderExperience(body);
    } else if (section.custom === 'data') {
      renderData(body);
    } else {
      const grid = node('div', 'grid');
      for (const def of section.fields ?? []) grid.append(renderField(def, state.profile));
      body.append(grid);
    }
    wrapper.append(body);
    el.sections.append(wrapper);
  }
  applyConditionalVisibility();
}

function applyConditionalVisibility(): void {
  for (const wrapper of Array.from(
    el.sections.querySelectorAll<HTMLElement>('[data-show-when-path]'),
  )) {
    const path = wrapper.dataset.showWhenPath ?? '';
    const equals = wrapper.dataset.showWhenEquals ?? '';
    const actual = rawGet(state.profile, path);
    wrapper.hidden = typeof actual !== 'string' || actual !== equals;
  }
}

/* -- job experience -------------------------------------------------------- */

const EXPERIENCE_TEXT_FIELDS = [
  'employmentType',
  'organization',
  'designation',
  'address',
  'startDate',
  'endDate',
  'description',
] as const;

type ExperienceTextField = (typeof EXPERIENCE_TEXT_FIELDS)[number];

function experienceField(
  record: ExperienceRecord,
  index: number,
  key: ExperienceTextField,
  label: string,
  options: { kind?: 'text' | 'date' | 'textarea'; datalist?: string[]; maxLength?: number; full?: boolean } = {},
): HTMLElement {
  const wrapper = node('div', `field${options.full ? ' full' : ''}`);
  const id = `exp-${index}-${key}`;
  const labelEl = node('label', undefined, label);
  labelEl.htmlFor = id;
  wrapper.append(labelEl);

  if (options.kind === 'textarea') {
    const textarea = node('textarea');
    textarea.id = id;
    textarea.maxLength = options.maxLength ?? 300;
    textarea.value = record[key];
    textarea.dataset.expIndex = String(index);
    textarea.dataset.expField = key;
    wrapper.append(textarea);
    const counter = node('p', 'counter');
    counter.dataset.counterFor = `${index}-${key}`;
    counter.textContent = `${record[key].length} / ${options.maxLength ?? 300}`;
    wrapper.append(counter);
    return wrapper;
  }

  const input = node('input');
  input.type = options.kind === 'date' ? 'date' : 'text';
  input.id = id;
  input.value = record[key];
  input.dataset.expIndex = String(index);
  input.dataset.expField = key;
  if (key === 'endDate') input.disabled = record.currentlyWorking;
  if (options.datalist?.length) {
    const listId = `dl-${id}`;
    const list = node('datalist');
    list.id = listId;
    for (const suggestion of options.datalist) {
      const option = node('option');
      option.value = suggestion;
      list.append(option);
    }
    input.setAttribute('list', listId);
    wrapper.append(input, list);
  } else {
    wrapper.append(input);
  }
  if (key === 'organization') input.placeholder = 'Organization name';
  if (key === 'designation') input.placeholder = 'Designation / post';
  return wrapper;
}

function renderExperience(body: HTMLElement): void {
  const toolbar = node('div', 'experience-toolbar');
  toolbar.append(
    node(
      'p',
      'muted',
      `${state.profile.experience.length} record${
        state.profile.experience.length === 1 ? '' : 's'
      }. Rows are filled in this order.`,
    ),
  );
  const addButton = node('button', 'secondary', '+ Add job');
  addButton.type = 'button';
  addButton.dataset.action = 'add-experience';
  addButton.disabled = state.profile.experience.length >= MAX_EXPERIENCE_RECORDS;
  toolbar.append(addButton);
  body.append(toolbar);

  if (state.profile.experience.length === 0) {
    body.append(
      node('p', 'muted', 'No job records. Add one only if the portal asks for experience.'),
    );
    return;
  }

  state.profile.experience.forEach((record, index) => {
    const card = node('article', 'job-card');
    const head = node('div', 'job-head');
    head.append(node('strong', undefined, `Job ${index + 1}`));
    const actions = node('div', 'job-actions');
    for (const [action, label, disabled] of [
      ['move-up', '↑', index === 0],
      ['move-down', '↓', index === state.profile.experience.length - 1],
    ] as Array<[string, string, boolean]>) {
      const button = node('button', undefined, label);
      button.type = 'button';
      button.dataset.action = action;
      button.dataset.index = String(index);
      button.disabled = disabled;
      button.setAttribute('aria-label', `${action === 'move-up' ? 'Move up' : 'Move down'} job ${index + 1}`);
      actions.append(button);
    }
    const remove = node('button', 'remove', 'Remove');
    remove.type = 'button';
    remove.dataset.action = 'remove-experience';
    remove.dataset.index = String(index);
    actions.append(remove);
    head.append(actions);
    card.append(head);

    const grid = node('div', 'job-grid');
    grid.append(
      experienceField(record, index, 'employmentType', 'Employed on', {
        datalist: EMPLOYMENT_TYPE_SUGGESTIONS,
      }),
      experienceField(record, index, 'organization', 'Organization'),
      experienceField(record, index, 'designation', 'Designation / post'),
      experienceField(record, index, 'address', 'Address'),
      experienceField(record, index, 'startDate', 'Job start date', { kind: 'date' }),
      experienceField(record, index, 'endDate', 'Job end date', { kind: 'date' }),
    );

    const current = node('label', 'checkbox-field full');
    const currentInput = node('input');
    currentInput.type = 'checkbox';
    currentInput.checked = record.currentlyWorking;
    currentInput.dataset.expIndex = String(index);
    currentInput.dataset.expField = 'currentlyWorking';
    current.append(currentInput, node('span', undefined, 'Currently working here (no end date)'));
    grid.append(current);

    grid.append(
      experienceField(record, index, 'description', 'Job description', {
        kind: 'textarea',
        maxLength: 300,
        full: true,
      }),
    );
    card.append(grid);
    body.append(card);
  });

  body.append(
    node('p', 'muted', 'The portal limits a job description to 300 characters; longer text is cut at 300.'),
  );
}

/* -- data & privacy -------------------------------------------------------- */

function renderData(body: HTMLElement): void {
  const storage = node('div', 'data-block');
  storage.append(
    node('h3', undefined, 'Where your data lives'),
    node(
      'p',
      undefined,
      'Your profile is stored in this browser’s extension storage. It is not uploaded anywhere, and this extension has no server, account, or analytics. Extension storage is not encrypted, so anyone who can use this browser profile can read it.',
    ),
  );
  body.append(storage);

  const behaviour = node('div', 'data-block');
  behaviour.append(
    node('h3', undefined, 'Autofill behaviour'),
    node('p', undefined, 'A page field that already has a value is left alone unless you change this.'),
  );
  const preserveLabel = node('label', 'checkbox-field');
  const preserve = node('input');
  preserve.type = 'checkbox';
  preserve.checked = state.settings.preserveExistingValues;
  preserve.addEventListener('change', () => {
    state.settings = { preserveExistingValues: preserve.checked };
    void profileStore
      .saveSettings(state.settings)
      .then(() => notice('Preference saved.', 'info', 2500))
      .catch(() => notice('Could not save the preference.', 'error'));
  });
  const preserveText = node('span');
  preserveText.append(
    node('span', undefined, 'Preserve values already on the application page'),
    node('span', 'hint', 'Recommended. Existing answers are never overwritten silently.'),
  );
  preserveLabel.append(preserve, preserveText);
  behaviour.append(preserveLabel);
  body.append(behaviour);

  const backup = node('div', 'data-block');
  backup.append(
    node('h3', undefined, 'Backup and restore'),
    node(
      'p',
      undefined,
      'Export a JSON backup to move your profile to another browser. A backup contains your personal data and is not encrypted.',
    ),
  );
  const backupActions = node('div', 'data-actions');
  const exportButton = node('button', 'secondary', 'Export backup');
  exportButton.type = 'button';
  exportButton.dataset.action = 'export';
  const importButton = node('button', 'secondary', 'Import backup');
  importButton.type = 'button';
  importButton.dataset.action = 'import';
  backupActions.append(exportButton, importButton);
  backup.append(backupActions);
  body.append(backup);

  const danger = node('div', 'data-block');
  danger.append(
    node('h3', undefined, 'Delete everything'),
    node(
      'p',
      undefined,
      'Removes the profile and saved preferences from this browser. This cannot be undone.',
    ),
  );
  const dangerActions = node('div', 'data-actions');
  const deleteButton = node('button', 'danger', 'Delete all data');
  deleteButton.type = 'button';
  deleteButton.dataset.action = 'delete';
  dangerActions.append(deleteButton);
  danger.append(dangerActions);
  body.append(danger);
}

/* -- validation ------------------------------------------------------------ */

function clearValidation(): void {
  for (const element of Array.from(el.sections.querySelectorAll('.field-error'))) {
    element.remove();
  }
  for (const control of Array.from(
    el.sections.querySelectorAll<HTMLElement>('[aria-invalid]'),
  )) {
    control.removeAttribute('aria-invalid');
  }
}

function controlForIssue(issue: ValidationIssue): HTMLElement | null {
  const experience = /^experience\.(\d+)\.(\w+)$/.exec(issue.path);
  if (experience) {
    return el.sections.querySelector<HTMLElement>(
      `[data-exp-index="${experience[1]}"][data-exp-field="${experience[2]}"]`,
    );
  }
  return el.sections.querySelector<HTMLElement>(`[data-path="${issue.path}"]`);
}

function showValidation(issues: ValidationIssue[]): void {
  clearValidation();
  let first: HTMLElement | null = null;
  for (const issue of issues) {
    const control = controlForIssue(issue);
    if (!control) continue;
    control.setAttribute('aria-invalid', 'true');
    const container = control.closest('.field') ?? control.parentElement;
    if (container) container.append(node('p', 'field-error', issue.message));
    first ??= control;
  }
  notice(
    `${issues.length} field${issues.length === 1 ? '' : 's'} need attention before saving.`,
    'error',
  );
  first?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  first?.focus();
}

/* -- save / import / export ------------------------------------------------ */

async function saveProfile(): Promise<void> {
  const issues = validateProfile(state.profile);
  if (issues.length > 0) {
    showValidation(issues);
    return;
  }
  clearValidation();
  try {
    const saved = await profileStore.save(state.profile);
    state.profile = saved;
    state.dirty = false;
    setSaveState('Saved just now', 'saved');
    updateCompletion();
    notice('Profile saved. Autofill uses these values right away.', 'info', 3500);
  } catch {
    notice(
      'Could not save to browser storage. Storage may be full or blocked by browser policy.',
      'error',
    );
  }
}

function exportBackup(): void {
  try {
    const blob = new Blob([serializeBackup(state.profile)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = backupFileName();
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 2000);
    notice('Backup downloaded. The file is not encrypted — store it securely.', 'warn');
  } catch {
    notice('Could not create the backup file.', 'error');
  }
}

async function importBackup(file: File): Promise<void> {
  let text = '';
  try {
    text = await file.text();
  } catch {
    notice('Could not read the selected file.', 'error');
    return;
  }
  const parsed = parseBackup(text);
  if (!parsed.ok) {
    notice(parsed.error, 'error');
    return;
  }
  state.profile = parsed.profile;
  state.dirty = true;
  renderSections();
  updateCompletion();
  setSaveState('Backup loaded — not saved yet', 'dirty');
  notice(
    'Backup validated and loaded into this form. Review it, then click Save profile to keep it.',
    'warn',
  );
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

async function deleteEverything(): Promise<void> {
  try {
    await profileStore.clear();
    state.profile = createEmptyProfile();
    state.settings = { ...DEFAULT_SETTINGS };
    state.dirty = false;
    renderSections();
    updateCompletion();
    setSaveState('No data saved', 'idle');
    notice('All profile and preference data was deleted from this browser.', 'info');
    el.welcome.hidden = false;
  } catch {
    notice('Could not clear browser storage.', 'error');
  }
}

/* -- events ---------------------------------------------------------------- */

function controlFromEvent(
  event: Event,
): HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement | null {
  const target = event.target;
  if (
    target instanceof HTMLInputElement ||
    target instanceof HTMLSelectElement ||
    target instanceof HTMLTextAreaElement
  ) {
    return target;
  }
  return null;
}

function handleFieldChange(event: Event): void {
  const control = controlFromEvent(event);
  if (!control) return;

  const experimentIndex = control.dataset.expIndex;
  if (experimentIndex !== undefined) {
    const index = Number(experimentIndex);
    const record = state.profile.experience[index];
    if (!record) return;
    const field = control.dataset.expField ?? '';
    if (field === 'currentlyWorking' && control instanceof HTMLInputElement) {
      record.currentlyWorking = control.checked;
      const card = control.closest('.job-card');
      const endDate = card?.querySelector<HTMLInputElement>('[data-exp-field="endDate"]');
      if (endDate) endDate.disabled = control.checked;
    } else if ((EXPERIENCE_TEXT_FIELDS as readonly string[]).includes(field)) {
      record[field as ExperienceTextField] = control.value;
      if (field === 'description') {
        const counter = el.sections.querySelector<HTMLElement>(
          `[data-counter-for="${index}-description"]`,
        );
        if (counter) counter.textContent = `${control.value.length} / 300`;
      }
    }
    markDirty();
    updateCompletion();
    return;
  }

  const path = control.dataset.path;
  if (!path) return;
  const value =
    control instanceof HTMLInputElement && control.type === 'checkbox'
      ? control.checked
      : control.value;
  rawSet(state.profile as unknown as RawRecord, path, value);
  applyConditionalVisibility();
  updateCompletion();
  markDirty();
}

function handleAction(event: Event): void {
  const target = event.target;
  if (!(target instanceof Element)) return;
  const actionElement = target.closest<HTMLElement>('[data-action]');
  const action = actionElement?.dataset.action;
  if (!action) return;

  if (action === 'add-experience') {
    if (state.profile.experience.length >= MAX_EXPERIENCE_RECORDS) return;
    state.profile.experience.push(createEmptyExperience());
    renderSections();
    updateCompletion();
    markDirty();
    el.sections.querySelectorAll('.job-card').item(state.profile.experience.length - 1)
      ?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  } else if (action === 'remove-experience') {
    const index = Number(actionElement?.dataset.index ?? '-1');
    if (index < 0) return;
    const record = state.profile.experience[index];
    if (!record) return;
    if (!window.confirm(`Remove job ${index + 1}${record.organization ? ` (${record.organization})` : ''}?`)) {
      return;
    }
    state.profile.experience.splice(index, 1);
    renderSections();
    updateCompletion();
    markDirty();
  } else if (action === 'move-up' || action === 'move-down') {
    const index = Number(actionElement?.dataset.index ?? '-1');
    const next = action === 'move-up' ? index - 1 : index + 1;
    if (index < 0 || next < 0 || next >= state.profile.experience.length) return;
    const list = state.profile.experience;
    const current = list[index]!;
    list[index] = list[next]!;
    list[next] = current;
    renderSections();
    updateCompletion();
    markDirty();
  } else if (action === 'export') {
    exportBackup();
  } else if (action === 'import') {
    el.importFile.click();
  } else if (action === 'delete') {
    el.deleteInput.value = '';
    el.deleteConfirm.disabled = true;
    el.deleteDialog.showModal();
  }
}

/* -- init ------------------------------------------------------------------ */

async function init(): Promise<void> {
  const [{ profile, issue }, settings] = await Promise.all([
    profileStore.loadDetailed(),
    profileStore.loadSettings(),
  ]);
  state.profile = profile;
  state.settings = settings;

  renderNav();
  renderSections();
  updateCompletion();
  setSaveState(issue ? 'Stored data could not be loaded' : 'Loaded', 'idle');

  const params = new URLSearchParams(window.location.search);
  const welcomeRequested = params.get('welcome') === '1';
  el.welcome.hidden = !(welcomeRequested || isProfileEmpty(profile));

  if (issue === 'newer-schema') {
    notice(
      'Saved data was written by a newer version of this extension and was not loaded. Update the extension instead of overwriting that data.',
      'error',
    );
  } else if (issue === 'invalid-stored-profile') {
    notice(
      'Saved data could not be read and is being ignored. You can import a backup, or save a new profile to replace it.',
      'error',
    );
  }

  if (window.location.hash) {
    const target = document.getElementById(window.location.hash.slice(1));
    target?.scrollIntoView({ block: 'start' });
  }
}

el.saveTop.addEventListener('click', () => void saveProfile());
el.saveBottom.addEventListener('click', () => void saveProfile());
el.exportButton.addEventListener('click', () => exportBackup());
el.importButton.addEventListener('click', () => el.importFile.click());
el.importFile.addEventListener('change', () => {
  const file = el.importFile.files?.[0];
  el.importFile.value = '';
  if (file) void importBackup(file);
});
el.welcomeStart.addEventListener('click', () => {
  el.welcome.hidden = true;
  document.getElementById('personal')?.scrollIntoView({ block: 'start', behavior: 'smooth' });
});
el.deleteInput.addEventListener('input', () => {
  el.deleteConfirm.disabled = el.deleteInput.value.trim() !== 'DELETE';
});
el.deleteDialog.addEventListener('close', () => {
  if (el.deleteDialog.returnValue === 'delete') void deleteEverything();
});
el.sections.addEventListener('input', handleFieldChange);
el.sections.addEventListener('change', handleFieldChange);
el.sections.addEventListener('click', handleAction);
document.addEventListener('keydown', (event) => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
    event.preventDefault();
    void saveProfile();
  }
});
window.addEventListener('beforeunload', (event) => {
  if (!state.dirty) return;
  event.preventDefault();
  event.returnValue = '';
});

void init();
