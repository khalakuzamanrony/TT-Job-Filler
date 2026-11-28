import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import { setTimeout as sleep } from 'node:timers/promises';

const port = 9340;
const base = `http://127.0.0.1:${port}`;
const browser = spawn(
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  [
    '--headless=new',
    `--remote-debugging-port=${port}`,
    '--user-data-dir=E:\\Projects\\Github\\TT-Job-Filler\\tmp-inspect-profile',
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

try {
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
  await sleep(2500);

  const desktopMetrics = await client.send('Runtime.evaluate', {
    expression: `({
      innerWidth: window.innerWidth,
      clientWidth: document.documentElement.clientWidth,
      scrollWidth: document.documentElement.scrollWidth,
      bodyScrollWidth: document.body.scrollWidth,
      sections: [...document.querySelectorAll('section')].map((el) => ({ id: el.id, top: Math.round(el.offsetTop), height: Math.round(el.offsetHeight) })),
      heroH1: (() => { const el = document.querySelector('h1'); const s = getComputedStyle(el); return { fontSize: s.fontSize, width: Math.round(el.getBoundingClientRect().width) }; })(),
      featureGrid: (() => { const el = document.querySelector('.feature-grid'); const s = getComputedStyle(el); return { columns: s.gridTemplateColumns, width: Math.round(el.getBoundingClientRect().width) }; })(),
      cardShadow: (() => { const el = document.querySelector('.feature-card'); return el ? getComputedStyle(el).boxShadow + ' / ' + getComputedStyle(el).backgroundColor : null; })(),
      buttonBg: (() => { const el = document.querySelector('.popup-primary'); return el ? getComputedStyle(el).backgroundColor + ' / ' + getComputedStyle(el).color : null; })(),
    })`,
    returnByValue: true,
  });
  console.log('DESKTOP', JSON.stringify(desktopMetrics.result.value, null, 2));

  await client.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await sleep(1200);
  const mobileMetrics = await client.send('Runtime.evaluate', {
    expression: `(() => {
      const vw = document.documentElement.clientWidth;
      const offenders = [...document.querySelectorAll('body *')]
        .filter((el) => { const r = el.getBoundingClientRect(); return r.width > 0 && (r.right > vw + 1 || r.left < -1); })
        .slice(0, 14)
        .map((el) => ({ tag: el.tagName, cls: typeof el.className === 'string' ? el.className.slice(0, 70) : '', left: Math.round(el.getBoundingClientRect().left), right: Math.round(el.getBoundingClientRect().right), width: Math.round(el.getBoundingClientRect().width) }));
      const h1 = document.querySelector('h1');
      return { vw, scrollWidth: document.documentElement.scrollWidth, bodyScrollWidth: document.body.scrollWidth, h1Font: getComputedStyle(h1).fontSize, h1Width: Math.round(h1.getBoundingClientRect().width), offenders };
    })()`,
    returnByValue: true,
  });
  console.log('MOBILE', JSON.stringify(mobileMetrics.result.value, null, 2));
  await shot(client, 'tmp-site-mobile-top.png');

  await client.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
  await sleep(800);

  for (const id of ['features', 'how-it-works', 'safety', 'screens', 'portals', 'faq', 'install', 'project']) {
    await client.send('Runtime.evaluate', {
      expression: `(() => { const el = document.getElementById('${id}'); if (el) window.scrollTo(0, el.offsetTop - 90); return true; })()`,
    });
    await sleep(700);
    await shot(client, `tmp-site-${id}.png`);
    console.log('shot', id);
  }
} finally {
  browser.kill();
  await sleep(1000);
  await fs.rm('E:\\Projects\\Github\\TT-Job-Filler\\tmp-inspect-profile', { recursive: true, force: true }).catch(() => {});
}
