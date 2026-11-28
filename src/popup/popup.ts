import type { FieldPlanItem, FillResultItem, FieldStatus, FillStatus } from '../engine/types';
import { getActiveTab, openProfilePage, sendToTab } from '../shared/browser';
import { computeCompletion, isProfileEmpty } from '../shared/completion';
import {
  isApplyResponse,
  isPlanResponse,
  isStatusResponse,
  type ApplyResponse,
  type PlanResponse,
  type PortalStatus,
} from '../shared/messages';
import type { ApplicantProfile } from '../shared/types';
import { profileStore } from '../storage/profile-store';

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

const el = {
  siteDot: byId('site-dot'),
  siteHost: byId('site-host'),
  siteStatus: byId('site-status'),
  profileSummary: byId('profile-summary'),
  profileMissing: byId('profile-missing'),
  profileRing: byId('profile-ring'),
  profilePercent: byId('profile-percent'),
  profileProgress: byId('profile-progress'),
  profileProgressFill: byId('profile-progress-fill'),
  reviewButton: byId<HTMLButtonElement>('review-button'),
  openProfile: byId<HTMLButtonElement>('open-profile'),
  manageData: byId<HTMLButtonElement>('manage-data'),
  reviewPanel: byId('review-panel'),
  reviewIntro: byId('review-intro'),
  reviewOptions: byId('review-options'),
  reviewList: byId('review-list'),
  closeReview: byId<HTMLButtonElement>('close-review'),
  fillButton: byId<HTMLButtonElement>('fill-button'),
  resultPanel: byId('result-panel'),
  resultSummary: byId('result-summary'),
  resultList: byId('result-list'),
  closeResult: byId<HTMLButtonElement>('close-result'),
  reviewAgain: byId<HTMLButtonElement>('review-again'),
};

interface UiState {
  tabId?: number;
  detected: boolean;
  profile: ApplicantProfile;
  plan: PlanResponse | null;
  includeVacancy: boolean;
  overwriteExisting: boolean;
  busy: boolean;
}

const state: UiState = {
  detected: false,
  profile: {} as ApplicantProfile,
  plan: null,
  includeVacancy: false,
  overwriteExisting: false,
  busy: false,
};

const PLAN_GROUPS: Array<{
  statuses: FieldStatus[];
  title: string;
  tone: 'ok' | 'warn' | 'err' | 'neutral';
}> = [
  { statuses: ['ready', 'pending-row'], title: 'Ready to fill', tone: 'ok' },
  { statuses: ['needs-confirmation'], title: 'Needs your confirmation', tone: 'warn' },
  { statuses: ['already-filled'], title: 'Already on the page — preserved', tone: 'neutral' },
  { statuses: ['missing-profile'], title: 'Missing in your profile', tone: 'warn' },
  { statuses: ['no-option-match'], title: 'Dropdown option not found', tone: 'err' },
  { statuses: ['not-visible'], title: 'Hidden for the current answers', tone: 'neutral' },
  { statuses: ['control-missing'], title: 'Not on this page', tone: 'neutral' },
  { statuses: ['unsupported-control'], title: 'Left alone for safety', tone: 'err' },
  { statuses: ['not-applicable'], title: 'Not applicable', tone: 'neutral' },
];

const RESULT_GROUPS: Array<{
  statuses: FillStatus[];
  title: string;
  tone: 'ok' | 'warn' | 'err' | 'neutral';
}> = [
  { statuses: ['filled'], title: 'Filled and verified', tone: 'ok' },
  { statuses: ['already-filled', 'skipped-existing'], title: 'Left unchanged', tone: 'neutral' },
  { statuses: ['failed', 'no-option-match', 'unmatched'], title: 'Could not fill — check these', tone: 'err' },
  { statuses: ['missing-profile', 'not-visible', 'needs-confirmation', 'not-applicable'], title: 'Skipped', tone: 'warn' },
];

function setBusy(busy: boolean): void {
  state.busy = busy;
  el.reviewButton.disabled = busy || !state.detected || isProfileEmpty(state.profile);
  el.fillButton.disabled = busy || approvedIds().length === 0;
  el.reviewButton.textContent = busy ? 'Working…' : 'Review & Autofill';
}

function badge(text: string, tone: 'ok' | 'warn' | 'err' | 'neutral'): HTMLElement {
  const className = tone === 'warn' ? 'badge warn' : tone === 'err' ? 'badge err' : 'badge';
  return node('span', className, text);
}

function approvedIds(): string[] {
  if (!state.plan) return [];
  return state.plan.items
    .filter((item) => item.status === 'ready' || item.status === 'pending-row')
    .map((item) => item.id);
}

