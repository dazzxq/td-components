// v0.132.0 (plan docs/internal/plans/v0.132.0-media-picker-hooks.md) — pure core of `MediaAsset.extra` and the
// `badges` / `detailFacts` hooks. No DOM.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeAsset, resolveBadgesHook, resolveFactsHook, resolveOptions, LIMITS } from './media-picker-core.js';

const safeUrl = (u) => (typeof u === 'string' ? u : '');
const raw = (extra) => ({ id: 'a1', kind: 'image', status: 'ready', name: 'x.jpg', ...(extra === undefined ? {} : { extra }) });
const norm = (r) => normalizeAsset(r, { safeUrl });
const adapter = () => ({ list: async () => ({ items: [], nextCursor: null }), get: async () => null });

describe('MediaAsset.extra (§1)', () => {
  it('absent / not a plain object → no extra key (the v0.131 shape)', () => {
    assert.equal('extra' in norm(raw()), false);
    class K { constructor() { this.a = 1; } }
    for (const v of [null, 5, 'x', true, [1, 2], new Date(), new K(), () => 1]) {
      assert.equal('extra' in norm(raw(v)), false, String(v));
    }
  });

  it('copies scalar values, freezes, leaves the caller object untouched', () => {
    const src = { uploader: 'Lan', views: 12, featured: true, n: NaN, inf: Infinity, obj: { a: 1 }, arr: [1], u: undefined,
      nul: null, f: () => 1 };
    const a = norm(raw(src));
    assert.deepEqual({ ...a.extra }, { uploader: 'Lan', views: 12, featured: true });
    assert.ok(Object.isFrozen(a.extra));
    assert.notEqual(a.extra, src);
    assert.equal(src.n !== src.n, true);
    assert.equal(Object.keys(src).length, 10);
  });

  it('an empty object stays {} (frozen); a null-prototype object is accepted', () => {
    const e = norm(raw({})).extra;
    assert.deepEqual({ ...e }, {});
    assert.ok(Object.isFrozen(e));
    const np = Object.create(null);
    np.k = 'v';
    assert.equal(norm(raw(np)).extra.k, 'v');
  });

  it('strings capped at 500 code points; bad keys dropped; another prototype → not plain', () => {
    assert.equal('extra' in norm(raw(Object.create({ inherited: 'no' }))), false);
    const src = {};
    src.long = '😀'.repeat(600);
    Object.defineProperty(src, '__proto__', { value: 'p', enumerable: true });
    src.constructor = 'c';
    const e = norm(raw(src)).extra;
    assert.equal([...e.long].length, LIMITS.text);
    assert.equal(Object.prototype.hasOwnProperty.call(e, '__proto__'), false);
    assert.equal(Object.prototype.hasOwnProperty.call(e, 'constructor'), false);
    assert.equal(Object.getPrototypeOf(e), Object.prototype);
  });

  it('at most 50 keys kept', () => {
    const src = {};
    for (let i = 0; i < 80; i++) src[`k${i}`] = i;
    const e = norm(raw(src)).extra;
    assert.equal(Object.keys(e).length, 50);
    assert.equal(e.k0, 0);
    assert.equal(e.k49, 49);
    assert.equal('k50' in e, false);
  });

  it('inspection budget: 200 invalid keys then a valid one → not kept', () => {
    const src = {};
    for (let i = 0; i < 200; i++) src[`bad${i}`] = { x: i };
    src.good = 'yes';
    assert.equal('good' in norm(raw(src)).extra, false);
    delete src.bad0;
    assert.equal(norm(raw(src)).extra.good, 'yes');
  });

  it('a throwing getter in extra → the asset is refused like any other throwing getter', () => {
    const src = { get boom() { throw new Error('x'); } };
    assert.equal(norm(raw(src)), null);
  });

  it('adapter badges are normalised exactly as before (cap 10, dropped items, tone)', () => {
    const badges = [{ label: 'A', tone: 'success', key: 'a' }, { label: '' }, 'x', { label: 'B', tone: 'nope' },
      ...Array.from({ length: 15 }, (_, i) => ({ label: `L${i}` }))];
    const a = norm({ ...raw(), badges });
    assert.equal(a.badges.length, 10);
    assert.deepEqual(a.badges[0], { key: 'a', label: 'A', tone: 'success' });
    assert.deepEqual(a.badges[1], { key: '', label: 'B', tone: 'neutral' });
  });

  it('adapter badges: an 11th valid badge is never read (a throwing getter there does not refuse the asset)', () => {
    const badges = Array.from({ length: 10 }, (_, i) => ({ label: `L${i}` }));
    badges.push({ label: 'X', get key() { throw new Error('read'); } });
    assert.equal(norm({ ...raw(), badges }).badges.length, 10);
  });
});

