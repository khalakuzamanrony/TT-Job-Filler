/**
 * Captures documentation screenshots from the real built extension.
 *
 * Loads dist/chrome in Chrome over the DevTools protocol, seeds a synthetic
 * demo profile, and screenshots the profile page and toolbar popup. No real
 * applicant data is used.
 *
 * Usage: node scripts/screenshots.mjs [path-to-browser]
 * Output: docs/screenshots/profile.png, docs/screenshots/popup.png
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';

const browserPath =
  process.argv[2] ?? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const extPath = path.resolve('dist/chrome');
const profileDir = path.resolve('tmp-screenshots');
const outDir = path.resolve('docs/screenshots');
const port = 9336;
const base = `http://127.0.0.1:${port}`;
const fixtureHtml = await fs.readFile('tests/fixtures/ccb-application.html', 'utf8');
const log = (...args) => console.log('SHOT', ...args);

const demoProfile = {
  schemaVersion: 1,
  personal: {
    fullNameEnglish: 'Md. Rahim Uddin',
    fullNameBangla: 'মোঃ রহিম উদ্দিন',
    fatherNameEnglish: 'Abdul Karim',
    motherNameEnglish: 'Rahima Begum',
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
      district: 'Dhaka',
      upazila: 'Mirpur',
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
      board: 'Dhaka',
      resultType: 'GPA',
      resultValue: '4.50',
      passingYear: '2013',
    },
    graduation: {
      exam: 'Bachelor',
      university: 'University of Dhaka',
      subject: 'Computer Science',
      resultType: 'CGPA',
      resultValue: '3.65',
      passingYear: '2017',
      courseDuration: '4 Years',
    },
  },
  experience: [
    {
      id: 'exp-1',
      employedOn: '2019-01-15',
      organization: 'Example Software Ltd.',
      designation: 'Software Engineer',
      address: 'Gulshan, Dhaka',
      currentlyWorking: true,
      endDate: '',
      lengthOfService: '',
      description: 'Built internal web applications and maintained reporting tools.',
    },
  ],
  additionalQualifications: { typingSpeedRequirement: 'Yes', itAndComputerProficiency: 'Yes' },
  applicationDefaults: { quota: 'General', departmentalStatus: 'No' },
};

function connect(wsUrl) {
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
  return new Promise((resolve, reject) => {
    ws.addEventListener('open', () => resolve({ send, on: (fn) => listeners.add(fn) }), {
      once: true,
    });
    ws.addEventListener('error', reject, { once: true });
  });
}

async function newTab(url) {
  const response = await fetch(`${base}/json/new?${encodeURIComponent(url)}`, { method: 'PUT' });
  return response.json();
}

async function capture(client, file) {
  const shot = await client.send('Page.captureScreenshot', { format: 'png' });
  await fs.writeFile(path.join(outDir, file), Buffer.from(shot.result.data, 'base64'));
  log('wrote docs/screenshots/' + file);
}

await fs.rm(profileDir, { recursive: true, force: true });
await fs.mkdir(outDir, { recursive: true });
const browser = spawn(
  browserPath,
  [
    `--user-data-dir=${profileDir}`,
    `--remote-debugging-port=${port}`,
    '--enable-unsafe-extension-debugging',
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-gpu',
    '--window-position=-2400,0',
    '--window-size=1280,1000',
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
  if (!version) throw new Error('browser did not expose its DevTools endpoint');

  const browserClient = await connect(version.webSocketDebuggerUrl);
  const loaded = await browserClient.send('Extensions.loadUnpacked', { path: extPath });
  const extensionId = loaded.result?.id;
  if (!extensionId) throw new Error('Extensions.loadUnpacked returned no extension id');
  log('extension:', extensionId);

  const profileTab = await newTab(
    `chrome-extension://${extensionId}/profile/profile.html`,
  );
  const profile = await connect(profileTab.webSocketDebuggerUrl);
  await profile.send('Page.enable');
  await profile.send('Runtime.enable');
  await sleep(1200);
  await profile.send('Runtime.evaluate', {
    expression: `chrome.storage.local.set({ applicantProfile: ${JSON.stringify(demoProfile)} }); true`,
  });
  await profile.send('Emulation.setDeviceMetricsOverride', {
    width: 1280,
    height: 980,
    deviceScaleFactor: 1,
    mobile: false,
  });
  await profile.send('Page.reload', { ignoreCache: true });
  await sleep(1800);
  await profile.send('Runtime.evaluate', {
    expression: `document.querySelectorAll('.notice .dismiss, [data-dismiss]').forEach((el) => el.click()); window.scrollTo(0, 0); true`,
  });
  await sleep(400);
  await capture(profile, 'profile.png');

  // Portal tab with the fixture, so the popup shows a detected form.
  const portalTab = await newTab('about:blank');
  const portal = await connect(portalTab.webSocketDebuggerUrl);
  await portal.send('Page.enable');
  await portal.send('Fetch.enable', {
    patterns: [{ urlPattern: 'https://ccb.teletalk.com.bd/*', requestStage: 'Request' }],
  });
  portal.on(async (message) => {
    if (message.method !== 'Fetch.requestPaused') return;
    await portal.send('Fetch.fulfillRequest', {
      requestId: message.params.requestId,
      responseCode: 200,
      responseHeaders: [{ name: 'Content-Type', value: 'text/html; charset=utf-8' }],
      body: Buffer.from(fixtureHtml, 'utf8').toString('base64'),
    });
  });
  await portal.send('Page.navigate', { url: 'https://ccb.teletalk.com.bd/application.php' });
  await sleep(2500);

  const opened = await profile.send('Runtime.evaluate', {
    expression: `chrome.action.openPopup().then(() => 'opened').catch((error) => 'error: ' + error.message)`,
    awaitPromise: true,
    returnByValue: true,
  });
  log('popup:', opened.result?.result?.value);

  if (opened.result?.result?.value === 'opened') {
    let popupTarget = null;
    for (let attempt = 0; attempt < 20 && !popupTarget; attempt += 1) {
      await sleep(300);
      const targets = await (await fetch(`${base}/json/list`)).json();
      popupTarget = targets.find((target) => target.url.includes('/popup/popup.html'));
    }
    if (popupTarget) {
      const popup = await connect(popupTarget.webSocketDebuggerUrl);
      await popup.send('Page.enable');
      await popup.send('Runtime.enable');
      await sleep(1500);
      log(
        'popup status:',
        await popup
          .send('Runtime.evaluate', {
            expression: `document.getElementById('site-status')?.textContent`,
            returnByValue: true,
          })
          .then((response) => response.result?.result?.value),
      );
      await capture(popup, 'popup.png');
    }
  }

  exitCode = 0;
} catch (error) {
  console.error('SHOT_ERROR', error instanceof Error ? error.message : error);
} finally {
  browser.kill();
  await sleep(1500);
  await fs.rm(profileDir, { recursive: true, force: true }).catch(() => undefined);
  process.exit(exitCode);
}