function renderProfile(profile: ApplicantProfile, issue?: string): void {
  const completion = computeCompletion(profile);
  el.profileSummary.textContent = isProfileEmpty(profile)
    ? 'No profile saved yet'
    : `${completion.filled} of ${completion.total} key details saved`;
  el.profilePercent.textContent = `${completion.percent}%`;
  el.profileRing.style.setProperty('--ring', `${completion.percent}%`);
  el.profileRing.setAttribute('aria-label', `Profile ${completion.percent}% complete`);
  el.profileProgress.setAttribute('aria-valuenow', String(completion.percent));
  el.profileProgressFill.style.width = `${completion.percent}%`;

  if (issue === 'newer-schema') {
    el.profileMissing.textContent =
      'Stored data was created by a newer extension version and was not loaded.';
  } else if (issue === 'invalid-stored-profile') {
    el.profileMissing.textContent =
      'Stored data could not be read. You can import a backup from the profile page.';
  } else if (completion.missing.length === 0) {
    el.profileMissing.textContent = 'All key details are filled in.';
  } else {
    const preview = completion.missing
      .slice(0, 3)
      .map((field) => field.label)
      .join(', ');
    const more = completion.missing.length > 3 ? ` +${completion.missing.length - 3} more` : '';
    el.profileMissing.textContent = `Missing: ${preview}${more}`;
  }
  el.reviewButton.disabled = !state.detected || isProfileEmpty(profile) || state.busy;
}

function renderSite(status: PortalStatus | undefined, tabUrl: string | undefined): void {
  let host = 'This page';
  try {
    if (tabUrl) host = new URL(tabUrl).hostname;
  } catch {
    /* keep fallback */
  }
  el.siteHost.textContent = host;

  if (status?.detected) {
    state.detected = true;
    el.siteDot.classList.add('ok');
    el.siteStatus.textContent = `${status.organization ?? 'Supported portal'} — ${
      status.formName ?? status.adapterName ?? 'application form'
    }${status.confidence === 'low' ? ' (low confidence)' : ''}`;
    return;
  }

  state.detected = false;
  el.siteDot.classList.remove('ok');
  if (!status && tabUrl && /^(chrome|edge|about|moz-extension)/.test(tabUrl)) {
    el.siteStatus.textContent = 'Open the CCB Teletalk application page to use autofill.';
  } else if (!status) {
    el.siteStatus.textContent =
      'Autofill is not active here. Reload the page after installing or updating the extension.';
  } else {
    el.siteStatus.textContent = status.reason ?? 'No supported application form on this page.';
  }
}

function renderPlanGroups(
  container: HTMLElement,
  plan: FieldPlanItem[],
  groups: typeof PLAN_GROUPS,
): void {
  container.replaceChildren();
  for (const group of groups) {
    const items = plan.filter((item) => group.statuses.includes(item.status));
    if (items.length === 0) continue;
    const wrapper = node('div', 'group');
    const heading = node('h3');
    heading.append(node('span', undefined, group.title), badge(String(items.length), group.tone));
    const list = node('ul');
    for (const item of items) {
      const row = node('li');
      const label = node('span', 'label', item.label);
      row.append(label);
      if (item.detail) row.append(node('span', 'detail', item.detail));
      if (item.vacancySpecific) row.append(badge('vacancy', 'warn'));
      list.append(row);
    }
    wrapper.append(heading, list);
    container.append(wrapper);
  }
}

function renderReview(): void {
  const plan = state.plan;
  if (!plan) return;
  const ready = approvedIds().length;
  const needsConfirmation = plan.items.filter((item) => item.status === 'needs-confirmation').length;
  const preserved = plan.items.filter((item) => item.status === 'already-filled').length;

  el.reviewIntro.textContent = plan.status.detected
    ? `${ready} field${ready === 1 ? '' : 's'} can be filled safely. ${preserved} existing value${
        preserved === 1 ? '' : 's'
      } will be preserved.`
    : 'No supported form detected on this page.';

  el.reviewOptions.replaceChildren();
  if (needsConfirmation > 0 || state.includeVacancy) {
    el.reviewOptions.append(
      optionRow(
        'Include vacancy-specific answers',
        'Typing speed and IT proficiency answers are confirmed per vacancy.',
        state.includeVacancy,
        (checked) => {
          state.includeVacancy = checked;
          void loadPlan();
        },
      ),
    );
  }
  el.reviewOptions.append(
    optionRow(
      'Replace values already on the page',
      'Off by default. Leave it off to keep anything you already typed.',
      state.overwriteExisting,
      (checked) => {
        state.overwriteExisting = checked;
        void loadPlan();
      },
    ),
  );

  renderPlanGroups(el.reviewList, plan.items, PLAN_GROUPS);
  if (plan.items.length === 0) {
    el.reviewList.append(node('p', 'empty', 'Nothing to fill on this page yet.'));
  }
  if ((plan.rowsToAdd ?? 0) > 0) {
    el.reviewList.append(
      node(
        'p',
        'empty',
        `${plan.rowsToAdd} job experience row${plan.rowsToAdd === 1 ? '' : 's'} will be added before filling.`,
      ),
    );
  }

  el.fillButton.textContent = `Fill ${ready} field${ready === 1 ? '' : 's'}`;
  el.fillButton.disabled = ready === 0 || state.busy;
}

