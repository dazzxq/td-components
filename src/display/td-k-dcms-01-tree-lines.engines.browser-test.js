import { expect } from '@esm-bundle/chai';
import { TdTable } from './td-table.js';
import '../icons/td-icon.js';

// K-DCMS-01 — td-table `tree-lines`: opt-in decorative connector lines (tree + table layout). Chromium, Firefox, WebKit.
// Default (no attribute) = no extra DOM and no positioning change. Geometry is measured through the guide spans (layout
// boxes) and the pseudo-elements' computed style; forced colours are pinned by the node CSS test (cannot be emulated here).
const link = document.createElement('link');
link.rel = 'stylesheet';
link.href = '/td.css';
document.head.appendChild(link);
await new Promise((r) => { link.onload = r; link.onerror = r; });

const raf = () => new Promise((r) => requestAnimationFrame(() => r()));
const frames = async (n = 2) => { for (let i = 0; i < n; i++) await raf(); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function untilMs(fn, ms = 2500) {
  const end = performance.now() + ms;
  while (performance.now() < end) {
    if (fn()) return true;
    await sleep(16);
  }
  return !!fn();
}

const root = document.createElement('div');
document.body.appendChild(root);
afterEach(() => {
  root.innerHTML = '';
  document.dir = '';
});

// Áo › (Áo thun › Cổ tròn), Áo khoác ; Quần › Jeans ; Phụ kiện
const CATS = () => [
  { id: 'ao', name: 'Áo', children: [
    { id: 'thun', name: 'Áo thun', children: [{ id: 'tron', name: 'Cổ tròn' }] },
    { id: 'khoac', name: 'Áo khoác' },
  ] },
  { id: 'quan', name: 'Quần', children: [{ id: 'jeans', name: 'Jeans' }] },
  { id: 'pk', name: 'Phụ kiện' },
];
const COLS = [{ key: 'name', label: 'Tên' }, { key: 'code', label: 'Mã' }];

async function mk(attrs = 'tree tree-lines row-key="id"', { data = CATS(), width = 900, expand = true } = {}) {
  const wrap = document.createElement('div');
  wrap.style.width = `${width}px`;
  wrap.innerHTML = `<td-table ${attrs}></td-table>`;
  root.appendChild(wrap);
  const el = wrap.querySelector('td-table');
  el.columns = COLS;
  el.data = data;
  if (expand) el.expandAll();
  await frames(3);
  return el;
}
const dataTrs = (el) => [...el.querySelectorAll('.td-table__body > tr[data-row-idx]')];
const nameOf = (tr) => {
  let t = '';
  for (const n of tr.querySelector('[data-col="0"]').childNodes) {
    if (n.nodeType === 1 && n.matches('.td-table__cell-label, .td-table__tree-toggle, .td-table__tree-spacer, .td-table__tree-guides')) continue;
    t += n.textContent;
  }
  return t.replace(/\s+/g, ' ').trim();
};
const row = (el, name) => dataTrs(el).find((tr) => nameOf(tr) === name);
const guidesOf = (tr) => tr.querySelector(':scope > td > .td-table__tree-guides');
const kinds = (tr) => {
  const g = guidesOf(tr);
  if (!g) return null;
  return [...g.children].map((s) => (s.className.match(/td-table__tree-guide--(\w+)/) || [, ''])[1]);
};
const px = (v) => parseFloat(v);
const near = (a, b, tol = 1) => Math.abs(a - b) <= tol;

describe('K-DCMS-01 td-table tree-lines', () => {
  it('default: no attribute -> no guide DOM, cells are not repositioned, property false', async () => {
    const el = await mk('tree row-key="id"');
    expect(el.treeLines).to.equal(false);
    expect(el.querySelectorAll('.td-table__tree-guides, .td-table__tree-guide').length).to.equal(0);
    expect(getComputedStyle(row(el, 'Cổ tròn').querySelector('.td-table__cell--tree')).position).to.equal('static');
  });

  it('kinds per row: rails for ancestors with later siblings, tee / elbow for the own connector, none for roots / gaps', async () => {
    const el = await mk();
    expect(el.treeLines).to.equal(true);
    expect(dataTrs(el).map(nameOf)).to.deep.equal(['Áo', 'Áo thun', 'Cổ tròn', 'Áo khoác', 'Quần', 'Jeans', 'Phụ kiện']);
    expect(kinds(row(el, 'Áo'))).to.deep.equal([]); // an open parent: container (stub), no columns
    expect(kinds(row(el, 'Áo thun'))).to.deep.equal(['tee']); // Áo khoác follows
    expect(kinds(row(el, 'Cổ tròn'))).to.deep.equal(['rail', 'elbow']); // Áo thun is not last -> rail in its column
    expect(kinds(row(el, 'Áo khoác'))).to.deep.equal(['elbow']);
    expect(kinds(row(el, 'Quần'))).to.deep.equal([]);
    expect(kinds(row(el, 'Jeans'))).to.deep.equal(['elbow']);
    expect(kinds(row(el, 'Phụ kiện'))).to.equal(null); // a leaf root has nothing to draw
    expect(guidesOf(row(el, 'Cổ tròn')).classList.contains('td-table__tree-guides--leaf')).to.equal(true);
    expect(guidesOf(row(el, 'Áo thun')).classList.contains('td-table__tree-guides--leaf')).to.equal(false);
  });

  it('a gap column when the ancestor is the last child', async () => {
    const el = await mk('tree tree-lines row-key="id"', { data: [
      { id: 'a', name: 'A', children: [{ id: 'b', name: 'B', children: [{ id: 'c', name: 'C', children: [{ id: 'd', name: 'D' }] }] }] },
    ] });
    expect(kinds(row(el, 'D'))).to.deep.equal(['', '', 'elbow']); // B and C are last children: no rails
    expect(kinds(row(el, 'C'))).to.deep.equal(['', 'elbow']);
  });

  it('decorative: aria-hidden, no pointer events, names and text unchanged versus the default', async () => {
    const plain = await mk('tree row-key="id" selectable', {});
    const lines = await mk('tree tree-lines row-key="id" selectable', {});
    for (const g of lines.querySelectorAll('.td-table__tree-guides')) {
      expect(g.getAttribute('aria-hidden')).to.equal('true');
      expect(getComputedStyle(g).pointerEvents).to.equal('none');
      expect(g.textContent).to.equal('');
    }
    const sig = (el) => dataTrs(el).map((tr) => [nameOf(tr), tr.textContent, tr.getAttribute('aria-level'), tr.getAttribute('aria-expanded'),
      tr.querySelector('.td-table__tree-toggle')?.getAttribute('aria-label') ?? null,
      tr.querySelector('.td-table__select')?.getAttribute('aria-label') ?? null]);
    expect(sig(lines)).to.deep.equal(sig(plain));
  });

  it('geometry: every rail / elbow sits on the centre of its ancestor toggle; the arm reaches the child toggle (LTR and RTL)', async () => {
    for (const dir of ['ltr', 'rtl']) {
      document.dir = dir;
      const el = await mk();
      const tron = row(el, 'Cổ tròn');
      const chain = [row(el, 'Áo'), row(el, 'Áo thun')]; // the ancestors of column 0, 1
      const items = [...guidesOf(tron).children];
      expect(items.length).to.equal(2);
      items.forEach((item, j) => {
        const tg = chain[j].querySelector('.td-table__tree-toggle').getBoundingClientRect();
        const T = tg.width;
        const r = item.getBoundingClientRect();
        const lineX = dir === 'rtl' ? r.right - T / 2 : r.left + T / 2;
        expect(near(lineX, tg.left + T / 2), `${dir} column ${j}: line ${lineX} vs toggle centre ${tg.left + T / 2}`).to.equal(true);
        // each column is exactly one indent wide (1.25rem by default)
        expect(near(r.width, 1.25 * px(getComputedStyle(document.documentElement).fontSize))).to.equal(true);
      });
      // 1px lines
      const before = getComputedStyle(items[1], '::before');
      expect(before.borderInlineStartWidth).to.equal('1px');
      const after = getComputedStyle(items[1], '::after');
      expect(after.borderBlockStartWidth).to.equal('1px');
      // the elbow's vertical part stops at the row middle
      const h = items[1].getBoundingClientRect().height;
      expect(near(px(before.height), h / 2, 1.5), `elbow ${before.height} of ${h}`).to.equal(true);
      // the rail runs the full height
      expect(near(px(getComputedStyle(items[0], '::before').height), items[0].getBoundingClientRect().height, 1.5)).to.equal(true);
      // the arm of a leaf's elbow ends inside the row's own toggle slot, never past the text
      const spacer = tron.querySelector('.td-table__tree-spacer').getBoundingClientRect();
      const armX = dir === 'rtl' ? items[1].getBoundingClientRect().right - px(after.left) - px(after.width) : items[1].getBoundingClientRect().left + px(after.left) + px(after.width);
      const slotEnd = dir === 'rtl' ? spacer.left : spacer.right;
      expect(dir === 'rtl' ? armX >= slotEnd - 1 : armX <= slotEnd + 1, `${dir} arm end ${armX} slot end ${slotEnd}`).to.equal(true);
      root.innerHTML = '';
    }
  });

  it('an open parent draws a stub under its toggle; a closed one does not', async () => {
    const el = await mk();
    const open = guidesOf(row(el, 'Áo'));
    const stub = getComputedStyle(open, '::after');
    expect(stub.content).to.not.equal('none');
    expect(stub.borderInlineStartWidth).to.equal('1px');
    el.collapse('ao');
    await frames(2);
    expect(getComputedStyle(guidesOf(row(el, 'Áo')), '::after').content).to.equal('none');
    el.expand('ao');
    await frames(2);
    expect(getComputedStyle(guidesOf(row(el, 'Áo')), '::after').content).to.not.equal('none');
  });

  it('colour: --td-table-tree-line defaults to --td-table-tree-guide and can be set on the host', async () => {
    const el = await mk();
    const item = guidesOf(row(el, 'Áo thun')).firstElementChild;
    const guide = getComputedStyle(el.querySelector('.td-table')).getPropertyValue('--td-table-tree-guide').trim();
    const probe = document.createElement('span');
    probe.style.color = guide;
    root.appendChild(probe);
    const want = getComputedStyle(probe).color;
    probe.remove();
    expect(getComputedStyle(item, '::before').borderInlineStartColor).to.equal(want);
    el.style.setProperty('--td-table-tree-line', 'rgb(255, 0, 0)');
    expect(getComputedStyle(item, '::before').borderInlineStartColor).to.equal('rgb(255, 0, 0)');
    expect(getComputedStyle(item, '::after').borderBlockStartColor).to.equal('rgb(255, 0, 0)');
  });

  it('cards: layout="cards" and a narrow container hide the lines', async () => {
    const cards = await mk('tree tree-lines row-key="id" layout="cards"');
    expect(guidesOf(row(cards, 'Cổ tròn')) !== null).to.equal(true); // present in the DOM...
    expect(getComputedStyle(guidesOf(row(cards, 'Cổ tròn'))).display).to.equal('none'); // ...but not drawn
    root.innerHTML = '';
    const narrow = await mk('tree tree-lines row-key="id"', { width: 400 });
    expect(getComputedStyle(guidesOf(row(narrow, 'Cổ tròn'))).display).to.equal('none');
    root.innerHTML = '';
    const wide = await mk('tree tree-lines row-key="id" layout="table"', { width: 400 });
    expect(getComputedStyle(guidesOf(row(wide, 'Cổ tròn'))).display).to.equal('flex');
  });

  it('runtime: off removes every span, on again brings them back (also via the property)', async () => {
    const el = await mk();
    el.removeAttribute('tree-lines');
    await frames(2);
    expect(el.querySelectorAll('.td-table__tree-guides').length).to.equal(0);
    el.treeLines = true;
    await frames(2);
    expect(kinds(row(el, 'Cổ tròn'))).to.deep.equal(['rail', 'elbow']);
    el.treeLines = false;
    await frames(2);
    expect(el.querySelectorAll('.td-table__tree-guides').length).to.equal(0);
    el.treeLines = true;
    await frames(2);
    expect(kinds(row(el, 'Jeans'))).to.deep.equal(['elbow']);
  });

  it('follows expand / collapse / moveRow / new data', async () => {
    const el = await mk('tree tree-lines row-key="id"', { expand: false });
    expect(el.querySelectorAll('.td-table__tree-guide').length).to.equal(0); // all closed: roots only
    el.expand('ao');
    el.expand('thun');
    await frames(2);
    expect(kinds(row(el, 'Cổ tròn'))).to.deep.equal(['rail', 'elbow']);
    // Áo khoác goes before Áo thun: Áo thun becomes the last child -> the column of Cổ tròn turns into a gap
    expect(el.moveRow('khoac', 'ao', 0)).to.equal(true);
    await frames(2);
    expect(dataTrs(el).map(nameOf).slice(0, 4)).to.deep.equal(['Áo', 'Áo khoác', 'Áo thun', 'Cổ tròn']);
    expect(kinds(row(el, 'Áo khoác'))).to.deep.equal(['tee']);
    expect(kinds(row(el, 'Áo thun'))).to.deep.equal(['elbow']);
    expect(kinds(row(el, 'Cổ tròn'))).to.deep.equal(['', 'elbow']);
    el.collapse('thun');
    await frames(2);
    expect(row(el, 'Cổ tròn')).to.equal(undefined);
    el.data = [{ id: 'x', name: 'X', children: [{ id: 'y', name: 'Y' }] }];
    el.expand('x');
    await frames(3);
    expect(kinds(row(el, 'Y'))).to.deep.equal(['elbow']);
  });

  it('a lazy branch status row ("Đang tải…") carries the connector too', async () => {
    const wrap = document.createElement('div');
    wrap.style.width = '900px';
    wrap.innerHTML = '<td-table tree tree-lines row-key="id"></td-table>';
    root.appendChild(wrap);
    const el = wrap.firstElementChild;
    let release;
    el.loadChildren = () => new Promise((r) => { release = r; });
    el.columns = COLS;
    el.data = [{ id: 'a', name: 'A', hasChildren: true }, { id: 'b', name: 'B' }];
    await frames(3);
    row(el, 'A').querySelector('.td-table__tree-toggle').click();
    expect(await untilMs(() => el.querySelector('.td-table__row--tree-status'))).to.equal(true);
    const st = el.querySelector('.td-table__row--tree-status > .td-table__tree-status > .td-table__tree-guides');
    expect(st !== null).to.equal(true);
    expect([...st.children].map((s) => s.className)).to.deep.equal(['td-table__tree-guide td-table__tree-guide--elbow']);
    expect(st.getAttribute('aria-hidden')).to.equal('true');
    release([{ id: 'a1', name: 'A1' }, { id: 'a2', name: 'A2' }]);
    expect(await untilMs(() => row(el, 'A2'))).to.equal(true);
    await frames(2);
    expect(kinds(row(el, 'A1'))).to.deep.equal(['tee']);
    expect(kinds(row(el, 'A2'))).to.deep.equal(['elbow']);
  });

  it('a pinned (sticky end) tree column keeps its pin; the same column unpinned on a narrow frame is positioned for the guides', async () => {
    const mkSticky = async (width) => {
      const wrap = document.createElement('div');
      wrap.style.width = `${width}px`;
      wrap.innerHTML = '<td-table tree tree-lines row-key="id" tree-column="name" layout="table"></td-table>';
      root.appendChild(wrap);
      const el = wrap.firstElementChild;
      el.columns = [{ key: 'c1', label: 'Mã 1', minWidth: '200px' }, { key: 'c2', label: 'Mã 2', minWidth: '200px' }, { key: 'c3', label: 'Mã 3', minWidth: '200px' },
        { key: 'name', label: 'Tên', sticky: 'end', stickyMax: 0.3, minWidth: '160px' }];
      el.data = CATS();
      el.expandAll();
      await frames(4);
      return el;
    };
    const inside = (el, name) => {
      const tr = dataTrs(el).find((t) => t.querySelector('[data-col="3"]').textContent.includes(name));
      const cell = tr.querySelector('[data-col="3"]');
      const g = guidesOf(tr);
      expect(g !== null, name + ' has guides').to.equal(true);
      const a = cell.getBoundingClientRect();
      const b = g.getBoundingClientRect();
      expect(b.left >= a.left - 1 && b.top >= a.top - 1 && b.bottom <= a.bottom + 2, `guides inside the cell: ${JSON.stringify([a.left, a.top, a.bottom, b.left, b.top, b.bottom])}`).to.equal(true);
      return cell;
    };
    const wide = await mkSticky(900); // ~160-225px of 900 (< 30%): pinned
    expect(wide.querySelector('.td-table').classList.contains('td-table--sticky-end')).to.equal(true);
    expect(getComputedStyle(inside(wide, 'Cổ tròn')).position).to.equal('sticky');
    root.innerHTML = '';
    const narrow = await mkSticky(400); // 160px+ of ~400 (> 30%): unpinned (root modifier dropped, the cell keeps its class)
    expect(narrow.querySelector('.td-table').classList.contains('td-table--sticky-end')).to.equal(false);
    const cell = inside(narrow, 'Cổ tròn');
    expect(cell.classList.contains('td-table__sticky-end')).to.equal(true);
    expect(getComputedStyle(cell).position).to.equal('relative');
  });

  it('a flat table ignores tree-lines (no tree -> nothing drawn)', async () => {
    const el = await mk('tree-lines', { expand: false });
    expect(el.querySelectorAll('.td-table__tree-guides').length).to.equal(0);
  });
});
