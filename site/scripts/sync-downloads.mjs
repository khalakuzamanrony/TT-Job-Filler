/**
 * Copies the packaged extension zips into the static site so the download
 * buttons serve real release artifacts. Builds them if they are missing.
 */
import { copyFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execSync } from 'node:child_process';

const here = dirname(fileURLToPath(import.meta.url));
const siteRoot = resolve(here, '..');
const repoRoot = resolve(siteRoot, '..');
const version = JSON.parse(readFileSync(join(repoRoot, 'package.json'), 'utf8')).version;
const outDir = join(siteRoot, 'public', 'downloads');
const targets = ['chrome', 'firefox'];
const zipName = (target) => `bd-job-autofill-v${version}-${target}.zip`;
const zipPath = (target) => join(repoRoot, 'dist', zipName(target));

mkdirSync(outDir, { recursive: true });

if (!targets.every((target) => existsSync(zipPath(target)))) {
  console.log('[site] Extension zips not found. Building and packaging them first…');
  try {
    execSync('npm run build', { cwd: repoRoot, stdio: 'inherit' });
    execSync('npm run package', { cwd: repoRoot, stdio: 'inherit' });
  } catch {
    console.error(
      `[site] Could not build the extension zips. Run "npm install && npm run build && npm run package" in the repository root.`,
    );
    process.exit(1);
  }
}

for (const target of targets) {
  if (!existsSync(zipPath(target))) {
    console.error(`[site] Missing ${zipName(target)} after packaging.`);
    process.exit(1);
  }
  copyFileSync(zipPath(target), join(outDir, zipName(target)));
  console.log(`[site] Ready: downloads/${zipName(target)}`);
}