function optionRow(
  title: string,
  hint: string,
  checked: boolean,
  onChange: (checked: boolean) => void,
): HTMLElement {
  const label = node('label', 'option');
  const input = node('input');
  input.type = 'checkbox';
  input.checked = checked;
  input.addEventListener('change', () => onChange(input.checked));
  const text = node('span');
  text.append(node('span', undefined, title), node('span', 'hint', hint));
  label.append(input, text);
  return label;
}

async function loadPlan(): Promise<void> {
  if (!state.tabId) return;
  setBusy(true);
  const response = await sendToTab(state.tabId, {
    type: 'PLAN',
    includeVacancySpecific: state.includeVacancy,
    overwriteExisting: state.overwriteExisting,
  });
  setBusy(false);
  if (!isPlanResponse(response)) {
    el.reviewIntro.textContent = 'Could not read the form. Reload the page and try again.';
    el.reviewOptions.replaceChildren();
    el.reviewList.replaceChildren();
    el.fillButton.disabled = true;
    return;
  }
  state.plan = response;
  renderReview();
  el.reviewPanel.hidden = false;
  el.resultPanel.hidden = true;
}

function renderResults(response: ApplyResponse): void {
  const filled = response.items.filter((item) => item.status === 'filled').length;
  const unchanged = response.items.filter(
    (item) => item.status === 'already-filled' || item.status === 'skipped-existing',
  ).length;
  const attention = response.items.filter((item) =>
    ['failed', 'no-option-match', 'unmatched'].includes(item.status),
  ).length;

  el.resultSummary.replaceChildren();
  for (const [value, label] of [
    [filled, 'Filled'],
    [unchanged, 'Unchanged'],
    [attention, 'Check'],
  ] as Array<[number, string]>) {
    const stat = node('div', 'stat');
    stat.append(node('b', undefined, String(value)), node('span', undefined, label));
    el.resultSummary.append(stat);
  }

  el.resultList.replaceChildren();
  for (const group of RESULT_GROUPS) {
    const items = response.items.filter((item) => group.statuses.includes(item.status));
    if (items.length === 0) continue;
    const wrapper = node('div', 'group');
    const heading = node('h3');
    heading.append(node('span', undefined, group.title), badge(String(items.length), group.tone));
    const list = node('ul');
    for (const item of items) {
      const row = node('li');
      row.append(node('span', 'label', item.label));
      if (item.detail) row.append(node('span', 'detail', item.detail));
      list.append(row);
    }
    wrapper.append(heading, list);
    el.resultList.append(wrapper);
  }
  if (response.items.length === 0) {
    el.resultList.append(node('p', 'empty', 'No approved fields were filled.'));
  }
  if (response.rowsAdded) {
    el.resultList.append(
      node('p', 'empty', `${response.rowsAdded} job row${response.rowsAdded === 1 ? '' : 's'} added.`),
    );
  }

  state.plan = null;
  el.resultPanel.hidden = false;
  el.reviewPanel.hidden = true;
  setBusy(false);
}

async function runFill(): Promise<void> {
  if (!state.tabId || !state.plan) return;
  const ids = approvedIds();
  if (ids.length === 0) return;
  el.fillButton.disabled = true;
  el.fillButton.textContent = 'Filling…';
  const response = await sendToTab(state.tabId, {
    type: 'APPLY',
    approvedIds: ids,
    overwriteExisting: state.overwriteExisting,
  });
  if (!isApplyResponse(response)) {
    el.reviewIntro.textContent =
      'Autofill failed to run. The page may have reloaded — review again.';
    el.fillButton.disabled = false;
    renderReview();
    return;
  }
  renderResults(response);
}

async function init(): Promise<void> {
  const [{ profile, issue }, settings] = await Promise.all([
    profileStore.load(),
    profileStore.loadSettings(),
  ]);
  state.profile = profile;
  state.overwriteExisting = !settings.preserveExistingValues;
  renderProfile(profile, issue);

  const tab = await getActiveTab();
  state.tabId = tab?.id;
  let status: PortalStatus | undefined;
  if (tab?.id) {
    const response = await sendToTab(tab.id, { type: 'STATUS' });
    if (isStatusResponse(response)) status = response;
  }
  renderSite(status, tab?.url);
  setBusy(false);
}

el.reviewButton.addEventListener('click', () => void loadPlan());
el.fillButton.addEventListener('click', () => void runFill());
el.closeReview.addEventListener('click', () => {
  el.reviewPanel.hidden = true;
});
el.closeResult.addEventListener('click', () => {
  el.resultPanel.hidden = true;
});
el.reviewAgain.addEventListener('click', () => {
  el.resultPanel.hidden = true;
  void loadPlan();
});
el.openProfile.addEventListener('click', () => void openProfilePage());
el.manageData.addEventListener('click', () => void openProfilePage('data'));

void init();
