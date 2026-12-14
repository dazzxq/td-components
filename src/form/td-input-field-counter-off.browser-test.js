import { expect } from '@esm-bundle/chai';

// `counter="off"` (K-DCMS-03): the limit stays, the counter (and its describedby id) goes, the empty footer collapses.
// Default (no attribute / any other value) = the counter as before.
const link = document.createElement('link');
link.rel = 'stylesheet';
link.href = '/td.css';
document.head.appendChild(link);
await new Promise((r) => { link.onload = r; link.onerror = r; });

await import('./td-input-field.js');

const host = document.createElement('div');
document.body.appendChild(host);
afterEach(() => host.replaceChildren());

function mk(attrs = '') {
  host.insertAdjacentHTML('beforeend', `<td-input-field id="cf" label="Ô" ${attrs}></td-input-field>`);
  const el = host.lastElementChild;
  return el;
}
const ctl = (el) => el.querySelector('.td-field__control');
const counter = (el) => el.querySelector('.td-field__counter');
const footer = (el) => el.querySelector('.td-field__footer');
const desc = (el) => ctl(el).getAttribute('aria-describedby');
const type = (el, text) => { ctl(el).value = text; ctl(el).dispatchEvent(new Event('input', { bubbles: true })); };

describe('td-input-field counter="off"', () => {
  it('default unchanged: max-length renders the counter, listed in aria-describedby, footer visible', () => {
    for (const attrs of ['max-length="10"', 'max-length="10" counter="on"', 'max-length="10" counter=""']) {
      const el = mk(attrs);
      expect(counter(el), attrs).to.not.equal(null);
      expect(counter(el).textContent).to.equal('0/10 ký tự');
      expect(desc(el)).to.equal('cf-counter');
      expect(footer(el).hidden).to.equal(false);
      el.remove();
    }
  });

  it('off: no counter, no describedby id, footer collapsed, maxlength cap kept', () => {
    const el = mk('max-length="5" counter="off"');
    expect(counter(el)).to.equal(null);
    expect(desc(el)).to.equal(null);
    expect(footer(el).hidden).to.equal(true);
    expect(ctl(el).getAttribute('maxlength')).to.equal('5');
    el.setValue('abcdefgh');
    expect(el.getValue()).to.equal('abcde');
    type(el, 'ab');
    expect(counter(el)).to.equal(null);
  });

  it('off + word limit: still truncates, still no counter; tooLong still validates', () => {
    const el = mk('type="textarea" max-length="2" limit-type="word" counter="off"');
    el.setValue('a b c d');
    expect(el.getValue()).to.equal('a b');
    expect(counter(el)).to.equal(null);
    const lim = mk('max-length="3" counter="off" value="abcdef"');
    expect(lim.validity.valid).to.equal(false);
    expect(lim.validity.tooLong).to.equal(true);
  });

  it('off keeps the helper note in the footer (visible) and the error', () => {
    const el = mk('max-length="5" counter="off" helper-text="Gợi ý"');
    expect(footer(el).hidden).to.equal(false);
    expect(desc(el)).to.equal('cf-note');
    expect(counter(el)).to.equal(null);
  });

  it('runtime toggle both ways keeps the typed value and the focus-free state', () => {
    const el = mk('max-length="10"');
    type(el, 'abc');
    expect(counter(el).textContent).to.equal('3/10 ký tự');
    el.setAttribute('counter', 'off');
    expect(counter(el)).to.equal(null);
    expect(desc(el)).to.equal(null);
    expect(footer(el).hidden).to.equal(true);
    expect(el.getValue()).to.equal('abc');
    el.removeAttribute('counter');
    expect(counter(el).textContent).to.equal('3/10 ký tự');
    expect(desc(el)).to.equal('cf-counter');
    expect(footer(el).hidden).to.equal(false);
    expect(el.getValue()).to.equal('abc');
    el.setAttribute('counter', 'off');
    el.setAttribute('max-length', '20');
    expect(counter(el)).to.equal(null);
  });

  it('counter="off" without max-length is a no-op', () => {
    const el = mk('counter="off"');
    expect(counter(el)).to.equal(null);
    expect(footer(el).hidden).to.equal(true);
  });
});
