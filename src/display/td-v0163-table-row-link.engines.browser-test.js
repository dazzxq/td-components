import { expect } from '@esm-bundle/chai';
import { sendKeys } from '@web/test-runner-commands';
import { TdTable } from './td-table.js';

// v0.163.0 (AP-09) — td-table opt-in whole-row link: `rowHref` + ColumnDef `rowLink` → an EMPTY overlay anchor in the link
// cell, named by the cell's content; cancelable `row-link`; modifier clicks untouched; unsafe URLs refused; the row's
// controls (selection, actions, tree toggle, render buttons, pinned column) stay above the overlay; table + card layout;
// sort / page / tree recompute the hrefs; default (unset) = unchanged markup. Hit testing via elementFromPoint (no real
// mouse needed). Chromium, Firefox, WebKit.
const css = document.createElement('link');
css.rel = 'stylesheet';
css.href = '/td.css';
document.head.appendChild(css);
await new Promise((r) => { css.onload = r; css.onerror = r; });

const root = document.createElement('div');
document.body.appendChild(root);
const raf = () => new Promise((r) => requestAnimationFrame(() => r()));
const frames = async (n = 2) => { for (let i = 0; i < n; i++) await raf(); };
const clearHash = () => history.replaceState(null, '', location.pathname + location.search);

const ROWS = [
  { id: 1, name: 'Chuối', qty: 3 },
  { id: 2, name: 'Áo', qty: 1 },
  { id: 3, name: 'Bưởi', qty: 2 },
];
const COLS = () => [
  { key: 'name', label: 'Tên', sortable: true },
  { key: 'qty', label: 'SL', sortable: true },
  { key: 'ops', label: 'Thao tác', actions: [{ id: 'edit', label: 'Sửa' }] },
];
const HREF = (row) => `#rl-${row.id}`;

let warn;
let warned;
beforeEach(() => {
  warned = [];
  warn = console.warn;
  console.warn = (...a) => { warned.push(a.join(' ')); };
});
afterEach(() => {
  console.warn = warn;
  root.innerHTML = '';
  clearHash();
});

async function mk(attrs = 'layout="table"', { columns = COLS(), data = ROWS, rowHref = HREF, width = 720, props = {} } = {}) {
  const wrap = document.createElement('div');
  wrap.style.width = `${width}px`;
  wrap.innerHTML = `<td-table ${attrs}></td-table>`;
  root.appendChild(wrap);
  const el = wrap.querySelector('td-table');
  Object.assign(el, props);
  el.columns = columns;
  el.rowHref = rowHref; // null = never set (the default)
  el.data = data;
  await frames(3);
  return el;
}
const rows = (el) => [...el.querySelectorAll('tbody > tr')];
const linkOf = (tr) => tr.querySelector(':scope > td > .td-table__row-link');
const centre = (node) => {
  const r = node.getBoundingClientRect();
  return [r.left + r.width / 2, r.top + r.height / 2];
};
const hit = (x, y) => document.elementFromPoint(x, y);
const desc = (n) => (n ? `${n.localName}.${[...n.classList].join('.')}` : 'null');
/** Element identity without handing DOM nodes to chai (a failing element diff walks the whole DOM and hangs mocha). */
const same = (got, want, msg) => expect(got === want, `${msg}: got ${desc(got)}, want ${desc(want)}`).to.equal(true);
/** Click with modifiers; a document listener (after the table's) records the outcome and stops any navigation. */
function clickWith(node, init) {
  let prevented = null;
  const rec = (e) => { prevented = e.defaultPrevented; e.preventDefault(); };
  document.addEventListener('click', rec, { once: true });
  node.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, composed: true, button: 0, ...init }));
  document.removeEventListener('click', rec);
  return prevented;
}

