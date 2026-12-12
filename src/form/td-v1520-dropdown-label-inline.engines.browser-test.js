import { expect } from '@esm-bundle/chai';
// NO static import of the component: the pre-upgrade shell is measured BEFORE <td-dropdown> is defined (dynamic import below).

// K-OVR-5 — <td-dropdown label-position="inline"> in Chromium, Firefox AND WebKit: the label sits on the inline-start side
// of the trigger on ONE row (same vertical centre) and the trigger takes the rest of the host; the row wraps — the label
// above the trigger, exactly the default layout — when label + gap + --td-dropdown-inline-trigger-min no longer fit the
// host (the narrow-width rule: container / content based, no media query); the default (no attribute, 'end', any other
// value) is the stacked layout, byte-identical geometry; the label stays the trigger's <label for> (a11y), DOM order is
// untouched; the pre-upgrade SSR shell (label + select, PHP td_dropdown) has the same row so the upgrade moves nothing.
// DOM nodes are compared as booleans (a failing chai assertion carrying DOM nodes hangs the runner).
const link = document.createElement('link');
link.rel = 'stylesheet';
link.href = '/td.css';
document.head.appendChild(link);
await new Promise((r) => { link.onload = r; link.onerror = r; });
await document.fonts?.ready;

const raf = () => new Promise((r) => requestAnimationFrame(r));
async function settle(n = 3) { for (let i = 0; i < n; i++) await raf(); }
const cleanup = [];
afterEach(() => cleanup.splice(0).forEach((f) => f()));
function mount(html, width) {
  const wrap = document.createElement('div');
  wrap.style.width = typeof width === 'number' ? width + 'px' : width; // test scaffolding only (not kit CSS)
  wrap.innerHTML = html;
  document.body.appendChild(wrap);
  cleanup.push(() => wrap.remove());
  return wrap;
}
const OPTS = [{ value: 'a', label: 'Hà Nội' }, { value: 'b', label: 'Sài Gòn' }];
async function dd(attrs, width, label = 'Tỉnh') {
  const w = mount(`<td-dropdown id="k${Math.random().toString(36).slice(2, 7)}" label="${label}" ${attrs}></td-dropdown>`, width);
  const el = w.firstElementChild;
  el.options = OPTS;
  await settle();
  return { w, el };
}
const rect = (el, sel) => el.querySelector(sel).getBoundingClientRect();
const lab = (el) => rect(el, '.td-field__label');
const trg = (el) => rect(el, '.td-dropdown__trigger');
const mid = (r) => (r.top + r.bottom) / 2;
const sameRow = (el) => Math.abs(mid(lab(el)) - mid(trg(el))) <= 1 && trg(el).left >= lab(el).right - 0.5;
const stacked = (el) => trg(el).top >= lab(el).bottom - 0.5 && Math.abs(trg(el).left - lab(el).left) <= 0.5;
const near = (a, b, tol = 1) => Math.abs(a - b) <= tol;

describe('K-OVR-5 label-position="inline" — pre-upgrade shell (PHP td_dropdown markup)', () => {
  // exactly what php/td.php prints (native mode / element mode), measured before the element is defined — so this suite
  // runs FIRST and the one test measures both shells, then defines the element
  const SHELL = (id, extra) => `<td-dropdown id="${id}" name="p" label="Tỉnh" label-position="inline" ${extra ? 'data-td-ssr="dropdown@1"' : ''}><label class="td-field__label" for="${id}-select">Tỉnh</label><select id="${id}-select" name="p" ${extra ? 'class="td-dropdown__native"' : ''}><option value="a">Hà Nội</option><option value="b">Sài Gòn</option></select></td-dropdown>`;

  it('native and element mode: label and select share a row before the upgrade; the upgrade moves them by ≤ 1.5px', async () => {
    if (customElements.get('td-dropdown')) throw new Error('td-dropdown must not be defined before the shell is measured');
    const cases = [['sh1', false], ['sh2', true]].map(([id, extra]) => {
      const w = mount(SHELL(id, extra), 600);
      const el = w.firstElementChild;
      const l0 = el.querySelector('label').getBoundingClientRect();
      const s0 = el.querySelector('select').getBoundingClientRect();
      expect(Math.abs(mid(l0) - mid(s0)) <= 1 && s0.left >= l0.right - 0.5, id + ' one row').to.equal(true);
      expect(near(s0.right, w.getBoundingClientRect().right), id + ' fills').to.equal(true);
      return { id, el, l0, s0 };
    });
    await import('./td-dropdown.js');
    await settle(4);
    for (const { id, el, l0, s0 } of cases) {
      const l1 = lab(el);
      const t1 = trg(el);
      expect(near(l1.left, l0.left, 1.5) && near(l1.top, l0.top, 1.5), id + ' label').to.equal(true);
      expect(near(t1.left, s0.left, 1.5) && near(t1.width, s0.width, 1.5) && near(t1.top, s0.top, 1.5), id + ' trigger').to.equal(true);
    }
  });
});

