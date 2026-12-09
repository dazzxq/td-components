import { expect } from '@esm-bundle/chai';
import { TdDropdown } from './td-dropdown.js';
import { TdChipInput } from './td-chip-input.js';

// v0.140.0 (dcms2-7c, owner bug 2026-12-09) — td-dropdown, in Chromium, Firefox AND WebKit:
// (a) scrolling INSIDE the open menu never re-runs placement. The window / ShadowRoot scroll listener is a capture
//     listener, so it also saw the menu scroller's own scroll; in measured mode (groups / rich rows / renderOption)
//     _placeMenu then dropped + re-wrote the scroller max-height and re-assigned scrollTop on every frame of a finger
//     pan, which cuts the touch scroll / momentum in iOS WebKit (the list "cannot be swiped"). Playwright has no
//     touch-swipe API, so the lock is the contract that caused the cut: no placement during an in-menu scroll, while a
//     page scroll still repositions.
// (b) group headers read as headers, not options: uppercase, tracked, divider above every group but the first child.
void TdDropdown; void TdChipInput;
const link = document.createElement('link');
link.rel = 'stylesheet';
link.href = '/td.css';
document.head.appendChild(link);
await new Promise((r) => { link.onload = r; link.onerror = r; });

const host = document.createElement('div');
document.body.appendChild(host);
const raf = () => new Promise((r) => requestAnimationFrame(r));
async function settle(n = 3) { for (let i = 0; i < n; i++) await raf(); }
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let spacer = null;
afterEach(async () => {
  host.innerHTML = '';
  spacer?.remove();
  spacer = null;
  await wait(10);
});

const GROUPS = [{ key: 'page', label: '' }, { key: 'serif', label: 'Serif' }, { key: 'sans', label: 'Sans serif' }, { key: 'display', label: 'Display' }];
function options() {
  const out = [{ value: '_page', label: 'Mặc định trang', group: 'page' }];
  for (const g of ['serif', 'sans', 'display']) {
    for (let i = 0; i < 8; i++) out.push({ value: `${g}-${i}`, label: `${g} ${i}`, group: g });
  }
  return out;
}
async function openGrouped(attrs = '') {
  host.insertAdjacentHTML('beforeend', `<td-dropdown ${attrs}></td-dropdown>`);
  const el = host.lastElementChild;
  el.groups = GROUPS.map((g) => ({ ...g }));
  el.options = options();
  el.value = '_page';
  await settle(1);
  el.querySelector('.td-dropdown__trigger').click();
  await settle(3);
  return el;
}
const scroller = (el) => el._menuElement.querySelector('.td-dropdown__scroller');

for (const [name, attrs] of [['groups', ''], ['groups + search', 'search']]) {
  describe(`v0.140.0 td-dropdown — in-menu scroll keeps placement (${name})`, () => {
    it('scrolling the menu list does not re-run _placeMenu, keeps scrollTop and the scroller cap', async () => {
      const el = await openGrouped(attrs);
      expect(el._measured).to.equal(true);
      const sc = scroller(el);
      expect(sc.scrollHeight > sc.clientHeight).to.equal(true);
      const cap = sc.style.getPropertyValue('max-height');
      let calls = 0;
      const orig = el._placeMenu;
      el._placeMenu = function (...a) { calls++; return orig.apply(this, a); };
      for (const y of [20, 60, 120]) {
        sc.scrollTop = y;
        await settle(2);
      }
      expect(calls).to.equal(0);
      expect(sc.scrollTop).to.equal(120);
      expect(sc.style.getPropertyValue('max-height')).to.equal(cap);
      expect(el._isOpen === true).to.equal(true);
    });

    it('one in-menu scroll settles: no scroll events afterwards (no scroll → place → scrollTop loop)', async () => {
      const el = await openGrouped(attrs);
      const sc = scroller(el);
      sc.scrollTop = 60;
      await settle(2);
      let events = 0;
      const count = () => { events++; };
      sc.addEventListener('scroll', count);
      await wait(500);
      sc.removeEventListener('scroll', count);
      expect(events).to.equal(0);
      expect(sc.scrollTop).to.equal(60);
    });

    it('a page scroll still repositions the menu', async () => {
      spacer = document.createElement('div');
      spacer.className = 'td-v1400-spacer';
      spacer.style.setProperty('height', '3000px');
      document.body.appendChild(spacer);
      const el = await openGrouped(attrs);
      let calls = 0;
      const orig = el._placeMenu;
      el._placeMenu = function (...a) { calls++; return orig.apply(this, a); };
      window.scrollTo(0, 5);
      await settle(3);
      expect(calls > 0).to.equal(true);
      window.scrollTo(0, 0);
    });
  });
}

describe('v0.140.0 group headers read as headers', () => {
  it('td-dropdown: uppercase, tracked, divider above a group that is not the first child', async () => {
    const el = await openGrouped();
    const labels = [...scroller(el).querySelectorAll('.td-dropdown__group-label')];
    expect(labels.length).to.equal(3);
    const cs = getComputedStyle(labels[0]);
    expect(cs.textTransform).to.equal('uppercase');
    expect(parseFloat(cs.letterSpacing) > 0).to.equal(true);
    const option = scroller(el).querySelector('.td-dropdown__option[data-index]');
    expect(parseFloat(cs.fontSize) < parseFloat(getComputedStyle(option).fontSize)).to.equal(true);
    // the Serif group follows the unlabeled "page" rows → divider; every later group too
    for (const g of scroller(el).querySelectorAll('.td-dropdown__group')) {
      expect(getComputedStyle(g).borderTopStyle).to.equal('solid');
    }
  });

  it('td-dropdown: the first group at the top of the list has no divider', async () => {
    host.insertAdjacentHTML('beforeend', '<td-dropdown></td-dropdown>');
    const el = host.lastElementChild;
    el.groups = [{ key: 'a', label: 'A' }, { key: 'b', label: 'B' }];
    el.options = [{ value: '1', label: 'one', group: 'a' }, { value: '2', label: 'two', group: 'b' }];
    await settle(1);
    el.querySelector('.td-dropdown__trigger').click();
    await settle(3);
    const groups = [...scroller(el).querySelectorAll('.td-dropdown__group')];
    expect(getComputedStyle(groups[0]).borderTopStyle).to.equal('none');
    expect(getComputedStyle(groups[1]).borderTopStyle).to.equal('solid');
  });
});
