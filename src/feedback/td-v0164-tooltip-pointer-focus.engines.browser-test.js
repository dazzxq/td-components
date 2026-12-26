// v0.164.0 (garagesale): td-tooltip skips the focus that follows a mouse / pen press when it is not :focus-visible
// (TdMenu returns focus to its trigger after a mouse pick). Keyboard focus, hover and touch rules are unchanged;
// `TdTooltip.pointerFocus = 'show'` restores the old behaviour.
import { expect } from '@esm-bundle/chai';
import { sendKeys, sendMouse, resetMouse } from '@web/test-runner-commands';
import { tdTooltip, TdTooltip } from './td-tooltip.js';
import { TdMenu } from './td-menu.js';

const link = document.createElement('link');
link.rel = 'stylesheet';
link.href = '/td.css';
document.head.appendChild(link);
await new Promise((r) => { link.onload = r; link.onerror = r; });

const host = document.createElement('div');
document.body.appendChild(host);
const mount = (html) => { host.insertAdjacentHTML('beforeend', html.trim()); return host.lastElementChild; };
const shown = () => !!tdTooltip.tooltip && !tdTooltip.tooltip.hidden && tdTooltip.isVisible;
const center = (el) => { const r = el.getBoundingClientRect(); return [Math.round(r.left + r.width / 2), Math.round(r.top + r.height / 2)]; };
const frames = (n = 3) => new Promise((r) => { const s = (k) => (k ? requestAnimationFrame(() => s(k - 1)) : r()); s(n); });

beforeEach(() => { tdTooltip.init(); TdTooltip.pointerFocus = 'skip'; });
afterEach(async () => {
  TdTooltip.pointerFocus = 'skip';
  TdMenu.close();
  tdTooltip.hide();
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  host.innerHTML = '';
  await resetMouse();
});

describe('v0.164.0 td-tooltip: no show on pointer-modality focus right after a press', () => {
  it('default is "skip"', () => { expect(TdTooltip.pointerFocus).to.equal('skip'); });

  it('a mouse click on a menu item returns focus to the trigger without showing its tooltip', async () => {
    // the real flow: a mouse click on the trigger opens the menu (the trigger's focus is pointer-modality, so the
    // focus TdMenu gives back later is not :focus-visible either)
    const t = mount('<button type="button" data-tooltip="Mẹo">Mở</button>');
    t.addEventListener('click', () => TdMenu.open(t, [{ label: 'Một' }, { label: 'Hai' }]));
    await sendMouse({ type: 'click', position: center(t) });
    await frames();
    await sendMouse({ type: 'move', position: [790, 590] }); // leave the trigger: the hover tooltip hides
    await frames();
    const item = document.querySelector('body > .td-menu [role="menuitem"]');
    await sendMouse({ type: 'click', position: center(item) });
    await frames();
    expect(document.activeElement === t).to.equal(true);
    await sendMouse({ type: 'move', position: [790, 590] }); // pointer is not over the trigger
    await frames();
    expect(shown()).to.equal(false);
  });

  it('programmatic focus within 1 s of a mouse press elsewhere is skipped; Tab focus shows it', async () => {
    const before = mount('<button type="button">trước</button>');
    const t = mount('<button type="button" data-tooltip="Mẹo">x</button>');
    await sendMouse({ type: 'click', position: center(before) });
    t.focus();
    expect(shown()).to.equal(false);
    t.blur();
    before.focus();
    await sendKeys({ press: 'Tab' });
    expect(document.activeElement === t).to.equal(true);
    expect(shown()).to.equal(true);
  });

  it('hover still shows it', async () => {
    const t = mount('<button type="button" data-tooltip="Mẹo">x</button>');
    await sendMouse({ type: 'move', position: center(t) });
    expect(shown()).to.equal(true);
  });

  it('after 1 s the same focus shows it again', async () => {
    const before = mount('<button type="button">trước</button>');
    const t = mount('<button type="button" data-tooltip="Mẹo">x</button>');
    await sendMouse({ type: 'click', position: center(before) });
    const real = Date.now;
    try {
      const base = real();
      Date.now = () => base + 1500;
      t.focus();
    } finally { Date.now = real; }
    expect(shown()).to.equal(true);
  });

  it("pointerFocus = 'show' restores the old behaviour", async () => {
    const before = mount('<button type="button">trước</button>');
    const t = mount('<button type="button" data-tooltip="Mẹo">x</button>');
    TdTooltip.pointerFocus = 'show';
    await sendMouse({ type: 'click', position: center(before) });
    t.focus();
    expect(shown()).to.equal(true);
  });
});
