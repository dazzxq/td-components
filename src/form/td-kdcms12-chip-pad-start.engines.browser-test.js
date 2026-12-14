import { expect } from '@esm-bundle/chai';

// K-DCMS-12 — --td-chip-pad-start: the inline-start padding of a td-chip-input chip. Default 10px (the pre-existing padding
// 0 3px 0 10px, byte-identical); a site sets the token (host or ancestor) for avatar chips. Chromium + Firefox + WebKit.
const link = document.createElement('link');
link.rel = 'stylesheet';
link.href = '/td.css';
document.head.appendChild(link);
await new Promise((r) => { link.onload = r; link.onerror = r; });
await import('./td-chip-input.js');

const host = document.createElement('div');
document.body.appendChild(host);
const frame = () => new Promise((r) => requestAnimationFrame(() => r()));
afterEach(() => { host.replaceChildren(); });

async function mk(style) {
  host.insertAdjacentHTML('beforeend', '<td-chip-input aria-label="Tác giả"></td-chip-input>');
  const el = host.lastElementChild;
  el.value = [{ value: 'a', label: 'An' }, { value: 'b', label: 'Bình' }];
  if (style) for (const [k, v] of Object.entries(style)) el.style.setProperty(k, v);
  for (let i = 0; i < 5 && !el.querySelector('.td-chip-input__chip'); i++) await frame();
  return el;
}

describe('td-chip-input --td-chip-pad-start (K-DCMS-12)', () => {
  it('default: padding is exactly 0 3px 0 10px (unchanged) and the token resolves to 10px', async () => {
    const el = await mk();
    const chip = el.querySelector('.td-chip-input__chip');
    expect(chip).to.not.equal(null);
    const cs = getComputedStyle(chip);
    expect(cs.paddingLeft).to.equal('10px');
    expect(cs.paddingRight).to.equal('3px');
    expect(cs.paddingTop + cs.paddingBottom).to.equal('0px0px');
    expect(getComputedStyle(el).getPropertyValue('--td-chip-pad-start').trim()).to.equal('10px');
  });

  it('the token on the host moves only the start padding of every chip', async () => {
    const el = await mk({ '--td-chip-pad-start': '3px' });
    const chips = [...el.querySelectorAll('.td-chip-input__chip')];
    expect(chips.length).to.equal(2);
    for (const chip of chips) {
      const cs = getComputedStyle(chip);
      expect(cs.paddingLeft).to.equal('3px');
      expect(cs.paddingRight).to.equal('3px');
    }
  });

  it('the token set on an ancestor is inherited', async () => {
    host.style.setProperty('--td-chip-pad-start', '4px');
    try {
      const el = await mk();
      expect(getComputedStyle(el.querySelector('.td-chip-input__chip')).paddingLeft).to.equal('4px');
    } finally { host.style.removeProperty('--td-chip-pad-start'); }
  });
});
