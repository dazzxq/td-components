import { expect } from '@esm-bundle/chai';
// v0.148.0 (ADR 0054) — the lazy core registry FAILS to load (simulated loader): a server-rendered td-timeline whose icon
// slots hold host core names is not adopted (rendered from nothing: empty + one warning), never adopted unchecked.
import { _setIconLoader, _iconLazyState } from '../icons/icon-runtime.js';

const raf = () => new Promise((r) => requestAnimationFrame(() => r()));
_setIconLoader(() => Promise.reject(new Error('offline')));
const TL = await (await fetch('/test/ssr/fixtures/timeline.html')).text();
const tpl = document.createElement('template');
tpl.innerHTML = TL;
const root = document.createElement('div');
root.append(tpl.content.querySelector('section[data-case="t-basic"]')); // one host: one timeline warning
document.body.appendChild(root);
const host = root.querySelector('section[data-case="t-basic"] > td-timeline');
host.now = new Date('2026-10-05T03:00:00Z');
const box = host.firstElementChild;
const warns = [];
const origWarn = console.warn;
console.warn = (...a) => { warns.push(a.map(String).join(' ')); };
await import('./td-timeline.js');
for (let i = 0; i < 300 && _iconLazyState().status !== 'failed'; i++) await raf();
await raf();
await raf();
console.warn = origWarn;

describe('v0.148.0 strict SSR gate + failed lazy load', () => {
  it('not adopted: rendered (new nodes, no items) + the timeline warning + one icons warning', () => {
    expect(_iconLazyState().status).to.equal('failed');
    expect(host.firstElementChild === box).to.equal(false);
    expect(host.items.length).to.equal(0);
    expect(warns.filter((w) => /does not match timeline@1/.test(w)).length).to.equal(1);
    expect(warns.filter((w) => /registry failed to load/.test(w)).length).to.equal(1);
  });
});