describe('v0.163.0 td-table rowHref — markup', () => {
  it('default (rowHref unset): no link class, no anchor; set then cleared → the same markup as never set', async () => {
    const plain = await mk('layout="table"', { rowHref: null });
    const before = plain.querySelector('tbody').innerHTML;
    expect(!plain.querySelector('.td-table__row-link, .td-table__row--link, .td-table__row-link-text')).to.equal(true);
    plain.rowHref = HREF;
    await frames();
    expect(plain.querySelectorAll('.td-table__row--link').length).to.equal(3);
    plain.rowHref = null;
    await frames();
    expect(plain.querySelector('tbody').innerHTML === before, 'markup after clearing rowHref').to.equal(true); // no long-string diff
  });

  it('one empty overlay anchor per row, first child of the first column cell, named by the cell text', async () => {
    const el = await mk();
    for (const [i, tr] of rows(el).entries()) {
      expect(tr.classList.contains('td-table__row--link')).to.equal(true);
      const links = tr.querySelectorAll('a.td-table__row-link');
      expect(links.length).to.equal(1);
      const a = links[0];
      expect(a.parentElement.getAttribute('data-col')).to.equal('0');
      same(a.parentElement.firstElementChild, a, 'first child');
      expect(a.textContent).to.equal('');
      expect(a.childElementCount).to.equal(0);
      expect(a.getAttribute('href')).to.equal(`#rl-${ROWS[i].id}`);
      const named = document.getElementById(a.getAttribute('aria-labelledby'));
      expect(named.classList.contains('td-table__row-link-text')).to.equal(true);
      same(named.parentElement, a.parentElement, 'named parent');
      expect(named.textContent).to.equal(ROWS[i].name);
    }
    expect(el.querySelector('table').getAttribute('role')).to.equal('table');
    expect(rows(el)[0].getAttribute('role')).to.equal('row');
  });

  it('ColumnDef rowLink picks the link cell; render output is wrapped (not altered) and names the link', async () => {
    const cols = [
      { key: 'id', label: 'ID' },
      { key: 'name', label: 'Tên', rowLink: true, render: (r) => { const b = document.createElement('b'); b.textContent = r.name; return b; } },
    ];
    const el = await mk('layout="table"', { columns: cols });
    const a = linkOf(rows(el)[1]);
    expect(a.parentElement.getAttribute('data-col')).to.equal('1');
    const named = document.getElementById(a.getAttribute('aria-labelledby'));
    expect(named.querySelector('b').textContent).to.equal('Áo');
  });

  it('ellipsis cell: the truncate div carries the id', async () => {
    const el = await mk('layout="table"', { columns: [{ key: 'name', label: 'Tên', ellipsis: true }, { key: 'qty', label: 'SL' }] });
    const a = linkOf(rows(el)[0]);
    const named = document.getElementById(a.getAttribute('aria-labelledby'));
    expect(named.classList.contains('td-table__truncate')).to.equal(true);
    expect(named.textContent).to.equal('Chuối');
  });

  it('empty cell text → aria-label = labels.rowLink ({n} = rowIndex + 1), overridable', async () => {
    const data = [{ id: 1, name: '', qty: 1 }, { id: 2, name: 'B', qty: 2 }];
    let el = await mk('layout="table"', { data });
    let a = linkOf(rows(el)[0]);
    expect(a.hasAttribute('aria-labelledby')).to.equal(false);
    expect(a.getAttribute('aria-label')).to.equal('Mở dòng 1');
    expect(linkOf(rows(el)[1]).hasAttribute('aria-label')).to.equal(false);
    const orig = TdTable.labels.rowLink;
    TdTable.labels.rowLink = 'Open row {n}';
    try {
      root.innerHTML = '';
      el = await mk('layout="table"', { data });
      a = linkOf(rows(el)[0]);
      expect(a.getAttribute('aria-label')).to.equal('Open row 1');
    } finally {
      TdTable.labels.rowLink = orig;
    }
  });

  it('URL policy: javascript: / data: / non-string / throw → no link for that row (fail closed, one warning each); null / "" silent', async () => {
    const data = [1, 2, 3, 4, 5, 6, 7].map((id) => ({ id, name: `R${id}`, qty: id }));
    const out = { 1: 'javascript:alert(1)', 2: 'data:text/html,x', 3: 42, 4: null, 5: '', 6: '/san-pham/6', 7: 'https://example.com/7' };
    const el = await mk('layout="table" per-page="20"', { data, rowHref: (r) => out[r.id] });
    const has = rows(el).map((tr) => !!linkOf(tr));
    expect(has).to.deep.equal([false, false, false, false, false, true, true]);
    expect(linkOf(rows(el)[5]).getAttribute('href')).to.equal('/san-pham/6');
    expect(rows(el)[0].classList.contains('td-table__row--link')).to.equal(false);
    expect(warned.filter((w) => w.includes('not allowed')).length).to.equal(1);
    expect(warned.filter((w) => w.includes('must return a string')).length).to.equal(1);
    warned = [];
    el.rowHref = () => { throw new Error('boom'); };
    await frames();
    expect(!el.querySelector('.td-table__row-link')).to.equal(true);
    expect(warned.filter((w) => w.includes('rowHref threw')).length).to.equal(1);
  });

  it('a non-function rowHref → null + one warning', async () => {
    const el = await mk('layout="table"', { rowHref: 'nope' });
    expect(el.rowHref === null).to.equal(true);
    expect(!el.querySelector('.td-table__row-link')).to.equal(true);
    expect(warned.some((w) => w.includes('rowHref'))).to.equal(true);
  });

  it('update({ rowHref }) sets it too', async () => {
    const el = await mk('layout="table"', { rowHref: null });
    el.update({ rowHref: HREF });
    await frames();
    expect(el.querySelectorAll('.td-table__row-link').length).to.equal(3);
  });

  it('hiding the link column moves the link to the next visible column', async () => {
    const cols = [{ key: 'name', label: 'Tên', hideable: true }, { key: 'qty', label: 'SL' }];
    const el = await mk('layout="table"', { columns: cols });
    expect(linkOf(rows(el)[0]).parentElement.getAttribute('data-col')).to.equal('0');
    el.hiddenColumns = ['name'];
    await frames();
    expect(linkOf(rows(el)[0]).parentElement.getAttribute('data-col')).to.equal('1');
  });
});

