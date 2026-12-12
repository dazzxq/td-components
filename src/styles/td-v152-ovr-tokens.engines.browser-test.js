import { expect } from '@esm-bundle/chai';
import { sendMouse, sendKeys, resetMouse, emulateMedia } from '@web/test-runner-commands';

// v0.152.0 (K-OVR-1 / 6 / 7) — generic opt-in hooks, defaults unchanged. Chromium / Firefox / WebKit.
//  - --td-inline-link-{decoration,hover-decoration,hover-fg} on every kit inline link;
//  - --td-action-btn-{bg,border,shadow} on td-action-button's resting surface;
//  - --td-media-field-frame-bg on the td-media-field frame.
const link = document.createElement('link');
link.rel = 'stylesheet';
link.href = '/td.css';
document.head.appendChild(link);
await new Promise((r) => { link.onload = r; link.onerror = r; });

const wait = (ms = 0) => new Promise((r) => setTimeout(r, ms));
const extra = [];
afterEach(async () => { extra.splice(0).forEach((f) => f()); await resetMouse(); await emulateMedia({ reducedMotion: 'no-preference' }); });
const cs = (el) => getComputedStyle(el);

function mount(markup, style = '') {
  const wrap = document.createElement('div');
  wrap.innerHTML = markup;
  if (style) wrap.setAttribute('data-test-vars', '');
  document.body.appendChild(wrap);
  // CSSOM (no style="" attribute: the page runs under the same rules as the kit)
  for (const decl of style.split(';').map((s) => s.trim()).filter(Boolean)) {
    const i = decl.indexOf(':');
    wrap.style.setProperty(decl.slice(0, i).trim(), decl.slice(i + 1).trim());
  }
  extra.push(() => wrap.remove());
  return wrap;
}
async function hover(el) {
  const r = el.getBoundingClientRect();
  await sendMouse({ type: 'move', position: [Math.round(r.left + r.width / 2), Math.round(r.top + r.height / 2)] });
  await wait(30);
}

// [name, markup, the link selector, the colour the link has at rest]
const LINKS = {
  hint: ['<td-hint><a href="#x">link</a></td-hint>', 'a'],
  settingRow: ['<div class="td-setting-row__hint"><a href="#x">link</a></div>', 'a'],
  formSummary: ['<div class="td-form-summary"><button type="button" class="td-form-summary__link">link</button></div>', 'button'],
  hovercard: ['<div class="td-hovercard"><a href="#x">link</a></div>', 'a'],
  timelineTitle: ['<a class="td-timeline__title" href="#x">link</a>', 'a'],
  timelineActor: ['<a class="td-timeline__actor" href="#x">link</a>', 'a'],
  mediaPickerUsage: ['<ul><li><a class="td-media-picker__usage" href="#x">link</a></li></ul>', 'a'],
};

describe('v0.152.0 inline link hooks (K-OVR-1)', () => {
  for (const [name, [markup, sel]] of Object.entries(LINKS)) {
    it(name + ': default = underlined, hover keeps the underline and the colour (unchanged)', async () => {
      const wrap = mount(markup);
      const a = wrap.querySelector(sel);
      const rest = cs(a);
      expect(rest.textDecorationLine).to.equal('underline');
      const colour = rest.color;
      await hover(a);
      expect(cs(a).textDecorationLine).to.equal('underline');
      expect(cs(a).color).to.equal(colour);
    });

    it(name + ': --td-inline-link-decoration: none removes the underline; hover-decoration + hover-fg bring it back with a colour', async () => {
      const wrap = mount(markup, '--td-inline-link-decoration: none; --td-inline-link-hover-decoration: underline; --td-inline-link-hover-fg: rgb(1, 2, 3)');
      const a = wrap.querySelector(sel);
      expect(cs(a).textDecorationLine).to.equal('none');
      await hover(a);
      expect(cs(a).textDecorationLine).to.equal('underline');
      expect(cs(a).color).to.equal('rgb(1, 2, 3)');
    });

    it(name + ': decoration none alone → hover stays none; hover colour untouched', async () => {
      const wrap = mount(markup, '--td-inline-link-decoration: none');
      const a = wrap.querySelector(sel);
      const colour = cs(a).color;
      await hover(a);
      expect(cs(a).textDecorationLine).to.equal('none');
      expect(cs(a).color).to.equal(colour);
    });
  }

  it('a link-button inside a hovercard keeps its own text-decoration: none', () => {
    const wrap = mount('<div class="td-hovercard"><a class="td-btn td-btn--primary td-btn--md" href="#x">Mở</a></div>');
    expect(cs(wrap.querySelector('a')).textDecorationLine).to.equal('none');
  });
});

