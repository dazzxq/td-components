import { expect } from '@esm-bundle/chai';
import './td-input-field.js';
import { setFieldError, clearFieldError, setFieldNote } from './field-error.js';
import { TdFormValidation } from '../utils/form-validation.js';

// K-DSU-21 (ADR 0058) — setFieldError / clearFieldError / setFieldNote on the markup PHP td_field() prints (a .td-field with no host),
// on a <td-input-field> host and on a kit host whose module is not defined yet; with the real td.css, in Chromium, Firefox AND WebKit.
// DOM nodes are compared as booleans / strings (a failing chai assertion carrying DOM nodes hangs the runner).
const link = document.createElement('link');
link.rel = 'stylesheet';
link.href = '/td.css';
document.head.appendChild(link);
await new Promise((r) => { link.onload = r; link.onerror = r; });

const stage = document.createElement('div');
document.body.appendChild(stage);
afterEach(() => { stage.innerHTML = ''; });

/** exactly what td_field('email', '', ['id' => 'f', 'label' => 'Email', 'hint' => …]) prints (native mode) */
const SSR = (o = {}) => '<div class="td-field td-field--md" id="f"><label class="td-field__label" id="f-label" for="f-control">Email</label>'
  + `<input type="email" class="td-field__control" id="f-control" name="email" aria-describedby="${o.hint ? 'f-note' : ''}">`
  + `<div class="td-field__footer"${o.hint ? '' : ' hidden'}><div class="td-field__note" id="f-note"${o.hint ? '' : ' hidden'}>${o.hint || ''}</div></div></div>`;
const mount = (html) => { stage.innerHTML = html; return stage; };
const q = (s) => stage.querySelector(s);
const shown = (el) => !!el && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
const raf = () => new Promise((r) => requestAnimationFrame(r));

describe('field-error: host-less .td-field (td_field() native markup)', () => {
  it('shows the error line in the footer, hides the note, sets the ARIA; clear restores the printed state', () => {
    mount(SSR({ hint: 'Gợi ý' }));
    const before = stage.innerHTML;
    setFieldError(q('#f-control'), 'Email đã tồn tại');
    const err = q('.td-field__footer > .td-field-error');
    expect(err.textContent).to.equal('Email đã tồn tại');
    expect(err.id).to.equal('f-error');
    expect(err.getAttribute('data-for')).to.equal('f');
    expect(shown(err)).to.equal(true);
    expect(getComputedStyle(err).display).to.equal('block');
    expect(shown(q('.td-field__note'))).to.equal(false);
    expect(shown(q('.td-field__footer'))).to.equal(true);
    const c = q('#f-control');
    expect(c.getAttribute('aria-invalid')).to.equal('true');
    expect(c.getAttribute('aria-errormessage')).to.equal('f-error');
    expect(c.getAttribute('aria-describedby')).to.equal('f-error');
    expect(getComputedStyle(err).color).to.not.equal(getComputedStyle(q('#f-label')).color);
    clearFieldError(q('#f'));
    expect(q('.td-field-error') === null).to.equal(true);
    expect(shown(q('.td-field__note'))).to.equal(true);
    expect(c.getAttribute('aria-invalid')).to.equal(null);
    expect(c.getAttribute('aria-describedby')).to.equal('f-note');
    clearFieldError(c); // idempotent
    expect(stage.innerHTML.replace(/ aria-describedby="f-note"/, ' aria-describedby="f-note"')).to.equal(before);
  });

  it('a field without helper: the footer shows with the error and hides again after clear', () => {
    mount(SSR());
    expect(shown(q('.td-field__footer'))).to.equal(false);
    setFieldError(q('#f'), 'Sai');
    expect(shown(q('.td-field__footer'))).to.equal(true);
    setFieldError(q('#f'), '');
    expect(shown(q('.td-field__footer'))).to.equal(false);
    expect(q('#f-control').hasAttribute('aria-describedby')).to.equal(false);
  });

  it('is text only: markup in the message stays text, nothing is created from it', () => {
    mount(SSR());
    setFieldError(q('#f'), '<img src=x onerror="window.__xss=1"><b>x</b>');
    expect(q('.td-field-error').children.length).to.equal(0);
    expect(q('.td-field-error').textContent).to.equal('<img src=x onerror="window.__xss=1"><b>x</b>');
    expect(window.__xss).to.equal(undefined);
    expect(stage.querySelector('[style]') === null).to.equal(true);
    setFieldNote(q('#f'), '<i>n</i>');
    expect(q('.td-field__note').children.length).to.equal(0);
  });

  it('setFieldNote: shows / replaces / clears the helper; stays hidden while an error shows', () => {
    mount(SSR());
    setFieldNote(q('#f'), 'Dùng email công ty');
    expect(shown(q('.td-field__note'))).to.equal(true);
    expect(q('#f-control').getAttribute('aria-describedby')).to.equal('f-note');
    setFieldError(q('#f'), 'Sai');
    expect(shown(q('.td-field__note'))).to.equal(false);
    clearFieldError(q('#f'));
    expect(q('.td-field__note').textContent).to.equal('Dùng email công ty');
    expect(shown(q('.td-field__note'))).to.equal(true);
    setFieldNote(q('#f'), '');
    expect(shown(q('.td-field__footer'))).to.equal(false);
  });

  it('hand-written field without footer / ids (composite control): the footer and ids are created', () => {
    mount('<div class="td-field"><label class="td-field__label" for="ph">Điện thoại</label><div class="td-field__control" id="ph" tabindex="0"></div></div>');
    setFieldError(q('.td-field'), 'Sai số');
    const err = q('.td-field > .td-field__footer > .td-field-error');
    expect(err.textContent).to.equal('Sai số');
    expect(shown(err)).to.equal(true);
    expect(q('#ph').getAttribute('aria-errormessage')).to.equal(err.id);
    expect(err.id).to.equal('ph-error'); // the control id is the base when the field has none
  });

  it('default unchanged: not calling the helper leaves the printed markup alone, and importing it changes nothing', async () => {
    mount(SSR({ hint: 'H' }));
    const html = stage.innerHTML;
    await import('./field-error.js');
    expect(stage.innerHTML).to.equal(html);
  });

  it('TdFormValidation: its note is not touched by clearFieldError, the helper line is not touched by validate()/clear()', () => {
    mount('<form novalidate>' + SSR().replace('<input type="email"', '<input required type="email"') + '</form>');
    const form = q('form');
    setFieldError(q('#f'), 'Của helper');
    TdFormValidation.clear(form); // owns only [data-td-fv]
    expect(q('.td-field__footer .td-field-error').textContent).to.equal('Của helper');
    clearFieldError(q('#f'));
    TdFormValidation.validate(form, { focus: false });
    const own = form.querySelector('.td-field-error[data-td-fv]');
    expect(own !== null).to.equal(true);
    clearFieldError(q('#f')); // nothing of ours to clear: the validation note and its ARIA stay
    expect(form.querySelector('.td-field-error[data-td-fv]') === own).to.equal(true);
    expect(q('#f-control').getAttribute('aria-invalid')).to.equal('true');
  });
});

