import { expect } from '@esm-bundle/chai';
import { TdModal } from './td-modal.js';

// Ensure a clean stack between tests (modals portal to document.body).
afterEach(() => {
  TdModal.closeAll();
});

/** Helper: the latest modal root element appended to <body>. */
function topModal() {
  const all = document.body.querySelectorAll(':scope > .td-modal[id^="td-modal-"]:not([data-state="closing"])');
  return all[all.length - 1];
}

describe('TdModal.confirm (resolve-on-dismiss)', () => {
  it('resolves true when the confirm button is clicked', async () => {
    const p = TdModal.confirm({ title: 'T', message: 'M' });
    const modal = topModal();
    const buttons = modal.querySelectorAll('.td-modal__footer button');
    buttons[buttons.length - 1].click(); // confirm is last
    expect(await p).to.equal(true);
  });

  it('resolves false when the cancel button is clicked', async () => {
    const p = TdModal.confirm({});
    const modal = topModal();
    modal.querySelector('.td-modal__footer button').click(); // cancel is first
    expect(await p).to.equal(false);
  });

  it('resolves false when dismissed via the X button (was a hang bug)', async () => {
    const p = TdModal.confirm({});
    const modal = topModal();
    modal.querySelector('.td-modal__close').click();
    expect(await p).to.equal(false);
  });

  it('does NOT close on backdrop click (deliberate — prevents accidental dismissal)', async () => {
    let settled = false;
    const p = TdModal.confirm({}).then((v) => { settled = true; return v; });
    const modal = topModal();
    modal.querySelector('.td-modal__backdrop').click();
    await Promise.resolve(); // let any (unwanted) resolution flush
    expect(settled).to.equal(false);                 // backdrop did nothing
    expect(document.body.contains(modal)).to.equal(true); // still open
    // Clean up: close via the X so the promise resolves and afterEach stays clean.
    modal.querySelector('.td-modal__close').click();
    expect(await p).to.equal(false);
  });

  it('resolves false when closed via closeAll', async () => {
    const p = TdModal.confirm({});
    TdModal.closeAll();
    expect(await p).to.equal(false);
  });

  it('resolves exactly once (confirm wins, later dismiss is a no-op)', async () => {
    let resolveCount = 0;
    const p = TdModal.confirm({}).then((v) => { resolveCount += 1; return v; });
    const modal = topModal();
    const buttons = modal.querySelectorAll('.td-modal__footer button');
    buttons[buttons.length - 1].click(); // confirm → true
    // The confirm path also closes the modal; firing onClose again must NOT re-resolve.
    expect(await p).to.equal(true);
    await Promise.resolve();
    expect(resolveCount).to.equal(1);
  });

  it('a throwing onConfirm keeps the dialog open (v0.16.0, like actions) and logs console.error', async () => {
    const orig = console.error;
    const logged = [];
    console.error = (...args) => { logged.push(args); };
    let settled = false;
    let modal;
    let p;
    try {
      p = TdModal.confirm({ onConfirm: () => { throw new Error('boom'); } }).then((v) => { settled = true; return v; });
      modal = topModal();
      const buttons = modal.querySelectorAll('.td-modal__footer button');
      buttons[buttons.length - 1].click();
    } finally {
      console.error = orig;
    }
    await new Promise((r) => setTimeout(r, 0));
    expect(settled).to.equal(false);
    expect(modal.getAttribute('data-state')).to.not.equal('closing');
    expect(logged.length).to.equal(1);
    modal.querySelector('.td-modal__close').click();
    expect(await p).to.equal(false);
  });

  it('runs onCancel exactly once on dismiss', async () => {
    let cancels = 0;
    const p = TdModal.confirm({ onCancel: () => { cancels += 1; } });
    const modal = topModal();
    modal.querySelector('.td-modal__close').click();
    expect(await p).to.equal(false);
    expect(cancels).to.equal(1);
  });
});

describe('TdModal.success/error/info defaults (v0.163.0)', () => {
  for (const kind of ['success', 'error', 'info']) {
    it(`${kind}: button "Đóng", no default message paragraph, no aria-describedby`, async () => {
      const p = TdModal[kind]();
      const modal = topModal();
      expect(modal.querySelector('.td-modal__footer button').textContent.trim()).to.equal('Đóng');
      expect(modal.querySelector('.td-modal__text')).to.equal(null);
      expect(modal.querySelector('[aria-describedby]')).to.equal(null);
      modal.querySelector('.td-modal__footer button').click();
      expect(await p).to.equal(true);
    });
  }

  it('a passed message still prints and describes the dialog; confirm keeps "Xác nhận"', async () => {
    const p = TdModal.error({ message: 'Hết hạn' });
    const modal = topModal();
    expect(modal.querySelector('.td-modal__text').textContent).to.equal('Hết hạn');
    expect(modal.querySelector('.td-modal__dialog').getAttribute('aria-describedby')).to.equal(modal.querySelector('.td-modal__text').id);
    modal.querySelector('.td-modal__footer button').click();
    await p;
    expect(TdModal.labels.confirm).to.equal('Xác nhận');
  });
});

describe('TdModal.success/error/info (resolve-on-dismiss)', () => {
  for (const kind of ['success', 'error', 'info']) {
    it(`${kind}: OK resolves true`, async () => {
      const p = TdModal[kind]({ message: 'hi' });
      const modal = topModal();
      modal.querySelector('.td-modal__footer button').click();
      expect(await p).to.equal(true);
    });

    it(`${kind}: dismiss via X resolves false`, async () => {
      const p = TdModal[kind]({ message: 'hi' });
      const modal = topModal();
      modal.querySelector('.td-modal__close').click();
      expect(await p).to.equal(false);
    });
  }
});
