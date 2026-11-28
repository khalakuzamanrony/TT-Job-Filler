/**
 * Bundles tests/*.test.ts to build-tests/*.test.cjs so TypeScript tests can run
 * with Node's built-in test runner (no extra runtime dependencies).
 */
import * as esbuild from 'esbuild';
import fs from 'node:fs/promises';

const entries = (await fs.readdir('tests'))
  .filter((file) => file.endsWith('.test.ts'))
  .map((file) => `tests/${file}`);

if (entries.length === 0) throw new Error('No tests/*.test.ts files found.');

await fs.rm('build-tests', { recursive: true, force: true });
await esbuild.build({
  entryPoints: entries,
  outdir: 'build-tests',
  bundle: true,
  platform: 'node',
  format: 'cjs',
  target: 'node20',
  outExtension: { '.js': '.cjs' },
  external: ['jsdom'],
  sourcemap: 'inline',
  logLevel: 'info',
});
