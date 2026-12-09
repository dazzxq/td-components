import { expect } from '@esm-bundle/chai';

// v0.139.0 — td-chip-input `backspace-arm` (opt-in two-step Backspace delete): the first plain Backspace in an EMPTY box
// arms the last chip, the second removes it; every other path disarms; without the attribute D11 is unchanged.
// Chromium, Firefox AND WebKit.
const link = document.createElement('link');
link.rel = 'stylesheet';
link.href = '/td.css';
document.head.appendChild(link);
await new Promise((r) => { link.onload = r; link.onerror = r; });

await import('./td-chip-input.js');

const host = document.createElement('div');
document.body.appendChild(host);
const frame = () => new Promise((r) => requestAnimationFrame(() => r()));
afterEach(() => {
  host.replaceChildren();
  host.removeAttribute('data-td-theme');
});

const ITEMS = [{ value: 'a', label: 'An' }, { value: 'b', label: 'Bình' }, { value: 'c', label: 'Cường' }];
function mk(attrs = 'backspace-arm') {
  host.insertAdjacentHTML('beforeend', `<td-chip-input aria-label="Thẻ" ${attrs}></td-chip-input>`);
  const el = host.lastElementChild;
  el.setValue(ITEMS.map((x) => ({ ...x })));
  return el;
}
const inp = (el) => el.querySelector('.td-chip-input__input');
const chips = (el) => [...el.querySelectorAll('.td-chip-input__chip')];
const armed = (el) => chips(el).filter((li) => li.hasAttribute('data-td-armed'));
const status = (el) => el.querySelector('.td-chip-input > [role="status"]').textContent.replace(/ $/, '');
const key = (el, k, o = {}) => {
  const e = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...o });
  inp(el).dispatchEvent(e);
  return e;
};
const values = (el) => el.getValue().map((i) => i.value);
function spy(el, name) {
  const out = [];
  el.addEventListener(name, (e) => { if (e instanceof CustomEvent) out.push(e.detail); });
  return out;
}
async function focused(el) {
  inp(el).focus();
  await frame();
  return el;
}

