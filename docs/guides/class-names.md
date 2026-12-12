[Tài liệu](../README.md) › [Hướng dẫn](README.md) › Tên class của kit

# Kiểm tra va chạm tên class với CSS của site

Kit không dùng Shadow DOM, nên mọi class mà `td.css` định nghĩa (`td-btn`, `td-field`, `td-icon`, `td-card`, `td-pagination`…) cùng không gian tên với CSS của site. Nếu CSS của site cũng có một selector trùng tên, hai bên sẽ đè lên nhau.

Từ 0.147.0 kit phát hành **danh sách đầy đủ tên class** mà `td.css` định nghĩa dưới dạng file JSON sinh tự động, để site tự kiểm tra:

- file: `td-classes.json` (cạnh `td.css`), import qua `@dazzxq/td-components/classes.json`;
- dạng: `{ "$comment": "…", "classes": ["td-alert", "td-btn", …] }`, mảng đã sắp xếp, không trùng, **không** có dấu chấm đầu;
- lấy từ selector trong `td.css` (kể cả bên trong `:is()` / `:where()` / `:not()` / `:has()`); bỏ qua comment, chuỗi, `url()`, và số như `.5`;
- sinh bởi `npm run build:classes`, cổng `npm run check:classes` báo lỗi khi file lệch `td.css`.

## Ví dụ: tìm class của kit trong CSS của site

```js
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const { classes } = createRequire(import.meta.url)('@dazzxq/td-components/classes.json');
const css = readFileSync('site.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const hits = classes.filter((c) => new RegExp(`\\.${c}(?![\\w-])`).test(css));
console.log(hits.length ? `Trùng với kit: ${hits.join(', ')}` : 'Không trùng.');
process.exitCode = hits.length ? 1 : 0;
```

Ví dụ này khớp theo regex nên đủ cho một cổng CI đơn giản; nếu site cần chính xác hơn (bỏ qua chuỗi, `url()`) hãy dùng một bộ phân tích CSS.

Cách xử lý khi trùng: đổi tên class phía site (khuyến nghị), hoặc bọc rule của site trong một `@layer` đặt trước `td.component` để rule của kit thắng. Xem [Tuỳ biến style](../customization/styling.md).

<a id="class-names-js-hooks"></a>
## Class chỉ dùng làm hook JS (0.150.0)

`td-classes.json` chỉ liệt kê class mà **`td.css` định nghĩa** (có trong selector). Kit còn gắn một số class BEM mà
`td.css` không có rule nào: JS dùng chúng để tìm lại phần tử (`querySelector`), test và site cũng có thể bám vào. Chúng
cố ý không có style riêng vì phần tử đã được style bằng class khác (`td-lightbox__btn td-lightbox__close`,
`td-btn … td-timeline__more`, `td-sr-only … __live`, `td-modal__dialog … td-crop-dialog__dialog`, phần tử `<td-button>`),
là `<input type="hidden">` (`__value`, `__crop`, `__focal`, `__hidden`, `__locked`, `__native`) là phần bọc chữ lấy
style từ cha, hoặc là modifier của giá trị mặc định sinh bằng template (`td-field--md`, `td-check--md`: cỡ mặc định không
cần rule). Đợt soát 0.150.0 (dcms2) đối chiếu từng class này giữa JS và `td.css`: không class nào thiếu style do sơ suất.

Hệ quả cho kiểm tra va chạm:

- Một class hook **trùng** với CSS của site vẫn bị site style (kit không đè lại), nên vẫn nên tránh đặt trùng tên. Nếu cần,
  thêm danh sách dưới đây vào bộ kiểm tra của site.
- Đừng dựa vào việc một class hook "không có style": phiên bản sau có thể thêm rule cho nó (khi đó nó sẽ xuất hiện trong
  `td-classes.json`).

