import { expect } from '@esm-bundle/chai';
import { sendKeys } from '@web/test-runner-commands';
import './td-choice-group.js';

// <td-choice-group> hooks for sites that must not override kit CSS: `--td-choice-face-white-space` (opt-in one-line faces)
// and `columns="N"` (segmented: N-column wrapping grid). Chromium, Firefox AND WebKit. DOM nodes are compared as booleans.
const link = document.createElement('link');
link.rel = 'stylesheet';
link.href = '/td.css';
document.head.appendChild(link);
await new Promise((r) => { link.onload = r; link.onerror = r; });

const WEBKIT = /AppleWebKit/.test(navigator.userAgent) && !/Chrome|Chromium|Firefox/.test(navigator.userAgent);
const TAB = WEBKIT ? 'Alt+Tab' : 'Tab';
const wait = (ms = 0) => new Promise((r) => setTimeout(r, ms));
const cleanup = [];
afterEach(() => cleanup.splice(0).forEach((f) => f()));
function mount(html, width = 480) {
  const wrap = document.createElement('div');
  wrap.style.width = width + 'px'; // CSSOM (the test page has no CSP)
  wrap.innerHTML = html;
  document.body.appendChild(wrap);
  cleanup.push(() => wrap.remove());
  return wrap;
}
const MANY = Array.from({ length: 12 }, (_, i) => ({ value: 'v' + i, label: 'Mục ' + (i + 1), icon: i % 2 ? 'sun' : 'moon' }));
function group(attrs, options = MANY, width) {
  const w = mount(`<input id="before" aria-label="trước"><td-choice-group ${attrs}></td-choice-group><input id="after" aria-label="sau">`, width);
  const el = w.querySelector('td-choice-group');
  el.options = options;
  return el;
}
const rail = (el) => el.querySelector('.td-choice__options');
const cs = (n) => getComputedStyle(n);
const cols = (el) => cs(rail(el)).gridTemplateColumns.split(' ').filter(Boolean).length;
const radios = (el) => [...el.querySelectorAll('input.td-choice__input')];
const rowsOf = (el) => new Set([...el.querySelectorAll('.td-choice__option')].map((o) => Math.round(o.getBoundingClientRect().top))).size;

describe('td-choice-group --td-choice-face-white-space', () => {
  it('default = unchanged: the face inherits white-space from its ancestors (no value forced)', async () => {
    const el = group('name="a" aria-label="A" value="v0"', MANY.slice(0, 3));
    await wait();
    const face = el.querySelector('.td-choice__face');
    expect(cs(face).whiteSpace).to.equal('normal');
    el.parentElement.style.whiteSpace = 'pre-line';
    expect(cs(face).whiteSpace).to.equal('pre-line');
  });

  it('the token makes option faces one line (button variant), and long labels stop wrapping', async () => {
    const long = [{ value: 'a', label: 'Một mẫu rất dài nhiều chữ để chắc chắn xuống dòng khi hẹp' }, { value: 'b', label: 'Hai' }];
    const el = group('name="a" aria-label="A" value="a"', long, 160);
    await wait();
    const face = el.querySelector('.td-choice__face');
    const h0 = face.getBoundingClientRect().height;
    expect(cs(face).whiteSpace).to.equal('normal');
    el.parentElement.style.setProperty('--td-choice-face-white-space', 'nowrap');
    expect(cs(face).whiteSpace).to.equal('nowrap');
    expect(face.getBoundingClientRect().height < h0).to.equal(true);
  });
});

describe('td-choice-group segmented: token scope + mouse minimum', () => {
  it('the face white-space token does not reach a segmented face (columns grid keeps wrapping)', async () => {
    const el = group('name="a" aria-label="A" variant="segmented" columns="3" value="v0"', MANY.slice(0, 3), 300);
    await wait(50);
    const face = el.querySelector('.td-choice__face');
    el.parentElement.style.setProperty('--td-choice-face-white-space', 'nowrap');
    expect(cs(face).whiteSpace).to.equal('normal');
  });

  it('12 columns in a narrow box: tracks stay >= 24px and the grid scrolls inside itself', async () => {
    const el = group('name="a" aria-label="A" variant="segmented" columns="12" value="v0"', MANY, 200);
    await wait(50);
    const widths = cs(rail(el)).gridTemplateColumns.split(' ').map(parseFloat);
    expect(widths.length).to.equal(12);
    expect(widths.every((w) => w >= 23.99)).to.equal(true);
    expect(rail(el).scrollWidth > rail(el).clientWidth).to.equal(true);
    expect(document.documentElement.scrollWidth <= document.documentElement.clientWidth).to.equal(true);
  });
});

