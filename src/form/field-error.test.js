/**
 * ADR 0058 field-error (setFieldError / clearFieldError / setFieldNote) on a minimal self-written DOM (pure module: no
 * customElements shim needed). The real-browser behaviour (td.css, hydration of a server host, TdFormValidation):
 * td-k-dsu-21-field-error.engines.browser-test.js.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { setFieldError, clearFieldError, setFieldNote } from './field-error.js';

class FakeEl {
  constructor(localName, doc, cls = '') {
    this.nodeType = 1;
    this.localName = localName;
    this.ownerDocument = doc;
    this.parentElement = null;
    this.children = [];
    this.attrs = new Map();
    this.id = '';
    this.className = cls;
    this.hidden = false;
    this.text = '';
    const self = this;
    this.classList = { contains: (c) => self.className.split(/\s+/).includes(c) };
  }
  getAttribute(n) { return this.attrs.has(n) ? this.attrs.get(n) : null; }
  hasAttribute(n) { return this.attrs.has(n); }
  setAttribute(n, v) { this.attrs.set(n, String(v)); }
  removeAttribute(n) { this.attrs.delete(n); }
  get textContent() { return this.text; }
  set textContent(v) { this.text = String(v); }
  appendChild(c) { return this.insertBefore(c, null); }
  insertBefore(c, ref) {
    if (c.parentElement) c.remove();
    const i = ref ? this.children.indexOf(ref) : -1;
    if (i < 0) this.children.push(c); else this.children.splice(i, 0, c);
    c.parentElement = this;
    return c;
  }
  get firstChild() { return this.children[0] || null; }
  get nextSibling() { const p = this.parentElement; return p ? p.children[p.children.indexOf(this) + 1] || null : null; }
  remove() { if (this.parentElement) this.parentElement.children.splice(this.parentElement.children.indexOf(this), 1); this.parentElement = null; }
  closest(sel) {
    assert.equal(sel, '.td-field');
    for (let n = this; n; n = n.parentElement) if (n.classList.contains('td-field')) return n;
    return null;
  }
  querySelector(sel) {
    const test = sel === '.td-field__control' ? (e) => e.classList.contains('td-field__control')
      : (e) => ['input', 'select', 'textarea'].includes(e.localName) && e.getAttribute('type') !== 'hidden';
    const walk = (e) => { for (const c of e.children) { if (test(c)) return c; const r = walk(c); if (r) return r; } return null; };
    return walk(this);
  }
}
const doc = { createElement: (n) => new FakeEl(n, doc), defaultView: { customElements: { get: () => undefined } } };

/** what td_field() prints: div.td-field#f > label + input#f-control + footer[hidden] > note#f-note[hidden] */
function field({ error = '', hint = '', id = 'f' } = {}) {
  const root = new FakeEl('div', doc, 'td-field td-field--md'); root.id = id;
  const input = new FakeEl('input', doc, 'td-field__control'); input.id = id + '-control';
  root.appendChild(input);
  const footer = new FakeEl('div', doc, 'td-field__footer'); footer.hidden = !hint && !error;
  root.appendChild(footer);
  let err = null;
  if (error) {
    err = new FakeEl('span', doc, 'td-field-error'); err.id = id + '-error'; err.text = error; err.setAttribute('data-for', id);
    footer.appendChild(err);
    input.setAttribute('aria-invalid', 'true'); input.setAttribute('aria-errormessage', id + '-error');
  }
  const note = new FakeEl('div', doc, 'td-field__note'); note.id = id + '-note'; note.text = hint; note.hidden = !hint || !!error;
  footer.appendChild(note);
  const desc = [hint && !error ? id + '-note' : '', error ? id + '-error' : ''].filter(Boolean).join(' ');
  if (desc) input.setAttribute('aria-describedby', desc);
  return { root, input, footer, note, err };
}

