import { expect } from '@esm-bundle/chai';
import { sendKeys, sendMouse, resetMouse } from '@web/test-runner-commands';
import { createSortable, TdSortable } from './td-sortable.js';
import '../form/td-dropdown.js';
import { hasActiveAbove } from '../utils/layers.js';

// v0.141.0 (ADR 0052) — createSortable: the public facade over the SortableController for app-owned markup, here the
// dsuite case: an own <table> whose item rows (tr.ds-offer__row) are followed by 0..1 attached error rows
// (tr.ds-offer__row-error, one cell, colspan = table), cells with inputs / td-dropdown, an app <button> handle in the
// first cell. Chromium, Firefox AND WebKit: real keyboard (sendKeys) + real mouse drags (sendMouse).
// DOM nodes are compared as booleans (`a === b`): a failing chai assertion carrying DOM nodes hangs the runner.
const link = document.createElement('link');
link.rel = 'stylesheet';
link.href = '/td.css';
document.head.appendChild(link);
await new Promise((r) => { link.onload = r; link.onerror = r; });

const wait = (ms = 0) => new Promise((r) => setTimeout(r, ms));
const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
const extra = [];
afterEach(async () => {
  await resetMouse();
  extra.splice(0).reverse().forEach((f) => f());
  await wait();
});

const ROWS = [
  { id: 'a', error: true }, { id: 'b' }, { id: 'c', error: true }, { id: 'd' },
];
function rowHTML({ id, error }) {
  return `<tr class="ds-offer__row" data-id="${id}" data-td-sort-label="Dòng ${id}">`
    + `<td><button class="ds-offer__drag" aria-describedby="hint-${id}">≡</button><span id="hint-${id}" hidden>app hint</span></td>`
    + `<td><input class="ds-in" aria-label="Giá ${id}" value="${id}"></td><td><td-dropdown aria-label="Loại ${id}"></td-dropdown></td><td>${id.toUpperCase()}</td></tr>`
    + (error ? `<tr class="ds-offer__row-error" data-err="${id}"><td colspan="4">Lỗi dòng ${id}</td></tr>` : '');
}
/** mount the table at the top-left of the viewport; returns { wrap, table, tbody } */
function mount(rows = ROWS) {
  const wrap = document.createElement('div');
  for (const [k, v] of [['position', 'absolute'], ['top', '0px'], ['left', '0px'], ['width', '600px'], ['background', '#fff'], ['z-index', '1']]) {
    wrap.style.setProperty(k, v);
  }
  wrap.innerHTML = '<button id="outside">ngoài</button><table class="ds-offer"><thead><tr><th>#</th><th>Giá</th><th>Loại</th><th>Tên</th></tr></thead>'
    + `<tbody>${rows.map(rowHTML).join('')}</tbody></table>`;
  document.body.appendChild(wrap);
  extra.push(() => wrap.remove());
  for (const tr of wrap.querySelectorAll('tr')) tr.style.setProperty('height', '40px');
  return { wrap, table: wrap.querySelector('table'), tbody: wrap.querySelector('tbody') };
}
/** createSortable on the fixture with a recorder; destroyed after the test */
function setup(more = {}, rows = ROWS) {
  const m = mount(rows);
  const rec = [];
  const s = createSortable(m.tbody, {
    item: 'tr.ds-offer__row',
    attached: 'tr.ds-offer__row-error',
    handle: 'button.ds-offer__drag',
    onOrderChange: (c) => rec.push({ id: c.item.dataset.id, from: c.from, to: c.to, source: c.source, items: c.items.map((i) => i.dataset.id) }),
    ...more,
  });
  extra.push(() => s.destroy());
  return { ...m, s, rec };
}
const items = (tb) => [...tb.querySelectorAll(':scope > tr.ds-offer__row')];
/** the child sequence: item ids, attached rows as "!<id of the row it belongs to>" */
const seq = (tb) => [...tb.children].filter((r) => !r.classList.contains('td-sortable__placeholder'))
  .map((r) => (r.classList.contains('ds-offer__row-error') ? `!${r.dataset.err}` : r.dataset.id)).join(' ');
