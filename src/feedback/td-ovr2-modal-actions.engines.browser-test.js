// K-OVR-2 — TdModal actions[]: `shortLabel` (< 720 px shows the short text, the full label = accessible name + tooltip,
// nowrap) and `grow` (< 720 px the button takes the free width of the footer row). Both opt-in: defaults unchanged.
import { expect } from '@esm-bundle/chai';
import { setViewport } from '@web/test-runner-commands';
import { TdModal } from './td-modal.js';
import { TdModalStackManager } from './td-modal-stack.js';

const link = document.createElement('link');
link.rel = 'stylesheet';
link.href = '/td.css';
document.head.appendChild(link);
await new Promise((r) => { link.onload = r; link.onerror = r; });

const frame = () => new Promise((r) => requestAnimationFrame(r));
async function until(fn, ms = 3000, what = 'condition') {
  const end = performance.now() + ms;
  while (!fn()) {
    if (performance.now() > end) throw new Error(`timeout waiting for ${what}`);
    await frame();
  }
}
const btns = (id) => [...document.getElementById(id).querySelectorAll('.td-modal__footer .td-btn')];
const labelOf = (b) => b.querySelector('.td-btn__label').textContent;
const open = async (actions) => {
  const id = TdModal.show({ title: 'T', body: 'x', actions });
  await until(() => document.getElementById(id) && btns(id).length, 3000, 'modal');
  return id;
};

afterEach(async () => {
  TdModal.closeAll();
  await until(() => TdModalStackManager.stack.length === 0, 3000, 'stack empty');
  await setViewport({ width: 1000, height: 700 });
});

describe('K-OVR-2 modal actions — defaults unchanged', () => {
  for (const w of [1000, 400]) {
    it(`no shortLabel / grow → plain buttons at ${w}px`, async () => {
      await setViewport({ width: w, height: 700 });
      const id = await open([{ label: 'Hủy' }, { label: 'Lưu', variant: 'primary' }]);
      for (const b of btns(id)) {
        expect(b.hasAttribute('aria-label')).to.equal(false);
        expect(b.hasAttribute('data-tooltip')).to.equal(false);
        expect(b.hasAttribute('data-td-short')).to.equal(false);
        expect(b.hasAttribute('data-td-grow')).to.equal(false);
        expect(getComputedStyle(b).flexGrow).to.equal('0');
      }
      expect(btns(id).map(labelOf)).to.deep.equal(['Hủy', 'Lưu']);
    });
  }

  it('a shortLabel equal to / empty vs the label is ignored', async () => {
    await setViewport({ width: 400, height: 700 });
    const id = await open([{ label: 'Lưu', shortLabel: 'Lưu' }, { label: 'Hủy', shortLabel: '  ' }, { label: 'X', shortLabel: 5 }]);
    for (const b of btns(id)) expect(b.hasAttribute('data-td-short')).to.equal(false);
    expect(btns(id).map(labelOf)).to.deep.equal(['Lưu', 'Hủy', 'X']);
  });
});

