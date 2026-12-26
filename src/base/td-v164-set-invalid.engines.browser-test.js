import { expect } from '@esm-bundle/chai';
import '../form/td-input-field.js';
import '../form/td-number-input.js';
import '../form/td-choice-group.js';
import '../form/td-media-field.js';
import '../form/td-media-gallery.js';
import '../form/td-dropdown.js';
import '../form/td-chip-input.js';
import '../form/td-tree-select.js';
import '../form/td-datetime-picker.js';
import '../form/td-datetime-range.js';
import '../form/td-color-picker.js';
import '../form/td-slider.js';
import '../form/td-otp-input.js';
import '../form/td-scan-input.js';
import '../form/td-check-matrix.js';
import '../form/td-dropzone.js';
import '../form/td-tree.js';
import '../form/td-checkbox.js';
import '../form/td-toggle.js';
import '../form/td-icon-picker.js';
import '../form/td-rich-text.js';
import { TdFormElement } from './td-form-element.js';

// v0.164.0 (garagesale) — setInvalid(invalid, { describedBy }) on EVERY form control family with the error contract, in
// Chromium, Firefox AND WebKit: aria-invalid without a note, the summary id in aria-describedby, customError validity with
// the summary text, kept by a structural re-render, independent of setError, cleared by form reset. td-check-matrix (no
// error contract) ignores it. DOM nodes compared as booleans / strings (a failing chai assertion carrying DOM nodes hangs
// the runner). State machine details: td-v164-set-invalid.test.js (node).
const link = document.createElement('link');
link.rel = 'stylesheet';
link.href = '/td.css';
document.head.appendChild(link);
await new Promise((r) => { link.onload = r; link.onerror = r; });
document.addEventListener('submit', (e) => e.preventDefault(), true);

const tick = () => new Promise((r) => setTimeout(r, 0));
const cleanup = [];
afterEach(() => cleanup.splice(0).forEach((f) => f()));

const MATRIX = () => ({
  columns: [{ key: 'a', label: 'Vai trò A' }, { key: 'b', label: 'Vai trò B' }],
  rows: [{ key: 'r1', label: 'Xem' }, { key: 'r2', label: 'Sửa' }],
});

/** tag, attributes, setup after connect, a structural attribute that re-renders (same table as td-v054-helper) */
const CONTROLS = [
  { tag: 'td-input-field', attrs: 'label="Giá bán"', restruct: ['type', 'email'] },
  { tag: 'td-number-input', attrs: 'label="Giá gốc"', restruct: ['size', 'lg'] },
  { tag: 'td-choice-group', attrs: 'label="Dung lượng"', restruct: ['variant', 'swatch'],
    setup: (el) => { el.options = [{ value: '1', label: 'Một' }, { value: '2', label: 'Hai' }]; } },
  { tag: 'td-media-field', attrs: 'label="Ảnh"', restruct: ['aspect-ratio', '1/1'] },
  { tag: 'td-media-gallery', attrs: 'label="Ảnh sản phẩm"', restruct: ['label', 'Thư viện'] },
  { tag: 'td-dropdown', attrs: 'label="Thành phố"', restruct: ['label', 'Tỉnh'],
    setup: (el) => { el.options = [{ value: 'hn', label: 'Hà Nội' }, { value: 'sg', label: 'Sài Gòn' }]; } },
  { tag: 'td-chip-input', attrs: 'label="Thẻ"', restruct: ['label', 'Nhãn'] },
  { tag: 'td-tree-select', attrs: 'label="Danh mục"', restruct: ['label', 'Nhóm'],
    setup: (el) => { el.data = [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }]; } },
  { tag: 'td-datetime-picker', attrs: 'label="Thời gian"', restruct: ['label', 'Lúc'] },
  { tag: 'td-datetime-range', attrs: 'label="Khoảng"', restruct: ['mode', 'datetime'] },
  { tag: 'td-color-picker', attrs: 'label="Màu"', restruct: ['label', 'Sắc'] },
  { tag: 'td-slider', attrs: 'label="Âm lượng"', restruct: ['label', 'Độ to'] },
  { tag: 'td-otp-input', attrs: 'label="Mã"', restruct: ['length', '4'] },
  { tag: 'td-scan-input', attrs: 'label="Mã vạch"', restruct: ['multiple', ''] },
  { tag: 'td-dropzone', attrs: 'label="Tệp"', restruct: ['label', 'Tài liệu'] },
  { tag: 'td-tree', attrs: 'label="Chuyên mục"', restruct: ['label', 'Mục'],
    setup: (el) => { el.data = [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }]; } },
  { tag: 'td-checkbox', attrs: 'label="Đồng ý"', restruct: ['size', 'lg'] },
  { tag: 'td-toggle', attrs: 'label="Thông báo"', restruct: ['size', 'lg'] },
  { tag: 'td-icon-picker', attrs: 'label="Biểu tượng"', restruct: ['label', 'Icon'] },
  { tag: 'td-rich-text', attrs: 'label="Mô tả"', restruct: ['label', 'Nội dung'] },
];