describe('field-error: kit hosts', () => {
  it('<td-input-field>: delegates to setError / setHelper (one line, the component\'s own markup)', async () => {
    mount('<td-input-field name="email" label="Email"></td-input-field>');
    const host = q('td-input-field');
    await customElements.whenDefined('td-input-field');
    await raf();
    setFieldError(host, 'Sai email');
    expect(host.errorMessage).to.equal('Sai email');
    expect(host.querySelectorAll('.td-field-error').length).to.equal(1);
    setFieldError(host.querySelector('.td-field__control'), 'Sai nữa'); // an element inside the host resolves to the host
    expect(host.errorMessage).to.equal('Sai nữa');
    setFieldNote(host, 'Gợi ý');
    expect(host.querySelector('.td-field__note').textContent).to.equal('Gợi ý');
    clearFieldError(host);
    expect(host.errorMessage).to.equal('');
    expect(host.querySelector('.td-field-error') === null).to.equal(true);
    setFieldError(host, 'x');
    setFieldError(host, null);
    expect(host.errorMessage).to.equal('');
  });

  it('a kit host the page has not defined yet keeps the intent in error-text / helper-text and shows it once it upgrades', async () => {
    expect(customElements.get('td-number-input')).to.equal(undefined);
    mount('<td-number-input name="qty" label="Số lượng"></td-number-input>');
    const host = q('td-number-input');
    setFieldError(host, 'Quá lớn');
    setFieldNote(host, 'Tối đa 10');
    expect(host.getAttribute('error-text')).to.equal('Quá lớn');
    expect(host.getAttribute('helper-text')).to.equal('Tối đa 10');
    await import('./td-number-input.js');
    await customElements.whenDefined('td-number-input');
    await raf();
    expect(host.errorMessage).to.equal('Quá lớn');
    expect(host.querySelector('.td-field-error').textContent).to.equal('Quá lớn');
  });

  it('a foreign custom element with setError() is not a host: its method is never called with the message', () => {
    class ExtWrap extends HTMLElement {
      setError() { window.__extCalled = true; this.innerHTML = '<b>called</b>'; }
    }
    customElements.define('ext-wrap-k21', ExtWrap);
    mount('<ext-wrap-k21>' + SSR() + '</ext-wrap-k21>');
    setFieldError(q('#f-control'), '<b>x</b>');
    expect(window.__extCalled).to.equal(undefined);
    expect(q('.td-field__footer > .td-field-error').textContent).to.equal('<b>x</b>');
  });

  it('a target that is not a field is a TypeError', () => {
    mount('<div id="x"></div>');
    expect(() => setFieldError(q('#x'), 'a')).to.throw(TypeError);
    expect(() => setFieldNote(null, 'a')).to.throw(TypeError);
  });
});
