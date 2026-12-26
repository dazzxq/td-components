import { expect } from '@esm-bundle/chai';
import * as KIT from '../../index.js';

// v0.54.1 — a property assigned while the element is NOT yet
// upgraded (clone of <template> content, createElement before define, a DOMParser document) is an own data property
// that shadows the class accessor. It must reach the setter when the element upgrades + connects — for EVERY public
// setter of EVERY kit element, in Chromium, Firefox and WebKit. DOM nodes are compared as booleans (a failing chai
// assertion carrying DOM nodes hangs the runner).
const link = document.createElement('link');
link.rel = 'stylesheet';
link.href = '/td.css';
document.head.appendChild(link);
await new Promise((r) => { link.onload = r; link.onerror = r; });

const tick = () => new Promise((r) => setTimeout(r, 0));
const cleanup = [];
afterEach(() => cleanup.splice(0).forEach((f) => f()));

const fn = () => () => {};
const iconNode = () => {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('class', 'pp-icon');
  return s;
};

/**
 * One case = a tag, its markup attributes, a factory of property values (assigned in this order before the upgrade),
 * optional readback overrides (`read`), props whose getter cannot echo the value (`skip`), and an optional behaviour
 * check on the real tag (`check`, not run for the late-defined subclass tag).
 */
const CASES = [
  {
    tag: 'td-table', attrs: { selectable: 'multiple' },
    props: () => ({
      columns: [{ key: 'a', label: 'Cột A' }, { key: 'b', label: 'Cột B' }],
      data: [{ id: '1', a: 'x1', b: 'y1' }, { id: '2', a: 'x2', b: 'y2' }],
      onSort: fn(), onPageChange: fn(), onRowAction: fn(), hiddenColumns: ['b'], rowKey: 'id', rowSelectable: fn(),
      onSelectChange: fn(), selectedKeys: ['2'], layout: 'cards', cardBelow: 'lg', cellPaddingClass: 'px-2', zebra: false,
      // v0.57.0 tree table
      expandedKeys: ['1'], loadChildren: fn(), rowHasChildren: fn(), canDrop: fn(), treeLines: true,
      // v0.57.2 pagination info hook
      formatPageInfo: () => 'Thông tin trang',
    }),
    check(el) {
      const text = el.textContent;
      expect(text.includes('Cột A'), 'header rendered').to.equal(true);
      expect(text.includes('x1') && text.includes('x2'), 'rows rendered').to.equal(true);
      expect(el.getAttribute('layout')).to.equal('cards');
      expect(el.getAttribute('zebra')).to.equal('false');
      expect(el.querySelector('.td-table__footer .td-pagination__info').textContent).to.equal('Thông tin trang');
    },
  },
  {
    // v0.57.2
    tag: 'td-pagination', attrs: { 'total-items': '23' },
    props: () => ({ formatInfo: () => 'Trang có 23 mục' }),
    check(el) { expect(el.querySelector('.td-pagination__info').textContent).to.equal('Trang có 23 mục'); },
  },
  // v0.59.0 (CHANGELOG v0.59.0): the new attribute-backed setters, assigned before the upgrade
  {
    tag: 'td-pagination', attrs: { 'total-items': '4' }, props: () => ({ hideSinglePage: true }),
    check(el) { expect(el.querySelector('.td-pagination__controls').hidden).to.equal(true); },
  },
  // K-OVR-4: layout="bar" (CSS-only accessor)
  {
    tag: 'td-pagination', attrs: { 'total-items': '23' }, props: () => ({ layout: 'bar' }),
    check(el) { expect(el.getAttribute('layout')).to.equal('bar'); },
  },
  // K-DSU-10: nowrap-header (CSS-only accessor)
  {
    tag: 'td-table', props: () => ({ columns: [{ key: 'a', label: 'A', nowrapHeader: false }, { key: 'b', label: 'B' }], data: [{ a: 1, b: 2 }], nowrapHeader: true }),
    check(el) {
      expect(el.getAttribute('nowrap-header')).to.equal('');
      expect(el.nowrapHeader).to.equal(true);
      expect(getComputedStyle(el.querySelector('.td-table__th[data-col="1"]')).whiteSpace).to.equal('nowrap');
    },
  },
  // v0.163.0 (AP-09): rowHref opt-in whole-row link
  {
    tag: 'td-table', props: () => ({ columns: [{ key: 'a', label: 'A' }], data: [{ a: 1 }], rowHref: () => '#r1' }),
    check(el) {
      expect(typeof el.rowHref).to.equal('function');
      expect(el.querySelector('tbody .td-table__row-link').getAttribute('href')).to.equal('#r1');
    },
  },
  {
    tag: 'td-table', props: () => ({ columns: [{ key: 'a', label: 'A' }], data: [{ a: 1 }], hideSinglePage: true }),
    check(el) {
      expect(el.querySelector('.td-table__header > .td-table__pagination').hidden).to.equal(true);
      expect(el.querySelector('.td-table__footer td-pagination').hasAttribute('hide-single-page')).to.equal(true);
    },
  },
  {
    tag: 'td-table', attrs: { loading: '', 'server-mode': '' }, props: () => ({ columns: [{ key: 'a', label: 'A' }], data: [], loadingReservePagination: true }),
    check(el) {
      expect(el.hasAttribute('loading-reserve-pagination')).to.equal(true);
      expect(el.loadingReservePagination).to.equal(true);
      expect(el.querySelector('.td-table__footer').hasAttribute('inert')).to.equal(true); // loading, no total-items → reserved
      expect(el.querySelector('.td-table__footer').hidden).to.equal(false);
    },
  },
  {
    tag: 'td-number-input', attrs: { label: 'Chênh' }, props: () => ({ signed: true, value: '300' }),
    check(el) { expect(el.querySelector('.td-number__control').value).to.equal('+300'); },
  },
  {
    tag: 'td-datetime-picker', attrs: { mode: 'date', value: '15/06/2026' }, props: () => ({ clearable: true }),
    check(el) { expect(el.querySelector('.td-dtp__clear')?.hidden).to.equal(false); },
  },
  {
    tag: 'td-datetime-range', attrs: { start: '01/10/2026' }, props: () => ({ allowOpenEnd: true }),
    check(el) { expect(el.querySelector('.td-dtr__value').textContent).to.equal('01/10/2026 – Không hạn'); },
  },
  {
    tag: 'td-tabs',
    props: () => ({ tabs: [{ id: 'a', label: 'Một' }, { id: 'b', label: 'Hai' }], onChange: fn() }),
    check(el) {
      expect(el.querySelectorAll('[role="tab"]').length).to.equal(2);
      expect(el.textContent.includes('Hai')).to.equal(true);
    },
  },
  { tag: 'td-media-grid', props: () => ({ onSelectChange: fn() }) },
  // v0.95.0: selection group (reflects `selection-group`) on the grid; td-selection-bar's attribute properties
  {
    tag: 'td-media-grid', props: () => ({ selectionGroup: 'pp-lib' }),
    check(el) { expect(el.getAttribute('selection-group')).to.equal('pp-lib'); },
  },
  {
    tag: 'td-selection-bar', props: () => ({ group: 'pp-lib', label: 'Ảnh đã chọn', disabled: true }),
    check(el) {
      expect(el.getAttribute('group')).to.equal('pp-lib');
      expect(el.hasAttribute('disabled')).to.equal(true);
    },
  },
  { tag: 'td-selection-bar', props: () => ({ for: 'pp-a pp-b' }), check(el) { expect(el.getAttribute('for')).to.equal('pp-a pp-b'); } },
  // v0.96.0: count fold + glass surface reflect; td-page-actions' mirror is an Element property
  {
    tag: 'td-selection-bar', props: () => ({ fold: 'count', surface: 'glass' }),
    check(el) {
      expect(el.getAttribute('fold')).to.equal('count');
      expect(el.getAttribute('surface')).to.equal('glass');
    },
  },
  {
    tag: 'td-page-actions', props: () => ({ mirror: document.createElement('div') }),
    check(el) { expect(el.mirror).to.be.instanceOf(Element); },
  },
  {
    tag: 'td-hint', attrs: { id: 'pp-hint-$' }, before: '<input id="pp-ctl-$">',
    props: (n) => ({ htmlFor: `pp-ctl-${n}` }),
    check(el, n) {
      expect(el.getAttribute('for')).to.equal(`pp-ctl-${n}`);
      expect(el.control === document.getElementById(`pp-ctl-${n}`), 'linked to the control').to.equal(true);
    },
  },
  {
    tag: 'td-drawer', attrs: { label: 'Ngăn kéo' }, inner: '<p>Nội dung</p>',
    props: () => ({ beforeClose: fn(), open: true }),
    check(el) { expect(el.open).to.equal(true); },
    done(el) { el.open = false; },
  },
  { tag: 'td-copy', props: () => ({ value: 'sao chép' }) },
  { tag: 'td-rating', props: () => ({ max: 10, value: 3.5, count: 12 }) },
  { tag: 'td-diff', props: () => ({ fields: [{ path: 'name', label: 'Tên' }], before: { name: 'A' }, after: { name: 'B' } }),
    check(el) { expect(el.textContent.includes('Tên')).to.equal(true); } },
  { tag: 'td-diff', props: () => ({ items: [{ key: 'x', label: 'X', before: 1, after: 2 }] }) },
  { tag: 'td-empty-state', props: () => ({ actions: [{ label: 'Tạo mới', onClick: fn() }], iconNode: iconNode() }),
    check(el) { expect(el.textContent.includes('Tạo mới')).to.equal(true); } },
  { tag: 'td-filter-chips', props: () => ({ items: [{ key: 'q', label: 'Tìm', value: 'a' }] }),
    check(el) { expect(el.textContent.includes('Tìm')).to.equal(true); } },
  { tag: 'td-masked-value', props: () => ({ reveal: fn() }) },
  { tag: 'td-steps', props: () => ({ steps: [{ label: 'Bước một' }, { label: 'Bước hai' }] }),
    check(el) { expect(el.textContent.includes('Bước hai')).to.equal(true); } },
  {
    tag: 'td-timeline',
    props: () => ({ items: [{ id: 'a', time: '2026-10-05T01:00:00Z', title: 'Sự kiện A' }], loadMore: fn(), renderDetails: fn(),
      now: new Date('2026-10-06T00:00:00Z') }),
    read: { items: [{ id: 'a', title: 'Sự kiện A' }] }, // time comes back as a normalised ISO string
    check(el) { expect(el.textContent.includes('Sự kiện A')).to.equal(true); },
  },
  { tag: 'td-checkbox', attrs: { label: 'Ô' }, props: () => ({ indeterminate: true }) },
  // ADR 0057: td-button `label` property (the setter behind setButtonLabel(host, …)) assigned before the upgrade renders
  {
    tag: 'td-button', props: () => ({ label: 'Nhãn sớm' }),
    check(el) { expect(el.querySelector('.td-btn__label').textContent).to.equal('Nhãn sớm'); },
  },
  // v0.59.1: labelPosition is a class accessor of the shared checkable base (the attribute
  // is a CSS hook only, not observed) — assigned before the upgrade it must still reach the host attribute
  {
    tag: 'td-toggle', attrs: { label: 'Hiển thị' }, props: () => ({ labelPosition: 'start' }),
    check(el) {
      expect(el.getAttribute('label-position')).to.equal('start');
      const l = el.querySelector('.td-switch__label').getBoundingClientRect();
      expect(l.right <= el.querySelector('.td-switch__track').getBoundingClientRect().left + 0.5, 'label before the track').to.equal(true);
    },
  },
  {
    tag: 'td-checkbox', attrs: { label: 'Đồng ý' }, props: () => ({ labelPosition: 'start' }),
    check(el) {
      expect(el.getAttribute('label-position')).to.equal('start');
      const l = el.querySelector('.td-checkbox__label').getBoundingClientRect();
      expect(l.right <= el.querySelector('.td-checkbox__mark').getBoundingClientRect().left + 0.5, 'label before the mark').to.equal(true);
    },
  },
  { tag: 'td-input-field', attrs: { label: 'Tên' }, props: () => ({ value: 'xin chào' }) },
  // v0.122.0: callback properties (prototype accessors from utils/safe-call.js defineCallbackProps)
  { tag: 'td-input-field', attrs: { label: 'Gọi' }, props: () => ({ onInput: fn(), onChange: fn() }) },
  { tag: 'td-slider', attrs: { 'aria-label': 'Gọi' }, props: () => ({ onInput: fn(), onChange: fn() }) },
  // v0.137.0: range mode (two thumbs) + the format hook, assigned before the upgrade
  {
    tag: 'td-slider', attrs: { 'aria-label': 'Giá' },
    props: () => ({
      range: true, start: '20', end: '70', startName: 'price_min', endName: 'price_max',
      format: (v) => `${v} đ`,
    }),
    check(el) {
      expect(el.getAttribute('start')).to.equal('20');
      expect(el.getAttribute('end')).to.equal('70');
      expect(el.getValue()).to.deep.equal({ start: 20, end: 70 });
      const [a, b] = el.querySelectorAll('.td-slider__input');
      expect(a.getAttribute('aria-valuetext')).to.equal('20 đ');
      expect(b.getAttribute('aria-valuetext')).to.equal('70 đ');
      const form = document.createElement('form');
      el.before(form);
      form.append(el);
      const fd = new FormData(form);
      expect([fd.get('price_min'), fd.get('price_max')]).to.deep.equal(['20', '70']);
    },
  },
  { tag: 'td-toggle', attrs: { label: 'Gọi' }, props: () => ({ onChange: fn() }) },
  { tag: 'td-checkbox', attrs: { label: 'Gọi' }, props: () => ({ onChange: fn() }) },
  { tag: 'td-choice-group', attrs: { label: 'Gọi' }, props: () => ({ onChange: fn() }) },
  { tag: 'td-number-input', attrs: { label: 'Số' }, props: () => ({ value: '12' }) },
  // v0.58.0: labelMode (attribute-backed accessor of `label-mode`) assigned before the upgrade → floating render
  {
    tag: 'td-input-field', attrs: { label: 'Họ tên' }, props: () => ({ labelMode: 'floating', value: 'An' }),
    check(el) {
      const root = el.querySelector('.td-field');
      expect(root.classList.contains('td-field--floating'), 'floating root').to.equal(true);
      expect(root.firstElementChild.classList.contains('td-field__control'), 'control before the label').to.equal(true);
      expect(el.getAttribute('label-mode')).to.equal('floating');
    },
  },
  // v0.55.0 affix / locale (attribute-backed accessors, replayed by the base). `prefix` is attribute-only:
  // Element.prototype.prefix is the DOM's read-only namespace prefix (assigning it throws in module code) → in `attrs`.
  {
    tag: 'td-input-field', attrs: { label: 'Website', prefix: 'https://' },
    props: () => ({ suffix: '.vn', prefixIcon: 'search', suffixIcon: 'lock', unitLabel: 'tên miền', value: 'congty' }),
    check(el) {
      const box = el.querySelector('.td-field__box');
      expect(!!box, 'affix box rendered').to.equal(true);
      expect(!!box.querySelector('.td-field__affix--prefix [data-td-icon="search"]'), 'prefix icon').to.equal(true);
      expect(box.querySelector('.td-field__affix--suffix').textContent).to.equal('.vn');
      expect(document.getElementById(`${el.id}-unit`)?.textContent).to.equal('tên miền');
    },
  },
  {
    tag: 'td-number-input', attrs: { label: 'Amount', decimals: '2', prefix: '$' },
    props: () => ({ suffix: 'USD', prefixIcon: 'search', suffixIcon: 'lock', unitLabel: 'đô la', locale: 'en-US', value: '1234.5' }),
    check(el) {
      expect(el.querySelector('.td-number__control').value).to.equal('1,234.5');
      expect(!!el.querySelector('.td-number__affix--suffix [data-td-icon="lock"]'), 'suffix icon').to.equal(true);
      expect(document.getElementById(`${el.id}-unit`)?.textContent).to.equal('đô la');
    },
  },
  { tag: 'td-otp-input', attrs: { label: 'OTP' }, props: () => ({ length: 4, charset: 'numeric', value: '1234', noAutoSubmit: true }) }, // v0.109.0: noAutoSubmit
  {
    tag: 'td-color-picker', attrs: { label: 'Màu' },
    props: () => ({ value: '#112233', custom: false, eyedropper: false, placement: 'top', presets: [{ value: '#ffffff', label: 'Trắng' }] }),
    check(el) { expect(el.getAttribute('placement')).to.equal('top'); }, // v0.131.0
  },
  // v0.136.0: td-color-panel — value, allowClear, presets (with a token id), assigned before the upgrade
  {
    tag: 'td-color-panel', attrs: { label: 'Màu chữ' },
    props: () => ({ value: '#FF0000', allowClear: false, presets: [{ value: '#f00', label: 'Đỏ', id: 'brand.red' }, '#000'] }),
    read: { value: '#ff0000', presets: [{ value: '#ff0000', label: 'Đỏ', id: 'brand.red' }, { value: '#000000', label: '', id: null }] },
    check(el) {
      expect(el.getAttribute('allow-clear')).to.equal('false');
      expect(el.querySelectorAll('.td-color-panel__preset').length).to.equal(2);
      expect(el.querySelector('.td-color-panel__preset[aria-pressed="true"]')?.getAttribute('aria-label')).to.equal('Đỏ');
      expect(el.querySelector('.td-color-panel__clear')).to.equal(null);
    },
  },
  // v0.94.0: td-icon-picker — value, allowClear and the two name lists, assigned before the upgrade
  {
    tag: 'td-icon-picker', attrs: { label: 'Icon' },
    props: () => ({ value: 'settings', allowClear: false, suggestions: ['home', 'user'], icons: ['home', 'user', 'settings'] }),
    check(el) {
      expect(el.getAttribute('allow-clear')).to.equal('false');
      expect(el.getValue()).to.equal('settings');
      expect(el.querySelector('[data-icon="settings"], [data-td-icon="settings"]') !== null, 'trigger shows the icon').to.equal(true);
    },
  },
  // v0.96.1: td-icon-picker — the "Không icon" option and the groups, assigned before the upgrade
  {
    tag: 'td-icon-picker', attrs: { label: 'Icon' },
    props: () => ({ noneOption: true, noneValue: 'none', groups: [{ key: 'g', label: 'Nhóm', icons: ['home', 'user'] }] }),
    check(el) {
      expect(el.hasAttribute('none-option')).to.equal(true);
      expect(el.getAttribute('none-value')).to.equal('none');
      expect(el.noneValue).to.equal('none');
      expect(el.groups).to.deep.equal([{ key: 'g', label: 'Nhóm', icons: ['home', 'user'] }]);
    },
  },
  {
    tag: 'td-dropdown', attrs: { label: 'Chọn' },
    props: () => ({ options: [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }], value: 'b', searchable: false,
      allowClear: false, onChange: fn(), onSelect: fn(), onCreate: fn(), createLabel: 'Tạo "{query}"',
      groups: [{ key: 'g', label: 'Nhóm' }] }), // v0.84.0
    check(el) { expect(el.textContent.includes('B')).to.equal(true); expect(el.groups).to.deep.equal([{ key: 'g', label: 'Nhóm' }]); },
  },
  // v0.85.0: action mode (no value) — `mode` assigned first, so it is in force when the options arrive
  {
    tag: 'td-dropdown', attrs: { 'aria-label': 'Thêm' },
    props: () => ({ mode: 'action', keepOpen: true, triggerMeta: '4/10', onPick: fn(), options: [{ value: 'a', label: 'A' }] }),
    check(el) {
      expect(el.getAttribute('mode')).to.equal('action');
      expect(el.hasAttribute('keep-open')).to.equal(true);
      expect(el.querySelector('.td-dropdown__trigger-meta')?.textContent).to.equal('4/10');
      expect(!!el.querySelector('.td-dropdown__live')).to.equal(true);
      expect(el.getValue()).to.equal(null);
    },
  },
  // v0.86.0: the async loader, assigned before the upgrade (replayed on connect; the first open() runs it)
  {
    tag: 'td-dropdown', attrs: { 'aria-label': 'Nạp' },
    props: () => ({ load: () => Promise.resolve([{ value: 'a', label: 'A' }]) }),
    check(el) { expect(typeof el.load).to.equal('function'); expect(Object.prototype.hasOwnProperty.call(el, 'load')).to.equal(false); },
  },
  // v0.87.0: renderOption (dropdown) + createLabel (chip-input selection-only), assigned before the upgrade
  {
    tag: 'td-dropdown', attrs: { 'aria-label': 'Vẽ' },
    props: () => ({ options: [{ value: 'a', label: 'A' }], renderOption: (item) => `*${item.label}` }),
    check(el) {
      expect(typeof el.renderOption).to.equal('function');
      expect(Object.prototype.hasOwnProperty.call(el, 'renderOption')).to.equal(false);
    },
  },
  // v0.134.0: renderValue (the trigger's value drawn by the site), assigned before the upgrade
  {
    tag: 'td-dropdown', attrs: { 'aria-label': 'Tình trạng' },
    props: () => ({ options: [{ value: 'a', label: 'A' }], value: 'a', renderValue: (item) => `[${item.label}]` }),
    check(el) {
      expect(typeof el.renderValue).to.equal('function');
      expect(Object.prototype.hasOwnProperty.call(el, 'renderValue')).to.equal(false);
      expect(el.querySelector('.td-dropdown__value-render')?.textContent).to.equal('[A]');
      expect(el.querySelector('.td-dropdown__value > .td-sr-only')?.textContent).to.equal('A');
    },
  },
  // v0.108.0: server search provider, assigned before the upgrade (replayed on connect; forces the search box)
  {
    tag: 'td-dropdown', attrs: { 'aria-label': 'Tìm', searchable: 'false' },
    props: () => ({ search: () => Promise.resolve([{ value: 'a', label: 'A' }]) }),
    check(el) {
      expect(typeof el.search).to.equal('function');
      expect(Object.prototype.hasOwnProperty.call(el, 'search')).to.equal(false);
      expect(!!el._search()).to.equal(true);
    },
  },
  // v0.121.0: portalRoot (the node the menu is appended to), assigned before the upgrade
  {
    tag: 'td-dropdown', attrs: { 'aria-label': 'Cổng' },
    props: () => ({ portalRoot: document.body }),
    check(el) {
      expect(el.portalRoot === document.body).to.equal(true);
      expect(Object.prototype.hasOwnProperty.call(el, 'portalRoot')).to.equal(false);
      expect(!!el._menuElement && el._menuElement.parentNode === document.body).to.equal(true);
    },
  },
  {
    tag: 'td-chip-input', attrs: { 'aria-label': 'Vai trò', 'selection-only': '' },
    props: () => ({ createLabel: 'Tạo mới' }),
    check(el) {
      expect(el.getAttribute('create-label')).to.equal('Tạo mới');
      expect(Object.prototype.hasOwnProperty.call(el, 'createLabel')).to.equal(false);
    },
  },
  {
    // v0.127.0: createEmptyLabel (chip-input normal mode), assigned before the upgrade
    tag: 'td-chip-input', attrs: { 'aria-label': 'Bút danh' },
    props: () => ({ createEmptyLabel: 'Tạo bút danh mới' }),
    check(el) {
      expect(el.getAttribute('create-empty-label')).to.equal('Tạo bút danh mới');
      expect(Object.prototype.hasOwnProperty.call(el, 'createEmptyLabel')).to.equal(false);
    },
  },
  {
    // ADR 0059: density of td-button / td-action-button (mirrors the attribute, CSS only), assigned before the upgrade
    tag: 'td-button', attrs: { label: 'Lọc' },
    props: () => ({ density: 'field' }),
    check(el) {
      expect(el.getAttribute('density')).to.equal('field');
      expect(el.density).to.equal('field');
      expect(Object.prototype.hasOwnProperty.call(el, 'density')).to.equal(false);
    },
  },
  {
    tag: 'td-action-button', attrs: { action: 'edit' },
    props: () => ({ density: 'compact' }),
    check(el) {
      expect(el.getAttribute('density')).to.equal('compact');
      expect(el.density).to.equal('compact');
      expect(Object.prototype.hasOwnProperty.call(el, 'density')).to.equal(false);
    },
  },
  {
    // v0.141.0 (ADR 0051): density (mirrors the attribute, CSS only), assigned before the upgrade
    tag: 'td-chip-input', attrs: { 'aria-label': 'Gọn' },
    props: () => ({ density: 'compact' }),
    check(el) {
      expect(el.getAttribute('density')).to.equal('compact');
      expect(Object.prototype.hasOwnProperty.call(el, 'density')).to.equal(false);
    },
  },
  {
    tag: 'td-chip-input', attrs: { label: 'Thẻ' },
    props: () => ({ options: [{ value: 'php', label: 'PHP' }], value: [{ value: 'php', label: 'PHP' }], search: fn(), create: fn(),
      renderOption: fn(), renderChip: fn(), messages: { empty: 'Trống' } }),
    skip: ['renderChip'],
  },
  {
    tag: 'td-choice-group', attrs: { label: 'Nhóm' },
    props: () => ({ options: [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }], value: 'b' }),
  },
  {
    // td-choice-group columns (segmented grid): mirrors the attribute, assigned before the upgrade
    tag: 'td-choice-group', attrs: { label: 'Cột', variant: 'segmented' },
    props: () => ({ options: [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }], columns: '2' }),
    check(el) {
      expect(el.getAttribute('columns')).to.equal('2');
      expect(Object.prototype.hasOwnProperty.call(el, 'columns')).to.equal(false);
    },
  },
  {
    // td-choice-group tooltips (K-DCMS-13): a boolean attribute property assigned before the upgrade
    tag: 'td-choice-group', attrs: { label: 'Tip', variant: 'segmented', 'icon-only': '' },
    props: () => ({ options: [{ value: 'a', label: 'A', icon: 'sun' }, { value: 'b', label: 'B', icon: 'moon' }], tooltips: true }),
    check(el) {
      expect(el.hasAttribute('tooltips')).to.equal(true);
      expect(el.tooltips).to.equal(true);
    },
  },
  {
    tag: 'td-cropper', props: () => ({ presets: [{ label: 'Vuông', ratio: 1 }], crop: { normalized: { x: 0, y: 0, width: 0.5, height: 0.5 } },
      focalPoint: { x: 0.4, y: 0.6 }, focalOptional: true }),
    skip: ['crop'], // the getter needs a loaded image
  },
  { tag: 'td-datetime-range', attrs: { label: 'Khoảng' }, props: () => ({ presets: [{ label: 'Một ngày', days: 1 }] }) },
  { tag: 'td-dropzone', attrs: { label: 'Tệp' }, props: () => ({ upload: fn(), imageResize: { maxBytes: 500000 } }) },
  {
    tag: 'td-media-field', attrs: { label: 'Ảnh' },
    props: () => ({ adapter: { get: async () => null }, pickerOptions: { title: 'Chọn ảnh' }, value: 'img-1', thumbLoader: false,
      requiredRatio: 1 }), // v0.161.0
  },
  {
    tag: 'td-media-gallery', attrs: { label: 'Bộ ảnh' },
    props: () => ({ adapter: { get: async () => null }, pickerOptions: { title: 'Chọn ảnh' }, value: ['a', 'b'], thumbLoader: false }),
  },
  { tag: 'td-password-meter', props: () => ({ score: fn() }) },
  { tag: 'td-scan-input', attrs: { label: 'Quét' }, props: () => ({ validate: fn(), value: 'ABC1', muted: true }) },
  { tag: 'td-scan-input', attrs: { label: 'Quét', multiple: '' }, props: () => ({ values: ['X1', 'X2'] }) },
  {
    tag: 'td-tree', attrs: { label: 'Cây' },
    props: () => ({ data: [{ value: 'p', label: 'Cha', children: [{ value: 'a', label: 'Con A' }] }], loadChildren: fn(), value: 'a' }),
  },
  {
    tag: 'td-tree-select', attrs: { label: 'Cây' },
    props: () => ({ data: [{ value: 'p', label: 'Cha', children: [{ value: 'a', label: 'Con A' }] }], loadChildren: fn(),
      searchable: false, value: 'a' }),
  },
  {
    tag: 'td-check-matrix', attrs: { label: 'Quyền' },
    props: () => ({ columns: [{ key: 'r', label: 'Đọc' }], rows: [{ key: 'u', label: 'User' }], cells: {}, value: { r: ['u'] } }),
    check(el) { expect(el.textContent.includes('Đọc') && el.textContent.includes('User')).to.equal(true); },
  },
  // v0.95.0 (ADR 0040): `mode` (reflects the attribute) assigned before the upgrade, then override-shaped data
  {
    tag: 'td-check-matrix', attrs: { label: 'Quyền', name: 'pp' },
    props: () => ({ mode: 'override', columns: [{ key: 'r', label: 'Đọc' }], rows: [{ key: 'u', label: 'User' }], value: { r: { u: 'deny' } } }),
    skip: ['value'],
    check(el) {
      expect(el.getAttribute('mode')).to.equal('override');
      expect(el.querySelector('.td-check-matrix__tri') !== null, 'tri-state buttons rendered').to.equal(true);
    },
  },
  // v0.56.0: td-repeater `value` (data-td-field rows) — read back directly; then the hooks (value read through them → skipped)
  {
    tag: 'td-repeater', inner: '<template><div data-td-row><input data-td-field="a" aria-label="A"></div></template>',
    props: () => ({ value: [{ a: 'x' }, { a: 'y' }] }),
    check(el) { expect(el.querySelectorAll(':scope > [data-td-row]').length).to.equal(2); },
  },
  {
    tag: 'td-repeater', inner: '<template><div data-td-row><input data-td-field="a" aria-label="A"></div></template>',
    props: () => ({ readRow: fn(), writeRow: fn(), value: [{ a: 'x' }] }), skip: ['value'],
  },
  // v0.97.0: td-scroll-top `progressTarget` (an Element; the ring turns on for a visible one)
  {
    tag: 'td-scroll-top',
    props: () => ({ progressTarget: document.body }),
    check(el) { expect(el.querySelector('button.td-scroll-top').getAttribute('data-progress')).to.equal('true'); },
  },
];

