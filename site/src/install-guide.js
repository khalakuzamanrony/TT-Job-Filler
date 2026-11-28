/** Extension download metadata, guide steps and shared copy. */

const VERSION = typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '1.0.0';

export const APP_VERSION = VERSION;

export const TARGETS = {
  chrome: {
    id: 'chrome',
    label: 'Chrome · Edge · Brave · Opera',
    short: 'Chromium',
    file: `bd-job-autofill-v${VERSION}-chrome.zip`,
    note: 'Uses the same Manifest V3 build in all Chromium browsers.',
  },
  firefox: {
    id: 'firefox',
    label: 'Firefox',
    short: 'Firefox',
    file: `bd-job-autofill-v${VERSION}-firefox.zip`,
    note: 'Firefox build with an event-page background and a Gecko add-on id.',
  },
};

export function downloadUrl(target) {
  return `${import.meta.env.BASE_URL}downloads/${TARGETS[target].file}`;
}

/** Starts the browser download without navigating away from the page. */
export function startDownload(target = 'chrome') {
  const build = TARGETS[target] || TARGETS.chrome;
  const anchor = document.createElement('a');
  anchor.href = downloadUrl(build.id);
  anchor.download = build.file;
  anchor.rel = 'noopener';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
}

export const RELEASE_STEPS = [
  {
    title: 'Unzip the download',
    body: 'Extract the zip into a folder you will keep. The extension runs from that folder, so do not delete it after installing.',
  },
  {
    title: 'Open your extensions page',
    body: 'Chrome: chrome://extensions · Edge: edge://extensions · Brave: brave://extensions · Opera: opera://extensions',
  },
  {
    title: 'Turn on Developer mode',
    body: 'The toggle sits in the top-right corner of the extensions page.',
  },
  {
    title: 'Click “Load unpacked”',
    body: 'Select the unzipped folder itself (the one containing manifest.json), not the zip and not its parent folder.',
  },
  {
    title: 'Open the profile page',
    body: 'The setup page opens automatically. Pin the extension from the puzzle-piece menu so it is one click away.',
  },
  {
    title: 'Save your details',
    body: 'Fill the sections you need and click Save profile. Partial profiles are fine — the meter tracks the 35 details portals use most.',
  },
];

export const FIREFOX_STEPS = [
  {
    title: 'Unzip the Firefox download',
    body: 'Extract the zip into a permanent folder. Keep the folder; the add-on loads from it.',
  },
  {
    title: 'Open the debugging page',
    body: 'Go to about:debugging#/runtime/this-firefox in Firefox.',
  },
  {
    title: 'Load a temporary add-on',
    body: 'Click “Load Temporary Add-on…” and choose manifest.json inside the unzipped folder.',
  },
  {
    title: 'Fill your profile',
    body: 'Open the extension’s profile page, enter your details and save. Firefox clears temporary add-ons when it restarts, so reload it afterwards.',
  },
];

export const USE_STEPS = [
  {
    title: 'Open a supported application form',
    body: 'The extension only activates on hosts it has an adapter for. Everything else is left alone.',
    icon: 'globe',
  },
  {
    title: 'Click the toolbar icon',
    body: 'It shows the detected portal, the form it found and how complete your profile is — before anything is changed.',
    icon: 'cursor',
  },
  {
    title: 'Review what will be filled',
    body: 'Fields are grouped into ready, already filled, missing from your profile, option not found, and needs confirmation.',
    icon: 'list',
  },
  {
    title: 'Confirm vacancy-specific answers',
    body: 'Quota, typing speed and departmental status are not assumed. Answer them for each vacancy.',
    icon: 'sparkles',
  },
  {
    title: 'Click “Fill fields”',
    body: 'Every value is written with real input events, then read back and verified. Anything already typed stays put by default.',
    icon: 'zap',
  },
  {
    title: 'Finish the form yourself',
    body: 'Complete the CAPTCHA, read the declaration, re-check the page, and click Submit or Pay yourself. The extension never does.',
    icon: 'shield',
  },
];

export const BROWSER_STATUS = [
  { name: 'Chrome', detail: 'Full end-to-end autofill verified', status: 'Verified' },
  { name: 'Edge', detail: 'Full end-to-end autofill verified', status: 'Verified' },
  { name: 'Firefox', detail: 'Lint + temporary install verified', status: 'Install tested' },
  { name: 'Brave', detail: 'Same Chromium build, not yet tested', status: 'Untested' },
  { name: 'Opera', detail: 'Same Chromium build, not yet tested', status: 'Untested' },
];
