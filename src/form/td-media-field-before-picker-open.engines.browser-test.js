import { expect } from '@esm-bundle/chai';
// DOM nodes are compared as booleans (`a === b`): chai serialising DOM nodes on failure hangs the runner.
import { TdMediaField } from './td-media-field.js';
import { TdMediaPicker } from '../feedback/td-media-picker.js';
import { createMockAdapter } from '../../test/fixtures/media-adapter.js';

// K-DCMS-15 — td-media-field `before-picker-open` (cancelable) + setSelection(selection, { emit }). The picker is stubbed
// (TdMediaPicker.open replaced): what matters is whether the kit opens it, and what the host path emits.
const link = document.createElement('link');
link.rel = 'stylesheet';
link.href = '/td.css';
document.head.appendChild(link);
await new Promise((r) => { link.onload = r; link.onerror = r; });

const realOpen = TdMediaPicker.open;
let opens = [];
const stubOpen = (opts) => new Promise((resolve, reject) => { opens.push({ opts, resolve, reject }); });
const warns = [];
const realWarn = console.warn;
const ad = createMockAdapter();
const asset = (id) => JSON.parse(JSON.stringify(ad.db.get(id)));
const sel = (id, altText) => ({ assetId: id, asset: asset(id), usage: { altText: altText ?? asset(id).defaultAltText, crop: null, focalPoint: null } });
const tick = () => new Promise((r) => setTimeout(r, 0));
const box = document.createElement('div');
document.body.appendChild(box);

function mk(attrs = {}, { adapter = ad } = {}) {
  const form = document.createElement('form');
  const el = document.createElement('td-media-field');
  for (const [k, v] of Object.entries({ 'preview-shape': 'ratio', ...attrs })) if (v !== false && v != null) el.setAttribute(k, v === true ? '' : v);
  if (adapter) el.adapter = adapter;
  form.appendChild(el);
  box.appendChild(form);
  return { form, el };
}
const openBtn = (el) => el.querySelector('.td-media-field__open');
const counter = (el) => {
  const c = { log: [] };
  el.addEventListener('input', (e) => c.log.push(['input', e.detail.value]));
  el.addEventListener('change', (e) => c.log.push(['change', e.detail.value]));
  return c;
};

beforeEach(() => {
  opens = [];
  warns.length = 0;
  TdMediaPicker.open = stubOpen;
  console.warn = (...a) => { warns.push(a.map(String).join(' ')); };
});
afterEach(() => {
  TdMediaPicker.open = realOpen;
  console.warn = realWarn;
  box.replaceChildren();
});

describe('td-media-field before-picker-open (K-DCMS-15)', () => {
  it('fires once per open request: bubbles, composed, cancelable, frozen detail { value, selection }', async () => {
    const { el, form } = mk({ name: 'hero', value: 'm2' });
    el.setSelection(sel('m2'));
    const seen = [];
    form.addEventListener('before-picker-open', (e) => seen.push(e));
    openBtn(el).click();
    expect(seen.length).to.equal(1);
    const e = seen[0];
    expect(e instanceof CustomEvent).to.equal(true);
    expect([e.bubbles, e.composed, e.cancelable, e.target === el]).to.deep.equal([true, true, true, true]);
    expect(e.detail.value).to.equal('m2');
    expect(e.detail.selection.length).to.equal(1);
    expect(e.detail.selection[0].assetId).to.equal('m2');
    expect([Object.isFrozen(e.detail), Object.isFrozen(e.detail.selection), Object.isFrozen(e.detail.selection[0]),
      Object.isFrozen(e.detail.selection[0].usage)]).to.deep.equal([true, true, true, true]);
    expect(opens.length).to.equal(1); // not cancelled → opened as before
  });

  it('empty field: detail { value: "", selection: [] }', () => {
    const { el } = mk({ name: 'hero' });
    let d;
    el.addEventListener('before-picker-open', (e) => { d = e.detail; });
    openBtn(el).click();
    expect(d.value).to.equal('');
    expect(d.selection).to.deep.equal([]);
  });

  it('not cancelled: the open options are exactly what they were (default unchanged) and the busy lock still works', async () => {
    const { el } = mk({ name: 'hero', label: 'Ảnh' });
    let n = 0;
    el.addEventListener('before-picker-open', () => { n++; });
    openBtn(el).click();
    openBtn(el).click(); // already open → no second event, no second open
    expect(n).to.equal(1);
    expect(opens.length).to.equal(1);
    expect(opens[0].opts.selection).to.deep.equal({ mode: 'single', initialIds: [], kinds: ['image'] });
    expect(opens[0].opts.title).to.equal('Ảnh');
    expect(warns).to.deep.equal([]);
  });

  it('cancelled: no adapter lookup / warning (even without an adapter), no busy lock, no picker', async () => {
    const { el } = mk({ name: 'hero' }, { adapter: null }); // no adapter anywhere: the kit would warn
    el.addEventListener('before-picker-open', (e) => e.preventDefault());
    openBtn(el).click();
    openBtn(el).click();
    expect(opens.length).to.equal(0);
    expect(warns).to.deep.equal([]);
    expect(el._picking).to.equal(false);
  });

  it('after a cancel the next click fires the event again; the listener can stop cancelling', async () => {
    const { el } = mk({ name: 'hero' });
    let cancel = true;
    let n = 0;
    el.addEventListener('before-picker-open', (e) => { n++; if (cancel) e.preventDefault(); });
    openBtn(el).click();
    expect(opens.length).to.equal(0);
    cancel = false;
    openBtn(el).click();
    expect(n).to.equal(2);
    expect(opens.length).to.equal(1);
  });

  it('disabled field: no event, nothing opens', () => {
    const { el } = mk({ name: 'hero', disabled: true });
    let n = 0;
    el.addEventListener('before-picker-open', () => { n++; });
    openBtn(el).click();
    expect(n).to.equal(0);
    expect(opens.length).to.equal(0);
  });
});