let n = 0;
/** a form with the control + a page summary line outside it (the cross-field message) */
async function mount(c, extra = '') {
  const form = document.createElement('form');
  const id = `si${++n}`;
  form.innerHTML = `<${c.tag} id="${id}" name="f${n}" ${c.attrs} ${extra}></${c.tag}>`;
  const sum = document.createElement('p');
  sum.id = `${id}-sum`;
  sum.textContent = '  Giá bán phải nhỏ hơn giá gốc ';
  document.body.append(form, sum);
  cleanup.push(() => { form.remove(); sum.remove(); });
  const el = form.firstElementChild;
  c.setup?.(el);
  await tick();
  await tick();
  return { el, form, sumId: sum.id };
}
const target = (el) => el._ariaTarget();
const invalid = (el) => target(el)?.getAttribute('aria-invalid') === 'true';
const described = (el) => (target(el)?.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean);
const errorNote = (el) => !!el.querySelector('.td-field-error');

describe('v0.164.0 setInvalid — every control with the error contract', () => {
  for (const c of CONTROLS) {
    describe(c.tag, () => {
      it('setInvalid(true, { describedBy }) → aria-invalid, no note, summary id described, customError + its text', async () => {
        const { el, sumId } = await mount(c);
        el.setInvalid(true, { describedBy: [sumId] });
        expect(invalid(el), 'aria-invalid').to.equal(true);
        expect(errorNote(el), 'no error note').to.equal(false);
        expect(target(el).hasAttribute('aria-errormessage')).to.equal(false);
        expect(described(el)).to.include(sumId);
        expect(el.validity.customError).to.equal(true);
        expect(el.checkValidity()).to.equal(false);
        expect(el.validationMessage).to.equal('Giá bán phải nhỏ hơn giá gốc');
        expect(el.errorMessage).to.equal('');
      });

      it('a structural re-render keeps the state', async () => {
        const { el, sumId } = await mount(c);
        el.setInvalid(true, { describedBy: [sumId] });
        el.setAttribute(c.restruct[0], c.restruct[1]);
        await tick();
        await tick();
        expect(invalid(el), 'aria-invalid after re-render').to.equal(true);
        expect(described(el)).to.include(sumId);
        expect(el.validity.customError).to.equal(true);
      });

      it('setInvalid(false) removes only its ids; page ids stay; validity clean', async () => {
        const { el, sumId } = await mount(c);
        el.setInvalid(true, { describedBy: [sumId] });
        const t = target(el);
        t.setAttribute('aria-describedby', `${t.getAttribute('aria-describedby') || ''} page-desc`.trim());
        el.setInvalid(false);
        expect(invalid(el)).to.equal(false);
        expect(described(el)).to.include('page-desc');
        expect(described(el)).to.not.include(sumId);
        expect(el.validity.customError).to.equal(false);
      });

      it('setError and setInvalid are independent', async () => {
        const { el, sumId } = await mount(c);
        el.setInvalid(true, { describedBy: [sumId] });
        el.setError('Sai');
        expect(errorNote(el)).to.equal(true);
        expect(el.validationMessage).to.equal('Sai');
        el.setError('');
        expect(errorNote(el)).to.equal(false);
        expect(invalid(el), 'still invalid after setError(\'\')').to.equal(true);
        el.setError('Sai');
        el.setInvalid(false);
        expect(invalid(el), 'setError keeps aria-invalid').to.equal(true);
        expect(errorNote(el)).to.equal(true);
        expect(el.validity.customError).to.equal(false);
      });

      it('form reset clears setInvalid and setError', async () => {
        const { el, form, sumId } = await mount(c);
        el.setInvalid(true, { describedBy: [sumId] });
        el.setError('Sai');
        form.reset();
        await tick();
        await tick();
        expect(invalid(el)).to.equal(false);
        expect(errorNote(el)).to.equal(false);
        expect(described(el)).to.not.include(sumId);
        expect(el.validity.customError).to.equal(false);
      });
    });
  }
});

