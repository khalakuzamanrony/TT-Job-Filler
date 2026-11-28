/**
 * Builds the extension into dist/<browser>/.
 *
 * One shared bundle is produced per browser; the only differences are the
 * manifest (MV3 service worker for Chromium, MV3 event page scripts for
 * Firefox) and the Gecko application id.
 */
import * as esbuild from 'esbuild';
import fs from 'node:fs/promises';
import path from 'node:path';

const root = process.cwd();
const argv = process.argv.slice(2);
const dev = argv.includes('--dev');
const targetArg =
  argv.find((arg) => arg.startsWith('--target='))?.split('=')[1] ??
  (argv.includes('--all') ? 'all' : 'chrome');
const targets = targetArg === 'all' ? ['chrome', 'firefox'] : [targetArg];

const pkg = JSON.parse(await fs.readFile(path.join(root, 'package.json'), 'utf8'));
const version = pkg.version;

const ICONS = {
  16: 'icons/icon-16.png',
  32: 'icons/icon-32.png',
  48: 'icons/icon-48.png',
  128: 'icons/icon-128.png',
};

function baseManifest() {
  return {
    manifest_version: 3,
    name: 'BD Job Autofill',
    short_name: 'BD Job Autofill',
    version,
    description:
      'Fill Bangladesh government job application forms from a profile that stays in your browser.',
    permissions: ['storage', 'activeTab'],
    host_permissions: ['https://ccb.teletalk.com.bd/*'],
    action: {
      default_title: 'BD Job Autofill',
      default_popup: 'popup/popup.html',
      default_icon: ICONS,
    },
    options_ui: {
      page: 'profile/profile.html',
      open_in_tab: true,
    },
    content_scripts: [
      {
        matches: ['https://ccb.teletalk.com.bd/*'],
        js: ['content/content.js'],
        run_at: 'document_idle',
      },
    ],
    icons: ICONS,
  };
}

function manifestFor(target) {
  const manifest = baseManifest();
  if (target === 'firefox') {
    manifest.background = { scripts: ['background/service-worker.js'] };
    manifest.browser_specific_settings = {
      gecko: {
        id: 'bd-job-autofill@codebuff.local',
        strict_min_version: '115.0',
      },
    };
  } else {
    manifest.background = { service_worker: 'background/service-worker.js' };
  }
  return manifest;
}

const ENTRY_POINTS = [
  { in: 'src/background/index.ts', out: 'background/service-worker' },
  { in: 'src/content/index.ts', out: 'content/content' },
  { in: 'src/popup/popup.ts', out: 'popup/popup' },
  { in: 'src/profile/profile.ts', out: 'profile/profile' },
];

const STATIC_FILES = [
  ['src/popup/popup.html', 'popup/popup.html'],
  ['src/popup/popup.css', 'popup/popup.css'],
  ['src/profile/profile.html', 'profile/profile.html'],
  ['src/profile/profile.css', 'profile/profile.css'],
];

async function copyIcons(outDir) {
  const icons = path.join(root, 'assets', 'icons');
  try {
    await fs.access(icons);
  } catch {
    throw new Error('Missing icons. Run `npm run icons` before building.');
  }
  await fs.cp(icons, path.join(outDir, 'icons'), { recursive: true });
}

async function buildTarget(target) {
  const outDir = path.join(root, 'dist', target);
  await fs.rm(outDir, { recursive: true, force: true });
  await fs.mkdir(outDir, { recursive: true });

  await esbuild.build({
    entryPoints: ENTRY_POINTS,
    outdir: outDir,
    bundle: true,
    format: 'iife',
    platform: 'browser',
    target: ['chrome110', 'firefox115'],
    minify: !dev,
    sourcemap: dev ? 'inline' : false,
    legalComments: 'none',
    logLevel: 'info',
  });

  for (const [from, to] of STATIC_FILES) {
    const destination = path.join(outDir, to);
    await fs.mkdir(path.dirname(destination), { recursive: true });
    await fs.copyFile(path.join(root, from), destination);
  }

  await copyIcons(outDir);
  await fs.writeFile(
    path.join(outDir, 'manifest.json'),
    `${JSON.stringify(manifestFor(target), null, 2)}\n`,
  );
  console.log(`build: dist/${target} (v${version}${dev ? ', dev' : ''})`);
}

for (const target of targets) {
  if (!['chrome', 'firefox'].includes(target)) {
    throw new Error(`Unknown target "${target}". Use chrome, firefox, or --all.`);
  }
  await buildTarget(target);
}

console.log(`
Load the extension from these exact paths (dist/ itself has no manifest):
  Chromium (Chrome, Edge, Brave, Opera)
    chrome://extensions -> Developer mode -> Load unpacked -> ${path.join('dist', 'chrome')}
  Firefox
    about:debugging#/runtime/this-firefox -> Load Temporary Add-on -> ${path.join(
      'dist',
      'firefox',
      'manifest.json',
    )}`);
