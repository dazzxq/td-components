import { expect } from '@esm-bundle/chai';
import '../form/td-toggle.js';
import '../form/td-checkbox.js';
import '../form/td-number-input.js';
import '../form/td-input-field.js';
import '../form/td-dropdown.js';
import '../form/td-chip-input.js';
import { bindSettingRows, syncSettingRows } from '../utils/setting-row.js';

// v0.145.0 (ADR 0053) — .td-setting-row in Chromium / Firefox / WebKit: layout by the ROW's width (container query; the
// wrapper's CSSOM width stands in for 1280px / 390px pages), narrow vs wide control auto-detected by :has(), forced
// --stack / --inline, the PHP no-JS fieldset lock, the dark theme, and the bindSettingRows binder.
const link = document.createElement('link');
link.rel = 'stylesheet';
link.href = '/td.css';
document.head.appendChild(link);
await new Promise((r) => { link.onload = r; link.onerror = r; });

const wait = (ms = 0) => new Promise((r) => setTimeout(r, ms));
const cleanup = [];
afterEach(() => { cleanup.splice(0).forEach((f) => f()); });

function mount(markup, width = 900, theme = '') {
  const wrap = document.createElement('div');
  wrap.style.setProperty('width', width + 'px');
  if (theme) wrap.setAttribute('data-td-theme', theme);
  wrap.innerHTML = markup;
  document.body.appendChild(wrap);
  cleanup.push(() => wrap.remove());
  return wrap;
}
const row = (label, control, cls = '', attrs = '') =>
  `<div class="td-setting-row ${cls}" ${attrs}><div class="td-setting-row__text"><span class="td-setting-row__label">${label}</span>`
  + `<span class="td-setting-row__hint">Gợi ý ngắn cho dòng cài đặt</span></div><div class="td-setting-row__control">${control}</div></div>`;
const rect = (el) => el.getBoundingClientRect();
const near = (a, b, tol = 1.5) => Math.abs(a - b) <= tol;

// PHP-printed markup (td_number_input native, td_toggle native) — what a no-JS page holds
const NUMBER_NATIVE = '<div class="td-field td-field--md td-number"><div class="td-number__box"><input type="number" class="td-number__control" name="n" value="5" aria-label="Số"><span class="td-number__affix td-number__affix--suffix" aria-hidden="true">px</span></div></div>';
const SWITCH_NATIVE = '<label class="td-switch td-switch--md"><input type="checkbox" role="switch" class="td-switch__input" name="t" checked aria-label="Bật"><span class="td-switch__track" aria-hidden="true"><span class="td-switch__thumb"></span></span></label>';
const CONTROLS = {
  toggle: { html: '<td-toggle name="a" aria-label="Bật"></td-toggle>', narrow: true },
  checkbox: { html: '<td-checkbox name="b" aria-label="Chọn"></td-checkbox>', narrow: true },
  number: { html: '<td-number-input name="c" suffix="px" aria-label="Số"></td-number-input>', narrow: true },
  numberNative: { html: NUMBER_NATIVE, narrow: true },
  switchNative: { html: SWITCH_NATIVE, narrow: true },
  nativeCheckbox: { html: '<input type="checkbox" name="d" aria-label="Chọn">', narrow: true },
  nativeNumber: { html: '<input type="number" name="e" aria-label="Số">', narrow: true },
  dropdown: { html: '<td-dropdown name="f" aria-label="Chọn"></td-dropdown>', narrow: false },
  field: { html: '<td-input-field name="g" aria-label="Chữ"></td-input-field>', narrow: false },
  chips: { html: '<td-chip-input name="h" aria-label="Thẻ"></td-chip-input>', narrow: false },
  textarea: { html: '<textarea name="i" aria-label="Ghi chú" rows="3"></textarea>', narrow: false },
  select: { html: '<select name="j" aria-label="Chọn"><option>A</option></select>', narrow: false },
};