describe('td-media-field setSelection(selection, { emit }) (K-DCMS-15)', () => {
  it('default stays silent (no event)', () => {
    const { el } = mk({ name: 'hero' });
    const c = counter(el);
    el.setSelection(sel('m2'));
    el.setSelection(sel('m3'), {});
    el.setSelection(sel('m2'), { emit: false });
    expect(el.value).to.equal('m2');
    expect(c.log).to.deep.equal([]);
  });

  it('emit: true → value + input then change (detail { value, selection }), like a picker outcome', () => {
    const { el } = mk({ name: 'hero' });
    const details = [];
    const order = [];
    el.addEventListener('input', (e) => { order.push('input'); details.push(e.detail); });
    el.addEventListener('change', (e) => { order.push('change'); details.push(e.detail); });
    el.setSelection([sel('m2', 'Một con mèo')], { emit: true });
    expect(el.value).to.equal('m2');
    expect(order).to.deep.equal(['input', 'change']);
    expect(details[0].value).to.equal('m2');
    expect(details[0].selection[0].assetId).to.equal('m2');
    expect(details[0].selection[0].usage.altText).to.equal('Một con mèo');
    expect(el.selection[0].usage.altText).to.equal('Một con mèo');
  });

  it('emit: true with the SAME asset id → preview refresh only, no event (picker comparison)', () => {
    const { el } = mk({ name: 'hero' });
    el.setSelection(sel('m2'));
    const c = counter(el);
    el.setSelection(sel('m2'), { emit: true });
    expect(c.log).to.deep.equal([]);
    el.setSelection(sel('m3'), { emit: true });
    expect(c.log).to.deep.equal([['input', 'm3'], ['change', 'm3']]);
  });

  it('emit: true clear (null / []) emits only when the field had a value', () => {
    const { el } = mk({ name: 'hero' });
    const c = counter(el);
    el.setSelection(null, { emit: true });
    expect(c.log).to.deep.equal([]);
    el.setSelection(sel('m2'));
    el.setSelection([], { emit: true });
    expect(el.value).to.equal('');
    expect(c.log).to.deep.equal([['input', ''], ['change', '']]);
  });

  it('emit: true with garbage input does not throw and keeps the (empty) value', () => {
    const { el } = mk({ name: 'hero' });
    expect(() => el.setSelection({ assetId: 5 }, { emit: true })).to.not.throw();
    expect(el.value).to.equal('');
  });

  it('the recommended host flow: cancel the event → host picker → setSelection(result, { emit: true })', async () => {
    const { el, form } = mk({ name: 'hero', usage: true }, { adapter: null });
    const c = counter(el);
    el.addEventListener('before-picker-open', (e) => {
      e.preventDefault();
      Promise.resolve().then(() => el.setSelection(sel('m3', 'Alt từ host'), { emit: true }));
    });
    openBtn(el).click();
    await tick();
    expect(opens.length).to.equal(0);
    expect(warns).to.deep.equal([]);
    expect(el.value).to.equal('m3');
    expect(c.log).to.deep.equal([['input', 'm3'], ['change', 'm3']]);
    expect([...new FormData(form)].map(([k, v]) => `${k}=${v}`)).to.include('hero[id]=m3');
  });

  it('is an instance of the real element', () => {
    const { el } = mk({ name: 'hero' });
    expect(el instanceof TdMediaField).to.equal(true);
  });
});