describe('v0.164.0 setInvalid — interplay (td-input-field)', () => {
  const c = CONTROLS[0];

  it('label change (re-render) keeps aria-invalid + the summary id', async () => {
    const { el, sumId } = await mount(c);
    el.setInvalid(true, { describedBy: sumId });
    el.setAttribute('label', 'Giá khuyến mãi');
    await tick();
    expect(invalid(el)).to.equal(true);
    expect(described(el)).to.include(sumId);
  });

  it('required + empty: valueMissing keeps its message; customError added; filled → only customError', async () => {
    const { el, sumId } = await mount(c, 'required');
    el.setInvalid(true, { describedBy: [sumId] });
    expect(el.validity.valueMissing).to.equal(true);
    expect(el.validity.customError).to.equal(true);
    expect(el.validationMessage).to.not.equal('Giá bán phải nhỏ hơn giá gốc');
    el.value = '100';
    expect(el.validity.valueMissing).to.equal(false);
    expect(el.validationMessage).to.equal('Giá bán phải nhỏ hơn giá gốc');
  });

  it('setCustomValidity wins the message; clearing it brings the summary text back', async () => {
    const { el, sumId } = await mount(c);
    el.setInvalid(true, { describedBy: [sumId] });
    el.setCustomValidity('Tuỳ chỉnh');
    expect(el.validationMessage).to.equal('Tuỳ chỉnh');
    el.setCustomValidity('');
    expect(el.validity.customError).to.equal(true);
    expect(el.validationMessage).to.equal('Giá bán phải nhỏ hơn giá gốc');
  });

  it('no describedBy text → TdFormElement.labels.invalid; the page can translate it', async () => {
    const { el } = await mount(c);
    const before = TdFormElement.labels.invalid;
    el.setInvalid(true);
    expect(el.validationMessage).to.equal('Giá trị không hợp lệ');
    TdFormElement.labels.invalid = 'Invalid value';
    el.setInvalid(true);
    expect(el.validationMessage).to.equal('Invalid value');
    TdFormElement.labels.invalid = before;
  });

  it('two fields share one summary line (cross-field)', async () => {
    const a = await mount(CONTROLS[0]);
    const b = await mount(CONTROLS[1]);
    for (const x of [a.el, b.el]) x.setInvalid(true, { describedBy: [a.sumId] });
    expect(described(a.el)).to.include(a.sumId);
    expect(described(b.el)).to.include(a.sumId);
    expect(invalid(a.el) && invalid(b.el)).to.equal(true);
  });

  it('called before the element is connected: applied on the first render', async () => {
    const form = document.createElement('form');
    const el = document.createElement('td-input-field');
    el.setAttribute('label', 'Sớm');
    el.setInvalid(true, { describedBy: ['early-sum'] });
    form.appendChild(el);
    document.body.appendChild(form);
    cleanup.push(() => form.remove());
    await tick();
    expect(invalid(el)).to.equal(true);
    expect(described(el)).to.include('early-sum');
  });
});

describe('v0.164.0 setInvalid — td-check-matrix (no error contract)', () => {
  it('ignored, like setError()', async () => {
    const { el, sumId } = await mount({ tag: 'td-check-matrix', attrs: 'label="Quyền"', setup: (x) => { x.setData(MATRIX()); } });
    el.setInvalid(true, { describedBy: [sumId] });
    expect(el.validity.customError).to.equal(false);
    expect(described(el)).to.not.include(sumId);
  });
});