describe('v0.145.0 .td-setting-row layout', () => {
  for (const [name, c] of Object.entries(CONTROLS)) {
    it(`1280-like row (900px): ${name} sits beside the label, flush to the inline-end side, centred on the block axis`, async () => {
      const wrap = mount(row('Nhãn', c.html));
      await wait(30);
      const r = wrap.querySelector('.td-setting-row');
      const text = r.querySelector('.td-setting-row__text');
      const ctl = r.querySelector('.td-setting-row__control');
      const child = ctl.firstElementChild;
      expect(rect(ctl).left, 'beside: the control starts after the text').to.be.at.least(rect(text).right - 1);
      expect(near(rect(ctl).right, rect(r).right), 'flush to the inline-end side').to.equal(true);
      expect(near(rect(ctl).top + rect(ctl).height / 2, rect(text).top + rect(text).height / 2, 2.5)
        || rect(ctl).height > rect(text).height, 'centred (or taller than the text)').to.equal(true);
      if (!c.narrow) expect(near(rect(ctl).width, 288), 'wide control = 18rem').to.equal(true);
      else expect(rect(ctl).width, 'narrow control keeps its own width').to.be.below(288);
      if (/number/i.test(name)) expect(near(rect(ctl).width, 128), 'number input = 8rem, ' + rect(ctl).width).to.equal(true);
      expect(rect(child).right).to.be.at.most(rect(r).right + 1);
    });

    it(`390-like row: ${name} ${c.narrow ? 'stays beside the label' : 'drops under the label, full width'}`, async () => {
      const wrap = mount(row('Nhãn', c.html), 390);
      await wait(30);
      const r = wrap.querySelector('.td-setting-row');
      const text = r.querySelector('.td-setting-row__text');
      const ctl = r.querySelector('.td-setting-row__control');
      if (c.narrow) {
        expect(rect(ctl).left, 'beside').to.be.at.least(rect(text).right - 1);
        expect(near(rect(ctl).right, rect(r).right), 'inline-end side').to.equal(true);
      } else {
        expect(rect(ctl).top, 'under the text').to.be.at.least(rect(text).bottom - 1);
        expect(near(rect(ctl).left, rect(r).left) && near(rect(ctl).right, rect(r).right), 'full width').to.equal(true);
      }
    });
  }

  it('--stack forces a narrow control under the label at 900px; --inline keeps a wide control beside it at 390px', async () => {
    const a = mount(row('Nhãn', CONTROLS.toggle.html, 'td-setting-row--stack'));
    const b = mount(row('Nhãn', CONTROLS.dropdown.html, 'td-setting-row--inline'), 390);
    await wait(30);
    const ta = a.querySelector('.td-setting-row__text'), ca = a.querySelector('.td-setting-row__control');
    expect(rect(ca).top).to.be.at.least(rect(ta).bottom - 1);
    const tb = b.querySelector('.td-setting-row__text'), cb = b.querySelector('.td-setting-row__control');
    expect(rect(cb).left).to.be.at.least(rect(tb).right - 1);
    expect(rect(cb).width).to.be.at.most(390 * 0.6 + 1);
  });

  it('PHP no-JS lock: a narrow control inside fieldset[data-td-row-lock] stays beside the label at 390px; the fieldset has no border / padding', async () => {
    const wrap = mount(row('Nhãn', `<fieldset disabled data-td-row-lock>${SWITCH_NATIVE}</fieldset>`, '', 'aria-disabled="true"'), 390);
    const wide = mount(row('Nhãn', `<fieldset disabled data-td-row-lock><td-dropdown name="z" aria-label="x"></td-dropdown></fieldset>`, '', 'aria-disabled="true"'), 390);
    await wait(30);
    const r = wrap.querySelector('.td-setting-row'), text = r.querySelector('.td-setting-row__text'), ctl = r.querySelector('.td-setting-row__control');
    expect(rect(ctl).left).to.be.at.least(rect(text).right - 1);
    expect(near(rect(ctl).right, rect(r).right)).to.equal(true);
    const fs = r.querySelector('fieldset');
    expect(parseFloat(getComputedStyle(fs).borderTopWidth)).to.equal(0);
    expect(parseFloat(getComputedStyle(fs).paddingTop)).to.equal(0);
    expect(rect(fs).width, 'fieldset fills only the control').to.be.at.most(rect(ctl).width + 1);
    const r2 = wide.querySelector('.td-setting-row');
    expect(rect(r2.querySelector('.td-setting-row__control')).top).to.be.at.least(rect(r2.querySelector('.td-setting-row__text')).bottom - 1);
  });

  it('--child is indented; rows are separated by a divider, child rows are not', async () => {
    const wrap = mount(row('A', CONTROLS.toggle.html) + row('B', CONTROLS.toggle.html, 'td-setting-row--child') + row('C', CONTROLS.toggle.html));
    await wait(30);
    const [a, b, c] = wrap.querySelectorAll('.td-setting-row');
    expect(rect(b.querySelector('.td-setting-row__text')).left - rect(a.querySelector('.td-setting-row__text')).left).to.be.at.least(20);
    expect(getComputedStyle(a).borderTopWidth).to.equal('0px');
    expect(getComputedStyle(b).borderTopWidth).to.equal('0px');
    expect(getComputedStyle(c).borderTopWidth).to.equal('1px');
  });
});

