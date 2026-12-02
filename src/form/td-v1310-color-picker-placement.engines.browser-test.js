// v0.131.0 (plan docs/internal/plans/v0.131.0-color-picker-placement.md) — <td-color-picker placement="auto|bottom|top"> in
// Chromium, Firefox AND WebKit: auto flips (today), bottom / top stay on their side, a short room caps the popup and
// scrolls it inside (re-measured on reposition), < 160px falls back to auto, the focused control stays visible while capped
// (Tab, no page scroll), unknown value = auto, property get / set, attribute change while open. Booleans in assertions.
import { expect } from '@esm-bundle/chai';
import { sendKeys, setViewport } from '@web/test-runner-commands';
import { TdColorPicker } from './td-color-picker.js';

const link = document.createElement('link');
link.rel = 'stylesheet';
link.href = '/td.css';
document.head.appendChild(link);
await new Promise((r) => { link.onload = r; link.onerror = r; });
await setViewport({ width: 800, height: 600 });

const VH = 600;
const raf = () => new Promise((r) => requestAnimationFrame(r));
const until = async (cond, n = 300) => { for (let i = 0; i < n && !cond(); i++) await raf(); return cond(); };
const panel = () => document.querySelector('body > .td-color-panel');
const wrap = document.createElement('div');
wrap.style.setProperty('position', 'fixed');
wrap.style.setProperty('left', '20px');
wrap.style.setProperty('top', '0px');
wrap.style.setProperty('width', '320px');
document.body.appendChild(wrap);

/** mount a picker; `put(room, side)` moves it so exactly `room` px is free (gap + margin = 16 included) below / above the swatch */
function mount(attrs = '') {
  wrap.innerHTML = `<td-color-picker name="c" value="#1d4ed8" ${attrs}></td-color-picker>`;
  const el = wrap.querySelector('td-color-picker');
  const trigger = el.querySelector('.td-color__trigger');
  const put = (room, side = 'bottom') => {
    wrap.style.setProperty('top', '0px');
    const r0 = trigger.getBoundingClientRect();
    wrap.style.setProperty('top', `${side === 'bottom' ? VH - 16 - room - r0.bottom : room + 16 - r0.top}px`);
  };
  return { el, trigger, put };
}
const natural = async (m) => { // the uncapped height of the popup
  m.put(10, 'top'); // lots of room below, auto → bottom
  m.el.open();
  await until(() => !!panel());
  const h = panel().offsetHeight;
  m.el.close({ focus: false });
  return h;
};
const rectsOk = (m) => {
  const p = panel().getBoundingClientRect();
  const t = m.trigger.getBoundingClientRect();
  return { p, t };
};

afterEach(() => {
  for (const el of document.querySelectorAll('td-color-picker')) el.close?.({ focus: false });
  wrap.innerHTML = '';
  for (const p of document.querySelectorAll('.td-color-panel')) p.remove();
  window.scrollTo(0, 0);
});

