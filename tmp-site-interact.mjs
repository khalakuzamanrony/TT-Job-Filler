import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import { setTimeout as sleep } from 'node:timers/promises';

const port = 9341;
const base = `http://127.0.0.1:${port}`;
const root = 'E:\\Projects\\Github\\TT-Job-Filler';
const browser = spawn(
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  [
    '--headless=new',
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${root}\\tmp-interact-profile`,
    '--no-first-run',
    '--disable-gpu',
    '--hide-scrollbars',
    'about:blank',
  ],
  { stdio: 'ignore' },
);

function connect(wsUrl) {
  const ws = new WebSocket(wsUrl);
  const pending = new Map();
  let id = 0;
  ws.addEventListener('message', (event) => {
    const data = JSON.parse(event.data);
    if (data.id && pending.has(data.id)) {
      pending.get(data.id)(data);
      pending.delete(data.id);
    }
  });
  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      id += 1;
      const requestId = id;
      const timer = setTimeout(() => reject(new Error(`timeout ${method}`)), 20000);
      pending.set(requestId, (message) => {
        clearTimeout(timer);
        if (message.error) reject(new Error(message.error.message));
        else resolve(message.result);
      });
      ws.send(JSON.stringify({ id: requestId, method, params }));
    });
  return new Promise((resolve, reject) => {
    ws.addEventListener('open', () => resolve({ send }), { once: true });
    ws.addEventListener('error', reject, { once: true });
  });
}

async function shot(client, file) {
  const { data } = await client.send('Page.captureScreenshot', { format: 'png' });
  await fs.writeFile(file, Buffer.from(data, 'base64'));
}

const evaluate = async (client, expression, awaitPromise = false) => {
  const result = await client.send('Runtime.evaluate', {
    expression,
    returnByValue: true,
    awaitPromise,
  });
  return result.result?.value;
};

try {
  await fs.rm(`${root}/tmp-downloads`, { recursive: true, force: true });
  await fs.mkdir(`${root}/tmp-downloads`, { recursive: true });

  let version;
  for (let i = 0; i < 30 && !version; i += 1) {
    await sleep(400);
    try {
      version = await (await fetch(`${base}/json/version`)).json();
    } catch {}
  }
  const tab = await (await fetch(`${base}/json/new?${encodeURIComponent('http://localhost:4173/')}`, { method: 'PUT' })).json();
  const client = await connect(tab.webSocketDebuggerUrl);
  await client.send('Page.enable');
  await client.send('Runtime.enable');
  await client.send('Browser.setDownloadBehavior', {
    behavior: 'allow',
    downloadPath: `${root}/tmp-downloads`,
    eventsEnabled: true,
  });
  await client.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
  await sleep(2800);
  await evaluate(client, `document.querySelectorAll('.hero-visual, .hero-copy').forEach((el) => { el.style.animation = 'none'; el.style.opacity = '1'; el.style.transform = 'none'; }); true`);

  console.log('SWITCH HTML', await evaluate(client, `document.querySelector('.theme-control').outerHTML`));

  await evaluate(client, `document.querySelector('.hero-cta .btn-primary').click(); true`);
  await sleep(1800);
  console.log('DOWNLOAD FILES', await fs.readdir(`${root}/tmp-downloads`).catch(() => []));
  console.log('DIALOG', await evaluate(client, `document.querySelector('.modal-card') ? document.querySelector('.modal-card').innerText.slice(0, 400) : 'missing'`));
  await shot(client, 'tmp-site-modal.png');

  await evaluate(client, `document.querySelector('.modal-close').click(); true`);
  await sleep(500);

  // Toggle dark mode through the switch's input if present.
  console.log('TOGGLE', await evaluate(client, `(() => { const input = document.querySelector('.theme-control input'); if (!input) return 'no input'; input.click(); return 'clicked'; })()`));
  await sleep(1000);
  console.log('THEME', await evaluate(client, `document.documentElement.dataset.theme + ' / switch checked=' + (document.querySelector('.theme-control input')?.checked)`));
  await shot(client, 'tmp-site-dark-hero.png');

  await evaluate(client, `window.scrollTo(0, document.getElementById('features').offsetTop - 90); true`);
  await sleep(800);
  await shot(client, 'tmp-site-dark-features.png');

  await client.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await sleep(500);
  await evaluate(client, `document.querySelector('.nav-menu-button').click(); true`);
  await sleep(500);
  await shot(client, 'tmp-site-mobile-menu.png');
} finally {
  browser.kill();
  await sleep(1000);
  await fs.rm(`${root}/tmp-interact-profile`, { recursive: true, force: true }).catch(() => {});
}