describe('td-choice-group segmented columns="N"', () => {
  it('default = unchanged: the one-row rail (inline grid, column flow, data-layout)', async () => {
    const el = group('name="a" aria-label="A" variant="segmented" value="v0"', MANY.slice(0, 3), 600);
    await wait(50);
    expect(cs(rail(el)).gridAutoFlow).to.equal('column'); // (display is blockified inside the flex field)
    expect(rail(el).hasAttribute('data-layout')).to.equal(true);
    expect(rowsOf(el)).to.equal(1);
  });

  it('columns="6" with 12 options → a 6-column grid on 2 rows, no horizontal scroll, no measured level', async () => {
    const el = group('name="a" aria-label="A" variant="segmented" columns="6" value="v0"');
    await wait(50);
    expect(cs(rail(el)).gridAutoFlow).to.equal('row');
    expect(cols(el)).to.equal(6);
    expect(rowsOf(el)).to.equal(2);
    expect(rail(el).scrollWidth <= rail(el).clientWidth).to.equal(true);
    expect(rail(el).hasAttribute('data-layout')).to.equal(false);
    expect(rail(el).hasAttribute('data-overflow')).to.equal(false);
    expect(rail(el).getAttribute('tabindex')).to.equal('-1');
    const w = rail(el).getBoundingClientRect().width;
    expect(Math.abs(w - el.getBoundingClientRect().width) < 2).to.equal(true); // fills the host
  });

  it('a long unbroken label breaks inside its cell: the grid never overflows', async () => {
    const opts = MANY.map((o, i) => (i === 0 ? { ...o, label: 'KhôngCóKhoảngTrắngNàoCảRấtDàiDàiDàiDài' } : o));
    const el = group('name="a" aria-label="A" variant="segmented" columns="6" value="v1"', opts, 320);
    await wait(50);
    expect(rail(el).scrollWidth <= rail(el).clientWidth).to.equal(true);
    expect(el.scrollWidth <= el.clientWidth).to.equal(true);
    const o = el.querySelector('.td-choice__option').getBoundingClientRect();
    const t = el.querySelector('.td-choice__text').getBoundingClientRect();
    expect(t.right <= o.right + 0.5 && t.left >= o.left - 0.5).to.equal(true);
    expect(rowsOf(el)).to.equal(2);
  });

  it('a different N, the property, and removing it back to the default rail', async () => {
    const el = group('name="a" aria-label="A" variant="segmented" columns="4" value="v0"');
    await wait(50);
    expect(cols(el)).to.equal(4);
    expect(rowsOf(el)).to.equal(3);
    el.columns = '3';
    expect(el.getAttribute('columns')).to.equal('3');
    expect(el.columns).to.equal('3');
    expect(cols(el)).to.equal(3);
    el.columns = '';
    expect(el.hasAttribute('columns')).to.equal(false);
    await wait(80);
    expect(cs(rail(el)).gridAutoFlow).to.equal('column');
    expect(rail(el).hasAttribute('data-layout')).to.equal(true);
    expect(rail(el).hasAttribute('tabindex')).to.equal(rail(el).hasAttribute('data-overflow'));
  });

  it('out-of-range / non-integer / non-segmented → ignored (the default layout)', async () => {
    for (const bad of ['1', '13', '2.5', 'x', '']) {
      const el = group(`name="a" aria-label="A" variant="segmented" columns="${bad}" value="v0"`, MANY.slice(0, 3), 600);
      await wait(50);
      expect(cs(rail(el)).gridAutoFlow, bad).to.equal('column');
      expect(rail(el).hasAttribute('data-layout'), bad).to.equal(true);
    }
    const btn = group('name="a" aria-label="A" columns="6" value="v0"');
    await wait(20);
    expect(cs(rail(btn)).display).to.equal('flex');
  });

  it('keyboard: one Tab stop (the checked radio), arrows walk the segments in DOM order and wrap', async () => {
    const el = group('name="a" aria-label="A" variant="segmented" columns="6" value="v1"');
    await wait(50);
    document.getElementById('before').focus();
    await sendKeys({ press: TAB });
    expect(document.activeElement.value).to.equal('v1');
    await sendKeys({ press: 'ArrowRight' });
    expect(document.activeElement.value).to.equal('v2');
    expect(radios(el).find((r) => r.checked).value).to.equal('v2');
    await sendKeys({ press: 'ArrowDown' });
    expect(document.activeElement.value).to.equal('v3');
    await sendKeys({ press: 'ArrowUp' });
    expect(document.activeElement.value).to.equal('v2');
    await sendKeys({ press: TAB });
    expect(document.activeElement.id).to.equal('after');
    document.activeElement.blur();
    el.querySelectorAll('input')[11].focus();
    await sendKeys({ press: 'ArrowRight' });
    expect(document.activeElement.value).to.equal('v0');
  });
});