const handle = (tb, id) => tb.querySelector(`tr[data-id="${id}"] .ds-offer__drag`);
const liveOf = (table) => table.nextElementSibling?.nextElementSibling;
const center = (el) => { const r = el.getBoundingClientRect(); return [Math.round(r.x + r.width / 2), Math.round(r.y + r.height / 2)]; };
async function mouseDown(at) {
  await sendMouse({ type: 'move', position: at });
  await sendMouse({ type: 'down' });
}
async function mouseTo(from, to, steps = 6) {
  for (let i = 1; i <= steps; i += 1) {
    await sendMouse({ type: 'move', position: [Math.round(from[0] + ((to[0] - from[0]) * i) / steps), Math.round(from[1] + ((to[1] - from[1]) * i) / steps)] });
    await frame();
  }
}
function noTraces(tb) {
  expect(tb.hasAttribute('data-td-dragging'), 'data-td-dragging').to.equal(false);
  expect(!!tb.querySelector('.td-sortable__placeholder'), 'placeholder').to.equal(false);
  expect(!!tb.querySelector('[data-td-sort-state]'), 'state').to.equal(false);
  for (const tr of tb.children) expect(tr.style.getPropertyValue('--_td-sort-y'), 'y').to.equal('');
  expect(hasActiveAbove(-1), 'no layer registration left').to.equal(false);
}

