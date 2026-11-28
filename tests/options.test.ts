import assert from 'node:assert/strict';
import test from 'node:test';
import { JSDOM } from 'jsdom';
import {
  hasOnlyPlaceholder,
  matchOption,
  normalizeOptionText,
} from '../src/engine/options';

function makeSelect(options: Array<[value: string, label: string]>): HTMLSelectElement {
  const dom = new JSDOM('<select></select>');
  const select = dom.window.document.querySelector('select')!;
  for (const [value, label] of options) {
    const option = dom.window.document.createElement('option');
    option.value = value;
    option.textContent = label;
    select.append(option);
  }
  return select;
}

test('normalizeOptionText strips punctuation, zero-width joiners, and case', () => {
  assert.equal(normalizeOptionText('SSC/\u200dEquivalent  Level'), 'ssc equivalent level');
  assert.equal(normalizeOptionText('  O Level / Cambridge '), 'o level cambridge');
});

test('matches option labels despite punctuation differences', () => {
  const select = makeSelect([
    ['', 'Select'],
    ['1', 'S.S.C'],
    ['2', 'Dakhil'],
  ]);
  assert.deepEqual(matchOption(select, ['SSC']), { value: '1', text: 'S.S.C' });
  assert.deepEqual(matchOption(select, ['S.S.C']), { value: '1', text: 'S.S.C' });
});

test('matches aliases supplied after the stored value', () => {
  const select = makeSelect([
    ['', '-Select-'],
    ['1', 'হ্যাঁ'],
    ['0', 'না'],
  ]);
  assert.deepEqual(matchOption(select, ['No', 'না']), { value: '0', text: 'না' });
});

test('never falls back to the first real option', () => {
  const select = makeSelect([
    ['', 'Select'],
    ['1', 'Dhaka'],
    ['2', 'Chattogram'],
  ]);
  assert.equal(matchOption(select, ['Sylhet']), null);
  assert.equal(hasOnlyPlaceholder(select), false);
  assert.equal(hasOnlyPlaceholder(makeSelect([['', 'Select']])), true);
});

test('ambiguous fuzzy matches are reported as no match', () => {
  const select = makeSelect([
    ['', 'Select'],
    ['1', 'Dakhil'],
    ['2', 'Dakhil Vocational'],
  ]);
  assert.equal(matchOption(select, ['Dakhi']), null);
  // Exact label still wins over fuzzy containment.
  assert.deepEqual(matchOption(select, ['Dakhil']), { value: '1', text: 'Dakhil' });
});

test('matches renamed districts in either spelling', () => {
  const oldSpelling = makeSelect([
    ['', 'Select'],
    ['1', 'Chittagong'],
  ]);
  assert.deepEqual(matchOption(oldSpelling, ['Chattogram']), {
    value: '1',
    text: 'Chittagong',
  });

  const newSpelling = makeSelect([
    ['', 'Select'],
    ['1', 'Chattogram'],
  ]);
  assert.deepEqual(matchOption(newSpelling, ['Chittagong']), {
    value: '1',
    text: 'Chattogram',
  });
});

test('falls back to the option value when labels differ entirely', () => {
  const select = makeSelect([
    ['', 'Select'],
    ['4', 'ক'],
  ]);
  assert.deepEqual(matchOption(select, ['4']), { value: '4', text: 'ক' });
});

test('disabled and placeholder options are never selected', () => {
  const dom = new JSDOM(
    '<select><option value="">Select</option><option value="1" disabled>Unavailable</option></select>',
  );
  const select = dom.window.document.querySelector('select')!;
  assert.equal(matchOption(select, ['Unavailable']), null);
});
