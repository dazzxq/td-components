import { expect } from '@esm-bundle/chai';
import { sendKeys, sendMouse, resetMouse } from '@web/test-runner-commands';
import { TdSlider } from './td-slider.js';

// v0.137.0 (plan docs/internal/plans/v0.137.0-slider-range.md) — <td-slider range>: two thumbs (start / end), no
// crossing (stop), two form entries, reset / restore, names "Từ" / "Đến", aria-valuemin / -max following the other
// thumb, the format hook, real mouse drags on the native thumbs and on the track (POINTER_FILES group).
// DOM nodes are compared as booleans: a failing chai assertion carrying DOM nodes hangs the runner.
const link = document.createElement('link');
link.rel = 'stylesheet';
link.href = '/td.css';
document.head.appendChild(link);
await new Promise((r) => { link.onload = r; link.onerror = r; });

const wait = (ms = 0) => new Promise((r) => setTimeout(r, ms));
const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
const extra = [];
afterEach(async () => {
  await resetMouse();
  extra.splice(0).reverse().forEach((f) => f());
  await wait();
});

/** mount markup in a 400px box at the top-left of the viewport; returns the first td-slider */
async function mount(html) {
  const wrap = document.createElement('div');
  for (const [k, v] of [['position', 'absolute'], ['top', '0px'], ['left', '0px'], ['width', '400px'], ['padding', '20px']]) {
    wrap.style.setProperty(k, v);
  }
  wrap.innerHTML = html;
  document.body.append(wrap);
  extra.push(() => wrap.remove());
  await frame();
  return wrap.querySelector('td-slider');
}

const inputs = (el) => [...el.querySelectorAll('.td-slider__input')];
const attrs = (el) => [el.getAttribute('start'), el.getAttribute('end')];
function record(el) {
  const log = [];
  el.addEventListener('input', (e) => log.push(['input', { ...e.detail }]));
  el.addEventListener('change', (e) => log.push(['change', { ...e.detail }]));
  return log;
}
/** viewport point of value `v` on the control (same geometry as the drawn thumbs) */
function pointAt(el, v) {
  const c = el.querySelector('.td-slider__control').getBoundingClientRect();
  const t = el.querySelector('.td-slider__thumb').getBoundingClientRect().width;
  const min = parseFloat(el.getAttribute('min') ?? 0);
  const max = parseFloat(el.getAttribute('max') ?? 100);
  return [Math.round(c.left + t / 2 + ((v - min) / (max - min)) * (c.width - t)), Math.round(c.top + c.height / 2)];
}
function thumbCenter(el, which) {
  const r = el.querySelector(`.td-slider__thumb--${which}`).getBoundingClientRect();
  return [Math.round(r.left + r.width / 2), Math.round(r.top + r.height / 2)];
}
async function drag(from, to) {
  await sendMouse({ type: 'move', position: from });
  await sendMouse({ type: 'down' });
  const steps = 6;
  for (let i = 1; i <= steps; i++) {
    await sendMouse({ type: 'move', position: [Math.round(from[0] + ((to[0] - from[0]) * i) / steps), to[1]] });
  }
  await sendMouse({ type: 'up' });
  await frame();
}

