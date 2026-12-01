// v0.130.0 (plan docs/internal/plans/v0.130.0-theme-bridge-public.md, dcms2) — every engine: the public
// `./theme-bridge` subpath is the bridge the kit's popups use; a site element attached to <body> takes the scope's
// attribute + semantic tokens, unbridge() removes them, no scope / <html> scope bridges nothing.
import { expect } from '@esm-bundle/chai';
import * as pub from './theme-bridge.js';
import { bridgeTheme as internal, BRIDGE_TOKENS as internalTokens } from './layers.js';

const link = document.createElement('link');
link.rel = 'stylesheet';
link.href = '/td.css';
document.head.appendChild(link);
await new Promise((r) => { link.onload = r; link.onerror = r; });

const inlineTokens = (el) => [...el.style].filter((n) => n.startsWith('--td-') || n === 'color-scheme');
let stage; let bar;
beforeEach(() => {
  stage = document.createElement('section');
  document.body.appendChild(stage);
  bar = document.createElement('div');
  document.body.appendChild(bar);
});
afterEach(() => { stage.remove(); bar.remove(); document.documentElement.removeAttribute('data-td-theme'); });

describe('v0.130.0 — public theme bridge', () => {
  it('(1) the subpath re-exports the internal bridge', () => {
    expect(pub.bridgeTheme === internal).to.equal(true);
    expect(pub.BRIDGE_TOKENS === internalTokens).to.equal(true);
    expect(typeof pub.BRIDGE_TOKENS_VERSION).to.not.equal('undefined');
  });

  it('(2) a body-attached bar opened from a dark section takes the scope; unbridge removes it', () => {
    stage.setAttribute('data-td-theme', 'dark');
    const editor = document.createElement('div');
    stage.appendChild(editor);
    const want = getComputedStyle(stage).getPropertyValue('--td-color-surface').trim();
    const unbridge = pub.bridgeTheme(bar, editor);
    expect(bar.getAttribute('data-td-theme')).to.equal('dark');
    expect(bar.style.getPropertyValue('--td-color-surface').trim()).to.equal(want);
    expect(getComputedStyle(bar).getPropertyValue('--td-color-surface').trim()).to.equal(want);
    expect(inlineTokens(bar).length > 1).to.equal(true);
    unbridge();
    expect(bar.hasAttribute('data-td-theme')).to.equal(false);
    expect(inlineTokens(bar)).to.deep.equal([]);
    unbridge(); // idempotent
    expect(bar.hasAttribute('data-td-theme')).to.equal(false);
  });

  it('(3) no scope, or <html> as the scope, bridges nothing', () => {
    const editor = document.createElement('div');
    stage.appendChild(editor);
    pub.bridgeTheme(bar, editor)();
    expect([bar.hasAttribute('data-td-theme'), inlineTokens(bar).length]).to.deep.equal([false, 0]);
    document.documentElement.setAttribute('data-td-theme', 'dark');
    const u = pub.bridgeTheme(bar, editor);
    expect([bar.hasAttribute('data-td-theme'), inlineTokens(bar).length]).to.deep.equal([false, 0]);
    u();
  });

  it('(4) themeRoot for an element with no anchor', () => {
    stage.setAttribute('data-td-theme', 'dark');
    const u = pub.bridgeTheme(bar, null, { themeRoot: stage });
    expect(bar.getAttribute('data-td-theme')).to.equal('dark');
    u();
    expect(bar.hasAttribute('data-td-theme')).to.equal(false);
  });
});