describe('v0.145.0 .td-setting-row theme', () => {
  it('dark: label / hint / divider colours follow the theme; a locked row dims by colour (no element opacity)', async () => {
    const light = mount(row('A', CONTROLS.toggle.html) + row('B', CONTROLS.toggle.html), 900);
    const dark = mount(row('A', CONTROLS.toggle.html) + row('B', CONTROLS.toggle.html), 900, 'dark');
    const lockedLight = mount(row('A', CONTROLS.toggle.html, '', 'aria-disabled="true"'));
    await wait(30);
    const cs = (w, sel, p) => getComputedStyle(w.querySelector(sel))[p];
    expect(cs(light, '.td-setting-row__label', 'color')).to.not.equal(cs(dark, '.td-setting-row__label', 'color'));
    expect(cs(light, '.td-setting-row__hint', 'color')).to.not.equal(cs(dark, '.td-setting-row__hint', 'color'));
    expect(getComputedStyle(light.querySelectorAll('.td-setting-row')[1]).borderTopColor)
      .to.not.equal(getComputedStyle(dark.querySelectorAll('.td-setting-row')[1]).borderTopColor);
    expect(cs(lockedLight, '.td-setting-row__label', 'color')).to.not.equal(cs(light, '.td-setting-row__label', 'color'));
    expect(getComputedStyle(lockedLight.querySelector('.td-setting-row')).opacity).to.equal('1');
  });
});

