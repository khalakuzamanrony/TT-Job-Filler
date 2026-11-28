import assert from 'node:assert/strict';
import test from 'node:test';
import { JSDOM } from 'jsdom';
import { ccbTeletalkAdapter } from '../src/adapters/ccb-teletalk';
import { buildCcbMappings } from '../src/adapters/ccb-teletalk/fields';
import { adapters, detectPortal, findAdapter } from '../src/adapters/registry';
import { fullProfile, loadCcbFixture } from './helpers';

test('the adapter list contains the CCB Teletalk adapter', () => {
  assert.equal(adapters.some((adapter) => adapter.id === 'ccb-teletalk'), true);
  assert.ok(adapters.length >= 1);
});

test('only the CCB host is matched', () => {
  assert.equal(ccbTeletalkAdapter.matches({ hostname: 'ccb.teletalk.com.bd', pathname: '/' }), true);
  assert.equal(ccbTeletalkAdapter.matches({ hostname: 'teletalk.com.bd', pathname: '/' }), false);
  assert.equal(ccbTeletalkAdapter.matches({ hostname: 'example.com', pathname: '/' }), false);
  assert.equal(findAdapter({ hostname: 'example.com', pathname: '/' }), undefined);
});

test('the CCB form is detected with high confidence', async () => {
  const dom = await loadCcbFixture();
  const location = {
    hostname: 'ccb.teletalk.com.bd',
    pathname: '/application.php',
  };
  const detection = detectPortal(dom.window.document, location);
  assert.ok(detection);
  assert.equal(detection!.adapter.id, 'ccb-teletalk');
  assert.equal(detection!.result.detected, true);
  assert.equal(detection!.result.confidence, 'high');
});

test('unrelated pages are not detected', () => {
  const dom = new JSDOM(
    '<body><form id="login"><input name="name"><input name="password"></form></body>',
  );
  const detection = detectPortal(dom.window.document, {
    hostname: 'ccb.teletalk.com.bd',
    pathname: '/login.php',
  });
  assert.equal(detection, undefined);
});

test('an unrelated website is never treated as supported', () => {
  const dom = new JSDOM('<body><form id="applicationForm"><input name="name"></form></body>');
  const detection = detectPortal(dom.window.document, {
    hostname: 'example.com',
    pathname: '/apply',
  });
  assert.equal(detection, undefined);
});

test('mappings have unique ids and never target captcha, declaration, or submit', () => {
  const mappings = buildCcbMappings(fullProfile());
  const ids = mappings.map((mapping) => mapping.id);
  assert.equal(new Set(ids).size, ids.length);

  const serialized = mappings
    .flatMap((mapping) => [mapping.id, mapping.profilePath, ...mapping.selectors])
    .join(' ')
    .toLowerCase();
  assert.equal(serialized.includes('captcha'), false);
  assert.equal(serialized.includes('declaration'), false);
  assert.equal(serialized.includes('submit'), false);
  assert.equal(serialized.includes('password'), false);
});