/** Does `got` carry `want`? Functions / nodes by identity, dates by time, arrays element-wise, objects key subset. */
function carries(got, want) {
  if (typeof want === 'function' || (typeof Node !== 'undefined' && want instanceof Node)) return got === want;
  if (want instanceof Date) return got instanceof Date && got.getTime() === want.getTime();
  if (Array.isArray(want)) return Array.isArray(got) && got.length === want.length && want.every((w, i) => carries(got[i], w));
  if (want && typeof want === 'object') return !!got && typeof got === 'object' && Object.keys(want).every((k) => carries(got[k], want[k]));
  return got === want;
}

/** Every public setter on the class prototype chain below HTMLElement. */
function setterNames(C) {
  const out = new Set();
  for (let p = C.prototype; p && p !== HTMLElement.prototype; p = Object.getPrototypeOf(p)) {
    for (const k of Object.getOwnPropertyNames(p)) {
      if (k.startsWith('_')) continue;
      if (Object.getOwnPropertyDescriptor(p, k).set) out.add(k);
    }
  }
  return out;
}

let seq = 0;
const markup = (tag, c, n) => {
  const attrs = Object.entries(c.attrs || {}).map(([k, v]) => ` ${k}="${String(v).replace('$', n)}"`).join('');
  return `${(c.before || '').replaceAll('$', n)}<${tag}${attrs}>${c.inner || ''}</${tag}>`;
};
const mount = () => {
  const host = document.createElement('div');
  document.body.append(host);
  cleanup.push(() => host.remove());
  return host;
};