describe('v0.163.0 td-table rowHref — row-link event', () => {
  it('click: row-link { id, row, rowIndex, href } then navigation (not canceled)', async () => {
    const el = await mk('layout="table"', { props: { rowKey: (r) => r.id } });
    const got = [];
    el.addEventListener('row-link', (e) => got.push(e));
    linkOf(rows(el)[1]).click();
    await frames();
    expect(got.length).to.equal(1);
    const e = got[0];
    expect(e.bubbles && e.cancelable && e.composed).to.equal(true);
    expect(e.detail).to.deep.equal({ id: 2, row: ROWS[1], rowIndex: 1, href: '#rl-2' });
    expect(location.hash).to.equal('#rl-2');
  });

  it('canceled → no navigation; id null without a row key', async () => {
    const el = await mk();
    let detail = null;
    el.addEventListener('row-link', (e) => { detail = e.detail; e.preventDefault(); });
    linkOf(rows(el)[0]).click();
    await frames();
    expect(detail.id).to.equal(null);
    expect(location.hash).to.equal('');
  });

  it('modifier / non-primary clicks: no event, not prevented (browser default)', async () => {
    const el = await mk();
    let n = 0;
    el.addEventListener('row-link', () => { n += 1; });
    const a = linkOf(rows(el)[0]);
    for (const init of [{ ctrlKey: true }, { metaKey: true }, { shiftKey: true }, { altKey: true }, { button: 1 }]) {
      expect(clickWith(a, init), JSON.stringify(init)).to.equal(false);
    }
    expect(n).to.equal(0);
    expect(clickWith(a, {})).to.equal(false); // plain click: event, not canceled by the listener
    expect(n).to.equal(1);
  });

  it('Enter on the focused link fires row-link (keyboard reaches it with Tab)', async () => {
    const el = await mk('layout="table" hide-single-page', { columns: [{ key: 'name', label: 'Tên' }, { key: 'qty', label: 'SL' }] });
    let detail = null;
    el.addEventListener('row-link', (e) => { detail = e.detail; e.preventDefault(); });
    const before = document.createElement('button');
    before.textContent = 'trước';
    root.prepend(before);
    before.focus();
    const a = linkOf(rows(el)[0]);
    expect(a.tabIndex).to.equal(0);
    // WebKit (macOS default) does not Tab to links (Option+Tab does): the platform rule, not the table's
    const webkit = /AppleWebKit/.test(navigator.userAgent) && !/Chrome|Chromium/.test(navigator.userAgent);
    if (webkit) a.focus();
    else await sendKeys({ press: 'Tab' });
    same(document.activeElement, a, 'Tab target');
    await sendKeys({ press: 'Enter' });
    expect(detail && detail.rowIndex).to.equal(0);
  });

  it('sorting / paging recompute the hrefs; rowIndex = index in the current page', async () => {
    const data = [1, 2, 3, 4, 5].map((id) => ({ id, name: `N${6 - id}`, qty: id }));
    const seen = [];
    const el = await mk('layout="table" per-page="2"', { data, rowHref: (r, i) => { seen.push(i); return `#p-${r.id}`; } });
    expect(rows(el).map((tr) => linkOf(tr).getAttribute('href'))).to.deep.equal(['#p-1', '#p-2']);
    el.querySelector('[data-sort-col="0"]').click(); // name asc: N1 (id 5) first
    await frames();
    expect(rows(el).map((tr) => linkOf(tr).getAttribute('href'))).to.deep.equal(['#p-5', '#p-4']);
    el.setPage(2);
    await frames();
    expect(rows(el).map((tr) => linkOf(tr).getAttribute('href'))).to.deep.equal(['#p-3', '#p-2']);
    let detail = null;
    el.addEventListener('row-link', (e) => { detail = e.detail; e.preventDefault(); });
    linkOf(rows(el)[1]).click();
    expect(detail.rowIndex).to.equal(1);
    expect(detail.row.id).to.equal(2);
    expect(seen.every((i) => i === 0 || i === 1)).to.equal(true);
  });

  it('tree rows: every data row links (also rows shown by expand), id = the row key', async () => {
    const data = [{ id: 'a', name: 'Gốc', qty: 1, children: [{ id: 'a1', name: 'Con', qty: 2 }] }];
    const el = await mk('layout="table" tree row-key="id"', { data, columns: [{ key: 'name', label: 'Tên' }, { key: 'qty', label: 'SL' }] });
    expect(rows(el).length).to.equal(1);
    const toggle = el.querySelector('.td-table__tree-toggle');
    expect(toggle.parentElement.firstElementChild.classList.contains('td-table__row-link')).to.equal(true);
    // the toggle is above the overlay: clicking it expands, no row-link
    let detail = null;
    el.addEventListener('row-link', (e) => { detail = e.detail; e.preventDefault(); });
    const [tx, ty] = centre(toggle);
    same(hit(tx, ty).closest('.td-table__tree-toggle'), toggle, 'toggle hit');
    toggle.click();
    await frames(3);
    expect(rows(el).length).to.equal(2);
    expect(detail === null).to.equal(true);
    const child = linkOf(rows(el)[1]);
    expect(child.getAttribute('href')).to.equal('#rl-a1');
    child.click();
    expect(detail).to.deep.include({ id: 'a1', rowIndex: 1, href: '#rl-a1' });
  });

  it('tree expand / collapse: rows kept but shifted get a recomputed href + renumbered fallback name; a link that goes / comes re-renders', async () => {
    const data = [
      { id: 'a', name: 'Gốc', qty: 1, children: [{ id: 'a1', name: 'Con', qty: 2 }] },
      { id: 'b', name: '', qty: 3 },
      { id: 'c', name: 'Ba', qty: 4 },
    ];
    // index-dependent: page index 3 has no link
    const rowHref = (row, ri) => (ri === 3 ? null : `#i-${ri}-${row.id}`);
    const el = await mk('layout="table" tree row-key="id"', { data, rowHref, columns: [{ key: 'name', label: 'Tên' }, { key: 'qty', label: 'SL' }] });
    expect(rows(el).map((tr) => linkOf(tr)?.getAttribute('href') ?? null)).to.deep.equal(['#i-0-a', '#i-1-b', '#i-2-c']);
    expect(linkOf(rows(el)[1]).getAttribute('aria-label')).to.equal('Mở dòng 2');
    el.querySelector('.td-table__tree-toggle').click();
    await frames(3);
    expect(rows(el).map((tr) => linkOf(tr)?.getAttribute('href') ?? null)).to.deep.equal(['#i-0-a', '#i-1-a1', '#i-2-b', null]);
    expect(linkOf(rows(el)[2]).getAttribute('aria-label')).to.equal('Mở dòng 3');
    expect(rows(el)[3].classList.contains('td-table__row--link')).to.equal(false);
    el.querySelector('.td-table__tree-toggle').click();
    await frames(3);
    expect(rows(el).map((tr) => linkOf(tr)?.getAttribute('href') ?? null)).to.deep.equal(['#i-0-a', '#i-1-b', '#i-2-c']);
    expect(linkOf(rows(el)[1]).getAttribute('aria-label')).to.equal('Mở dòng 2');
    expect(rows(el)[2].classList.contains('td-table__row--link')).to.equal(true);
  });
});