describe('resolveBadgesHook (§2 / §4)', () => {
  const asset = norm({ ...raw({ hide: 'draft' }), badges: [{ key: 'draft', label: 'Nháp', tone: 'warning' }, { key: 'new', label: 'Mới' }] });

  it('no hook / undefined → the asset badges (a copy)', () => {
    const r = resolveBadgesHook(undefined, asset, 'card');
    assert.deepEqual(r.badges, asset.badges);
    assert.notEqual(r.badges, asset.badges);
    assert.equal(r.error, undefined);
    assert.deepEqual(resolveBadgesHook(() => undefined, asset, 'card'), { badges: asset.badges.map((b) => ({ ...b })) });
  });

  it('asset without badges → defaults []', () => {
    let seen;
    resolveBadgesHook((a, ctx) => { seen = ctx; }, norm(raw()), 'detail');
    assert.deepEqual(seen, { defaults: [], place: 'detail' });
  });

  it('[] → none; filter by key with place passed; a mutated defaults cannot change the fallback', () => {
    assert.deepEqual(resolveBadgesHook(() => [], asset, 'card').badges, []);
    const places = [];
    const fn = (a, { defaults, place }) => { places.push(place); return defaults.filter((b) => b.key !== a.extra.hide); };
    assert.deepEqual(resolveBadgesHook(fn, asset, 'card').badges, [{ key: 'new', label: 'Mới', tone: 'neutral' }]);
    resolveBadgesHook(fn, asset, 'detail');
    assert.deepEqual(places, ['card', 'detail']);
    const r = resolveBadgesHook((a, { defaults }) => { defaults[0].label = 'X'; defaults.length = 0; throw new Error('e'); }, asset, 'card');
    assert.equal(r.badges[0].label, 'Nháp');
    assert.equal(asset.badges[0].label, 'Nháp');
  });

  it('items normalised with the adapter rules (dropped items are not an error)', () => {
    const r = resolveBadgesHook(() => [{ label: 'A', tone: 'bad' }, { label: '' }, null, { key: 5, label: 'B', tone: 'info' }], asset, 'card');
    assert.equal(r.error, undefined);
    assert.deepEqual(r.badges, [{ key: '', label: 'A', tone: 'neutral' }, { key: '', label: 'B', tone: 'info' }]);
  });

  it('refused answers → defaults + error', () => {
    const many = Array.from({ length: 11 }, (_, i) => ({ label: `L${i}` }));
    const huge = Array.from({ length: 1e5 }, () => null);
    for (const [name, fn] of [
      ['throws', () => { throw new Error('x'); }],
      ['non-array', () => ({ label: 'A' })],
      ['null', () => null],
      ['string', () => 'A'],
      ['promise', () => Promise.resolve([])],
      ['thenable', () => ({ then() {} })],
      ['over limit', () => many],
      ['huge', () => huge],
      ['duplicate key', () => [{ key: 'k', label: 'A' }, { key: 'k', label: 'B' }]],
      ['then getter throws', () => ({ get then() { throw new Error('t'); } })],
      ['length getter throws', () => new Proxy([], { get(t, p) { if (p === 'length') throw new Error('l'); return t[p]; } })],
    ]) {
      const r = resolveBadgesHook(fn, asset, 'card');
      assert.notEqual(r.error, undefined, name);
      assert.deepEqual(r.badges, asset.badges.map((b) => ({ ...b })), name);
    }
  });

  it('empty keys may repeat; exactly 10 is fine', () => {
    const ten = Array.from({ length: 10 }, (_, i) => ({ label: `L${i}` }));
    assert.equal(resolveBadgesHook(() => ten, asset, 'card').badges.length, 10);
  });
});

