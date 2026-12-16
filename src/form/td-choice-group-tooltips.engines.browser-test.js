import { expect } from '@esm-bundle/chai';
import { sendKeys } from '@web/test-runner-commands';
// NOTE: ONLY the choice-group module is imported on purpose (K-DCMS-13): it must load the tooltip runtime itself.
import { TdChoiceGroup } from './td-choice-group.js';

// K-DCMS-13 — td-choice-group `tooltips`: opt-in, segmented + icon-only. data-tooltip (= the option label) on the option's
// <label>; the kit tooltip does hover / keyboard focus / Escape / no touch; the radio's name + description are untouched.
// DOM nodes are compared as booleans (a failing chai assertion carrying DOM nodes hangs the runner).
const link = document.createElement('link');
link.rel = 'stylesheet';
link.href = '/td.css';
document.head.appendChild(link);
await new Promise((r) => { link.onload = r; link.onerror = r; });

const wait = (ms = 0) => new Promise((r) => setTimeout(r, ms));
const cleanup = [];
afterEach(() => {
  cleanup.splice(0).forEach((f) => f());
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
});
const VIEW = [
  { value: 'grid', label: 'Lưới', icon: 'sun' },
  { value: 'list', label: 'Danh sách', icon: 'moon' },
  { value: 'bare', label: 'Không icon' },
];
function group(attrs, options = VIEW) {
  const w = document.createElement('div');
  w.innerHTML = `<td-choice-group ${attrs}></td-choice-group>`;
  document.body.appendChild(w);
  cleanup.push(() => w.remove());
  const el = w.firstElementChild;
  el.options = options;
  return el;
}
const optLabels = (el) => [...el.querySelectorAll('label.td-choice__option')];
const radios = (el) => [...el.querySelectorAll('input.td-choice__input')];
const tipEl = () => document.getElementById('td-tooltip');
// `hidden` only (data-state="open" is set in a rAF, which a busy / background CI page may delay)
const shownText = () => (tipEl() && !tipEl().hidden ? tipEl().querySelector('.td-tooltip__content').textContent : null);
/** poll until the chip shows `text` (rAF / load tolerant; the final assert reports the last value) */
async function shows(text, ms = 2000) {
  const t = Date.now();
  while (Date.now() - t < ms && shownText() !== text) await wait(20);
  return shownText();
}
const SEG = 'variant="segmented" icon-only aria-label="Dạng xem" value="grid"';

describe('td-choice-group tooltips (K-DCMS-13)', () => {
  it('the module alone brings the tooltip runtime (a direct choice-group import works)', () => {
    expect(customElements.get('td-choice-group') === TdChoiceGroup).to.equal(true);
    expect(!!tipEl()).to.equal(true);
  });

  it('default unchanged: no tooltips attribute → no data-tooltip anywhere, nothing shows on focus', async () => {
    const el = group(SEG);
    await wait();
    expect(el.querySelector('[data-tooltip]')).to.equal(null);
    expect(el.tooltips).to.equal(false);
    radios(el)[1].focus();
    await wait(30);
    expect(shownText()).to.equal(null);
  });

  it('tooltips: data-tooltip = the label on options with a valid icon only', async () => {
    const el = group(`${SEG} tooltips`);
    await wait();
    expect(el.tooltips).to.equal(true);
    expect(optLabels(el).map((l) => l.getAttribute('data-tooltip'))).to.deep.equal(['Lưới', 'Danh sách', null]);
    // the option without an icon keeps its visible label
    expect(el.querySelectorAll('.td-choice__text:not(.td-sr-only)').length).to.equal(1);
  });

  it('keyboard focus shows the label, Escape hides it; the radio keeps its name and gets NO tooltip description', async () => {
    const el = group(`${SEG} tooltips`);
    await wait();
    const r = radios(el)[0];
    r.focus();
    expect(await shows('Lưới')).to.equal('Lưới');
    expect(radios(el).every((x) => !(x.getAttribute('aria-describedby') || '').includes('td-tooltip'))).to.equal(true);
    const name = document.getElementById(r.getAttribute('aria-labelledby')).textContent;
    expect(name).to.equal('Lưới');
    expect(r.hasAttribute('aria-label')).to.equal(false);
    await sendKeys({ press: 'Escape' });
    expect(await shows(null)).to.equal(null);
  });

  it('mouse hover (pointerenter) shows it, a touch pointerenter does not', async () => {
    const el = group(`${SEG} tooltips`);
    await wait();
    const l = optLabels(el)[1];
    l.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'touch' }));
    expect(shownText()).to.equal(null);
    l.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }));
    expect(await shows('Danh sách')).to.equal('Danh sách');
  });

  it('not effective without segmented + icon-only: no data-tooltip', async () => {
    const a = group('variant="segmented" aria-label="A" tooltips');
    const b = group('aria-label="B" tooltips');
    const c = group('variant="tiles" aria-label="C" icon-only tooltips');
    await wait();
    for (const el of [a, b, c]) expect(el.querySelector('[data-tooltip]')).to.equal(null);
  });

  it('toggling the attribute at run time re-renders: value + radio focus kept', async () => {
    const el = group(SEG);
    await wait();
    radios(el)[1].focus();
    el.tooltips = true;
    await wait();
    expect(optLabels(el).map((l) => l.getAttribute('data-tooltip'))).to.deep.equal(['Lưới', 'Danh sách', null]);
    expect(el.value).to.equal('grid');
    expect(document.activeElement === radios(el)[1]).to.equal(true);
    el.tooltips = false;
    await wait();
    expect(el.querySelector('[data-tooltip]')).to.equal(null);
  });

  it('a label change with the same value list (in-place patch) updates the tooltip text', async () => {
    const el = group(`${SEG} tooltips`);
    await wait();
    const r0 = radios(el)[0];
    el.options = [{ ...VIEW[0], label: 'Dạng lưới' }, VIEW[1], VIEW[2]];
    await wait();
    expect(radios(el)[0] === r0).to.equal(true); // patched, not re-rendered
    expect(optLabels(el)[0].getAttribute('data-tooltip')).to.equal('Dạng lưới');
  });

  it('the tooltip text is plain text (a label with markup is never HTML)', async () => {
    const el = group(`${SEG} tooltips`, [{ value: 'x', label: '<img src=x onerror=window.__pwn=1>', icon: 'sun' }, VIEW[1]]);
    await wait();
    radios(el)[0].focus();
    expect(await shows('<img src=x onerror=window.__pwn=1>')).to.equal('<img src=x onerror=window.__pwn=1>');
    expect(tipEl().querySelector('img')).to.equal(null);
    expect(window.__pwn).to.equal(undefined);
  });
});
