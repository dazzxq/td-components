import { expect } from '@esm-bundle/chai';
import '../form/td-input-field.js';
import '../form/td-checkbox.js';
import '../form/td-hint.js';

// v0.164.0 (garagesale) — token --td-field-note-weight on the helper note (footer note, block note, td-hint), in
// Chromium, Firefox AND WebKit. Unset: `font-weight: var(--td-field-note-weight, inherit)` = today's inheritance (the
// note weighs what its parent weighs, normal or bold); set: it wins.
const link = document.createElement('link');
link.rel = 'stylesheet';
link.href = '/td.css';
document.head.appendChild(link);
await new Promise((r) => { link.onload = r; link.onerror = r; });

const tick = () => new Promise((r) => setTimeout(r, 0));
const stage = document.createElement('div');
document.body.appendChild(stage);
afterEach(() => { stage.innerHTML = ''; stage.style.removeProperty('font-weight'); stage.style.removeProperty('--td-field-note-weight'); });

const weight = (el) => getComputedStyle(el).fontWeight;
async function notes() {
  stage.innerHTML = '<td-input-field label="Giá" helper-text="Gợi ý footer"></td-input-field>'
    + '<td-checkbox label="Đồng ý" helper-text="Gợi ý khối"></td-checkbox>'
    + '<td-hint>Gợi ý rời</td-hint>';
  await tick();
  await tick();
  const footer = stage.querySelector('td-input-field .td-field__note');
  const block = stage.querySelector('td-checkbox > .td-field__note');
  const hint = stage.querySelector('td-hint');
  expect(!!footer && !!block && !!hint, 'three notes').to.equal(true);
  return [footer, block, hint];
}

describe('v0.164.0 --td-field-note-weight', () => {
  for (const parent of ['400', '600']) {
    it(`unset: every note inherits its parent's weight (page weight ${parent})`, async () => {
      stage.style.setProperty('font-weight', parent);
      for (const note of await notes()) {
        expect(weight(note), note.className || note.localName).to.equal(weight(note.parentElement));
      }
    });
  }

  it('set on an ancestor: it wins on every note (footer, block, td-hint)', async () => {
    stage.style.setProperty('font-weight', '400');
    stage.style.setProperty('--td-field-note-weight', '600');
    for (const note of await notes()) expect(weight(note), note.className || note.localName).to.equal('600');
  });
});
