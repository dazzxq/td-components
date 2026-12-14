import { expect } from '@esm-bundle/chai';
import { emulateMedia } from '@web/test-runner-commands';
import { tdIcon } from './td-icon.js';
import './td-icon-element.js';

// K-DCMS-11 — <td-icon spin> / .td-icon--spin: continuous rotation, opt-in. Off by default; duration token --td-icon-spin-duration (1s);
// no animation under prefers-reduced-motion: reduce.
const link = document.createElement('link');
link.rel = 'stylesheet';
link.href = '/td.css';
document.head.appendChild(link);
await new Promise((r) => { link.onload = r; link.onerror = r; });

const root = document.createElement('div');
document.body.appendChild(root);
const raf = () => new Promise((r) => requestAnimationFrame(() => r()));
afterEach(async () => { root.innerHTML = ''; await emulateMedia({ reducedMotion: 'no-preference' }); });
const ready = async (el) => { for (let i = 0; i < 100 && !el.querySelector('svg.td-icon'); i++) await raf(); };
const svgOf = (el) => el.querySelector('svg.td-icon');
const anim = (n) => getComputedStyle(n).animationName;

describe('K-DCMS-11 td-icon spin', () => {
  it('default unchanged: no animation on a plain <td-icon>, a plain svg.td-icon, nor a tdIcon()', async () => {
    root.innerHTML = '<td-icon name="close"></td-icon><svg class="td-icon td-icon--m" id="plain" viewBox="0 0 24 24"></svg>';
    root.appendChild(tdIcon('close'));
    await raf();
    await ready(root.querySelector('td-icon'));
    expect(anim(svgOf(root.querySelector('td-icon')))).to.equal('none');
    expect(anim(root.querySelector('#plain'))).to.equal('none');
    expect(anim(root.lastElementChild)).to.equal('none');
  });

  it('<td-icon spin> rotates its svg (1s linear infinite); toggling the attribute needs no re-render', async () => {
    root.innerHTML = '<td-icon name="close"></td-icon>';
    const el = root.firstElementChild;
    await ready(el);
    const svg = svgOf(el);
    el.setAttribute('spin', '');
    await raf();
    expect(svgOf(el) === svg).to.equal(true);
    const cs = getComputedStyle(svg);
    expect(cs.animationName).to.equal('td-icon-spin');
    expect(cs.animationDuration).to.equal('1s');
    expect(cs.animationTimingFunction).to.equal('linear');
    expect(cs.animationIterationCount).to.equal('infinite');
    el.removeAttribute('spin');
    await raf();
    expect(anim(svg)).to.equal('none');
  });

  it('works on an SSR-printed child before / without the element JS, and on the class form', async () => {
    root.innerHTML = '<td-icon name="close" spin><svg class="td-icon td-icon--m" data-icon="close" viewBox="0 0 24 24"></svg></td-icon>'
      + '<svg class="td-icon td-icon--m td-icon--spin" id="cls" viewBox="0 0 24 24"></svg>';
    await raf();
    expect(anim(svgOf(root.firstElementChild))).to.equal('td-icon-spin');
    expect(anim(root.querySelector('#cls'))).to.equal('td-icon-spin');
    const viaRuntime = tdIcon('close', { class: 'td-icon--spin' });
    root.appendChild(viaRuntime);
    await raf();
    expect(anim(viaRuntime)).to.equal('td-icon-spin');
  });

  it('--td-icon-spin-duration sets the period (inherited from an ancestor)', async () => {
    root.innerHTML = '<div id="w"><td-icon name="close" spin></td-icon></div>';
    root.firstElementChild.style.setProperty('--td-icon-spin-duration', '250ms');
    await ready(root.querySelector('td-icon'));
    expect(getComputedStyle(svgOf(root)).animationDuration).to.equal('0.25s');
  });

  it('prefers-reduced-motion: reduce => no animation, the icon stays upright', async () => {
    await emulateMedia({ reducedMotion: 'reduce' });
    root.innerHTML = '<td-icon name="close" spin></td-icon><svg class="td-icon td-icon--spin" id="c" viewBox="0 0 24 24"></svg>';
    await ready(root.firstElementChild);
    expect(anim(svgOf(root.firstElementChild))).to.equal('none');
    expect(anim(root.querySelector('#c'))).to.equal('none');
  });
});
