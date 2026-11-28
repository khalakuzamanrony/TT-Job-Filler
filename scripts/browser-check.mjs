/**
 * End-to-end check in a real Chrome (or Edge/Chromium) over the DevTools
 * protocol. Branded Chrome 137+ ignores --load-extension, so the extension is
 * installed with the CDP Extensions.loadUnpacked command instead.
 *
 * Steps:
 *  1. load dist/chrome as an unpacked extension
 *  2. save a profile through the real chrome.storage API
 *  3. serve tests/fixtures/ccb-application.html at https://ccb.teletalk.com.bd
 *     (request interception) so the declared content script runs
 *  4. send PLAN and APPLY through chrome.tabs messaging from the popup page
 *  5. read the resulting form values from the page
 *
 * Usage: node scripts/browser-check.mjs [path-to-browser]
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';

const browserPath =
  process.argv[2] ?? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const extPath = path.resolve('dist/chrome');
const profileDir = path.resolve('tmp-browser-check');
const port = 9334;
const base = `http://127.0.0.1:${port}`;
const fixtureHtml = await fs.readFile('tests/fixtures/ccb-application.html', 'utf8');
const log = (...args) => console.log('CHECK', ...args);
const fail = (message) => {
  throw new Error(message);
};

const testProfile = {
  schemaVersion: 1,
  personal: {
    fullNameEnglish: 'Md. Rahim Uddin',
    fullNameBangla: 'মোঃ রহিম উদ্দিন',
    fatherNameEnglish: 'Abdul Karim',
    dateOfBirth: '1995-04-12',
    nationality: 'Bangladeshi',
    religion: 'Islam',
    gender: 'Male',
    maritalStatus: 'Unmarried',
  },
  identity: {
    hasNationalId: 'Yes',
    nationalIdNumber: '1995123456789',
    hasBirthRegistration: 'No',
    birthRegistrationNumber: '',
  },
  contact: { mobile: '01712345678', email: 'rahim@example.com' },
  address: {
    sameAsPresent: true,
    present: {
      careOf: 'Abdul Karim',
      addressLine: 'House 12, Road 4, Mirpur',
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
  },
  education: {
    ssc: {
      exam: 'S.S.C',
      rollNumber: '123456',
      group: 'Science',
      board: 'Dhaka',
      resultType: 'GPA',
      resultValue: '4.83',
      passingYear: '2011',
    },
    hsc: {
      exam: 'H.S.C',
      rollNumber: '654321',
      group: 'Science',
      board: 'Chattogram',
      resultType: 'GPA',
      resultValue: '4.50',
      passingYear: '2013',
    },
  },
  experience: [],
  additionalQualifications: { typingSpeedRequirement: 'Yes', itAndComputerProficiency: 'Yes' },
  applicationDefaults: { quota: 'General', departmentalStatus: 'No' },
};

async function connect(wsUrl) {
  const ws = new WebSocket(wsUrl);
  const pending = new Map();
  const listeners = new Set();
  let id = 0;
  ws.addEventListener('message', (event) => {
    const data = JSON.parse(event.data);
    if (data.id && pending.has(data.id)) {
      pending.get(data.id)(data);
      pending.delete(data.id);
    } else if (data.method) {
      for (const listener of listeners) listener(data);
    }
  });
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true });
    ws.addEventListener('error', reject, { once: true });
  });
  const send = (method, params = {}, timeoutMs = 20000) =>
    new Promise((resolve, reject) => {
      id += 1;
      const requestId = id;
      const timer = setTimeout(() => {
        pending.delete(requestId);
        reject(new Error(`CDP timeout: ${method}`));
      }, timeoutMs);
      pending.set(requestId, (message) => {
        clearTimeout(timer);
        if (message.error) reject(new Error(`${method}: ${message.error.message}`));
        else resolve(message);
      });
      ws.send(JSON.stringify({ id: requestId, method, params }));
    });
  const evaluate = async (expression) => {
    const result = await send('Runtime.evaluate', {
      expression,
      returnByValue: true,
      awaitPromise: true,
    });
    if (result.result?.exceptionDetails) {
      throw new Error(
        `Evaluation failed: ${result.result.exceptionDetails.exception?.description ?? 'unknown'}`,
      );
    }
    return result.result?.result?.value;
  };
  return { send, evaluate, on: (fn) => listeners.add(fn), close: () => ws.close() };
}

async function openTab(url) {
  const response = await fetch(`${base}/json/new?${encodeURIComponent(url)}`, { method: 'PUT' });
  return response.json();
}

await fs.rm(profileDir, { recursive: true, force: true });
const browser = spawn(
  browserPath,
  [
    `--user-data-dir=${profileDir}`,
    `--remote-debugging-port=${port}`,
    '--enable-unsafe-extension-debugging',
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-gpu',
    '--window-position=-2400,-2400',
    '--window-size=1000,800',
    'about:blank',
  ],
  { stdio: 'ignore' },
);

let exitCode = 1;
try {
  let version = null;
  for (let attempt = 0; attempt < 40 && !version; attempt += 1) {
    await sleep(500);
    try {
      const response = await fetch(`${base}/json/version`);
      if (response.ok) version = await response.json();
    } catch {
      version = null;
    }
  }
  if (!version) fail('browser did not expose its DevTools endpoint');
  log('browser:', version.Browser);

  // 1. Install the unpacked extension through CDP (works on branded Chrome).
  const browserClient = await connect(version.webSocketDebuggerUrl);
  const loaded = await browserClient.send('Extensions.loadUnpacked', { path: extPath });
  const extensionId = loaded.result?.id;
  if (!extensionId) fail(`Extensions.loadUnpacked returned no id (${JSON.stringify(loaded)})`);
  log('extension id:', extensionId);

  // 2. Profile page in the real extension origin, and seed chrome.storage.
  const extensionPage = await openTab(
    `chrome-extension://${extensionId}/profile/profile.html`,
  );
  const profileClient = await connect(extensionPage.webSocketDebuggerUrl);
  await profileClient.send('Runtime.enable');
  await sleep(1500);
  const pageState = JSON.parse(
    await profileClient.evaluate(
      `JSON.stringify({
        title: document.title,
        sections: document.querySelectorAll('.section').length,
        navLinks: document.querySelectorAll('#section-nav a').length,
        storage: Boolean(globalThis.chrome?.storage?.local),
        saveButton: Boolean(document.getElementById('save-button'))
      })`,
    ),
  );
  log('profile page:', pageState);
  if (pageState.sections !== 13 || !pageState.storage) fail('profile page did not render');

  await profileClient.evaluate(
    `chrome.storage.local.set({ applicantProfile: ${JSON.stringify(testProfile)} }); true`,
  );
  await sleep(600);
  const stored = await profileClient.evaluate(
    `new Promise((resolve) => {
      chrome.storage.local.get(['applicantProfile'], (data) => resolve(Boolean(data && data.applicantProfile)));
    })`,
  );
  log('profile saved to chrome.storage:', stored);
  if (!stored) fail('could not seed chrome.storage');

  // 3. Portal page: intercept the request and fulfil it with the fixture.
  const pageTab = await openTab('about:blank');
  const page = await connect(pageTab.webSocketDebuggerUrl);
  await page.send('Page.enable');
  await page.send('Runtime.enable');
  await page.send('Fetch.enable', {
    patterns: [{ urlPattern: 'https://ccb.teletalk.com.bd/*', requestStage: 'Request' }],
  });
  page.on(async (message) => {
    if (message.method !== 'Fetch.requestPaused') return;
    await page.send('Fetch.fulfillRequest', {
      requestId: message.params.requestId,
      responseCode: 200,
      responseHeaders: [{ name: 'Content-Type', value: 'text/html; charset=utf-8' }],
      body: Buffer.from(fixtureHtml, 'utf8').toString('base64'),
    });
  });
  await page.send('Page.navigate', { url: 'https://ccb.teletalk.com.bd/application.php' });
  await sleep(3500);
  const portalUrl = await page.evaluate('location.href');
  const hasForm = await page.evaluate("Boolean(document.getElementById('applicationForm'))");
  log('portal page:', portalUrl, 'form:', hasForm);
  if (!hasForm) fail('fixture was not served at the portal URL');

  // 4. Drive PLAN / APPLY from the popup page through extension messaging.
  const popupTab = await openTab(`chrome-extension://${extensionId}/popup/popup.html`);
  const popup = await connect(popupTab.webSocketDebuggerUrl);
  await popup.send('Runtime.enable');
  await sleep(1500);
  log('popup heading:', await popup.evaluate('document.querySelector(".brand-text h1")?.textContent'));

  const sendToPortal = (message) => `
    new Promise((resolve) => {
      chrome.tabs.query({}, (tabs) => {
        const tab = tabs.find((entry) => (entry.url || '').includes('ccb.teletalk.com.bd'));
        if (!tab) { resolve({ ok: false, error: 'portal_tab_not_found' }); return; }
        chrome.tabs.sendMessage(tab.id, ${JSON.stringify(message)}, (response) => {
          if (chrome.runtime.lastError) { resolve({ ok: false, error: chrome.runtime.lastError.message }); return; }
          resolve(response);
        });
      });
    })`;

  const plan = await popup.evaluate(sendToPortal({ type: 'PLAN', includeVacancySpecific: false }));
  log('plan:', {
    detected: plan?.status?.detected,
    adapter: plan?.status?.adapterId,
    items: plan?.items?.length,
    ready: plan?.items?.filter((item) => item.status === 'ready').length,
    needsConfirmation: plan?.items?.filter((item) => item.status === 'needs-confirmation').length,
    error: plan?.error,
  });
  if (!plan?.status?.detected) fail(`content script did not detect the form: ${JSON.stringify(plan)}`);

  const approvedIds = (plan.items ?? [])
    .filter((item) => item.status === 'ready' || item.status === 'pending-row')
    .map((item) => item.id);
  const applied = await popup.evaluate(
    sendToPortal({ type: 'APPLY', approvedIds, overwriteExisting: false }),
  );
  log('apply:', {
    filled: applied?.items?.filter((item) => item.status === 'filled').length,
    failed: applied?.items?.filter((item) => item.status === 'failed').length,
    skipped: applied?.items?.filter((item) => item.status === 'skipped-existing').length,
    error: applied?.error,
  });

  const formState = JSON.parse(
    await page.evaluate(`JSON.stringify({
      name: document.querySelector('[name="name"]')?.value,
      nameBn: document.querySelector('[name="name_bn"]')?.value,
      dob: document.querySelector('[name="dob"]')?.value,
      nid: document.querySelector('[name="nid"]')?.value,
      nidNo: document.querySelector('[name="nid_no"]')?.value,
      district: document.querySelector('[name="present_district"]')?.value,
      upazila: document.querySelector('[name="present_upazila"]')?.value,
      mobile: document.querySelector('[name="mobile"]')?.value,
      confirmMobile: document.querySelector('[name="confirm_mobile"]')?.value,
      sscExam: document.querySelector('[name="ssc_exam"]')?.value,
      sscResult: document.querySelector('[name="ssc_result"]')?.value,
      sameAsPresent: document.querySelector('[name="same_as_present"]')?.checked,
      captcha: document.querySelector('[name="captcha_code"]')?.value,
      declaration: document.querySelector('[name="declaration"]')?.checked,
      submitted: window.__submitCount || 0
    })`),
  );
  log('form after autofill:', formState);

  const success =
    pageState.sections === 13 &&
    pageState.storage === true &&
    plan.items.length > 40 &&
    (applied.items ?? []).filter((item) => item.status === 'failed').length === 0 &&
    formState.name === 'Md. Rahim Uddin' &&
    formState.nameBn === 'মোঃ রহিম উদ্দিন' &&
    formState.dob === '1995-04-12' &&
    formState.nid === '1' &&
    formState.nidNo === '1995123456789' &&
    formState.district === '2' &&
    formState.upazila !== '' &&
    formState.mobile === '01712345678' &&
    formState.confirmMobile === '01712345678' &&
    formState.sscResult === '4.83' &&
    formState.sameAsPresent === true &&
    formState.captcha === '' &&
    formState.declaration === false &&
    formState.submitted === 0;

  if (success) {
    exitCode = 0;
    console.log('CHECK_PASS');
  } else {
    console.log('CHECK_FAIL');
  }
} catch (error) {
  console.error('CHECK_ERROR', error instanceof Error ? error.message : error);
} finally {
  browser.kill();
  await sleep(1500);
  await fs.rm(profileDir, { recursive: true, force: true }).catch(() => undefined);
  process.exit(exitCode);
}