describe('setFieldError / clearFieldError on a host-less .td-field', () => {
  it('shows the error in the footer in the state the server prints for `error`', () => {
    const f = field({ hint: 'Gợi ý' });
    setFieldError(f.input, 'Sai rồi');
    const err = f.footer.children[0];
    assert.equal(err.className, 'td-field-error');
    assert.equal(err.id, 'f-error');
    assert.equal(err.getAttribute('data-for'), 'f');
    assert.equal(err.textContent, 'Sai rồi');
    assert.equal(f.footer.hidden, false);
    assert.equal(f.note.hidden, true);
    assert.equal(f.input.getAttribute('aria-invalid'), 'true');
    assert.equal(f.input.getAttribute('aria-errormessage'), 'f-error');
    assert.equal(f.input.getAttribute('aria-describedby'), 'f-error');
  });

  it('the target may be the field root or any element inside it; a second call replaces the text in the same node', () => {
    const f = field();
    setFieldError(f.root, 'A');
    setFieldError(f.footer, 'B');
    assert.equal(f.footer.children.filter((c) => c.classList.contains('td-field-error')).length, 1);
    assert.equal(f.footer.children[0].textContent, 'B');
  });

  it('clear removes the line, restores the note and drops the ARIA it set; the footer hides when nothing shows', () => {
    const f = field({ hint: 'Gợi ý' });
    setFieldError(f.input, 'Sai');
    clearFieldError(f.input);
    assert.equal(f.footer.children.some((c) => c.classList.contains('td-field-error')), false);
    assert.equal(f.note.hidden, false);
    assert.equal(f.input.getAttribute('aria-invalid'), null);
    assert.equal(f.input.getAttribute('aria-errormessage'), null);
    assert.equal(f.input.getAttribute('aria-describedby'), 'f-note');
    const g = field();
    setFieldError(g.input, 'Sai');
    setFieldError(g.input, '');
    assert.equal(g.footer.hidden, true);
    assert.equal(g.input.getAttribute('aria-describedby'), null);
  });

  it('null / undefined / "" clear; clear is idempotent and also removes an error the server printed', () => {
    const f = field({ error: 'Từ server', hint: 'H' });
    setFieldError(f.input, null);
    assert.equal(f.footer.children.length, 1);
    assert.equal(f.note.hidden, false);
    clearFieldError(f.input);
    setFieldError(f.input, undefined);
    assert.equal(f.footer.children.length, 1);
    assert.equal(f.input.getAttribute('aria-invalid'), null);
  });

  it('author aria-describedby tokens stay, in order', () => {
    const f = field();
    f.input.setAttribute('aria-describedby', 'site-1 site-2');
    setFieldError(f.input, 'X');
    assert.equal(f.input.getAttribute('aria-describedby'), 'site-1 site-2 f-error');
    clearFieldError(f.input);
    assert.equal(f.input.getAttribute('aria-describedby'), 'site-1 site-2');
  });

  it('creates the footer when the markup has none; ids fall back to the control id, else a generated one', () => {
    const root = new FakeEl('div', doc, 'td-field'); // hand-written, no id, no footer
    const input = new FakeEl('input', doc, 'td-field__control'); input.id = 'phone-control';
    root.appendChild(input);
    setFieldError(root, 'Sai số');
    assert.equal(root.children[1].className, 'td-field__footer');
    assert.equal(root.children[1].children[0].id, 'phone-error');
    const bare = new FakeEl('div', doc, 'td-field');
    setFieldError(bare, 'Lỗi'); // no control at all: only the line
    assert.match(bare.id, /^td-field-\d+$/);
    assert.equal(bare.children[0].children[0].id, bare.id + '-error');
  });

  it('text only: markup characters stay characters, numbers are stringified', () => {
    const f = field();
    setFieldError(f.input, '<img src=x onerror=alert(1)> & "q"');
    assert.equal(f.footer.children[0].textContent, '<img src=x onerror=alert(1)> & "q"');
    assert.equal(f.footer.children[0].children.length, 0);
    setFieldError(f.input, 5);
    assert.equal(f.footer.children[0].textContent, '5');
  });

  it('ARIA ownership: aria-invalid / aria-errormessage pointing at another error line are not taken over nor removed', () => {
    const f = field();
    f.input.setAttribute('aria-invalid', 'true'); f.input.setAttribute('aria-errormessage', 'other-error');
    setFieldError(f.input, 'Của helper');
    assert.equal(f.input.getAttribute('aria-errormessage'), 'other-error');
    clearFieldError(f.input);
    assert.equal(f.input.getAttribute('aria-errormessage'), 'other-error');
    assert.equal(f.input.getAttribute('aria-invalid'), 'true');
  });

  it('TypeError for a target that is neither a host with the error contract nor inside .td-field', () => {
    const lone = new FakeEl('div', doc, 'x');
    assert.throws(() => setFieldError(lone, 'a'), TypeError);
    assert.throws(() => clearFieldError(null), TypeError);
    assert.throws(() => setFieldNote({}, 'a'), TypeError);
    class NoContract { static errorContract = false; }
    const host = new FakeEl('td-checkbox', doc); host.setError = () => {}; Object.defineProperty(host, 'constructor', { value: NoContract });
    assert.throws(() => setFieldError(host, 'a'), /no error contract/);
  });
});

