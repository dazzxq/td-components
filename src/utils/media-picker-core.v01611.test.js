// v0.161.1 — kind-aware default labels (KIND_LABELS / kindNoun / withKindDefault). No DOM.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { KIND_LABELS, kindNoun, withKindDefault, formatLabel } from './media-picker-core.js';

const NOUNS = ['image', 'video', 'file', 'media'];

describe('v0.161.1 kindNoun', () => {
  it('one known kind → it; none / several / unknown → media', () => {
    assert.equal(kindNoun(['image']), 'image');
    assert.equal(kindNoun(['video']), 'video');
    assert.equal(kindNoun(['file']), 'file');
    assert.equal(kindNoun(['image', 'video']), 'media');
    assert.equal(kindNoun([]), 'media');
    assert.equal(kindNoun(null), 'media');
    assert.equal(kindNoun(undefined), 'media');
    assert.equal(kindNoun(['zip']), 'media');
    assert.equal(kindNoun('video'), 'media');
  });
});

describe('v0.161.1 KIND_LABELS', () => {
  it('every key has the four variants, all non-empty strings, frozen', () => {
    for (const [key, v] of Object.entries(KIND_LABELS)) {
      assert.ok(Object.isFrozen(v), key);
      for (const n of NOUNS) assert.ok(typeof v[n] === 'string' && v[n], `${key}.${n}`);
      assert.equal(new Set(NOUNS.map((n) => v[n])).size, 4, `${key}: variants differ`);
    }
  });

  it('image variants are the pre-0.161.1 defaults, byte for byte', () => {
    const image = Object.fromEntries(Object.entries(KIND_LABELS).map(([k, v]) => [k, v.image]));
    assert.deepEqual(image, {
      emptyFiltered: 'Không tìm thấy ảnh phù hợp',
      emptyLibrary: 'Chưa có ảnh nào',
      emptyLibraryHint: 'Tải ảnh lên để bắt đầu',
      emptyLibraryHintNoUpload: 'Ảnh tải lên sẽ hiện ở đây',
      uploadAction: 'Tải ảnh lên',
      detailEmpty: 'Chọn một ảnh để xem chi tiết',
      detailEmptyHint: 'Bấm vào ảnh trong danh sách bên trái',
      collectionCount: '{n} ảnh',
      collectionName: '{label}, {n} ảnh',
      itemsHeading: 'Ảnh',
      reused: '{name} đã có trong thư viện — dùng lại ảnh cũ',
      urlDescription: 'Nhập URL ảnh để tải trực tiếp. Hỗ trợ: {accept}',
      urlDescriptionAny: 'Nhập URL ảnh để tải trực tiếp.',
      urlLabel: 'URL ảnh',
      urlPlaceholder: 'https://example.com/image.jpg',
    });
  });

  it('video / file / media wording', () => {
    assert.equal(KIND_LABELS.emptyFiltered.video, 'Không tìm thấy video phù hợp');
    assert.equal(KIND_LABELS.emptyFiltered.file, 'Không tìm thấy tệp phù hợp');
    assert.equal(KIND_LABELS.emptyFiltered.media, 'Không tìm thấy media phù hợp');
    assert.equal(KIND_LABELS.detailEmpty.media, 'Chọn một media để xem chi tiết');
    assert.equal(KIND_LABELS.emptyLibraryHintNoUpload.video, 'Video tải lên sẽ hiện ở đây');
    assert.equal(KIND_LABELS.collectionName.file, '{label}, {n} tệp');
    assert.equal(KIND_LABELS.itemsHeading.media, 'Media');
    assert.equal(KIND_LABELS.reused.media, '{name} đã có trong thư viện — dùng lại bản cũ');
  });
});

describe('v0.161.1 withKindDefault', () => {
  const labels = { emptyLibrary: 'Chưa có ảnh nào', title: 'Chọn media', uploadAction: 'Tải ảnh lên' };

  it('image-only / a key without variants → the same object', () => {
    assert.equal(withKindDefault(labels, ['image'], 'emptyLibrary'), labels);
    assert.equal(withKindDefault(labels, ['video'], 'title'), labels);
  });

  it('other kinds → the variant as the default; the rest is inherited', () => {
    const v = withKindDefault(labels, ['video'], 'emptyLibrary');
    assert.equal(formatLabel(v, null, 'emptyLibrary'), 'Chưa có video nào');
    assert.equal(formatLabel(v, null, 'uploadAction'), 'Tải ảnh lên', 'only the asked key changes');
    assert.equal(formatLabel(withKindDefault(labels, null, 'emptyLibrary'), null, 'emptyLibrary'), 'Chưa có media nào');
    assert.equal(labels.emptyLibrary, 'Chưa có ảnh nào', 'the source is not mutated');
  });

  it('a site-changed static label wins in every kind; a messages override wins over the variant', () => {
    const own = { ...labels, emptyLibrary: 'Thư viện trống' };
    for (const k of [['image'], ['video'], ['file'], null, ['image', 'video']]) {
      assert.equal(formatLabel(withKindDefault(own, k, 'emptyLibrary'), null, 'emptyLibrary'), 'Thư viện trống');
    }
    const v = withKindDefault(labels, ['video'], 'emptyLibrary');
    assert.equal(formatLabel(v, { emptyLibrary: 'Trống' }, 'emptyLibrary'), 'Trống');
    assert.equal(formatLabel(v, { emptyLibrary: () => 'Fn' }, 'emptyLibrary'), 'Fn');
    assert.equal(formatLabel(v, { emptyLibrary: () => { throw new Error('x'); } }, 'emptyLibrary'), 'Chưa có video nào', 'a throwing function falls back to the kind default');
  });
});