describe('v0.145.0 bindSettingRows', () => {
  const page = (parentOn) => mount(
    `<td-toggle id="feat" name="feat" aria-label="Tính năng" ${parentOn ? 'checked' : ''}></td-toggle>`
    + row('Giới hạn', '<input type="number" name="lim" aria-label="Giới hạn">', 'td-setting-row--child', 'id="r-lim" data-td-depends="feat"')
    + row('Kiểu', '<td-dropdown name="kind" aria-label="Kiểu"></td-dropdown>', 'td-setting-row--child', 'id="r-kind" data-td-depends="feat"')
    + row('Cũ', '<input type="text" name="old" aria-label="Cũ" disabled>', 'td-setting-row--child', 'id="r-old" data-td-depends="feat"')
    + row('Cha con', '<td-toggle id="sub" name="sub" aria-label="Con" checked></td-toggle>', 'td-setting-row--child', 'id="r-sub" data-td-depends="feat"')
    + row('Cháu', '<input type="text" name="gc" aria-label="Cháu">', 'td-setting-row--child', 'id="r-gc" data-td-depends="sub"')
    + row('Mồ côi', '<input type="text" name="orphan" aria-label="Mồ côi">', 'td-setting-row--child', 'id="r-orphan" data-td-depends="khong-co"'));
  const q = (w, sel) => w.querySelector(sel);
  const click = (toggle) => toggle.querySelector('input').click();

  it('parent OFF at bind: rows stay visible, aria-disabled, controls disabled; parent ON re-enables, except what was disabled before', async () => {
    const w = page(false);
    await wait(30);
    const unbind = bindSettingRows(w);
    cleanup.push(unbind);
    for (const id of ['r-lim', 'r-kind', 'r-old', 'r-sub', 'r-gc']) {
      expect(q(w, '#' + id).getAttribute('aria-disabled'), id).to.equal('true');
      expect(getComputedStyle(q(w, '#' + id)).display, 'still visible').to.equal('grid');
    }
    expect(q(w, '#r-lim input').disabled).to.equal(true);
    expect(q(w, '#r-kind td-dropdown').hasAttribute('disabled')).to.equal(true);
    expect(q(w, '#r-sub td-toggle').hasAttribute('disabled')).to.equal(true);
    expect(q(w, '#r-orphan').hasAttribute('aria-disabled'), 'unknown parent: left alone').to.equal(false);
    expect(q(w, '#r-orphan input').disabled).to.equal(false);
    expect(q(w, '#r-old input').hasAttribute('data-td-row-lock'), 'not ours').to.equal(false);

    click(q(w, '#feat'));
    await wait(30);
    for (const id of ['r-lim', 'r-kind', 'r-old', 'r-sub', 'r-gc']) expect(q(w, '#' + id).hasAttribute('aria-disabled'), id).to.equal(false);
    expect(q(w, '#r-lim input').disabled).to.equal(false);
    expect(q(w, '#r-kind td-dropdown').hasAttribute('disabled')).to.equal(false);
    expect(q(w, '#r-sub td-toggle').hasAttribute('disabled')).to.equal(false);
    expect(q(w, '#r-old input').disabled, 'disabled before → stays disabled').to.equal(true);

    click(q(w, '#feat'));
    await wait(30);
    expect(q(w, '#r-lim input').disabled).to.equal(true);
    expect(q(w, '#r-gc input').disabled, 'cascade: the grandchild follows').to.equal(true);
  });

  it('cascade: parent ON but the middle toggle OFF locks only the grandchild', async () => {
    const w = page(true);
    await wait(30);
    cleanup.push(bindSettingRows(w));
    expect(q(w, '#r-gc input').disabled).to.equal(false);
    click(q(w, '#sub'));
    await wait(30);
    expect(q(w, '#r-gc').getAttribute('aria-disabled')).to.equal('true');
    expect(q(w, '#r-gc input').disabled).to.equal(true);
    expect(q(w, '#r-lim').hasAttribute('aria-disabled')).to.equal(false);
  });

  it('a dependency cycle (or a parent inside its own row) never locks anything, even with a toggle off', async () => {
    const w = mount(
      row('A', '<input type="checkbox" id="ca" aria-label="a">', '', 'id="ra" data-td-depends="cb"')
      + row('B', '<input type="checkbox" id="cb" checked aria-label="b"><input type="text" aria-label="t">', '', 'id="rb" data-td-depends="ca"')
      + row('Tự', '<input type="checkbox" id="cs" aria-label="s"><input type="text" aria-label="u">', '', 'id="rs" data-td-depends="cs"'));
    cleanup.push(bindSettingRows(w));
    for (const id of ['ra', 'rb', 'rs']) expect(q(w, '#' + id).hasAttribute('aria-disabled'), id).to.equal(false);
    expect(q(w, '#rb input[type=text]').disabled).to.equal(false);
    expect(q(w, '#rs input[type=text]').disabled).to.equal(false);
  });

  it('a control the host disables WHILE locked stays disabled when the parent turns on; an untouched one re-opens', async () => {
    const w = page(false);
    await wait(30);
    cleanup.push(bindSettingRows(w));
    const lim = q(w, '#r-lim input');
    const gc = q(w, '#r-gc input');
    expect(lim.disabled).to.equal(true);
    lim.disabled = true; // the host (permission, loading…) decides after the lock
    q(w, '#r-kind td-dropdown').setAttribute('disabled', ''); // kit element: attribute on the host
    click(q(w, '#feat'));
    await wait(30);
    expect(lim.disabled, 'host-disabled native control stays disabled').to.equal(true);
    expect(lim.hasAttribute('data-td-row-lock')).to.equal(false);
    expect(q(w, '#r-kind td-dropdown').hasAttribute('disabled'), 'host-disabled kit element stays disabled').to.equal(true);
    expect(q(w, '#r-sub td-toggle').hasAttribute('disabled'), 'untouched control re-opens').to.equal(false);
    expect(gc.disabled, 'untouched control re-opens').to.equal(false);
  });

  it('the host removing disabled while the parent is off is undone (fail-closed); parent on opens it', async () => {
    const w = mount('<input type="checkbox" id="p" aria-label="p">'
      + row('L', '<input type="text" id="n" aria-label="x"><td-toggle id="k" aria-label="k"></td-toggle>', '', 'data-td-depends="p"'));
    await wait(30);
    cleanup.push(bindSettingRows(w));
    const n = q(w, '#n');
    const k = q(w, '#k');
    const rowEl = q(w, '.td-setting-row');
    expect(n.disabled).to.equal(true);
    expect(k.hasAttribute('disabled')).to.equal(true);
    n.disabled = false;
    k.removeAttribute('disabled');
    await wait(30);
    expect(n.disabled, 'native re-locked').to.equal(true);
    expect(k.hasAttribute('disabled'), 'kit re-locked').to.equal(true);
    expect(n.hasAttribute('data-td-row-lock')).to.equal(true);
    expect(k.hasAttribute('data-td-row-lock')).to.equal(true);
    expect(rowEl.getAttribute('aria-disabled')).to.equal('true');
    n.disabled = false; // again: no loop, still locked
    await wait(30);
    expect(n.disabled).to.equal(true);
    q(w, '#p').click();
    await wait(30);
    expect(n.disabled, 'parent on opens').to.equal(false);
    expect(k.hasAttribute('disabled')).to.equal(false);
    expect(n.hasAttribute('data-td-row-lock')).to.equal(false);
  });

  it('two nested bound roots: lock/unlock is not mistaken for a host write, host removal stays fail-closed', async () => {
    const outer = mount('<div id="inner"><input type="checkbox" id="p" aria-label="p">'
      + row('L', '<input type="text" id="n" aria-label="x"><td-toggle id="k" aria-label="k"></td-toggle>', '', 'data-td-depends="p"') + '</div>');
    await wait(30);
    const inner = q(outer, '#inner');
    // both roots contain the parent, so both lock / unlock the same controls
    cleanup.push(bindSettingRows(outer));
    cleanup.push(bindSettingRows(inner));
    const n = q(outer, '#n');
    const k = q(outer, '#k');
    await wait(30);
    expect(n.disabled).to.equal(true);
    expect(k.hasAttribute('disabled')).to.equal(true);
    expect(n.hasAttribute('data-td-row-lock'), 'binder writes keep the mark in both roots').to.equal(true);
    expect(k.hasAttribute('data-td-row-lock')).to.equal(true);
    n.disabled = false;
    k.removeAttribute('disabled');
    await wait(30);
    expect(n.disabled, 'no fail-open').to.equal(true);
    expect(k.hasAttribute('disabled')).to.equal(true);
    expect(n.hasAttribute('data-td-row-lock')).to.equal(true);
    q(inner, '#p').click();
    await wait(30);
    expect(n.disabled).to.equal(false);
    expect(k.hasAttribute('disabled')).to.equal(false);
    q(inner, '#p').click(); // off again: locked again, mark restored
    await wait(30);
    expect(n.disabled).to.equal(true);
    expect(n.hasAttribute('data-td-row-lock')).to.equal(true);
    n.disabled = true; // the host takes over: stays disabled after the parent turns on
    n.disabled = false;
    n.disabled = true;
    await wait(30);
    expect(n.hasAttribute('data-td-row-lock'), 'host final state disabled owns it').to.equal(false);
    q(inner, '#p').click();
    await wait(30);
    expect(n.disabled, 'host-owned stays disabled').to.equal(true);
    expect(k.hasAttribute('disabled')).to.equal(false);
  });

  it('PHP fieldset lock is released by the binder when the parent is on', async () => {
    const w = mount('<input type="checkbox" id="p" aria-label="p">'
      + row('L', '<fieldset disabled data-td-row-lock><input type="text" aria-label="x"></fieldset>', '', 'data-td-depends="p" aria-disabled="true"'));
    cleanup.push(bindSettingRows(w));
    const fs = q(w, 'fieldset');
    expect(fs.disabled).to.equal(true);
    q(w, '#p').click();
    await wait(10);
    expect(fs.disabled).to.equal(false);
    expect(fs.hasAttribute('data-td-row-lock')).to.equal(false);
    expect(q(w, '.td-setting-row').hasAttribute('aria-disabled')).to.equal(false);
    expect(q(w, 'input[type=text]').disabled).to.equal(false);
  });

  it('the parent is looked up inside the root only; syncSettingRows picks up a JS change; unbind stops the listener; idempotent bind', async () => {
    const outside = mount('<input type="checkbox" id="ghost" checked aria-label="g">');
    const w = mount('<input type="checkbox" id="ghost" aria-label="in">' + row('L', '<input type="text" aria-label="x">', '', 'data-td-depends="ghost"'));
    // a root that does NOT contain the inner #ghost: the row's parent is missing there → left alone
    const rootOnly = document.createElement('div');
    rootOnly.innerHTML = row('L', '<input type="text" aria-label="x">', '', 'data-td-depends="ghost"');
    document.body.appendChild(rootOnly);
    cleanup.push(() => rootOnly.remove());
    const u0 = bindSettingRows(rootOnly);
    expect(rootOnly.querySelector('.td-setting-row').hasAttribute('aria-disabled'), 'id outside the root ignored').to.equal(false);
    u0();
    void outside;

    const u1 = bindSettingRows(w);
    expect(bindSettingRows(w), 'idempotent').to.equal(u1);
    expect(q(w, '.td-setting-row').getAttribute('aria-disabled')).to.equal('true');
    q(w, '#ghost').checked = true; // no change event
    expect(q(w, '.td-setting-row').getAttribute('aria-disabled')).to.equal('true');
    syncSettingRows(w);
    expect(q(w, '.td-setting-row').hasAttribute('aria-disabled')).to.equal(false);
    u1();
    q(w, '#ghost').click(); // off again, but unbound
    await wait(10);
    expect(q(w, '.td-setting-row').hasAttribute('aria-disabled'), 'unbound: no update').to.equal(false);
    expect(bindSettingRows(w), 'a fresh bind after unbind works').to.not.equal(u1);
  });
});
