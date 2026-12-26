import { expect } from '@esm-bundle/chai';
import '../icons/td-icon.js';
import { tdButton } from './button-markup.js';
import { setButtonBusy } from './button-busy.js';
import { BUTTON_MARKUP_CASES } from './button-markup-cases.fixture.js';

// v0.164.0 (garagesale) — tdButton() in Chromium, Firefox AND WebKit: the same tree as the native PHP td_button() markup of
// the shared cases (parsed by the engine, so bare booleans / self-closed svg shapes / entities compare as the browser
// reads them), the same box as the PHP button, and setButtonBusy works on it. Strings / booleans only (a failing chai
// assertion carrying DOM nodes hangs the runner).
const link = document.createElement('link');
link.rel = 'stylesheet';
link.href = '/td.css';
document.head.appendChild(link);
await new Promise((r) => { link.onload = r; link.onerror = r; });

const stage = document.createElement('div');
document.body.appendChild(stage);
afterEach(() => { stage.innerHTML = ''; });
const raf = () => new Promise((r) => requestAnimationFrame(r));
/** the PHP markup as this engine parses it */
function parsed(php) {
  const t = document.createElement('template');
  t.innerHTML = php;
  return t.content.firstElementChild;
}

describe('tdButton (v0.164.0)', () => {
  BUTTON_MARKUP_CASES.forEach(([label, o, php], i) => {
    it(`case ${i}: same tree as td_button (${JSON.stringify(o)})`, () => {
      const mine = tdButton(label, o);
      const theirs = parsed(php);
      expect(mine.outerHTML).to.equal(theirs.outerHTML);
      expect(mine.isEqualNode(theirs), 'isEqualNode').to.equal(true);
    });
  });

  it('same rendered box as the PHP button (icon + label, every size)', async () => {
    for (const size of ['sm', 'md', 'lg']) {
      const php = BUTTON_MARKUP_CASES[2][2].replace('td-btn--sm', `td-btn--${size}`);
      stage.replaceChildren(parsed(php), tdButton('Xoá', { variant: 'danger', size, icon: 'trash', class: 'fd-extra' }));
      await raf();
      const [a, b] = [...stage.children].map((el) => el.getBoundingClientRect());
      expect(Math.round(b.width), `${size} width`).to.equal(Math.round(a.width));
      expect(Math.round(b.height), `${size} height`).to.equal(Math.round(a.height));
    }
  });

  it('setButtonBusy: the shared spinner shows, the button is busy, then restored', async () => {
    const b = tdButton('Lưu', { variant: 'primary' });
    stage.appendChild(b);
    setButtonBusy(b, true);
    const spinner = b.querySelector('.td-btn__spinner');
    expect(b.getAttribute('aria-busy')).to.equal('true');
    expect(spinner.hidden).to.equal(false);
    expect(b.querySelectorAll('.td-btn__spinner').length).to.equal(1);
    setButtonBusy(b, false);
    expect(b.hasAttribute('aria-busy')).to.equal(false);
    expect(spinner.hidden).to.equal(true);
  });

  it('a submit button submits its form; disabled does not', async () => {
    const form = document.createElement('form');
    let submits = 0;
    form.addEventListener('submit', (e) => { e.preventDefault(); submits++; });
    const ok = tdButton('Gửi', { type: 'submit' });
    const off = tdButton('Gửi', { type: 'submit', disabled: true });
    form.append(ok, off);
    stage.appendChild(form);
    off.click();
    expect(submits).to.equal(0);
    ok.click();
    expect(submits).to.equal(1);
  });
});