describe('v0.137.0 — td-slider range', () => {
  it('single mode render() is byte-identical to 0.135.0', async () => {
    const el = await mount('<td-slider id="rs-single" label="A" value="30" show-label show-step-labels></td-slider>');
    expect(el.render()).to.equal('<div class="td-slider td-slider--md"><span class="td-slider__label" id="rs-single-label">A</span><output class="td-slider__value" for="rs-single-control" aria-hidden="true">30</output><div class="td-slider__control"><input type="range" class="td-slider__input" id="rs-single-control" min="0" max="100" step="1" value="30" aria-labelledby="rs-single-label"><span class="td-slider__track" aria-hidden="true"><span class="td-slider__fill"></span></span><span class="td-slider__thumb" aria-hidden="true"></span></div><div class="td-slider__range" aria-hidden="true"><span>0</span><span>100</span></div></div>');
    expect(el.getValue()).to.equal(30);
  });

  it('two native ranges named label + Từ / Đến; defaults min / max; aria bounds follow the other thumb', async () => {
    const el = await mount('<td-slider id="rs-a" range label="Giá"></td-slider>');
    const [a, b] = inputs(el);
    expect(inputs(el).length).to.equal(2);
    expect(a.type === 'range' && b.type === 'range').to.equal(true);
    expect(a.getAttribute('aria-labelledby')).to.equal('rs-a-label rs-a-start-name');
    expect(b.getAttribute('aria-labelledby')).to.equal('rs-a-label rs-a-end-name');
    expect(el.querySelector('#rs-a-start-name').textContent).to.equal('Từ');
    expect(el.querySelector('#rs-a-end-name').textContent).to.equal('Đến');
    expect(el.getValue()).to.deep.equal({ start: 0, end: 100 });
    expect([a.getAttribute('aria-valuemin'), a.getAttribute('aria-valuemax')]).to.deep.equal(['0', '100']);
    el.setValue({ start: 20, end: 70 });
    expect([a.getAttribute('aria-valuemin'), a.getAttribute('aria-valuemax')]).to.deep.equal(['0', '70']);
    expect([b.getAttribute('aria-valuemin'), b.getAttribute('aria-valuemax')]).to.deep.equal(['20', '100']);
    expect(el.style.getPropertyValue('--td-slider-pct-start')).to.equal('0.2');
    expect(el.style.getPropertyValue('--td-slider-pct-end')).to.equal('0.7');

    const h = await mount('<td-slider range aria-label="Khoảng giá"></td-slider>');
    const [c, d] = inputs(h);
    expect([c.getAttribute('aria-label'), d.getAttribute('aria-label')]).to.deep.equal(['Khoảng giá Từ', 'Khoảng giá Đến']);
    const saved = { ...TdSlider.labels };
    TdSlider.labels.start = 'From';
    extra.push(() => Object.assign(TdSlider.labels, saved));
    const g = await mount('<td-slider range></td-slider>');
    expect(inputs(g)[0].getAttribute('aria-labelledby')).to.equal(`${g.id}-start-name`);
    expect(g.querySelector(`#${g.id}-start-name`).textContent).to.equal('From');
  });

  it('keyboard per thumb: steps, stops at the other thumb, no event when blocked; detail + callbacks carry both', async () => {
    const el = await mount('<td-slider range step="10" start="40" end="50" aria-label="G"></td-slider>');
    const log = record(el);
    const calls = [];
    el.onInput = (v) => calls.push(['onInput', v]);
    el.onChange = (v) => calls.push(['onChange', v]);
    const [a, b] = inputs(el);
    b.focus();
    await sendKeys({ press: 'ArrowLeft' });
    expect(el.getValue()).to.deep.equal({ start: 40, end: 40 });
    expect(log).to.deep.equal([['input', { start: 40, end: 40, thumb: 'end' }], ['change', { start: 40, end: 40, thumb: 'end' }]]);
    expect(calls).to.deep.equal([['onInput', { start: 40, end: 40, thumb: 'end' }], ['onChange', { start: 40, end: 40, thumb: 'end' }]]);
    log.length = 0;
    await sendKeys({ press: 'ArrowLeft' });
    await sendKeys({ press: 'Home' });
    expect(el.getValue()).to.deep.equal({ start: 40, end: 40 });
    expect(attrs(el)).to.deep.equal(['40', '40']);
    expect(log).to.deep.equal([]);
    a.focus();
    await sendKeys({ press: 'End' });
    await sendKeys({ press: 'PageUp' });
    expect(el.getValue()).to.deep.equal({ start: 40, end: 40 });
    expect(log).to.deep.equal([]);
    await sendKeys({ press: 'ArrowLeft' });
    await sendKeys({ press: 'Home' });
    expect(el.getValue()).to.deep.equal({ start: 0, end: 40 });
    expect(log.map(([k, d]) => `${k}:${d.thumb}:${d.start}`)).to.deep.equal(['input:start:30', 'change:start:30', 'input:start:0', 'change:start:0']);
  });

  it('native thumb drag (real mouse): moves its own thumb, stops at the other, one change', async () => {
    const el = await mount('<td-slider range step="10" start="20" end="80" aria-label="G"></td-slider>');
    const log = record(el);
    const [a] = inputs(el);
    await drag(thumbCenter(el, 'start'), pointAt(el, 100));
    expect(el.getValue()).to.deep.equal({ start: 80, end: 80 });
    expect(attrs(el)).to.deep.equal(['80', '80']);
    expect(document.activeElement === a, 'the start input has focus').to.equal(true);
    expect(log.filter(([k]) => k === 'input').every(([, d]) => d.thumb === 'start')).to.equal(true);
    expect(log.filter(([k]) => k === 'input').length).to.be.at.least(1);
    expect(log.filter(([k]) => k === 'change').length).to.equal(1);
    el.parentElement.remove(); // the inputs' z-index competes across sliders mounted at the same spot

    const el2 = await mount('<td-slider range step="10" start="20" end="80" aria-label="G"></td-slider>');
    const log2 = record(el2);
    await drag(thumbCenter(el2, 'end'), pointAt(el2, 0));
    expect(el2.getValue()).to.deep.equal({ start: 20, end: 20 });
    expect(log2.filter(([k]) => k === 'change').length).to.equal(1);
    expect(log2.every(([, d]) => d.thumb === 'end')).to.equal(true);
  });

  it('track: the nearest thumb jumps to the pointer and follows it; one change on release', async () => {
    const el = await mount('<td-slider range step="10" start="20" end="80" aria-label="G"></td-slider>');
    const log = record(el);
    const [a, b] = inputs(el);
    await sendMouse({ type: 'click', position: pointAt(el, 40) });
    await frame();
    expect(el.getValue()).to.deep.equal({ start: 40, end: 80 });
    expect(document.activeElement === a).to.equal(true);
    expect(log).to.deep.equal([['input', { start: 40, end: 80, thumb: 'start' }], ['change', { start: 40, end: 80, thumb: 'start' }]]);
    log.length = 0;
    await drag(pointAt(el, 70), pointAt(el, 100));
    expect(el.getValue()).to.deep.equal({ start: 40, end: 100 });
    expect(document.activeElement === b).to.equal(true);
    expect(log.filter(([k]) => k === 'change')).to.deep.equal([['change', { start: 40, end: 100, thumb: 'end' }]]);
    // a track drag of the end thumb to the far left stops at the start
    log.length = 0;
    await drag(pointAt(el, 90), pointAt(el, 0));
    expect(el.getValue()).to.deep.equal({ start: 40, end: 40 });
    expect(el.isDragging).to.equal(false);
  });

  it('disabled: both inputs disabled, the track does nothing', async () => {
    const el = await mount('<td-slider range disabled start="20" end="80" aria-label="G"></td-slider>');
    const log = record(el);
    expect(inputs(el).every((i) => i.disabled)).to.equal(true);
    await sendMouse({ type: 'click', position: pointAt(el, 50) });
    expect(el.getValue()).to.deep.equal({ start: 20, end: 80 });
    expect(log).to.deep.equal([]);
  });

  it('form: two entries (name fallback, start-name / end-name, all or nothing), reset restores both', async () => {
    const el = await mount('<form><td-slider range name="price" start="10" end="90"></td-slider><td-slider range start-name="lo" end-name="hi"></td-slider><td-slider range start-name="only"></td-slider></form>');
    const form = el.closest('form');
    let fd = new FormData(form);
    expect([...fd.entries()]).to.deep.equal([['price[start]', '10'], ['price[end]', '90'], ['lo', '0'], ['hi', '100']]);
    const [, s2] = form.querySelectorAll('td-slider');
    el.setValue({ start: 30, end: 60 });
    s2.setValue({ end: 50 });
    fd = new FormData(form);
    expect([fd.get('price[start]'), fd.get('price[end]'), fd.get('hi')]).to.deep.equal(['30', '60', '50']);
    form.reset();
    await frame();
    expect(attrs(el)).to.deep.equal(['10', '90']);
    expect(attrs(s2)).to.deep.equal([null, null]);
    expect(s2.getValue()).to.deep.equal({ start: 0, end: 100 });
    fd = new FormData(form);
    expect([...fd.entries()]).to.deep.equal([['price[start]', '10'], ['price[end]', '90'], ['lo', '0'], ['hi', '100']]);
    el.setAttribute('start-name', ''); // explicit empty name → nothing submitted (no fallback)
    expect(new FormData(form).has('price[end]')).to.equal(false);
  });

  it('before the render: getValue / setValue use the shown pair (clamped, end ≥ start)', () => {
    const el = document.createElement('td-slider');
    el.setAttribute('range', '');
    el.setAttribute('start', '80');
    el.setAttribute('end', '20');
    expect(el.getValue()).to.deep.equal({ start: 80, end: 80 });
    el.setValue({ start: 50 });
    expect(attrs(el)).to.deep.equal(['50', '80']);
  });

  it('inverted pair: shown start / start, submitted verbatim, rangeOrder; the first move repairs it (identity kept)', async () => {
    const el = await mount('<form><td-slider range name="p" start="80" end="20" aria-label="G"></td-slider></form>');
    const form = el.closest('form');
    expect(el.getValue()).to.deep.equal({ start: 80, end: 80 });
    const fd = new FormData(form);
    expect([fd.get('p[start]'), fd.get('p[end]')]).to.deep.equal(['80', '20']);
    expect(el.validity.rangeUnderflow).to.equal(true);
    expect(el.validationMessage).to.equal(TdSlider.messages.rangeOrder);
    inputs(el)[0].focus();
    await sendKeys({ press: 'ArrowLeft' });
    expect(el.getValue()).to.deep.equal({ start: 79, end: 80 });
    expect(attrs(el)).to.deep.equal(['79', '80']);
    expect(el.validity.valid).to.equal(true);

    // restore state (autofill / bfcache) with an inverted pair, then a move of the end thumb
    el.formStateRestoreCallback('[60,30]', 'restore');
    expect(attrs(el)).to.deep.equal(['60', '30']);
    expect(el.getValue()).to.deep.equal({ start: 60, end: 60 });
    expect(el.validity.valid).to.equal(false);
    inputs(el)[1].focus();
    await sendKeys({ press: 'ArrowRight' });
    expect(attrs(el)).to.deep.equal(['60', '61']);
    expect(el.validity.valid).to.equal(true);
  });

  it('validity per end: rangeOverflow / stepMismatch; error ARIA mirrored on both thumbs', async () => {
    const el = await mount('<td-slider range start="10" end="150" aria-label="G"></td-slider>');
    expect(el.validity.rangeOverflow).to.equal(true);
    el.setAttribute('end', '55');
    el.setAttribute('step', '10');
    expect(el.validity.stepMismatch).to.equal(true);
    el.setError('Sai khoảng');
    const [a, b] = inputs(el);
    expect([a.getAttribute('aria-invalid'), b.getAttribute('aria-invalid')]).to.deep.equal(['true', 'true']);
    expect(b.getAttribute('aria-errormessage')).to.equal(`${el.id}-error`);
    el.clearError();
    expect(b.hasAttribute('aria-invalid')).to.equal(false);
  });

  it('setValue({ start, end }): clamps + snaps, stops at the other thumb, sorts an inverted pair, no event', async () => {
    const el = await mount('<td-slider range step="5" start="20" end="50" aria-label="G"></td-slider>');
    const log = record(el);
    el.setValue({ start: 90 });
    expect(el.getValue()).to.deep.equal({ start: 50, end: 50 });
    el.setValue({ start: 71, end: 28 });
    expect(el.getValue()).to.deep.equal({ start: 30, end: 70 });
    el.setValue({ end: 500 });
    expect(el.getValue()).to.deep.equal({ start: 30, end: 100 });
    el.setValue(40);
    el.setValue({});
    expect(el.getValue()).to.deep.equal({ start: 30, end: 100 });
    expect(log).to.deep.equal([]);
  });

  it('format hook: VND recipe for aria-valuetext + the value text; a bad answer → default text + one console.error', async () => {
    const el = await mount('<td-slider range min="0" max="5000000" step="100000" start="1500000" end="3000000" show-label aria-label="Giá"></td-slider>');
    const vnd = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' });
    const [a] = inputs(el);
    el.format = (v) => vnd.format(v);
    const [, b] = inputs(el);
    expect(inputs(el)[0].getAttribute('aria-valuetext')).to.equal(vnd.format(1500000));
    expect(vnd.format(1500000).replace(/\s/g, ' ')).to.equal('1.500.000 ₫');
    expect(inputs(el)[1].getAttribute('aria-valuetext')).to.equal(vnd.format(3000000));
    expect(el.querySelector('.td-slider__value').textContent).to.equal(`${vnd.format(1500000)} – ${vnd.format(3000000)}`);
    expect(a.isConnected).to.equal(false); // a hook assigned after the render re-renders once

    const errors = [];
    const orig = console.error;
    console.error = (...args) => errors.push(args);
    extra.push(() => { console.error = orig; });
    el.format = () => { throw new Error('boom'); };
    el.setValue({ start: 2000000 });
    el.setValue({ start: 2500000 });
    expect(inputs(el)[0].getAttribute('aria-valuetext')).to.equal('2500000');
    expect(errors.length).to.equal(1);
    el.format = () => 42;
    expect(inputs(el)[1].getAttribute('aria-valuetext')).to.equal('3000000');
    expect(errors.length).to.equal(2);
    expect(b.isConnected).to.equal(false);

    // single mode uses the same hook
    const s = await mount('<td-slider value="30" show-label aria-label="S"></td-slider>');
    s.format = (v) => `${v} %`;
    expect(s.querySelector('.td-slider__input').getAttribute('aria-valuetext')).to.equal('30 %');
    expect(s.querySelector('.td-slider__value').textContent).to.equal('30 %');
  });

  it('range toggled at runtime re-renders both ways; value / start are ignored by the other mode', async () => {
    const el = await mount('<td-slider value="30" aria-label="G"></td-slider>');
    el.setAttribute('start', '10');
    expect(el.getValue()).to.equal(30);
    el.range = true;
    expect(inputs(el).length).to.equal(2);
    expect(el.getValue()).to.deep.equal({ start: 10, end: 100 });
    el.setAttribute('value', '70');
    expect(el.getValue()).to.deep.equal({ start: 10, end: 100 });
    el.range = false;
    expect(inputs(el).length).to.equal(1);
    expect(el.getValue()).to.equal(70);
  });
});