| Component | Class hook (không có trong `td.css`) |
|---|---|
| [check-matrix](../components/check-matrix.md) | `td-check--md`, `td-check-matrix__body`, `td-check-matrix__bulkrow`, `td-check-matrix__corner`, `td-check-matrix__gap`, `td-check-matrix__head` |
| [choice-group](../components/choice-group.md) | `td-choice__label` |
| [cropper](../components/cropper.md) | `td-cropper__corner-desc`, `td-cropper__desc`, `td-cropper__focal-clear`, `td-cropper__focal-desc`, `td-cropper__live`, `td-cropper__reset` |
| [datetime-picker](../components/datetime-picker.md) | `td-cal__live`, `td-dtp-pop__status`, `td-dtp__trigger--icon`, `td-time-step__back` |
| [datetime-range](../components/datetime-range.md) | `td-dtr-panel__status`, `td-dtr__trigger--icon` |
| [diff](../components/diff.md) | `td-diff__mark`, `td-diff__value--full` |
| [dropdown](../components/dropdown.md) | `td-dropdown__live`, `td-dropdown__value-render` |
| [dropzone](../components/dropzone.md) | `td-dropzone__live` |
| [hovercard](../components/hovercard.md) | `td-hovercard__text` |
| [icon-picker](../components/icon-picker.md) | `td-icon-picker-panel__cell-text`, `td-icon-picker__native` |
| [input-field](../components/input-field.md) | `td-field--affix`, `td-field--md` |
| [lightbox](../components/lightbox.md) | `td-lightbox__close` |
| [media-field](../components/media-field.md) | `td-media-field__alt`, `td-media-field__crop`, `td-media-field__crop-btn`, `td-media-field__focal`, `td-media-field__value` |
| [media-gallery](../components/media-gallery.md) | `td-media-gallery__crop`, `td-media-gallery__focal`, `td-media-gallery__sort-help`, `td-media-gallery__sort-status`, `td-media-gallery__status`, `td-media-gallery__value` |
| [media-picker](../components/media-picker.md) | `td-crop-dialog--nested`, `td-crop-dialog__cancel`, `td-crop-dialog__confirm`, `td-crop-dialog__dialog`, `td-media-picker-filters`, `td-media-picker-filters__apply`, `td-media-picker-filters__clear`, `td-media-picker-filters__dialog`, `td-media-picker-filters__footer`, `td-media-picker-upload__close`, `td-media-picker-upload__confirm-text`, `td-media-picker-upload__dialog`, `td-media-picker-upload__dropzone`, `td-media-picker-upload__fields`, `td-media-picker-upload__held-submit`, `td-media-picker-upload__live`, `td-media-picker-upload__note`, `td-media-picker-upload__submit`, `td-media-picker__cancel`, `td-media-picker__confirm`, `td-media-picker__copy`, `td-media-picker__crumb-all`, `td-media-picker__delete`, `td-media-picker__download`, `td-media-picker__download-link`, `td-media-picker__live`, `td-media-picker__more-btn`, `td-media-picker__next`, `td-media-picker__prev`, `td-media-picker__reload`, `td-media-picker__retry`, `td-media-picker__upload-failed-icon`, `td-media-picker__upload-remove-all`, `td-media-picker__upload-retry`, `td-media-picker__upload-retry-all`, `td-media-picker__usage-more` |
| [menu](../components/menu.md) | `td-menu__back`, `td-menu__item--parent` |
| [modal](../components/modal.md) | `td-modal__confirm-status` |
| [number-input](../components/number-input.md) | `td-number__step-icon`, `td-number__step-svg` |
| [pagination](../components/pagination.md) | `td-pagination__nav--next`, `td-pagination__nav--prev` |
| [password-meter](../components/password-meter.md) | `td-password-meter__text` |
| [repeater](../components/repeater.md) | `td-repeater__add-label`, `td-repeater__btn--remove`, `td-repeater__btn--sort` |
| [rich-text](../components/rich-text.md) | `td-rich-text-link__text`, `td-rich-text-link__url`, `td-rich-text__label-text` |
| [scan-input](../components/scan-input.md) | `td-scan__alert`, `td-scan__clear`, `td-scan__hidden`, `td-scan__live`, `td-scan__mute-icon`, `td-scan__remove`, `td-scan__status-text` |
| [selection-bar](../components/selection-bar.md) | `td-selection-bar__count-n` |
| [table](../components/table.md) | `td-table__cell--actions`, `td-table__cell--px`, `td-table__columns-label`, `td-table__pagination--bottom`, `td-table__row--tree-status`, `td-table__sort-label`, `td-table__tree-status-text` |
| [timeline](../components/timeline.md) | `td-timeline__day-label`, `td-timeline__more`, `td-timeline__retry`, `td-timeline__skeleton`, `td-timeline__summary-text` |
| [toast](../components/toast.md) | `td-toast__type` |
| [toggle](../components/toggle.md) | `td-switch__lock-reason`, `td-switch__status` |
| [tree-select](../components/tree-select.md) | `td-tree-select__locked`, `td-tree-select__tree` |