describe('resolveFactsHook (§3 / §4)', () => {
  const asset = norm(raw({ uploader: 'Lan' }));
  const defaults = [{ key: 'size', label: 'Kích thước', value: '1 KB' }, { key: 'type', label: 'Loại', value: 'Ảnh' }];
  const ctx = { defaults, formatSize: (n) => `${n}B`, formatDate: (iso) => `D${iso}`, now: 123 };

  it('no hook / undefined → the defaults (copies)', () => {
    const r = resolveFactsHook(undefined, asset, ctx);
    assert.deepEqual(r.facts, defaults);
    assert.notEqual(r.facts[0], defaults[0]);
    assert.deepEqual(resolveFactsHook(() => undefined, asset, ctx).facts, defaults);
  });

  it('ctx passed (defaults copied, helpers, now); add a fact from extra, number value, empty value skipped', () => {
    let seen;
    const r = resolveFactsHook((a, c) => {
      seen = c;
      c.defaults[0].value = 'mutated';
      return [...c.defaults.slice(1), { key: 'uploader', label: 'Người đăng', value: a.extra.uploader }, { key: 'v', label: 'Lượt xem', value: 7 },
        { key: 'e', label: 'Trống', value: '' }];
    }, asset, ctx);
    assert.equal(r.error, undefined);
    assert.deepEqual(r.facts, [{ key: 'type', label: 'Loại', value: 'Ảnh' }, { key: 'uploader', label: 'Người đăng', value: 'Lan' },
      { key: 'v', label: 'Lượt xem', value: '7' }]);
    assert.equal(seen.formatSize, ctx.formatSize);
    assert.equal(seen.formatDate, ctx.formatDate);
    assert.equal(seen.now, 123);
    assert.equal(defaults[0].value, '1 KB');
  });

  it('[] → no rows', () => assert.deepEqual(resolveFactsHook(() => [], asset, ctx), { facts: [] }));

  it('20 rows / 500 code points pass', () => {
    const rows = Array.from({ length: 20 }, (_, i) => ({ key: `k${i}`, label: '😀'.repeat(500), value: 'x'.repeat(500) }));
    assert.equal(resolveFactsHook(() => rows, asset, ctx).facts.length, 20);
  });

  it('refused answers → defaults + error', () => {
    const rows21 = Array.from({ length: 21 }, (_, i) => ({ key: `k${i}`, label: 'L', value: 'v' }));
    for (const [name, fn] of [
      ['throws', () => { throw new Error('x'); }],
      ['non-array', () => ({})],
      ['promise', () => Promise.resolve([])],
      ['thenable fn', () => Object.assign(() => 1, { then() {} })],
      ['21 rows', () => rows21],
      ['label 501', () => [{ key: 'a', label: 'x'.repeat(501), value: 'v' }]],
      ['value 501 code points', () => [{ key: 'a', label: 'L', value: '😀'.repeat(501) }]],
      ['duplicate key', () => [{ key: 'a', label: 'L', value: 'v' }, { key: 'a', label: 'M', value: 'w' }]],
      ['no key', () => [{ label: 'L', value: 'v' }]],
      ['empty key', () => [{ key: '', label: 'L', value: 'v' }]],
      ['label not string', () => [{ key: 'a', label: 5, value: 'v' }]],
      ['value object', () => [{ key: 'a', label: 'L', value: { toString: () => 'x' } }]],
      ['value NaN', () => [{ key: 'a', label: 'L', value: NaN }]],
      ['row null', () => [null]],
      ['getter throws', () => [{ key: 'a', label: 'L', get value() { throw new Error('g'); } }]],
      ['then getter throws', () => ({ get then() { throw new Error('t'); } })],
      ['length getter throws', () => new Proxy([], { get(t, p) { if (p === 'length') throw new Error('l'); return t[p]; } })],
    ]) {
      const r = resolveFactsHook(fn, asset, ctx);
      assert.notEqual(r.error, undefined, name);
      assert.deepEqual(r.facts, defaults, name);
    }
  });
});

describe('resolveOptions: badges / detailFacts (§5)', () => {
  it('a function passes; anything else = absent; open() replaces the default', () => {
    const d = () => [];
    const o = () => undefined;
    const r1 = resolveOptions({ adapter: adapter(), badges: d, detailFacts: d });
    assert.equal(r1.badges, d);
    assert.equal(r1.detailFacts, d);
    const r2 = resolveOptions({ adapter: adapter(), badges: d, detailFacts: d }, { badges: o, detailFacts: o });
    assert.equal(r2.badges, o);
    assert.equal(r2.detailFacts, o);
    const r3 = resolveOptions({ adapter: adapter(), badges: 'x', detailFacts: {} });
    assert.equal(r3.badges, undefined);
    assert.equal(r3.detailFacts, undefined);
    assert.equal(resolveOptions({ adapter: adapter() }).badges, undefined);
  });
});
