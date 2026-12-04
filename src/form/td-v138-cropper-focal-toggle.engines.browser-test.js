import { expect } from '@esm-bundle/chai';
import { sendMouse, resetMouse } from '@web/test-runner-commands';
import '../form/td-button.js';
import './td-cropper.js';

// v0.138.0 — the focal-point toggle of <td-cropper focal-point> wears the info variant while ON (aria-pressed="true"):
// its background differs from the OFF (secondary) look and equals a reference <button class="td-btn td-btn--info td-btn--sm">.
const link = document.createElement('link');
link.rel = 'stylesheet';
link.href = '/td.css';
document.head.appendChild(link);
await new Promise((r) => { link.onload = r; link.onerror = r; });

const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
/** every running transition / animation of `n` finished (a mid-transition colour is not the final one) */
const settled = async (n) => { await frame(); await Promise.all(n.getAnimations().map((a) => a.finished.catch(() => {}))); await frame(); };
const extra = [];
afterEach(async () => { extra.splice(0).forEach((f) => f()); await resetMouse(); });

it('the focal toggle ON takes the info variant colours; OFF returns to the secondary look', async () => {
  const wrap = document.createElement('div');
  wrap.setAttribute('class', 'wrap');
  document.body.appendChild(wrap);
  extra.push(() => wrap.remove());
  const el = document.createElement('td-cropper');
  for (const [k, v] of Object.entries({ src: '/test/fixtures/crop-16x9.svg', alt: 'Ảnh thử', 'natural-width': '1600', 'natural-height': '900' })) el.setAttribute(k, v);
  el.setAttribute('focal-point', '');
  const ready = new Promise((r) => el.addEventListener('image-ready', r, { once: true }));
  wrap.appendChild(el);
  await ready;
  await frame();
  const toggle = el.querySelector('.td-cropper__focal-toggle');
  expect(!!toggle && toggle.getClientRects().length > 0, 'focal toggle visible').to.equal(true);
  const ref = document.createElement('button');
  ref.className = 'td-btn td-btn--info td-btn--sm';
  ref.textContent = 'ref';
  wrap.appendChild(ref);
  const bg = (n) => getComputedStyle(n).backgroundColor;
  expect(toggle.getAttribute('aria-pressed')).to.equal('false');
  await settled(toggle);
  const off = bg(toggle);
  toggle.click();
  await settled(toggle);
  expect(toggle.getAttribute('aria-pressed')).to.equal('true');
  const on = bg(toggle);
  expect(on, 'ON differs from OFF').to.not.equal(off);
  expect(on, 'ON equals the info variant').to.equal(bg(ref));
  // Codex impl r1: hover and press of the ON toggle follow the info variant too (not the secondary -hover / -pressed)
  const centre = (n) => { const r = n.getBoundingClientRect(); return [Math.round(r.x + r.width / 2), Math.round(r.y + r.height / 2)]; };
  await sendMouse({ type: 'move', position: centre(ref) });
  await settled(ref);
  const refHover = bg(ref);
  await sendMouse({ type: 'move', position: centre(toggle) });
  await settled(toggle);
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    expect(refHover, 'the reference shows its hover fill').to.not.equal(on);
    expect(bg(toggle), 'ON + hover equals the info hover').to.equal(refHover);
  }
  await resetMouse();
  toggle.setAttribute('data-td-pressed', '');
  ref.setAttribute('data-td-pressed', '');
  await settled(toggle);
  await settled(ref);
  expect(bg(toggle), 'ON + pressed equals the info pressed fill').to.equal(bg(ref));
  toggle.removeAttribute('data-td-pressed');
  ref.removeAttribute('data-td-pressed');
  await settled(toggle);
  toggle.click();
  await settled(toggle);
  expect(toggle.getAttribute('aria-pressed')).to.equal('false');
  expect(bg(toggle), 'OFF again').to.equal(off);
});
