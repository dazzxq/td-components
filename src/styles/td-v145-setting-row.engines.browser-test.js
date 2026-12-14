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

  it('PHP no-JS lock: the control cell is the fieldset; a narrow control stays beside the label at 390px; the fieldset has no border / padding and the kit legend takes no room', async () => {
    const cellOf = (inner) => `<fieldset class="td-setting-row__control" disabled data-td-row-lock><legend class="td-setting-row__lock-legend" hidden></legend>${inner}</fieldset>`;
    const mk = (inner) => `<div class="td-setting-row" aria-disabled="true"><div class="td-setting-row__text"><span class="td-setting-row__label">Nhãn</span><span class="td-setting-row__hint">Gợi ý</span></div>${cellOf(inner)}</div>`;
    const wrap = mount(mk(SWITCH_NATIVE), 390);
    const wide = mount(mk('<td-dropdown name="z" aria-label="x"></td-dropdown>'), 390);
    const wide9 = mount(mk('<td-dropdown name="z" aria-label="x"></td-dropdown>'), 900);
    const plain = mount(row('Nhãn', '<td-dropdown name="z" aria-label="x"></td-dropdown>'), 900);
    await wait(30);
    const r = wrap.querySelector('.td-setting-row'), text = r.querySelector('.td-setting-row__text'), ctl = r.querySelector('.td-setting-row__control');
    expect(ctl.localName).to.equal('fieldset');
    expect(rect(ctl).left).to.be.at.least(rect(text).right - 1);
    expect(near(rect(ctl).right, rect(r).right)).to.equal(true);
    expect(parseFloat(getComputedStyle(ctl).borderTopWidth)).to.equal(0);
    expect(parseFloat(getComputedStyle(ctl).paddingTop)).to.equal(0);
    expect(parseFloat(getComputedStyle(ctl).marginTop)).to.equal(0);
    expect(getComputedStyle(ctl.querySelector('legend')).display).to.equal('none');
    const r2 = wide.querySelector('.td-setting-row');
    expect(rect(r2.querySelector('.td-setting-row__control')).top).to.be.at.least(rect(r2.querySelector('.td-setting-row__text')).bottom - 1);
    // 1280-like: same box as the div cell
    const a = rect(wide9.querySelector('.td-setting-row__control')), b = rect(plain.querySelector('.td-setting-row__control'));
    expect(near(a.width, b.width) && near(a.height, b.height) && near(a.left, b.left), 'fieldset cell = div cell').to.equal(true);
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

describe('K-DCMS-08 .td-setting-row child level', () => {
  const indentOf = (r) => rect(r.querySelector('.td-setting-row__text')).left - rect(r.parentElement.firstElementChild.querySelector('.td-setting-row__text')).left;

  it('default unchanged: a plain --child (and level 1 via the token) is exactly one --td-setting-row-indent; no style attribute needed', async () => {
    const wrap = mount(row('A', CONTROLS.toggle.html) + row('B', CONTROLS.toggle.html, 'td-setting-row--child'));
    await wait(30);
    const [a, b] = wrap.querySelectorAll('.td-setting-row');
    const probe = document.createElement('div');
    probe.style.setProperty('padding-inline-start', 'var(--td-setting-row-indent)');
    wrap.appendChild(probe);
    const one = getComputedStyle(probe).paddingInlineStart;
    expect(getComputedStyle(b).paddingInlineStart).to.equal(one);
    expect(getComputedStyle(a).paddingInlineStart).to.equal('0px');
    expect(getComputedStyle(b).getPropertyValue('--td-setting-row-level').trim(), 'the token is not declared by default').to.equal('');
    expect(b.hasAttribute('style')).to.equal(false);
  });

  it('data-td-level 2..6 multiplies the indent; a deeper level comes from the token set through CSSOM', async () => {
    const wrap = mount(row('A', CONTROLS.toggle.html)
      + [1, 2, 3, 4, 5, 6].map((n) => row('L' + n, CONTROLS.toggle.html, 'td-setting-row--child', n > 1 ? `data-td-level="${n}"` : '')).join('')
      + row('L7', CONTROLS.toggle.html, 'td-setting-row--child', 'id="l7"'));
    const l7 = wrap.querySelector('#l7');
    l7.style.setProperty('--td-setting-row-level', '7');
    await wait(30);
    const rows = [...wrap.querySelectorAll('.td-setting-row')];
    const unit = indentOf(rows[1]);
    expect(unit).to.be.at.least(20);
    for (let n = 2; n <= 7; n++) expect(near(indentOf(rows[n]), unit * n, 1.5), 'level ' + n + ': ' + indentOf(rows[n]) + ' vs ' + unit * n).to.equal(true);
    expect(getComputedStyle(rows[2]).borderTopWidth, 'child rows still have no divider').to.equal('0px');
  });

  it('data-td-level without --child does nothing (the indent belongs to --child)', async () => {
    const wrap = mount(row('A', CONTROLS.toggle.html) + row('B', CONTROLS.toggle.html, '', 'data-td-level="3"'));
    await wait(30);
    expect(getComputedStyle(wrap.querySelectorAll('.td-setting-row')[1]).paddingInlineStart).to.equal('0px');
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

  const fsOf = (w, id) => q(w, '#' + id + ' > fieldset.td-setting-row__control[data-td-row-lock]');

  it('parent OFF at bind: rows stay visible + aria-disabled, the lock fieldset is disabled, controls are inert and out of FormData; parent ON opens; the binder never writes a control\'s disabled', async () => {
    const w = page(false);
    await wait(30);
    const unbind = bindSettingRows(w);
    cleanup.push(unbind);
    for (const id of ['r-lim', 'r-kind', 'r-old', 'r-sub', 'r-gc']) {
      expect(q(w, '#' + id).getAttribute('aria-disabled'), id).to.equal('true');
      expect(getComputedStyle(q(w, '#' + id)).display, 'still visible').to.equal('grid');
      expect(fsOf(w, id).disabled, id).to.equal(true);
    }
    expect(q(w, '#r-orphan').hasAttribute('aria-disabled'), 'unknown parent: left alone').to.equal(false);
    expect(q(w, '#r-orphan fieldset'), 'unknown parent: no fieldset created').to.equal(null);
    expect(q(w, '#r-orphan input').disabled).to.equal(false);
    // the binder never touches the control's own disabled state
    expect(q(w, '#r-lim input').hasAttribute('disabled')).to.equal(false);
    expect(q(w, '#r-kind td-dropdown').hasAttribute('disabled')).to.equal(false);
    expect(q(w, '#r-sub td-toggle').hasAttribute('disabled')).to.equal(false);
    // the fieldset disables native controls and the toggle's inner input (inert + no FormData)
    expect(q(w, '#r-lim input').matches(':disabled')).to.equal(true);
    expect(q(w, '#r-sub td-toggle input').matches(':disabled'), 'td-toggle inner input follows the fieldset').to.equal(true);
    expect(q(w, '#r-old input').matches(':disabled')).to.equal(true);
    q(w, '#r-lim input').click();
    expect(q(w, '#r-lim input').matches(':focus')).to.equal(false);
    const st = q(w, '#r-sub td-toggle input');
    const before = st.checked;
    st.click();
    expect(st.checked, 'a locked td-toggle cannot be toggled').to.equal(before);

    click(q(w, '#feat'));
    await wait(30);
    for (const id of ['r-lim', 'r-kind', 'r-old', 'r-sub', 'r-gc']) {
      expect(q(w, '#' + id).hasAttribute('aria-disabled'), id).to.equal(false);
      expect(fsOf(w, id).disabled, id).to.equal(false);
    }
    expect(q(w, '#r-lim input').matches(':disabled')).to.equal(false);
    expect(q(w, '#r-old input').disabled, 'disabled before → stays disabled (host owns it)').to.equal(true);

    click(q(w, '#feat'));
    await wait(30);
    expect(q(w, '#r-lim input').matches(':disabled')).to.equal(true);
    expect(q(w, '#r-gc input').matches(':disabled'), 'cascade: the grandchild follows').to.equal(true);
  });

  it('locked controls are not submitted: FormData of a live form skips them while the parent is off', async () => {
    const w = page(false);
    const form = document.createElement('form');
    while (w.firstChild) form.appendChild(w.firstChild);
    w.appendChild(form);
    await wait(30);
    cleanup.push(bindSettingRows(form));
    q(form, 'input[name=lim]').value = '7';
    const fd = new FormData(form);
    expect(fd.has('lim')).to.equal(false);
    expect(fd.has('gc')).to.equal(false);
    expect(fd.has('sub'), 'td-toggle value out of FormData').to.equal(false);
    click(q(form, '#feat'));
    await wait(30);
    const fd2 = new FormData(form);
    expect(fd2.has('lim')).to.equal(true);
    expect(fd2.has('sub')).to.equal(true);
  });

  it('cascade: parent ON but the middle toggle OFF locks only the grandchild', async () => {
    const w = page(true);
    await wait(30);
    cleanup.push(bindSettingRows(w));
    expect(q(w, '#r-gc input').matches(':disabled')).to.equal(false);
    click(q(w, '#sub'));
    await wait(30);
    expect(q(w, '#r-gc').getAttribute('aria-disabled')).to.equal('true');
    expect(q(w, '#r-gc input').matches(':disabled')).to.equal(true);
    expect(q(w, '#r-lim').hasAttribute('aria-disabled')).to.equal(false);
    expect(q(w, '#r-lim input').matches(':disabled')).to.equal(false);
  });

  it('a dependency cycle (or a parent inside its own row) never locks anything, even with a toggle off', async () => {
    const w = mount(
      row('A', '<input type="checkbox" id="ca" aria-label="a">', '', 'id="ra" data-td-depends="cb"')
      + row('B', '<input type="checkbox" id="cb" checked aria-label="b"><input type="text" aria-label="t">', '', 'id="rb" data-td-depends="ca"')
      + row('Tự', '<input type="checkbox" id="cs" aria-label="s"><input type="text" aria-label="u">', '', 'id="rs" data-td-depends="cs"'));
    cleanup.push(bindSettingRows(w));
    for (const id of ['ra', 'rb', 'rs']) expect(q(w, '#' + id).hasAttribute('aria-disabled'), id).to.equal(false);
    expect(q(w, '#rb input[type=text]').matches(':disabled')).to.equal(false);
    expect(q(w, '#rs input[type=text]').matches(':disabled')).to.equal(false);
  });

  it('the host sets disabled=true then false on a control while the parent is off: still locked; parent on opens it', async () => {
    const w = mount('<input type="checkbox" id="p" aria-label="p">'
      + row('L', '<input type="text" id="n" aria-label="x"><td-toggle id="k" aria-label="k"></td-toggle>', '', 'data-td-depends="p"'));
    await wait(30);
    cleanup.push(bindSettingRows(w));
    const n = q(w, '#n');
    const k = q(w, '#k');
    expect(n.matches(':disabled')).to.equal(true);
    n.disabled = true;
    n.disabled = false;
    k.setAttribute('disabled', '');
    k.removeAttribute('disabled');
    await wait(30);
    expect(n.matches(':disabled'), 'native still locked').to.equal(true);
    expect(k.querySelector('input').matches(':disabled'), 'kit still locked').to.equal(true);
    expect(q(w, '.td-setting-row').getAttribute('aria-disabled')).to.equal('true');
    q(w, '#p').click();
    await wait(30);
    expect(n.matches(':disabled'), 'parent on opens').to.equal(false);
    expect(k.querySelector('input').matches(':disabled')).to.equal(false);
  });

  it('host authority: disabled set while the parent is off stays after the parent turns on (native + kit)', async () => {
    const w = page(false);
    await wait(30);
    cleanup.push(bindSettingRows(w));
    const lim = q(w, '#r-lim input');
    lim.disabled = true;
    q(w, '#r-kind td-dropdown').setAttribute('disabled', '');
    click(q(w, '#feat'));
    await wait(30);
    expect(lim.disabled, 'host-disabled native stays disabled').to.equal(true);
    expect(q(w, '#r-kind td-dropdown').hasAttribute('disabled'), 'host-disabled kit element stays disabled').to.equal(true);
    expect(q(w, '#r-sub td-toggle input').matches(':disabled'), 'untouched control opens').to.equal(false);
    expect(q(w, '#r-gc input').matches(':disabled')).to.equal(false);
  });

  it('two nested bound roots: both toggle the same fieldset, no state to corrupt; parent on / off round-trips', async () => {
    const outer = mount('<div id="inner"><input type="checkbox" id="p" aria-label="p">'
      + row('L', '<input type="text" id="n" aria-label="x"><td-toggle id="k" aria-label="k"></td-toggle>', '', 'data-td-depends="p"') + '</div>');
    await wait(30);
    const inner = q(outer, '#inner');
    cleanup.push(bindSettingRows(outer));
    cleanup.push(bindSettingRows(inner));
    const n = q(outer, '#n');
    await wait(30);
    expect(n.matches(':disabled')).to.equal(true);
    expect(outer.querySelectorAll('fieldset[data-td-row-lock]').length, 'one fieldset only').to.equal(1);
    n.disabled = false;
    await wait(30);
    expect(n.matches(':disabled')).to.equal(true);
    q(inner, '#p').click();
    await wait(30);
    expect(n.matches(':disabled')).to.equal(false);
    q(inner, '#p').click();
    await wait(30);
    expect(n.matches(':disabled')).to.equal(true);
  });

  const SSR = (inner, disabled) => '<fieldset class="td-setting-row__control" data-td-row-lock' + (disabled ? ' disabled' : '') + '><legend class="td-setting-row__lock-legend" hidden></legend>' + inner + '</fieldset>';
  const ssrRow = (inner, disabled, attrs = '') => '<div class="td-setting-row" data-td-depends="p"' + (disabled ? ' aria-disabled="true"' : '') + attrs + '><div class="td-setting-row__text"><span class="td-setting-row__label">L</span></div>' + SSR(inner, disabled) + '</div>';

  it('SSR markup (td_setting_row, depends_on false): bind moves no node and only toggles the printed fieldset', async () => {
    const w = mount('<input type="checkbox" id="p" aria-label="p">'
      + ssrRow('<input type="text" id="n" aria-label="x"><td-toggle id="k" aria-label="k"></td-toggle>', true));
    await wait(30);
    const cell = q(w, '.td-setting-row__control');
    const legend = q(w, 'legend');
    const n = q(w, '#n');
    const k = q(w, '#k');
    const kids = [...cell.childNodes];
    cleanup.push(bindSettingRows(w));
    expect(q(w, '.td-setting-row__control'), 'same cell').to.equal(cell);
    expect([...cell.childNodes], 'no node added / moved / removed').to.deep.equal(kids);
    expect(q(w, 'legend')).to.equal(legend);
    expect(cell.disabled).to.equal(true);
    expect(n.matches(':disabled')).to.equal(true);
    q(w, '#p').click();
    await wait(30);
    expect(cell.disabled).to.equal(false);
    expect(cell.hasAttribute('data-td-row-lock'), 'mark stays: it is the structure, not a state').to.equal(true);
    expect(q(w, '.td-setting-row').hasAttribute('aria-disabled')).to.equal(false);
    expect(n.matches(':disabled')).to.equal(false);
    expect(w.querySelectorAll('fieldset').length).to.equal(1);
  });

  it('old markup (div.__control): bind replaces the div ONCE by a fieldset (class + attributes kept), child nodes keep their identity, kit legend first; re-sync is a no-op', async () => {
    const w = mount('<input type="checkbox" id="p" checked aria-label="p">'
      + row('L', '<input type="text" id="n" aria-label="x"><td-toggle id="k" aria-label="k"></td-toggle>', '', 'data-td-depends="p"').replace('class="td-setting-row__control"', 'class="td-setting-row__control my-extra" data-keep="1" id="cell"'));
    const n = q(w, '#n');
    const k = q(w, '#k');
    const div = q(w, '#cell');
    expect(div.localName).to.equal('div');
    cleanup.push(bindSettingRows(w));
    const cell = q(w, '#cell');
    expect(cell.localName).to.equal('fieldset');
    expect(cell.className).to.equal('td-setting-row__control my-extra');
    expect(cell.getAttribute('data-keep')).to.equal('1');
    expect(cell.hasAttribute('data-td-row-lock')).to.equal(true);
    expect(cell.firstElementChild.matches('legend.td-setting-row__lock-legend[hidden]')).to.equal(true);
    expect(q(w, '#n')).to.equal(n);
    expect(q(w, '#k')).to.equal(k);
    expect(n.parentNode).to.equal(cell);
    expect(cell.disabled).to.equal(false);
    const kids = [...cell.childNodes];
    syncSettingRows(w);
    expect(q(w, '#cell')).to.equal(cell);
    expect([...cell.childNodes]).to.deep.equal(kids);
    expect(w.querySelectorAll('fieldset').length).to.equal(1);
    q(w, '#p').click();
    await wait(10);
    expect(cell.disabled).to.equal(true);
    expect(n.matches(':disabled')).to.equal(true);
    expect(k.querySelector('input').matches(':disabled')).to.equal(true);
  });

  it('an older nested fieldset[data-td-row-lock] is unwrapped (children stay, in place); a legend that is not the kit one is pushed behind the kit legend', async () => {
    const w = mount('<input type="checkbox" id="p" aria-label="p">'
      + row('L', '<fieldset class="td-setting-row__lock" data-td-row-lock><input type="text" id="n" aria-label="x"></fieldset>', '', 'data-td-depends="p"'));
    const n = q(w, '#n');
    cleanup.push(bindSettingRows(w));
    const cell = q(w, '.td-setting-row__control');
    expect(cell.querySelectorAll('fieldset').length, 'no nested fieldset left').to.equal(0);
    expect(n.parentNode).to.equal(cell);
    expect(n.matches(':disabled')).to.equal(true);
    // a host puts its own legend FIRST after bind: the next sync restores the kit legend as the first child
    const own = document.createElement('legend');
    const ownInput = document.createElement('input');
    ownInput.type = 'text';
    own.appendChild(ownInput);
    cell.prepend(own);
    syncSettingRows(w);
    expect(cell.firstElementChild.classList.contains('td-setting-row__lock-legend')).to.equal(true);
    expect(cell.querySelectorAll('legend.td-setting-row__lock-legend').length).to.equal(1);
    expect(ownInput.matches(':disabled'), 'the caller legend content is locked').to.equal(true);
  });

  for (const kind of ['bound from old markup', 'SSR markup']) {
    it(`fail-open (1): a control inside the caller's own <legend> in the cell is locked, inert and out of FormData (${kind}); the parent turning on opens it`, async () => {
      const inner = '<legend><input type="text" name="x" id="lx" aria-label="x"></legend><input type="text" name="y" aria-label="y">';
      const w = mount('<form><input type="checkbox" id="p" aria-label="p">' + (kind === 'SSR markup' ? ssrRow(inner, true) : row('L', inner, '', 'data-td-depends="p"')) + '</form>');
      await wait(30);
      const form = q(w, 'form');
      cleanup.push(bindSettingRows(form));
      const x = q(w, '#lx');
      expect(x.matches(':disabled'), 'legend child is locked').to.equal(true);
      x.value = 'v';
      x.focus();
      expect(document.activeElement === x, 'cannot take focus').to.equal(false);
      expect(new FormData(form).has('x')).to.equal(false);
      expect(new FormData(form).has('y')).to.equal(false);
      q(w, '#p').click();
      await wait(30);
      expect(x.matches(':disabled')).to.equal(false);
      expect(new FormData(form).get('x')).to.equal('v');
    });
  }

  it('fail-open (2): a native input / td-toggle appended to the cell AFTER bind while the parent is off is locked at once, without a sync; it opens when the parent turns on', async () => {
    const w = mount('<form><input type="checkbox" id="p" aria-label="p">' + row('L', '<input type="text" aria-label="a">', '', 'data-td-depends="p"') + '</form>');
    await wait(30);
    const form = q(w, 'form');
    cleanup.push(bindSettingRows(form));
    const cell = q(w, '.td-setting-row__control');
    const input = document.createElement('input');
    input.name = 'late';
    input.value = '1';
    input.setAttribute('aria-label', 'late');
    const tg = document.createElement('td-toggle');
    tg.setAttribute('name', 'latet');
    tg.setAttribute('aria-label', 'latet');
    tg.setAttribute('checked', '');
    cell.append(input, tg);
    await wait(30);
    expect(input.matches(':disabled'), 'native').to.equal(true);
    expect(tg.querySelector('input').matches(':disabled'), 'td-toggle inner input').to.equal(true);
    const before = tg.querySelector('input').checked;
    tg.querySelector('input').click();
    expect(tg.querySelector('input').checked, 'cannot be toggled').to.equal(before);
    const fd = new FormData(form);
    expect(fd.has('late')).to.equal(false);
    expect(fd.has('latet')).to.equal(false);
    q(w, '#p').click();
    await wait(30);
    expect(input.matches(':disabled')).to.equal(false);
    expect(tg.querySelector('input').matches(':disabled')).to.equal(false);
    expect(new FormData(form).has('late')).to.equal(true);
  });

  it('host disabled true -> false while the parent is off stays locked; parent on opens; host disabled true + parent on stays disabled (native + td-toggle, form-level)', async () => {
    const w = mount('<form><input type="checkbox" id="p" aria-label="p">'
      + row('L', '<input type="text" name="n" id="n" aria-label="x"><td-toggle name="k" id="k" aria-label="k" checked></td-toggle>', '', 'data-td-depends="p"') + '</form>');
    await wait(30);
    const form = q(w, 'form');
    cleanup.push(bindSettingRows(form));
    const n = q(w, '#n'), k = q(w, '#k');
    n.disabled = true; n.disabled = false;
    k.setAttribute('disabled', ''); k.removeAttribute('disabled');
    await wait(30);
    expect(n.matches(':disabled')).to.equal(true);
    expect(k.querySelector('input').matches(':disabled')).to.equal(true);
    expect(new FormData(form).has('n') || new FormData(form).has('k')).to.equal(false);
    q(w, '#p').click();
    await wait(30);
    expect(n.matches(':disabled')).to.equal(false);
    expect(new FormData(form).has('n') && new FormData(form).has('k')).to.equal(true);
    n.disabled = true;
    k.setAttribute('disabled', '');
    await wait(30);
    expect(n.matches(':disabled')).to.equal(true);
    expect(k.querySelector('input').matches(':disabled')).to.equal(true);
    q(w, '#p').click();
    await wait(30);
    q(w, '#p').click();
    await wait(30);
    expect(n.disabled, 'host-disabled stays disabled across parent off / on').to.equal(true);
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


describe('v0.145 setting row — a caller legend wearing the kit class is never adopted (security review r5)', () => {
  it('pre-bind spoofed legend with a named input stays locked; a real empty sentinel is created in front', () => {
    const host = document.createElement('form');
    host.innerHTML = '<input type="checkbox" id="sp-parent" name="p">'
      + '<div class="td-setting-row" data-td-depends="sp-parent"><div class="td-setting-row__control">'
      + '<legend class="td-setting-row__lock-legend" hidden><input name="admin" value="1"></legend></div></div>';
    document.body.appendChild(host);
    const off = bindSettingRows(host);
    try {
      const cell = host.querySelector('.td-setting-row__control');
      const first = cell.firstElementChild;
      expect(first.localName).to.equal('legend');
      expect(first.firstChild).to.equal(null);
      expect(host.querySelector('input[name="admin"]').matches(':disabled')).to.equal(true);
      expect(new FormData(host).get('admin')).to.equal(null);
      host.querySelector('#sp-parent').click();
      syncSettingRows(host);
      expect(new FormData(host).get('admin')).to.equal('1');
    } finally { off(); host.remove(); }
  });
});