describe('td-chip-input backspace-arm (v0.139.0)', () => {
  it('first Backspace arms the last chip: attribute, focus stays in the input, announced, nothing removed', async () => {
    const el = await focused(mk());
    const changes = spy(el, 'change');
    const e = key(el, 'Backspace');
    expect(e.defaultPrevented).to.equal(true);
    expect(armed(el)).to.deep.equal([chips(el)[2]]);
    expect(document.activeElement).to.equal(inp(el));
    expect(status(el)).to.equal('Nhấn Backspace lần nữa để xóa Cường');
    expect(values(el)).to.deep.equal(['a', 'b', 'c']);
    expect(changes.length).to.equal(0);
    expect(el.backspaceArm).to.equal(true);
  });

  it('second Backspace removes the armed chip (one change, removed announced, focus in the input)', async () => {
    const el = await focused(mk());
    const changes = spy(el, 'change');
    key(el, 'Backspace');
    const e = key(el, 'Backspace');
    expect(e.defaultPrevented).to.equal(true);
    expect(values(el)).to.deep.equal(['a', 'b']);
    expect(changes.length).to.equal(1);
    expect(changes[0].removed.value).to.equal('c');
    expect(status(el)).to.equal('Đã xóa Cường');
    expect(document.activeElement).to.equal(inp(el));
    expect(armed(el).length).to.equal(0);
    // and again: the new last chip arms first
    key(el, 'Backspace');
    expect(armed(el)).to.deep.equal([chips(el)[1]]);
    expect(values(el)).to.deep.equal(['a', 'b']);
  });

  it('messages.armed / messages.removed override the texts', async () => {
    const el = mk();
    el.messages = { armed: 'Nhấn lần nữa để xoá thẻ {label}', removed: 'Đã xoá thẻ {label}' };
    await focused(el);
    key(el, 'Backspace');
    expect(status(el)).to.equal('Nhấn lần nữa để xoá thẻ Cường');
    key(el, 'Backspace');
    expect(status(el)).to.equal('Đã xoá thẻ Cường');
  });

  it('another key disarms; ArrowLeft disarms and keeps D11 (focus → the last remove button)', async () => {
    const el = await focused(mk());
    key(el, 'Backspace');
    key(el, 'a');
    expect(armed(el).length).to.equal(0);
    key(el, 'Backspace');
    expect(armed(el).length).to.equal(1);
    key(el, 'ArrowLeft');
    expect(armed(el).length).to.equal(0);
    expect(document.activeElement).to.equal(chips(el)[2].querySelector('.td-chip-input__remove'));
    expect(values(el)).to.deep.equal(['a', 'b', 'c']);
  });

  it('a modified Backspace disarms and arms nothing', async () => {
    const el = await focused(mk());
    key(el, 'Backspace');
    for (const mod of ['shiftKey', 'altKey', 'ctrlKey', 'metaKey']) {
      key(el, 'Backspace', { [mod]: true });
      expect(armed(el).length, mod).to.equal(0);
    }
    expect(values(el)).to.deep.equal(['a', 'b', 'c']);
  });

  for (const [name, init] of [['keyCode 229', { keyCode: 229 }], ['isComposing', { isComposing: true }]]) {
    it(`IME (${name}): never arms, disarms an armed chip, the next plain Backspace only re-arms`, async () => {
      const el = await focused(mk());
      key(el, 'Backspace', init);
      expect(armed(el).length).to.equal(0);
      key(el, 'Backspace');
      expect(armed(el).length).to.equal(1);
      key(el, 'Backspace', init);
      expect(armed(el).length).to.equal(0);
      key(el, 'Backspace');
      expect(armed(el).length).to.equal(1);
      expect(values(el)).to.deep.equal(['a', 'b', 'c']);
    });
  }

  it('typing (input event) disarms', async () => {
    const el = await focused(mk());
    key(el, 'Backspace');
    inp(el).value = 'x';
    inp(el).dispatchEvent(new Event('input', { bubbles: true }));
    expect(armed(el).length).to.equal(0);
  });

  it('a press inside the host disarms', async () => {
    const el = await focused(mk());
    key(el, 'Backspace');
    chips(el)[0].dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    expect(armed(el).length).to.equal(0);
  });

  it('focus leaving the input disarms (blur)', async () => {
    const el = await focused(mk());
    key(el, 'Backspace');
    const other = document.createElement('button');
    host.appendChild(other);
    other.focus();
    await frame();
    expect(armed(el).length).to.equal(0);
  });

  it('a chip re-render (setValue / addItem / removeItem) and a user add disarm', async () => {
    const el = await focused(mk());
    key(el, 'Backspace');
    el.setValue(ITEMS.map((x) => ({ ...x })));
    expect(armed(el).length).to.equal(0);
    key(el, 'Backspace');
    el.addItem({ value: 'd', label: 'Dũng' });
    expect(armed(el).length).to.equal(0);
    key(el, 'Backspace');
    expect(armed(el)).to.deep.equal([chips(el)[3]]);
    el.removeItem('a');
    expect(armed(el).length).to.equal(0);
    // a programmatic removal never lets the next Backspace delete without a fresh arm
    key(el, 'Backspace');
    expect(values(el)).to.deep.equal(['b', 'c', 'd']);
  });

  it('selection-only: picking / select-all from the list (pointer, no key in the input) disarms', async () => {
    const el = mk('backspace-arm selection-only select-all');
    el.options = [...ITEMS, { value: 'd', label: 'Dũng' }, { value: 'e', label: 'Én' }];
    await focused(el);
    key(el, 'Backspace');
    expect(armed(el).length).to.equal(1);
    el.open();
    await frame();
    const row = [...el._menuElement.querySelectorAll('.td-chip-input__option')].find((o) => o.textContent.includes('Dũng'));
    row.click();
    expect(values(el)).to.include('d');
    expect(armed(el).length).to.equal(0);
    key(el, 'Backspace');
    expect(armed(el).length).to.equal(1);
    el.open();
    await frame();
    el._menuElement.querySelector('.td-chip-input__option--all').click();
    expect(armed(el).length).to.equal(0);
  });

  it('removing the attribute disarms and restores D11', async () => {
    const el = await focused(mk());
    key(el, 'Backspace');
    el.removeAttribute('backspace-arm');
    expect(armed(el).length).to.equal(0);
    key(el, 'Backspace');
    expect(document.activeElement).to.equal(chips(el)[2].querySelector('.td-chip-input__remove'));
    expect(values(el)).to.deep.equal(['a', 'b', 'c']);
  });

  it('a non-empty box: Backspace at caret 0 does nothing (no arm, no focus move)', async () => {
    const el = await focused(mk());
    inp(el).value = 'xy';
    inp(el).setSelectionRange(0, 0);
    const e = key(el, 'Backspace');
    expect(e.defaultPrevented).to.equal(false);
    expect(armed(el).length).to.equal(0);
    expect(document.activeElement).to.equal(inp(el));
  });

  it('disabled: nothing; turning disabled on disarms', async () => {
    const el = await focused(mk());
    key(el, 'Backspace');
    el.setAttribute('disabled', '');
    expect(armed(el).length).to.equal(0);
    key(el, 'Backspace');
    key(el, 'Backspace');
    expect(armed(el).length).to.equal(0);
    expect(values(el)).to.deep.equal(['a', 'b', 'c']);
  });

  it('max-items reached: arm + delete works and clears data-full', async () => {
    const el = await focused(mk('backspace-arm max-items="3"'));
    expect(el.querySelector('.td-chip-input').hasAttribute('data-full')).to.equal(true);
    key(el, 'Backspace');
    key(el, 'Backspace');
    expect(values(el)).to.deep.equal(['a', 'b']);
    expect(el.querySelector('.td-chip-input').hasAttribute('data-full')).to.equal(false);
  });

  it('no chips: Backspace does nothing', async () => {
    const el = mk();
    el.setValue([]);
    await focused(el);
    key(el, 'Backspace');
    expect(armed(el).length).to.equal(0);
  });

  it('without the attribute D11 is unchanged: Backspace → the last remove button, never deletes', async () => {
    const el = await focused(mk(''));
    expect(el.backspaceArm).to.equal(false);
    const e = key(el, 'Backspace');
    expect(e.defaultPrevented).to.equal(true);
    expect(armed(el).length).to.equal(0);
    expect(document.activeElement).to.equal(chips(el)[2].querySelector('.td-chip-input__remove'));
    expect(values(el)).to.deep.equal(['a', 'b', 'c']);
  });

  it('the backspaceArm property reflects the attribute', async () => {
    const el = mk('');
    el.backspaceArm = true;
    expect(el.hasAttribute('backspace-arm')).to.equal(true);
    el.backspaceArm = false;
    expect(el.hasAttribute('backspace-arm')).to.equal(false);
  });

  for (const theme of ['light', 'dark']) {
    it(`armed remove button wears the armed tokens (${theme})`, async () => {
      if (theme === 'dark') host.setAttribute('data-td-theme', 'dark');
      const el = await focused(mk());
      const btn = chips(el)[2].querySelector('.td-chip-input__remove');
      const before = getComputedStyle(btn);
      const restColor = before.color;
      const restBg = before.backgroundColor;
      key(el, 'Backspace');
      btn.getAnimations().forEach((a) => a.finish()); // the remove button's background-color transition
      const cs = getComputedStyle(btn);
      const tokFg = getComputedStyle(el).getPropertyValue('--td-chip-remove-armed-fg').trim();
      const tokBg = getComputedStyle(el).getPropertyValue('--td-chip-remove-armed-bg').trim();
      expect(tokFg, 'fg token declared').to.not.equal('');
      expect(tokBg, 'bg token declared').to.not.equal('');
      const want = theme === 'dark'
        ? { fg: 'rgb(252, 165, 165)', bg: 'rgba(220, 38, 38, 0.18)' }
        : { fg: 'rgb(185, 28, 28)', bg: 'rgb(254, 226, 226)' };
      expect(cs.color).to.equal(want.fg);
      expect(cs.backgroundColor).to.equal(want.bg);
      expect(cs.color).to.not.equal(restColor);
      expect(cs.backgroundColor).to.not.equal(restBg);
    });
  }
});