describe('td-color-picker placement (v0.131.0)', () => {
  it('property: get = normalised, set → attribute (auto / unknown → removed)', () => {
    const m = mount();
    expect(m.el.placement).to.equal('auto');
    m.el.placement = 'top';
    expect(m.el.getAttribute('placement')).to.equal('top');
    m.el.placement = ' BOTTOM ';
    expect(m.el.getAttribute('placement')).to.equal('bottom');
    expect(m.el.placement).to.equal('bottom');
    m.el.placement = 'auto';
    expect(m.el.hasAttribute('placement')).to.equal(false);
    m.el.setAttribute('placement', 'bottom');
    m.el.placement = 'diagonal';
    expect(m.el.hasAttribute('placement')).to.equal(false);
    m.el.setAttribute('placement', '  Top ');
    expect(m.el.placement).to.equal('top');
    m.el.setAttribute('placement', 'sideways');
    expect(m.el.placement).to.equal('auto');
    m.el.setAttribute('placement', '');
    expect(m.el.placement).to.equal('auto');
  });

  it('auto (default): near the bottom the popup flips above the field, uncapped', async () => {
    const m = mount();
    m.put(100);
    m.el.open();
    await until(() => !!panel());
    expect(panel().getAttribute('data-placement')).to.equal('top');
    expect(panel().hasAttribute('data-placement-forced')).to.equal(false);
    expect(panel().style.getPropertyValue('max-height')).to.equal('');
    const { p, t } = rectsOk(m);
    expect(p.bottom <= t.top).to.equal(true);
  });

  it('unknown placement = auto (flips)', async () => {
    const m = mount('placement="sideways"');
    m.put(100);
    m.el.open();
    await until(() => !!panel());
    expect(panel().getAttribute('data-placement')).to.equal('top');
    expect(panel().hasAttribute('data-placement-forced')).to.equal(false);
  });

  it('bottom with a short room (>= 160): stays below, capped to the room, scrolls inside', async () => {
    const m = mount('placement="bottom"');
    const N = await natural(m);
    expect(N > 260, 'natural height ' + N).to.equal(true);
    m.put(200);
    m.el.open();
    await until(() => !!panel());
    const el = panel();
    expect(el.getAttribute('data-placement')).to.equal('bottom');
    expect(el.hasAttribute('data-placement-forced')).to.equal(true);
    const { p, t } = rectsOk(m);
    expect(p.top >= t.bottom, 'below the field').to.equal(true);
    expect(p.bottom <= VH, 'inside the viewport').to.equal(true);
    expect(Math.round(p.height)).to.equal(200);
    expect(el.scrollHeight > el.clientHeight, 'scrolls inside').to.equal(true);
    expect(el.style.getPropertyValue('max-height')).to.equal('200px');
  });

  it('bottom with plenty of room: placed as is, no cap', async () => {
    const m = mount('placement="bottom"');
    const N = await natural(m);
    m.put(N + 40);
    m.el.open();
    await until(() => !!panel());
    expect(panel().getAttribute('data-placement')).to.equal('bottom');
    expect(panel().style.getPropertyValue('max-height')).to.equal('');
    expect(Math.round(panel().offsetHeight)).to.equal(Math.round(N));
  });

  it('bottom with a room < 160: falls back to auto (flips above, no cap, no marker)', async () => {
    const m = mount('placement="bottom"');
    m.put(100);
    m.el.open();
    await until(() => !!panel());
    expect(panel().getAttribute('data-placement')).to.equal('top');
    expect(panel().hasAttribute('data-placement-forced')).to.equal(false);
    expect(panel().style.getPropertyValue('max-height')).to.equal('');
  });

  it('reposition: the room grows but stays < natural height → capped to the NEW room; fits → cap removed', async () => {
    const m = mount('placement="bottom"');
    const N = await natural(m);
    expect(N > 300, 'natural height ' + N).to.equal(true);
    m.put(200);
    m.el.open();
    await until(() => !!panel());
    expect(panel().style.getPropertyValue('max-height')).to.equal('200px');
    m.put(270);
    window.dispatchEvent(new Event('resize'));
    expect(await until(() => panel().style.getPropertyValue('max-height') === '270px')).to.equal(true);
    expect(Math.round(panel().getBoundingClientRect().height)).to.equal(270);
    m.put(N + 40);
    window.dispatchEvent(new Event('resize'));
    expect(await until(() => panel().style.getPropertyValue('max-height') === '')).to.equal(true);
    expect(Math.round(panel().offsetHeight)).to.equal(Math.round(N));
  });

  it('keyboard: Tab to controls clipped below the capped popup scrolls the popup (never the page)', async () => {
    const m = mount('placement="bottom"');
    await natural(m);
    m.put(200);
    m.el.open();
    await until(() => !!panel());
    const el = panel();
    expect(el.scrollTop).to.equal(0);
    let max = 0;
    for (let i = 0; i < 40; i++) {
      await sendKeys({ press: 'Tab' });
      const a = document.activeElement;
      if (!a || !el.contains(a)) continue;
      const pr = el.getBoundingClientRect();
      const ar = a.getBoundingClientRect();
      expect(ar.bottom <= pr.bottom + 1 && ar.top >= pr.top - 1, 'focused control inside the popup (step ' + i + ')').to.equal(true);
      max = Math.max(max, el.scrollTop);
    }
    expect(max > 0, 'the popup scrolled').to.equal(true);
    expect(window.scrollY).to.equal(0);
  });

  it('top: stays above the field, capped to the room above', async () => {
    const m = mount('placement="top"');
    const N = await natural(m);
    m.put(220, 'top');
    m.el.open();
    await until(() => !!panel());
    const el = panel();
    expect(el.getAttribute('data-placement')).to.equal('top');
    expect(el.hasAttribute('data-placement-forced')).to.equal(true);
    const { p, t } = rectsOk(m);
    expect(p.bottom <= t.top, 'above the field').to.equal(true);
    expect(p.top >= 0, 'inside the viewport').to.equal(true);
    expect(Math.round(p.height)).to.equal(220);
    el.close?.();
    m.el.close({ focus: false });
    m.put(N + 40, 'top'); // plenty of room above → placed as is, still above even though auto would go below
    m.el.open();
    await until(() => !!panel());
    expect(panel().getAttribute('data-placement')).to.equal('top');
    expect(panel().style.getPropertyValue('max-height')).to.equal('');
  });

  it('attribute change while open re-places the popup at once', async () => {
    const m = mount();
    await natural(m);
    m.put(200);
    m.el.open();
    await until(() => !!panel());
    expect(panel().getAttribute('data-placement')).to.equal('top'); // auto: more room above
    m.el.setAttribute('placement', 'bottom');
    expect(panel().getAttribute('data-placement')).to.equal('bottom');
    expect(panel().style.getPropertyValue('max-height')).to.equal('200px');
    m.el.removeAttribute('placement');
    expect(panel().getAttribute('data-placement')).to.equal('top');
    expect(panel().hasAttribute('data-placement-forced')).to.equal(false);
    expect(panel().style.getPropertyValue('max-height')).to.equal('');
  });
});