describe('v0.163.0 td-table rowHref — hit testing (controls above the overlay)', () => {
  for (const layout of ['table', 'cards']) {
    it(`${layout}: the overlay covers the row; selection + action buttons stay clickable and never fire row-link`, async () => {
      const el = await mk(`layout="${layout}" selectable="multiple"`, { props: { rowKey: (r) => r.id }, width: layout === 'cards' ? 360 : 720 });
      const tr = rows(el)[0];
      const a = linkOf(tr);
      const qty = tr.querySelector('[data-col="1"]');
      const [qx, qy] = centre(qty);
      same(hit(qx, qy), a, 'secondary cell hit');
      const sel = tr.querySelector('.td-table__select');
      const [sx, sy] = centre(sel);
      same(hit(sx, sy)?.closest('.td-table__select'), sel, 'checkbox hit');
      const act = tr.querySelector('.td-table__action');
      const [ax, ay] = centre(act);
      same(hit(ax, ay)?.closest('.td-table__action'), act, 'action hit');
      let links = 0;
      let actions = 0;
      el.addEventListener('row-link', (e) => { links += 1; e.preventDefault(); });
      el.addEventListener('row-action', () => { actions += 1; });
      sel.click();
      act.click();
      expect(links).to.equal(0);
      expect(actions).to.equal(1);
      expect(el.selectedKeys).to.deep.equal([1]);
      // a row-link click does not toggle selection
      a.click();
      expect(links).to.equal(1);
      expect(el.selectedKeys).to.deep.equal([1]);
      // the overlay stays inside its own row
      const next = rows(el)[1].querySelector('[data-col="1"]');
      const [nx, ny] = centre(next);
      same(hit(nx, ny), linkOf(rows(el)[1]), 'next row hit');
    });
  }

  it('pinned column (sticky: end): its empty area opens the link, its button keeps the click', async () => {
    const cols = [
      { key: 'name', label: 'Tên', minWidth: '260px' },
      { key: 'qty', label: 'SL', minWidth: '260px' },
      { key: 'x', label: 'X', minWidth: '260px' },
      { key: 'ops', label: 'Mở', minWidth: '160px', sticky: 'end', render: () => { const b = document.createElement('button'); b.type = 'button'; b.className = 'probe'; b.textContent = 'Nút'; return b; } },
    ];
    const el = await mk('layout="table"', { columns: cols, width: 560 });
    expect(el.querySelector('.td-table').classList.contains('td-table--sticky-end')).to.equal(true);
    const tr = rows(el)[0];
    const cell = tr.querySelector('td.td-table__sticky-end');
    const probe = cell.querySelector('.probe');
    const [px, py] = centre(probe);
    same(hit(px, py), probe, 'pinned button hit');
    const cr = cell.getBoundingClientRect();
    const pr = probe.getBoundingClientRect();
    same(hit((cr.right + pr.right) / 2, py), linkOf(tr), 'pinned empty area hit');
  });
});