describe('createSortable (v0.141.0): table rows with attached error rows', function () {
  this.timeout(20000); // real mouse drags on three engines at once (WebKit is slow under load)
  it('is exported from the ./sortable module next to TdSortable; bad arguments throw a TypeError', () => {
    expect(typeof createSortable).to.equal('function');
    expect(typeof TdSortable).to.equal('function');
    expect(() => createSortable(null, { item: 'tr', handle: 'button' })).to.throw(TypeError);
    expect(() => createSortable(document.body, { item: '', handle: 'button' })).to.throw(TypeError);
    expect(() => createSortable(document.body, { item: 'tr', handle: '[[' })).to.throw(TypeError);
  });

  it('upgrades the app button (no kit control injected): class, help appended to the app aria-describedby, type, generated name; live + help outside the table', () => {
    const { table, tbody } = setup();
    const h = handle(tbody, 'a');
    expect(h.classList.contains('td-sortable__handle')).to.equal(true);
    expect(h.getAttribute('type')).to.equal('button');
    const desc = h.getAttribute('aria-describedby').split(' ');
    expect(desc[0]).to.equal('hint-a');
    expect(desc.length).to.equal(2);
    const helpEl = document.getElementById(desc[1]);
    expect(!!helpEl && helpEl.hidden && !table.contains(helpEl)).to.equal(true);
    expect(helpEl.textContent).to.equal(TdSortable.labels.help);
    expect(h.getAttribute('aria-label')).to.equal('Sắp xếp Dòng a');
    const handles = [...tbody.querySelectorAll('.td-sortable__handle')];
    expect(handles.length === 4 && handles.every((b) => b.classList.contains('ds-offer__drag'))).to.equal(true, 'no kit button injected');
    const live = liveOf(table);
    expect(live.getAttribute('role')).to.equal('status');
    expect(tbody.getAttribute('data-td-sortable')).to.equal('table');
  });

  it('keeps an app accessible name (aria-label / aria-labelledby)', () => {
    const m = mount();
    handle(m.tbody, 'a').setAttribute('aria-label', 'Kéo dòng A');
    handle(m.tbody, 'b').setAttribute('aria-labelledby', 'hint-b');
    const s = createSortable(m.tbody, { item: 'tr.ds-offer__row', handle: 'button.ds-offer__drag' });
    extra.push(() => s.destroy());
    expect(handle(m.tbody, 'a').getAttribute('aria-label')).to.equal('Kéo dòng A');
    expect(handle(m.tbody, 'b').hasAttribute('aria-label')).to.equal(false);
    s.destroy();
    expect(handle(m.tbody, 'a').getAttribute('aria-label')).to.equal('Kéo dòng A', 'destroy keeps the app name');
  });

  it('keyboard: Space lifts, arrows move the unit (attached row with it), the handle keeps focus, Space drops → ONE onOrderChange; counts exclude attached rows', async () => {
    const { table, tbody, rec } = setup();
    const live = liveOf(table);
    const h = handle(tbody, 'a');
    h.focus();
    await sendKeys({ press: 'Space' });
    expect(tbody.querySelector('tr[data-id="a"]').getAttribute('data-td-sort-state')).to.equal('lifted');
    expect(tbody.querySelector('[data-err="a"]').getAttribute('data-td-sort-state')).to.equal('lifted', 'the attached row is part of the lifted unit');
    expect(live.textContent).to.equal('Đã nhấc Dòng a, vị trí 1 trên 4.');
    await sendKeys({ press: 'ArrowDown' });
    expect(seq(tbody)).to.equal('b a !a c !c d');
    expect(document.activeElement === h).to.equal(true, 'focus stays on the handle');
    await sendKeys({ press: 'ArrowDown' });
    expect(seq(tbody)).to.equal('b c !c a !a d');
    expect(document.activeElement === h).to.equal(true, 'focus stays after several steps');
    expect(live.textContent).to.equal('Dòng a: vị trí 3 trên 4.');
    expect(rec).to.deep.equal([], 'no callback per keyboard step');
    await sendKeys({ press: 'Space' });
    expect(rec).to.deep.equal([{ id: 'a', from: 0, to: 2, source: 'keyboard', items: ['b', 'c', 'a', 'd'] }]);
    expect(live.textContent).to.equal('Đã thả Dòng a ở vị trí 3 trên 4.');
    expect(document.activeElement === h).to.equal(true);
    noTraces(tbody);
  });

  it('Home / End move across units; Escape restores the whole unit, no callback', async () => {
    const { tbody, rec, table } = setup();
    const h = handle(tbody, 'c');
    h.focus();
    await sendKeys({ press: 'Enter' });
    await sendKeys({ press: 'Home' });
    expect(seq(tbody)).to.equal('c !c a !a b d');
    await sendKeys({ press: 'End' });
    expect(seq(tbody)).to.equal('a !a b d c !c');
    expect(document.activeElement === h).to.equal(true);
    await sendKeys({ press: 'Escape' });
    expect(seq(tbody)).to.equal('a !a b c !c d');
    expect(rec).to.deep.equal([]);
    expect(liveOf(table).textContent).to.equal('Đã huỷ, Dòng c về vị trí 3 trên 4.');
    noTraces(tbody);
  });

  it('tap-to-move: click handle A then handle D → A takes D\'s place, one callback', async () => {
    const { tbody, rec } = setup();
    handle(tbody, 'a').click();
    handle(tbody, 'd').click();
    expect(seq(tbody)).to.equal('b c !c d a !a');
    expect(rec.length).to.equal(1);
    expect(rec[0]).to.include({ id: 'a', from: 0, to: 3, source: 'pointer' });
    noTraces(tbody);
  });

  it('focus leaving the lifted handle drops (one callback)', async () => {
    const { tbody, rec, wrap } = setup();
    handle(tbody, 'b').focus();
    await sendKeys({ press: 'Space' });
    await sendKeys({ press: 'ArrowUp' });
    wrap.querySelector('#outside').focus();
    await wait();
    expect(seq(tbody)).to.equal('b a !a c !c d');
    expect(rec.length).to.equal(1);
    expect(rec[0]).to.include({ id: 'b', from: 1, to: 0, source: 'keyboard' });
  });

  it('enabled() false → a handle does nothing (keyboard, click, mouse drag)', async () => {
    let on = false;
    const { tbody, rec } = setup({ enabled: () => on });
    const h = handle(tbody, 'a');
    h.focus();
    await sendKeys({ press: 'Space' });
    expect(!!tbody.querySelector('[data-td-sort-state]')).to.equal(false);
    const from = center(h);
    await mouseDown(from);
    await mouseTo(from, center(handle(tbody, 'd')));
    expect(tbody.hasAttribute('data-td-dragging')).to.equal(false);
    await sendMouse({ type: 'up' });
    await wait(600); // past the click swallow window
    expect(seq(tbody)).to.equal('a !a b c !c d');
    expect(rec).to.deep.equal([]);
    on = true;
    h.focus();
    await sendKeys({ press: 'Space' });
    expect(tbody.querySelector('tr[data-id="a"]').getAttribute('data-td-sort-state')).to.equal('lifted', 'read at every lift');
    await sendKeys({ press: 'Escape' });
  });

  it('enabled() turning false while lifted: arrow, tap-to-move, Space and focus-out cancel (rolled back, no callback)', async () => {
    let on = true;
    const { tbody, rec, wrap } = setup({ enabled: () => on });
    const h = handle(tbody, 'a');
    // arrow after disable
    h.focus();
    await sendKeys({ press: 'Space' });
    await sendKeys({ press: 'ArrowDown' });
    expect(seq(tbody)).to.equal('b a !a c !c d');
    on = false;
    await sendKeys({ press: 'ArrowDown' });
    expect(seq(tbody)).to.equal('a !a b c !c d', 'rolled back, not moved');
    expect(!!tbody.querySelector('[data-td-sort-state]')).to.equal(false);
    // Space drop after disable
    on = true;
    h.focus();
    await sendKeys({ press: 'Space' });
    await sendKeys({ press: 'ArrowDown' });
    on = false;
    await sendKeys({ press: 'Space' });
    expect(seq(tbody)).to.equal('a !a b c !c d');
    // tap-to-move after disable
    on = true;
    h.click();
    on = false;
    handle(tbody, 'd').click();
    expect(seq(tbody)).to.equal('a !a b c !c d');
    // focus-out after disable
    on = true;
    h.focus();
    await sendKeys({ press: 'Space' });
    await sendKeys({ press: 'ArrowDown' });
    on = false;
    wrap.querySelector('#outside').focus();
    await wait();
    expect(seq(tbody)).to.equal('a !a b c !c d');
    expect(rec).to.deep.equal([], 'no callback in any case');
    noTraces(tbody);
  });

  it('an app aria-label / aria-labelledby set after creation wins: sync never overwrites it, destroy never removes it', async () => {
    const { tbody, s } = setup();
    const a = handle(tbody, 'a');
    const b = handle(tbody, 'b');
    expect(a.getAttribute('aria-label')).to.equal('Sắp xếp Dòng a');
    a.setAttribute('aria-label', 'Kéo A');
    b.setAttribute('aria-labelledby', 'hint-b');
    s.refresh();
    tbody.append(tbody.querySelector('tr[data-id="d"]')); // a childList change → sync
    await wait();
    s.refresh();
    expect(a.getAttribute('aria-label')).to.equal('Kéo A');
    expect(b.hasAttribute('aria-label')).to.equal(false, 'a late aria-labelledby drops the generated label');
    s.destroy();
    expect(a.getAttribute('aria-label')).to.equal('Kéo A', 'destroy keeps the app label');
    expect(b.getAttribute('aria-labelledby')).to.equal('hint-b');
    expect(b.hasAttribute('aria-label')).to.equal(false);
  });

  it('a press on an input / td-dropdown in a row never drags', async () => {
    const { tbody, rec } = setup();
    for (const el of [tbody.querySelector('tr[data-id="a"] input'), tbody.querySelector('tr[data-id="a"] td-dropdown')]) {
      const p = center(el);
      await mouseDown(p);
      await mouseTo(p, [p[0], p[1] + 120]);
      expect(tbody.hasAttribute('data-td-dragging')).to.equal(false, el.localName);
      await sendMouse({ type: 'up' });
      await frame();
    }
    await sendKeys({ press: 'Escape' });
    expect(seq(tbody)).to.equal('a !a b c !c d');
    expect(rec).to.deep.equal([]);
  });

  it('mouse drag: item + attached row move together, the placeholder is a tr > td[colspan=4] spanning the table; one callback on drop', async () => {
    const { tbody, rec, table } = setup();
    const a = tbody.querySelector('tr[data-id="a"]');
    const err = tbody.querySelector('[data-err="a"]');
    const gap0 = err.getBoundingClientRect().top - a.getBoundingClientRect().bottom; // border-spacing
    const from = center(handle(tbody, 'a'));
    const target = tbody.querySelector('tr[data-id="d"]');
    const targetBottom = target.getBoundingClientRect().bottom; // before the preview shifts it
    const to = [from[0], center(target)[1]];
    await mouseDown(from);
    await mouseTo(from, to);
    expect(tbody.hasAttribute('data-td-dragging')).to.equal(true);
    expect(a.getAttribute('data-td-sort-state')).to.equal('dragging');
    expect(err.getAttribute('data-td-sort-state')).to.equal('dragging');
    const ya = a.style.getPropertyValue('--_td-sort-y');
    expect(ya).to.not.equal('');
    expect(err.style.getPropertyValue('--_td-sort-y')).to.equal(ya, 'the attached row follows with the item');
    await wait(200);
    const ra = a.getBoundingClientRect();
    const re = err.getBoundingClientRect();
    expect(Math.abs(re.top - ra.bottom - gap0)).to.be.below(1, 'drawn together');
    const ph = tbody.querySelector(':scope > tr.td-sortable__placeholder');
    expect(!!ph && ph.getAttribute('aria-hidden') === 'true').to.equal(true);
    expect(ph.cells.length).to.equal(1);
    expect(ph.cells[0].colSpan).to.equal(4);
    const pr = ph.getBoundingClientRect();
    const tr = tbody.getBoundingClientRect();
    expect(Math.abs(pr.left - tr.left)).to.be.below(2, `placeholder left ${pr.left} vs ${tr.left}`);
    expect(Math.abs(pr.width - tr.width)).to.be.below(2, `placeholder width ${pr.width} vs ${tr.width}`);
    expect(Math.abs(pr.height - (re.bottom - ra.top))).to.be.below(1, `placeholder height ${pr.height} (item + attached)`);
    // the target slot is the last one: the placeholder ends where row d ends
    expect(Math.abs(pr.bottom - targetBottom)).to.be.below(1, `placeholder at the slot (${pr.bottom} vs ${targetBottom})`);
    expect(seq(tbody)).to.equal('a !a b c !c d', 'DOM unchanged while dragging');
    expect(table.rows.length).to.equal(8, 'thead + 6 rows + the placeholder');
    await sendMouse({ type: 'up' });
    await frame();
    expect(seq(tbody)).to.equal('b c !c d a !a');
    expect(rec).to.deep.equal([{ id: 'a', from: 0, to: 3, source: 'pointer', items: ['b', 'c', 'd', 'a'] }]);
    await wait(50);
    noTraces(tbody);
  });

  it('a mouse drag dropped back on its own slot: no callback, nothing moved', async () => {
    const { tbody, rec } = setup();
    const from = center(handle(tbody, 'b'));
    await mouseDown(from);
    await mouseTo(from, [from[0], from[1] + 8]);
    expect(tbody.hasAttribute('data-td-dragging')).to.equal(true);
    await sendMouse({ type: 'up' });
    await frame();
    expect(seq(tbody)).to.equal('a !a b c !c d');
    expect(rec).to.deep.equal([]);
  });

  it('an outside change while lifted (row added; attached row added / removed) cancels: no callback, no rollback', async () => {
    for (const change of [
      (tb) => tb.insertAdjacentHTML('beforeend', rowHTML({ id: 'e' })),
      (tb) => tb.querySelector('tr[data-id="b"]').insertAdjacentHTML('afterend', '<tr class="ds-offer__row-error" data-err="b"><td colspan="4">x</td></tr>'),
      (tb) => tb.querySelector('[data-err="a"]').remove(),
    ]) {
      const { tbody, rec, s } = setup();
      const h = handle(tbody, 'a');
      h.focus();
      await sendKeys({ press: 'Space' });
      await sendKeys({ press: 'ArrowDown' });
      const before = seq(tbody);
      change(tbody);
      await sendKeys({ press: 'ArrowDown' }); // drained before the move: cancelled, this key does nothing
      expect(tbody.querySelector('tr[data-id="a"]').hasAttribute('data-td-sort-state')).to.equal(false);
      await sendKeys({ press: 'Space' }); // a new lift (a fresh gesture), dropped again without moving
      await sendKeys({ press: 'Space' });
      expect(rec).to.deep.equal([]);
      expect(items(tbody).slice(0, 2).map((r) => r.dataset.id)).to.deep.equal(['b', 'a'], `no rollback (${before} → ${seq(tbody)})`);
      s.destroy();
    }
  });

  it('an outside change in a capture pointerup right before the drop cancels: no callback, the facade moves nothing', async () => {
    const { tbody, rec } = setup();
    const from = center(handle(tbody, 'a'));
    await mouseDown(from);
    await mouseTo(from, [from[0], center(tbody.querySelector('tr[data-id="d"]'))[1]]);
    expect(tbody.hasAttribute('data-td-dragging')).to.equal(true);
    const onUp = () => { tbody.querySelector('[data-err="c"]').remove(); };
    window.addEventListener('pointerup', onUp, { capture: true, once: true });
    extra.push(() => window.removeEventListener('pointerup', onUp, { capture: true }));
    await sendMouse({ type: 'up' });
    await frame();
    expect(seq(tbody)).to.equal('a !a b c d');
    expect(rec).to.deep.equal([]);
    noTraces(tbody);
  });

  it('re-rendered rows keep working without re-create (the app rebuilds the tbody after a drop)', async () => {
    const { tbody, rec } = setup({
      onOrderChange: (c) => {
        rec.push(c.items.map((i) => i.dataset.id).join(','));
        const next = c.items.map((i) => ({ id: i.dataset.id, error: i.dataset.id === 'a' }));
        tbody.innerHTML = next.map(rowHTML).join(''); // like dsuite update(next)
        handle(tbody, c.item.dataset.id).focus();
      },
    });
    handle(tbody, 'b').focus();
    await sendKeys({ press: 'Space' });
    await sendKeys({ press: 'ArrowUp' });
    await sendKeys({ press: 'Space' });
    expect(rec).to.deep.equal(['b,a,c,d']);
    await wait();
    const h = handle(tbody, 'd');
    expect(h.classList.contains('td-sortable__handle')).to.equal(true, 'new rows upgraded by the observer');
    expect(h.getAttribute('aria-describedby').split(' ').length).to.equal(2);
    h.focus();
    await sendKeys({ press: 'Space' });
    await sendKeys({ press: 'Home' });
    await sendKeys({ press: 'Space' });
    expect(rec).to.deep.equal(['b,a,c,d', 'd,b,a,c']);
    expect(seq(tbody)).to.equal('d b a !a c');
  });

  it('refresh() upgrades rows added in the same task; cancel() restores a lift', async () => {
    const { tbody, s, rec } = setup();
    tbody.insertAdjacentHTML('beforeend', rowHTML({ id: 'e' }));
    s.refresh();
    expect(handle(tbody, 'e').classList.contains('td-sortable__handle')).to.equal(true);
    handle(tbody, 'e').focus();
    await sendKeys({ press: 'Space' });
    await sendKeys({ press: 'Home' });
    s.cancel();
    expect(seq(tbody)).to.equal('a !a b c !c d e');
    expect(rec).to.deep.equal([]);
    noTraces(tbody);
  });

  it('destroy() removes listeners, the generated help + live region and every facade-owned attribute; app attributes kept', async () => {
    const { table, tbody, s, rec } = setup();
    const after = table.nextElementSibling;
    expect(!!after).to.equal(true);
    const h = handle(tbody, 'a');
    h.focus();
    await sendKeys({ press: 'Space' });
    s.destroy();
    s.destroy(); // idempotent
    noTraces(tbody);
    expect(table.nextElementSibling).to.equal(null, 'help + live removed');
    expect(tbody.hasAttribute('data-td-sortable')).to.equal(false);
    for (const b of tbody.querySelectorAll('.ds-offer__drag')) {
      expect(b.classList.contains('td-sortable__handle')).to.equal(false);
      expect(b.hasAttribute('type')).to.equal(false);
      expect(b.hasAttribute('aria-label')).to.equal(false);
      expect(b.getAttribute('aria-describedby')).to.match(/^hint-[a-d]$/);
    }
    h.focus();
    await sendKeys({ press: 'Space' });
    h.click();
    expect(!!tbody.querySelector('[data-td-sort-state]')).to.equal(false);
    expect(rec).to.deep.equal([]);
  });

  it('a provided live region is used and kept on destroy; labels / nameOf override the texts', async () => {
    const m = mount();
    const live = document.createElement('div');
    live.setAttribute('role', 'status');
    m.wrap.appendChild(live);
    const s = createSortable(m.tbody, {
      item: 'tr.ds-offer__row', attached: 'tr.ds-offer__row-error', handle: 'button.ds-offer__drag', live,
      labels: { lifted: 'Lifted {name} {n}/{count}', handle: 'Move {name}' }, nameOf: (it) => `Row ${it.dataset.id}`,
    });
    extra.push(() => s.destroy());
    expect(handle(m.tbody, 'b').getAttribute('aria-label')).to.equal('Move Row b');
    handle(m.tbody, 'b').focus();
    await sendKeys({ press: 'Space' });
    expect(live.textContent).to.equal('Lifted Row b 2/4');
    await sendKeys({ press: 'Escape' });
    s.destroy();
    expect(live.isConnected).to.equal(true);
  });

  it('a plain list container (ul > li, no attached option) works the same way', async () => {
    const wrap = document.createElement('div');
    wrap.innerHTML = '<ul>' + ['x', 'y', 'z'].map((k) => `<li data-id="${k}"><button class="h">h</button>${k}</li>`).join('') + '</ul>';
    document.body.appendChild(wrap);
    extra.push(() => wrap.remove());
    const ul = wrap.querySelector('ul');
    const rec = [];
    const s = createSortable(ul, { item: 'li', handle: '.h', onOrderChange: (c) => rec.push([c.from, c.to]) });
    extra.push(() => s.destroy());
    expect(ul.getAttribute('data-td-sortable')).to.equal('');
    expect(ul.nextElementSibling?.hidden).to.equal(true, 'help after the list');
    ul.querySelector('li .h').focus();
    await sendKeys({ press: 'Space' });
    await sendKeys({ press: 'End' });
    await sendKeys({ press: 'Space' });
    expect([...ul.children].map((li) => li.dataset.id).join('')).to.equal('yzx');
    expect(rec).to.deep.equal([[0, 2]]);
  });
});
