import { expect } from '@esm-bundle/chai';
// DOM nodes are compared as booleans (`a === b`): a failing chai assertion carrying DOM nodes hangs the runner.
// v0.148.0 (ADR 0054) — server-rendered td-timeline / td-steps on a page WITHOUT ./icons (no barrel): the timeline's
// item icons (plus / send / pencil) are host names its module does not draw, so the strict SSR gate (ADR 0012, review
// ISSUE-1) waits for the ONE lazy core registry load and runs the SAME exact comparison again → adopted in place, state
// from before the upgrade kept. Tampered icon markup is still refused after the load. td-steps draws only its own icons
// (check / error, in its uses module) → adopted at once. Chromium, Firefox, WebKit; src and dist (TD_DIST=1).
import { _iconLazyState } from '../icons/icon-runtime.js';

const link = document.createElement('link');
link.rel = 'stylesheet';
link.href = '/td.css';
document.head.appendChild(link);
await new Promise((r) => { link.onload = r; link.onerror = r; });

const raf = () => new Promise((r) => requestAnimationFrame(() => r()));
async function until(cond, ms = 8000) {
  const end = performance.now() + ms;
  while (performance.now() < end) { if (cond()) return true; await raf(); }
  return cond();
}

const TL = await (await fetch('/test/ssr/fixtures/timeline.html')).text();
const ST = await (await fetch('/test/ssr/fixtures/steps.html')).text();
const root = document.createElement('div');
root.style.width = '720px';
root.innerHTML = TL + ST;
document.body.appendChild(root);
const tl = (id) => root.querySelector(`section[data-case="${id}"] > td-timeline`);
const st = (id) => root.querySelector(`section[data-case="${id}"] > td-steps`);
for (const id of ['t-basic', 't-details']) tl(id).now = new Date('2026-10-05T03:00:00Z');

// tampered icon slots (the ISSUE-1 cases of td-timeline.ssr.engines.browser-test.js), no facade on this page
const basicHtml = tl('t-basic').outerHTML;
const tamper = document.createElement('div');
tamper.innerHTML = [
  basicHtml.replace(/(data-icon="plus"[^>]*>)/, '$1<circle cx="1" cy="1" r="1"></circle>').replace('<td-timeline ', '<td-timeline id="mm-icon-child" '),
  basicHtml.replace(/(data-icon="plus"[^>]*>)<path d="[^"]*"/, '$1<path d="M0 0h24"').replace('<td-timeline ', '<td-timeline id="mm-icon-path" '),
].join('');
document.body.appendChild(tamper);
for (const id of ['mm-icon-child', 'mm-icon-path']) document.getElementById(id).now = new Date('2026-10-05T03:00:00Z');

// the user opens a closed details panel before the module loads
const userOpened = tl('t-details').querySelector('li[data-id="d2"] details');
const wasClosed = !userOpened.open;
userOpened.querySelector('summary').click();
await new Promise((r) => setTimeout(r, 0));

const keep = (host) => ({ box: host.firstElementChild, lis: [...host.querySelectorAll('li')], svgs: [...host.querySelectorAll('svg')] });
const before = { basic: keep(tl('t-basic')), details: keep(tl('t-details')), steps: keep(st('s-basic')),
  child: keep(document.getElementById('mm-icon-child')), path: keep(document.getElementById('mm-icon-path')) };

const warns = [];
const origWarn = console.warn;
console.warn = (...a) => { warns.push(a.map(String).join(' ')); };
await import('./td-timeline.js');
await import('./td-steps.js');
const deferred = { basicStillMarked: tl('t-basic').getAttribute('data-td-ssr'), status: _iconLazyState().status };
await until(() => _iconLazyState().status === 'loaded');
await raf();
await raf();
console.warn = origWarn;
const same = (a, b) => a.length === b.length && a.every((n, i) => n === b[i]);

describe('v0.148.0 strict SSR gate waits for the lazy core icons (no ./icons on the page)', () => {
  it('the decision was deferred: the timeline needed the lazy registry (host icon names)', () => {
    expect(deferred.basicStillMarked).to.equal(null); // the marker is consumed at once, as before
    expect(_iconLazyState().requested).to.include.members(['plus', 'send', 'pencil']);
    expect(_iconLazyState().pending).to.equal(0);
  });

  it('t-basic / t-details: adopted in place after the load (same box, li and svg nodes)', () => {
    for (const [id, b] of [['t-basic', before.basic], ['t-details', before.details]]) {
      const host = tl(id);
      expect(host.firstElementChild === b.box, `${id} box kept`).to.equal(true);
      expect(same([...host.querySelectorAll('li')], b.lis), `${id} li kept`).to.equal(true);
      // (the icon slots are refilled by the bind step, as on every adoption since 0.45.0: same name, full geometry)
      for (const svg of host.querySelectorAll('.td-timeline__icon svg')) expect(svg.childElementCount, id).to.be.greaterThan(0);
    }
  });

  it('the details panel the user opened before the upgrade stays open and reads back as expanded; the timeline is live', async () => {
    expect(wasClosed).to.equal(true);
    const host = tl('t-details');
    expect(host.querySelector('li[data-id="d2"] details').open).to.equal(true);
    expect(host.items.find((i) => i.id === 'd2').expanded).to.equal(true);
  });

  it('td-steps (own icons only): adopted at once, same nodes', () => {
    const host = st('s-basic');
    expect(host.firstElementChild === before.steps.box, warns.join(' | ')).to.equal(true);
    expect(same([...host.querySelectorAll('li')], before.steps.lis)).to.equal(true);
  });

  it('tampered icon slots are still refused after the load: rendered empty + the warning', () => {
    for (const [id, b] of [['mm-icon-child', before.child], ['mm-icon-path', before.path]]) {
      const host = document.getElementById(id);
      expect(host.firstElementChild === b.box, `${id} not adopted`).to.equal(false);
      expect(host.items.length, id).to.equal(0);
    }
    expect(warns.filter((w) => /does not match timeline@1/.test(w)).length).to.equal(2);
  });
});