describe('K-OVR-2 modal actions — shortLabel', () => {
  it('< 720 shows the short text; full label = aria-label + tooltip; one line', async () => {
    await setViewport({ width: 400, height: 700 });
    const id = await open([{ label: 'Hủy' }, { label: 'Lưu thay đổi và đóng cửa sổ', shortLabel: 'Lưu', variant: 'primary' }]);
    const b = btns(id)[1];
    expect(labelOf(b)).to.equal('Lưu');
    expect(b.getAttribute('aria-label')).to.equal('Lưu thay đổi và đóng cửa sổ');
    expect(b.getAttribute('data-tooltip')).to.equal('Lưu thay đổi và đóng cửa sổ');
    expect(getComputedStyle(b.querySelector('.td-btn__label')).whiteSpace).to.equal('nowrap');
    const lh = parseFloat(getComputedStyle(b).lineHeight);
    expect(b.querySelector('.td-btn__label').getBoundingClientRect().height).to.be.below(lh * 1.5);
    expect(labelOf(btns(id)[0])).to.equal('Hủy'); // an action without shortLabel is untouched
  });

  it('the lazily loaded td-tooltip shows the full label on focus', async () => {
    await setViewport({ width: 400, height: 700 });
    const id = await open([{ label: 'Lưu thay đổi', shortLabel: 'Lưu', variant: 'primary' }]);
    const b = btns(id)[0];
    const tryShow = async () => {
      if (document.activeElement) document.activeElement.blur();
      b.focus();
      await frame();
      const tip = document.getElementById('td-tooltip');
      return !!tip && !tip.hidden && tip.textContent.trim() === 'Lưu thay đổi';
    };
    let ok = false;
    for (let i = 0; i < 40 && !ok; i++) { ok = await tryShow(); if (!ok) await new Promise((r) => setTimeout(r, 50)); }
    expect(ok).to.equal(true);
  });

  it('>= 720 shows the full label with no extra attributes; crossing the breakpoint toggles live', async () => {
    await setViewport({ width: 1000, height: 700 });
    const id = await open([{ label: 'Lưu thay đổi', shortLabel: 'Lưu' }]);
    const b = btns(id)[0];
    expect(labelOf(b)).to.equal('Lưu thay đổi');
    expect(b.hasAttribute('aria-label') || b.hasAttribute('data-tooltip') || b.hasAttribute('data-td-short')).to.equal(false);
    await setViewport({ width: 719, height: 700 });
    await until(() => labelOf(b) === 'Lưu', 3000, 'narrow');
    expect(b.getAttribute('aria-label')).to.equal('Lưu thay đổi');
    await setViewport({ width: 720, height: 700 });
    await until(() => labelOf(b) === 'Lưu thay đổi', 3000, 'wide');
    expect(b.hasAttribute('aria-label') || b.hasAttribute('data-tooltip') || b.hasAttribute('data-td-short')).to.equal(false);
  });

  it('the listener is released on close (a resize afterwards changes nothing and does not throw)', async () => {
    await setViewport({ width: 1000, height: 700 });
    const id = await open([{ label: 'Lưu thay đổi', shortLabel: 'Lưu' }]);
    const inst = TdModalStackManager.stack.find((m) => m.id === id);
    expect(typeof inst.disposeShortLabels).to.equal('function');
    const b = btns(id)[0];
    TdModal.closeById(id);
    expect(inst.disposeShortLabels).to.equal(null);
    await setViewport({ width: 400, height: 700 });
    await frame();
    expect(labelOf(b)).to.equal('Lưu thay đổi');
  });

  it('text only: markup in shortLabel is not parsed', async () => {
    await setViewport({ width: 400, height: 700 });
    const id = await open([{ label: 'Lưu thay đổi', shortLabel: '<b>L</b>' }]);
    const b = btns(id)[0];
    expect(labelOf(b)).to.equal('<b>L</b>');
    expect(b.querySelector('b')).to.equal(null);
  });
});

describe('K-OVR-2 modal actions — grow', () => {
  it('< 720 the grow button takes the free width; the others keep their content width', async () => {
    await setViewport({ width: 400, height: 700 });
    const id = await open([{ label: 'Hủy' }, { label: 'Lưu', variant: 'primary', grow: true }]);
    const [cancel, save] = btns(id);
    expect(save.hasAttribute('data-td-grow')).to.equal(true);
    expect(getComputedStyle(save).flexGrow).to.equal('1');
    expect(getComputedStyle(cancel).flexGrow).to.equal('0');
    expect(save.getBoundingClientRect().width).to.be.above(cancel.getBoundingClientRect().width * 1.5);
  });

  it('>= 720 the footer is unchanged (no growing)', async () => {
    await setViewport({ width: 1000, height: 700 });
    const id = await open([{ label: 'Hủy' }, { label: 'Lưu', variant: 'primary', grow: true }]);
    expect(getComputedStyle(btns(id)[1]).flexGrow).to.equal('0');
  });

  it('only grow: true counts (truthy strings do not)', async () => {
    await setViewport({ width: 400, height: 700 });
    const id = await open([{ label: 'A', grow: 'yes' }, { label: 'B', grow: false }]);
    for (const b of btns(id)) expect(b.hasAttribute('data-td-grow')).to.equal(false);
  });
});