// v0.154.0 (K-OVR-1b): --td-inline-link-focus-fg + --td-inline-link-transition
async function keyboardFocus(a) {
  a.blur();
  document.body.focus();
  await sendKeys({ press: 'Tab' });
  expect(document.activeElement, 'Tab reaches the link').to.equal(a);
  expect(a.matches(':focus-visible'), ':focus-visible').to.equal(true);
}

describe('v0.154.0 inline link focus + transition hooks (K-OVR-1b)', () => {
  for (const [name, [markup, sel]] of Object.entries(LINKS)) {
    it(name + ': default focus-visible colour = resting colour, no transition (unchanged)', async () => {
      const wrap = mount(markup);
      const a = wrap.querySelector(sel);
      const rest = cs(a).color;
      expect(cs(a).transitionDuration).to.equal('0s');
      await keyboardFocus(a);
      expect(cs(a).color).to.equal(rest);
    });

    it(name + ': --td-inline-link-focus-fg colours keyboard focus', async () => {
      const wrap = mount(markup, '--td-inline-link-focus-fg: rgb(4, 5, 6)');
      const a = wrap.querySelector(sel);
      await keyboardFocus(a);
      expect(cs(a).color).to.equal('rgb(4, 5, 6)');
    });

    it(name + ': --td-inline-link-hover-fg alone also colours keyboard focus; focus-fg wins over it', async () => {
      const wrap = mount(markup, '--td-inline-link-hover-fg: rgb(1, 2, 3)');
      const a = wrap.querySelector(sel);
      await keyboardFocus(a);
      expect(cs(a).color).to.equal('rgb(1, 2, 3)');
      wrap.style.setProperty('--td-inline-link-focus-fg', 'rgb(7, 8, 9)');
      expect(cs(a).color).to.equal('rgb(7, 8, 9)');
    });

    it(name + ': --td-inline-link-transition applies, and not under prefers-reduced-motion: reduce', async () => {
      const wrap = mount(markup, '--td-inline-link-transition: color 200ms linear');
      const a = wrap.querySelector(sel);
      expect(cs(a).transitionDuration).to.equal('0.2s');
      await emulateMedia({ reducedMotion: 'reduce' });
      expect(cs(a).transitionDuration).to.equal('0s');
    });
  }
});

describe('v0.152.0 td-action-button surface hooks (K-OVR-6)', () => {
  const BTN = '<button type="button" class="td-btn td-btn--action td-btn--md" aria-label="x"><span class="td-btn__label"></span></button>';

  it('default: transparent fill, transparent border, no shadow (unchanged)', () => {
    const b = mount(BTN).querySelector('button');
    expect(cs(b).backgroundColor).to.equal('rgba(0, 0, 0, 0)');
    expect(cs(b).borderTopColor).to.equal('rgba(0, 0, 0, 0)');
    expect(cs(b).boxShadow).to.equal('none');
  });

  it('--td-action-btn-bg / -border / -shadow set the resting surface, disabled keeps it', () => {
    const wrap = mount(BTN, '--td-action-btn-bg: rgb(255, 255, 255); --td-action-btn-border: rgb(10, 20, 30); --td-action-btn-shadow: 0 1px 2px rgb(0, 0, 0)');
    const b = wrap.querySelector('button');
    expect(cs(b).backgroundColor).to.equal('rgb(255, 255, 255)');
    expect(cs(b).borderTopColor).to.equal('rgb(10, 20, 30)');
    expect(cs(b).boxShadow).to.not.equal('none');
    b.disabled = true;
    expect(cs(b).backgroundColor).to.equal('rgb(255, 255, 255)');
    expect(cs(b).borderTopColor).to.equal('rgb(10, 20, 30)');
  });
});

describe('v0.152.0 td-media-field frame background (K-OVR-7)', () => {
  const FRAME = (s) => '<div class="td-media-field__frame" data-state="' + s + '"></div>';
  const surface = () => {
    const probe = mount('<div></div>').firstChild;
    probe.style.setProperty('background-color', 'var(--td-color-surface)');
    const s = cs(probe).backgroundColor;
    probe.style.setProperty('background-color', 'var(--td-color-surface-muted)');
    return [s, cs(probe).backgroundColor];
  };

  it('default: filled = surface, empty = surface-muted (unchanged)', () => {
    const [surfaceBg, mutedBg] = surface();
    const wrap = mount(FRAME('filled') + FRAME('empty'));
    const [filled, empty] = wrap.querySelectorAll('.td-media-field__frame');
    expect(cs(filled).backgroundColor).to.equal(surfaceBg);
    expect(cs(empty).backgroundColor).to.equal(mutedBg);
  });

  it('--td-media-field-frame-bg overrides both states, on the field or an ancestor', () => {
    const wrap = mount(FRAME('filled') + FRAME('empty'), '--td-media-field-frame-bg: rgb(4, 5, 6)');
    for (const f of wrap.querySelectorAll('.td-media-field__frame')) expect(cs(f).backgroundColor).to.equal('rgb(4, 5, 6)');
  });
});
