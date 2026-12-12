import { expect } from '@esm-bundle/chai';
import { sendMouse, resetMouse } from '@web/test-runner-commands';

// v0.154.0 (K-DSU-3) — the toggled look of td-action-button (aria-pressed="true"): --td-action-btn-on-bg / -on-radius.
// Opt-in, defaults unchanged. Chromium / Firefox / WebKit.
const link = document.createElement('link');
link.rel = 'stylesheet';
link.href = '/td.css';
document.head.appendChild(link);
await new Promise((r) => { link.onload = r; link.onerror = r; });

const wait = (ms = 0) => new Promise((r) => setTimeout(r, ms));
const extra = [];
afterEach(async () => { extra.splice(0).forEach((f) => f()); await resetMouse(); });
const cs = (el) => getComputedStyle(el);
const TRANSPARENT = 'rgba(0, 0, 0, 0)';

function mount(markup, vars = {}) {
  const wrap = document.createElement('div');
  wrap.innerHTML = markup;
  document.body.appendChild(wrap);
  for (const [k, v] of Object.entries(vars)) wrap.style.setProperty(k, v); // CSSOM, never style=""
  extra.push(() => wrap.remove());
  return wrap;
}
// hover, then wait for the background transition to settle (the control fades its fill)
async function hover(el) {
  const r = el.getBoundingClientRect();
  await sendMouse({ type: 'move', position: [Math.round(r.left + r.width / 2), Math.round(r.top + r.height / 2)] });
  let last = '';
  for (let i = 0; i < 40; i++) {
    await wait(50);
    const now = cs(el).backgroundColor;
    if (now === last && now !== TRANSPARENT) return;
    last = now;
  }
}
const btn = (pressed, tone = '') => '<button type="button" class="td-btn td-btn--action td-btn--md' + (tone ? ' td-btn--action-' + tone : '') +
  '" aria-label="x"' + (pressed === null ? '' : ' aria-pressed="' + pressed + '"') + '><span class="td-btn__label"></span></button>';

describe('v0.154.0 td-action-button toggled look (K-DSU-3)', () => {
  it('default: aria-pressed="true" looks exactly like "false" / absent (bg, radius, hover fill)', async () => {
    for (const tone of ['', 'warning', 'danger']) {
      const wrap = mount(btn('true', tone) + btn('false', tone) + btn(null, tone));
      const [on, off, none] = wrap.querySelectorAll('button');
      expect(cs(on).backgroundColor).to.equal(TRANSPARENT);
      expect(cs(on).backgroundColor).to.equal(cs(off).backgroundColor);
      expect(cs(on).borderTopLeftRadius).to.equal(cs(none).borderTopLeftRadius);
      await hover(on);
      const onHover = cs(on).backgroundColor;
      await hover(off);
      expect(onHover).to.equal(cs(off).backgroundColor);
      expect(onHover).to.not.equal(TRANSPARENT);
    }
  });

  it('default: aria-pressed="true" keeps the K-OVR-6 resting surface (--td-action-btn-bg)', () => {
    const wrap = mount(btn('true'), { '--td-action-btn-bg': 'rgb(255, 255, 255)' });
    expect(cs(wrap.querySelector('button')).backgroundColor).to.equal('rgb(255, 255, 255)');
  });

  it('--td-action-btn-on-bg fills only the pressed button; it stays on hover', async () => {
    const wrap = mount(btn('true') + btn('false'), { '--td-action-btn-on-bg': 'rgb(1, 2, 3)' });
    const [on, off] = wrap.querySelectorAll('button');
    expect(cs(on).backgroundColor).to.equal('rgb(1, 2, 3)');
    expect(cs(off).backgroundColor).to.equal(TRANSPARENT);
    await hover(on);
    expect(cs(on).backgroundColor).to.equal('rgb(1, 2, 3)');
  });

  it('--td-action-btn-on-radius rounds only the pressed button', () => {
    const wrap = mount(btn('true') + btn('false'), { '--td-action-btn-on-radius': '7px' });
    const [on, off] = wrap.querySelectorAll('button');
    expect(cs(on).borderTopLeftRadius).to.equal('7px');
    expect(cs(off).borderTopLeftRadius).to.not.equal('7px');
  });

  it('on-bg beats a tone (warning / danger) on the pressed button', () => {
    for (const tone of ['warning', 'danger']) {
      const wrap = mount(btn('true', tone), { '--td-action-btn-on-bg': 'rgb(9, 8, 7)' });
      expect(cs(wrap.querySelector('button')).backgroundColor).to.equal('rgb(9, 8, 7)');
    }
  });

  it('works on the td-action-button host (the control inherits the tokens)', async () => {
    await import('/src/form/td-action-button.js');
    const wrap = mount('<td-action-button action="edit" aria-pressed="true"></td-action-button>',
      { '--td-action-btn-on-bg': 'rgb(4, 5, 6)', '--td-action-btn-on-radius': '9999px' });
    const c = wrap.querySelector('td-action-button > .td-btn');
    expect(c.getAttribute('aria-pressed')).to.equal('true');
    expect(cs(c).backgroundColor).to.equal('rgb(4, 5, 6)');
  });

  it('--td-action-btn-on-radius also rounds a pressed button inside td-toolbar (documented scope)', () => {
    const wrap = mount('<td-toolbar>' + btn('true') + '</td-toolbar>', { '--td-action-btn-on-radius': '5px' });
    expect(cs(wrap.querySelector('button')).borderTopLeftRadius).to.equal('5px');
  });

  it('td-toolbar keeps its own on-look (--td-toolbar-on-bg), not --td-action-btn-on-bg', () => {
    const wrap = mount('<td-toolbar>' + btn('true') + '</td-toolbar>', {
      '--td-action-btn-on-bg': 'rgb(1, 2, 3)', '--td-toolbar-on-bg': 'rgb(7, 7, 7)',
    });
    expect(cs(wrap.querySelector('button')).backgroundColor).to.equal('rgb(7, 7, 7)');
  });
});