describe('setFieldNote', () => {
  it('sets the note text (hidden while an error shows, back after), creating note and footer when missing', () => {
    const f = field();
    setFieldNote(f.input, 'Gợi ý mới');
    assert.equal(f.note.textContent, 'Gợi ý mới');
    assert.equal(f.note.hidden, false);
    assert.equal(f.footer.hidden, false);
    assert.equal(f.input.getAttribute('aria-describedby'), 'f-note');
    setFieldError(f.input, 'Lỗi');
    setFieldNote(f.input, 'Đổi khi đang lỗi');
    assert.equal(f.note.hidden, true);
    clearFieldError(f.input);
    assert.equal(f.note.hidden, false);
    assert.equal(f.note.textContent, 'Đổi khi đang lỗi');
    setFieldNote(f.input, '');
    assert.equal(f.note.hidden, true);
    assert.equal(f.footer.hidden, true);
    assert.equal(f.input.getAttribute('aria-describedby'), null);

    const root = new FakeEl('div', doc, 'td-field'); root.id = 'z';
    root.appendChild(new FakeEl('input', doc, 'td-field__control'));
    setFieldNote(root, ''); // nothing to create for an empty note
    assert.equal(root.children.length, 1);
    setFieldNote(root, 'Chú thích');
    assert.equal(root.children[1].children[0].className, 'td-field__note');
    assert.equal(root.children[1].children[0].id, 'z-note');
  });
});

describe('td hosts', () => {
  function host(extra = {}) {
    const h = new FakeEl('td-input-field', doc);
    Object.defineProperty(h, 'constructor', { value: class KitHost { static errorContract = true; } }); // the kit brand
    const calls = [];
    h.setError = (m) => calls.push(['error', m]);
    h.setHelper = (m) => calls.push(['helper', m]);
    Object.assign(h, extra);
    const inner = new FakeEl('div', doc, 'td-field'); h.appendChild(inner);
    return { h, inner, calls };
  }

  it('delegates to setError / setHelper (also from an element inside the host); null / undefined clear', () => {
    const { h, inner, calls } = host();
    setFieldError(h, 'A');
    setFieldError(inner, 'B');
    setFieldError(h, null);
    clearFieldError(h);
    setFieldNote(h, 'N');
    setFieldNote(inner, undefined);
    assert.deepEqual(calls, [['error', 'A'], ['error', 'B'], ['error', ''], ['error', ''], ['helper', 'N'], ['helper', '']]);
    assert.equal(inner.children.length, 0, 'the host markup is not touched');
  });

  it('setFieldNote on a host without setHelper is a TypeError', () => {
    const { h } = host({ setHelper: undefined });
    assert.throws(() => setFieldNote(h, 'x'), TypeError);
  });

  it('a kit host that is not defined yet (server markup before the module loads) keeps the intent in error-text / helper-text', () => {
    const h = new FakeEl('td-input-field', doc); // no setError: not upgraded; customElements.get() = undefined
    h.setAttribute('data-td-ssr', 'input-field@1'); // what the PHP adapter prints
    const inner = new FakeEl('div', doc, 'td-field'); h.appendChild(inner);
    setFieldError(inner, 'Sai');
    setFieldNote(h, 'Gợi ý');
    assert.equal(h.getAttribute('error-text'), 'Sai');
    assert.equal(h.getAttribute('helper-text'), 'Gợi ý');
    assert.equal(inner.children.length, 0);
    clearFieldError(h);
    setFieldNote(h, null);
    assert.equal(h.hasAttribute('error-text'), false);
    assert.equal(h.hasAttribute('helper-text'), false);
  });
});