async function verify(el, c, n, values, { behaviour }) {
  await tick();
  expect(el instanceof customElements.get(el.localName), 'upgraded').to.equal(true);
  for (const p of Object.keys(values)) {
    const d = Object.getOwnPropertyDescriptor(el, p);
    expect(!d || !('value' in d), `${c.tag}.${p}: no own data property left`).to.equal(true);
    if ((c.skip || []).includes(p)) continue;
    const want = c.read && p in c.read ? c.read[p] : values[p];
    expect(carries(el[p], want), `${c.tag}.${p} reached the setter`).to.equal(true);
  }
  if (behaviour && c.check) c.check(el, n);
  c.done?.(el);
}

describe('v0.54.1 — properties assigned before the upgrade reach the setters', () => {
  it('the case table covers every public setter of every kit element', () => {
    const covered = new Map();
    for (const c of CASES) {
      const set = covered.get(c.tag) || new Set();
      Object.keys(c.props(0)).forEach((p) => set.add(p));
      covered.set(c.tag, set);
    }
    const missing = [];
    let tags = 0;
    for (const C of Object.values(KIT)) {
      if (typeof C !== 'function' || !(C.prototype instanceof HTMLElement)) continue;
      const tag = customElements.getName ? customElements.getName(C) : null;
      if (!tag) continue;
      tags += 1;
      for (const p of setterNames(C)) if (!covered.get(tag)?.has(p)) missing.push(`${tag}.${p}`);
    }
    expect(tags, 'kit elements found').to.be.at.least(45);
    expect(missing).to.deep.equal([]);
  });

  for (const [i, c] of CASES.entries()) {
    it(`${c.tag}#${i}: <template> clone → assign → append`, async () => {
      const n = ++seq;
      const tpl = document.createElement('template');
      tpl.innerHTML = markup(c.tag, c, n);
      const frag = tpl.content.cloneNode(true);
      const el = frag.querySelector(c.tag);
      expect(el instanceof customElements.get(c.tag), 'not upgraded yet (inert document)').to.equal(false);
      const values = c.props(n);
      for (const [k, v] of Object.entries(values)) el[k] = v;
      mount().append(frag);
      await verify(el, c, n, values, { behaviour: true });
    });

    it(`${c.tag}#${i}: DOMParser document → assign → adoptNode + append`, async () => {
      const n = ++seq;
      const doc = new DOMParser().parseFromString(`<!doctype html><body>${markup(c.tag, c, n)}`, 'text/html');
      const el = doc.querySelector(c.tag);
      expect(el instanceof customElements.get(c.tag)).to.equal(false);
      const values = c.props(n);
      for (const [k, v] of Object.entries(values)) el[k] = v;
      const host = mount();
      for (const node of [...doc.body.childNodes]) host.append(document.adoptNode(node));
      await verify(el, c, n, values, { behaviour: true });
    });

    for (const order of ['append-then-define', 'define-then-append']) {
      it(`${c.tag}#${i}: createElement before define → assign → ${order}`, async () => {
        const n = ++seq;
        const tag = `${c.tag}-pp${n}`;
        const host = mount();
        host.innerHTML = markup(tag, c, n);
        const el = host.querySelector(tag);
        el.remove(); // disconnected, undefined: exactly a createElement before define
        const values = c.props(n);
        for (const [k, v] of Object.entries(values)) el[k] = v;
        const Base = customElements.get(c.tag);
        if (order === 'append-then-define') {
          host.append(el);
          customElements.define(tag, class extends Base {});
        } else {
          customElements.define(tag, class extends Base {});
          expect(el instanceof Base, 'a disconnected element is not upgraded by define').to.equal(false);
          host.append(el);
        }
        await verify(el, c, n, values, { behaviour: false });
      });
    }
  }

  it('td-table: assignment order is kept (rowKey + data before selectedKeys) and one render shows the final state', async () => {
    const tpl = document.createElement('template');
    tpl.innerHTML = '<td-table selectable="multiple"></td-table>';
    const el = tpl.content.cloneNode(true).querySelector('td-table');
    el.columns = [{ key: 'a', label: 'A' }];
    el.rowKey = 'id';
    el.data = [{ id: 'k1', a: 'one' }, { id: 'k2', a: 'two' }];
    el.selectedKeys = ['k2'];
    mount().append(el);
    await tick();
    expect(el.selectedKeys).to.deep.equal(['k2']);
    expect(el.selectedRows.map((r) => r.a)).to.deep.equal(['two']);
    expect(el.textContent.includes('one') && el.textContent.includes('two')).to.equal(true);
  });

  it('td-drawer: <td-drawer open> + pre-upgrade open = false stays closed (Codex impl r1)', async () => {
    const tpl = document.createElement('template');
    tpl.innerHTML = '<td-drawer open label="Ngăn kéo"><p>Nội dung</p></td-drawer>';
    const el = tpl.content.cloneNode(true).querySelector('td-drawer');
    el.open = false;
    mount().append(el);
    await tick();
    expect(el.open).to.equal(false);
    expect(el.hasAttribute('open')).to.equal(false);
  });
});
