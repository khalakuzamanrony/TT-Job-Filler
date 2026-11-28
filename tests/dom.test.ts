import assert from 'node:assert/strict';
import test from 'node:test';
import { JSDOM } from 'jsdom';
import {
  controlHasValue,
  dispatchValueEvents,
  formatDateForControl,
  isForbiddenControl,
  isVisible,
  readControlValue,
  setNativeValue,
  waitFor,
} from '../src/engine/dom';

function domWith(html: string): { doc: Document; window: JSDOM['window'] } {
  const dom = new JSDOM(`<body>${html}</body>`, { pretendToBeVisual: true });
  return { doc: dom.window.document, window: dom.window };
}

test('captcha, declaration, submit, hidden, and password controls are blocked', () => {
  const { doc } = domWith(`
    <input name="captcha_code" id="captcha_code">
    <input type="checkbox" name="declaration" id="declaration">
    <input type="hidden" name="csrf" id="csrf">
    <input type="password" name="secret" id="secret">
    <button type="submit" id="submit">Submit</button>
    <input name="name" id="name">
  `);
  assert.equal(isForbiddenControl(doc.querySelector('#captcha_code')!), true);
  assert.equal(isForbiddenControl(doc.querySelector('#declaration')!), true);
  assert.equal(isForbiddenControl(doc.querySelector('#csrf')!), true);
  assert.equal(isForbiddenControl(doc.querySelector('#secret')!), true);
  assert.equal(isForbiddenControl(doc.querySelector('#submit')!), true);
  assert.equal(isForbiddenControl(doc.querySelector('#name')!), false);
});

test('visibility follows hidden attributes and ancestor display:none', () => {
  const { doc } = domWith(`
    <div id="a"><input id="inside"></div>
    <div id="b" style="display:none"><input id="hiddenByParent"></div>
    <input id="hiddenAttr" hidden>
  `);
  assert.equal(isVisible(doc.querySelector('#inside')!), true);
  assert.equal(isVisible(doc.querySelector('#hiddenByParent')!), false);
  assert.equal(isVisible(doc.querySelector('#hiddenAttr')!), false);
});

test('values are set and input/change events bubble', () => {
  const { doc } = domWith('<input id="field" name="field">');
  const input = doc.querySelector<HTMLInputElement>('#field')!;
  let inputs = 0;
  let changes = 0;
  doc.addEventListener('input', () => {
    inputs += 1;
  });
  doc.addEventListener('change', () => {
    changes += 1;
  });

  setNativeValue(input, 'Hello');
  dispatchValueEvents(input);

  assert.equal(input.value, 'Hello');
  assert.equal(inputs, 1);
  assert.equal(changes, 1);
  assert.equal(readControlValue(input), 'Hello');
  assert.equal(controlHasValue(input), true);
});

test('placeholder-only selects count as empty', () => {
  const { doc } = domWith(`
    <select id="s"><option value="">Select</option><option value="1">Dhaka</option></select>
    <select id="empty"><option value="">Select</option></select>
  `);
  const select = doc.querySelector<HTMLSelectElement>('#s')!;
  assert.equal(controlHasValue(select), false);
  select.value = '1';
  assert.equal(controlHasValue(select), true);
  assert.equal(controlHasValue(doc.querySelector('#empty')!), false);
});

test('dates are formatted for date inputs and placeholder-style text inputs', () => {
  const { doc } = domWith(`
    <input id="date" type="date">
    <input id="textMd" type="text" placeholder="MM/DD/YYYY">
    <input id="textDmy" type="text" placeholder="DD/MM/YYYY">
    <input id="plain" type="text">
  `);
  assert.equal(formatDateForControl(doc.querySelector('#date')!, '1995-04-12'), '1995-04-12');
  assert.equal(formatDateForControl(doc.querySelector('#textMd')!, '1995-04-12'), '04/12/1995');
  assert.equal(formatDateForControl(doc.querySelector('#textDmy')!, '1995-04-12'), '12/04/1995');
  assert.equal(formatDateForControl(doc.querySelector('#plain')!, '1995-04-12'), '1995-04-12');
});

test('waitFor returns a value once the DOM changes, and null when it never does', async () => {
  const { doc, window } = domWith('<select id="s"><option value="">Select</option></select>');
  const select = doc.querySelector<HTMLSelectElement>('#s')!;

  window.setTimeout(() => {
    const option = doc.createElement('option');
    option.value = '2';
    option.textContent = 'Late';
    select.append(option);
  }, 20);

  const found = await waitFor(doc, () => (select.options.length > 1 ? 'ready' : null), 1000);
  assert.equal(found, 'ready');

  const missing = await waitFor(doc, () => null, 120);
  assert.equal(missing, null);
});