describe('foreign wrappers are never called (security review SEC-1)', () => {
  it('a custom element that merely has setError() / setHelper() is not a kit host: the .td-field inside takes the text-only path', () => {
    const calls = [];
    const wrap = new FakeEl('ext-wrapper', doc);
    wrap.setError = (m) => calls.push(['error', m]);
    wrap.setHelper = (m) => calls.push(['helper', m]);
    const f = field();
    wrap.appendChild(f.root);
    setFieldError(f.input, '<b>x</b>');
    setFieldNote(f.input, '<i>n</i>');
    assert.deepEqual(calls, []);
    assert.equal(f.footer.children[0].textContent, '<b>x</b>');
  });

  it('a td-* element with setError but without the kit brand (errorContract) is not a kit host either', () => {
    const calls = [];
    const wrap = new FakeEl('td-lookalike', doc);
    wrap.setError = (m) => calls.push(m);
    Object.defineProperty(wrap, 'constructor', { value: class Plain {} });
    const f = field();
    wrap.appendChild(f.root);
    setFieldError(f.input, 'x');
    assert.deepEqual(calls, []);
    assert.equal(f.footer.children[0].textContent, 'x');
  });

  it('an undefined td-* ancestor without the server marker is not trusted (no attribute written); the target itself or data-td-ssr is', () => {
    const wrap = new FakeEl('td-input-field', doc); // kit tag, not defined, no data-td-ssr
    const f = field();
    wrap.appendChild(f.root);
    setFieldError(f.input, 'Sai');
    setFieldNote(f.input, 'Gợi ý');
    assert.equal(wrap.hasAttribute('error-text'), false);
    assert.equal(wrap.hasAttribute('helper-text'), false);
    assert.equal(f.footer.children[0].textContent, 'Sai');
    setFieldError(wrap, 'Tự nó'); // the target itself: a declarative attribute
    assert.equal(wrap.getAttribute('error-text'), 'Tự nó');
  });
});

describe('foreign td-* look-alikes with a forged errorContract (security review SEC-1, round 2)', () => {
  it('a td-* tag outside the fixed kit list is never a host whatever errorContract / setError it carries', () => {
    for (const contract of [true, null, undefined, 0, 'yes']) {
      const calls = [];
      const wrap = new FakeEl('td-foreign-field', doc);
      wrap.setError = (m) => calls.push(m);
      wrap.setHelper = (m) => calls.push(m);
      Object.defineProperty(wrap, 'constructor', { value: class Forged { static errorContract = contract; } });
      const f = field();
      wrap.appendChild(f.root);
      setFieldError(f.input, '<b>x</b>');
      setFieldNote(f.input, 'n');
      assert.deepEqual(calls, [], String(contract));
      assert.equal(f.footer.children[0].textContent, '<b>x</b>');
    }
  });

  it('an undefined foreign td-* target, or an unknown ancestor carrying data-td-ssr, gets no attribute', () => {
    const own = new FakeEl('td-foreign-field', doc);
    assert.throws(() => setFieldError(own, 'x'), TypeError); // not a kit host, not inside .td-field
    const wrap = new FakeEl('td-foreign-wrap', doc);
    wrap.setAttribute('data-td-ssr', 'x@1');
    const f = field();
    wrap.appendChild(f.root);
    setFieldError(f.input, 'Sai');
    assert.equal(wrap.hasAttribute('error-text'), false);
    assert.equal(f.footer.children[0].textContent, 'Sai');
  });

  it('a kit tag whose class does not opt in (errorContract !== true) is a TypeError, not a call', () => {
    const h = new FakeEl('td-dropdown', doc);
    h.setError = () => assert.fail('must not be called');
    Object.defineProperty(h, 'constructor', { value: class NoOptIn { static errorContract = null; } });
    assert.throws(() => setFieldError(h, 'x'), /no error contract/);
  });

  it('the fixed tag list equals the kit classes that opt in (src/form + the checkable base)', async () => {
    const { readFile, readdir } = await import('node:fs/promises');
    const dir = new URL('./', import.meta.url);
    const mine = await readFile(new URL('./field-error.js', import.meta.url), 'utf8');
    const listed = new Set([...mine.match(/KIT_FIELD_TAGS = new Set\(\[([\s\S]*?)\]\)/)[1].matchAll(/'(td-[a-z-]+)'/g)].map((m) => m[1]));
    const found = new Set();
    for (const name of await readdir(dir)) {
      if (!/^td-[a-z-]+\.js$/.test(name) || /\.(test|stories|browser-test)\.js$/.test(name)) continue;
      const text = await readFile(new URL(name, dir), 'utf8');
      const tag = /(?:defineElement|customElements\.define)\(\s*'(td-[a-z-]+)'/.exec(text);
      if (tag && (/static get errorContract\(\) \{ return true; \}/.test(text) || /extends TdCheckableElement/.test(text))) found.add(tag[1]);
    }
    assert.deepEqual([...listed].sort(), [...found].sort());
  });
});

describe('module contract', () => {
  it('writes text and attributes only: no innerHTML / style / insertAdjacentHTML in the source', async () => {
    const { readFile } = await import('node:fs/promises');
    const src = await readFile(new URL('./field-error.js', import.meta.url), 'utf8');
    for (const bad of ['innerHTML', 'outerHTML', 'insertAdjacentHTML', '.style', "'style'", 'instanceof']) {
      assert.equal(src.replace(/\/\*[\s\S]*?\*\//g, '').includes(bad), false, bad);
    }
  });
});