describe('K-OVR-5 label-position="inline" — geometry', () => {
  before(async () => { await import('./td-dropdown.js'); });

  it('inline: label and trigger on one row, same vertical centre, the trigger fills the rest of the host', async () => {
    const { w, el } = await dd('label-position="inline"', 600);
    expect(sameRow(el)).to.equal(true);
    expect(near(trg(el).right, w.getBoundingClientRect().right)).to.equal(true);
    expect(trg(el).width).to.be.greaterThan(300);
    // the gap is the token (--td-space-xs = 8px by default)
    expect(near(trg(el).left - lab(el).right, 8, 1.5)).to.equal(true);
  });

  it('default / "end" / any other value: the stacked layout, identical geometry', async () => {
    const a = await dd('', 600);
    expect(stacked(a.el)).to.equal(true);
    for (const v of ['end', 'start', 'INLINE', '']) {
      const b = await dd(`label-position="${v}"`, 600);
      expect(stacked(b.el)).to.equal(true);
      const off = (x) => trg(x.el).top - x.w.getBoundingClientRect().top; // each wrapper sits at its own page position
      expect(near(off(b), off(a), 0.01) && near(trg(b.el).height, trg(a.el).height, 0.01)
        && near(trg(b.el).width, trg(a.el).width, 0.01) && near(lab(b.el).height, lab(a.el).height, 0.01)).to.equal(true);
    }
  });

  it('narrow host: a short label stays inline at 340px, a long one wraps the trigger under it (also at 359px)', async () => {
    const short = await dd('label-position="inline"', 340, 'Tỉnh');
    expect(sameRow(short.el)).to.equal(true);
    for (const width of [340, 359]) {
      const long = await dd('label-position="inline"', width, 'Địa chỉ giao hàng mặc định');
      expect(stacked(long.el)).to.equal(true);
      expect(near(trg(long.el).width, width, 1)).to.equal(true); // the wrapped trigger spans the whole host
    }
  });

  it('--td-dropdown-inline-trigger-min is the knob: raising it stacks earlier, lowering it keeps the row', async () => {
    const { w, el } = await dd('label-position="inline"', 340, 'Địa chỉ');
    expect(sameRow(el)).to.equal(true);
    w.style.setProperty('--td-dropdown-inline-trigger-min', '20rem'); // test scaffolding only
    await settle();
    expect(stacked(el)).to.equal(true);
  });

  it('toggling the attribute live switches between the two layouts', async () => {
    const { el } = await dd('', 600);
    expect(stacked(el)).to.equal(true);
    el.setAttribute('label-position', 'inline');
    await settle();
    expect(sameRow(el)).to.equal(true);
    el.removeAttribute('label-position');
    await settle();
    expect(stacked(el)).to.equal(true);
  });

  it('a11y: the label stays the trigger\'s <label for>, DOM order label → trigger, accessible naming untouched', async () => {
    const { el } = await dd('label-position="inline" required', 600);
    const label = el.querySelector('.td-field__label');
    const trigger = el.querySelector('.td-dropdown__trigger');
    expect(label.getAttribute('for')).to.equal(trigger.id);
    expect(trigger.labels.length).to.equal(1);
    expect(trigger.labels[0] === label).to.equal(true);
    expect(!!(label.compareDocumentPosition(trigger) & Node.DOCUMENT_POSITION_FOLLOWING)).to.equal(true);
    expect(getComputedStyle(label).display === 'none').to.equal(false);
    expect(label.querySelector('.td-field__required') !== null).to.equal(true);
    // the error note stays full-width under the row
    el.setError?.('Bắt buộc');
    await settle();
    const err = el.querySelector('.td-field-error');
    expect(err !== null && err.getBoundingClientRect().top >= trg(el).bottom - 0.5).to.equal(true);
  });
});
