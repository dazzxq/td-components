[Tài liệu](../README.md) › [Components](README.md) › Color panel

# Bảng màu — `<td-color-panel>`

**Chỉ lưới màu** (preset) + nút "Xoá màu", để site đặt vào **popover của chính site** — ví dụ nút "Màu chữ" trên thanh
công cụ / bong bóng vùng chọn của trình soạn thảo (dcms2). Không có ô nhập, nút mở, popup, portal hay tính vị trí: mở /
đóng / đặt chỗ là việc của popover site. Lưới, dấu tick, cách đọc preset, giới hạn, 16 màu mặc định **giống hệt**
[`<td-color-picker>`](color-picker.md) (dùng chung code).

| | |
|---|---|
| Import | `import '@dazzxq/td-components/color-panel'` (class: `import { TdColorPanel } from '@dazzxq/td-components'`) |
| Loại | Custom element (tự dựng cây con bằng DOM API) |
| Form-associated | không (cần một ô màu trong form → [`<td-color-picker>`](color-picker.md)) |
| Từ phiên bản | 0.136.0 (token-native: cần `td.css`) |

**Chỉ preset (0.136.0):** không có vùng chọn màu tự do (vùng 2 chiều / sắc độ / ống hút / ô mã) — tương đương
`custom="false"` của color picker; thuộc tính `custom` **không** được đọc. Nếu sau này cần, nó sẽ là tuỳ chọn **bật thêm**
(mặc định vẫn chỉ preset). Không có helper PHP / SSR, không `disabled` (popover của site quyết định).

## Ví dụ nhanh

```html
<td-color-panel label="Màu chữ" value="#ef4444"></td-color-panel>
```

```js
import '@dazzxq/td-components/color-panel';

const panel = document.querySelector('td-color-panel');
panel.presets = [
  { value: '#b3261e', label: 'Đỏ thương hiệu', id: 'brand.red' },
  { value: '#1f2937', label: 'Chữ chính', id: 'text.primary' },
  '#ffffff',
];
panel.addEventListener('pick', (e) => {
  const { value, id, label } = e.detail; // '#b3261e', 'brand.red', 'Đỏ thương hiệu' — "Xoá màu": '', null, ''
});
```

## Công thức: trong popover của trình soạn thảo

```js
// mở: đánh dấu màu hiện tại của vùng chọn, focus vào lưới
openButton.addEventListener('click', () => {
  popover.show();                              // popover của site (vị trí, lớp, đóng khi bấm ra ngoài…)
  panel.value = editor.currentColor() || '';   // '' → không ô nào được đánh dấu
  panel.focus();                               // ô đang chọn, không có thì ô đầu
});

// chọn: áp màu + đóng; e.detail.id là token của site (null với mã màu trơn)
panel.addEventListener('pick', (e) => {
  const { value, id } = e.detail;
  if (value) editor.setColor(id ?? value); else editor.removeColor();
  popover.hide();
  openButton.focus();
});

// Escape: panel KHÔNG xử lý — phím nổi bọt lên popover, popover tự đóng
popover.addEventListener('keydown', (e) => { if (e.key === 'Escape') { popover.hide(); openButton.focus(); } });
```

- `pick` phát ở **mỗi lần chọn**, kể cả khi bấm lại màu đang được đánh dấu (áp cùng màu cho một vùng chọn mới vẫn phải
  chạy) — khác `change` của color picker (chỉ phát khi giá trị đổi).
- Panel không có nền / viền / bóng riêng: popover của site là bề mặt (nên dùng `.td-glass-surface` hoặc nền đặc của site).
  Bề ngang tối đa `--td-color-picker-width` (17.5rem); hẹp hơn thì lưới tự xuống hàng.

## Màu có sẵn (`presets`)

- **Thuộc tính** `presets`: mã cách nhau bởi khoảng trắng / dấu phẩy: `presets="#b3261e #1f2937 red"` → `id: null`.
- **Property** `presets` (thắng thuộc tính): mảng `string | { value, label?, id? }`. Gán chuỗi → đặt thuộc tính; gán
  `null` → quay về thuộc tính / mặc định.
  - `label`: tên đọc + tooltip (`title`), **chỉ là chữ** (không HTML).
  - `id`: id token của site, **giữ nguyên như đưa vào** (không trim, không in ra DOM) khi là chuỗi; khác (số, object,
    thiếu) → `null`. Chỉ trả lại trong `pick` và getter `presets`.
- Bộ parse, giới hạn (48 màu, 192 mục đầu, chuỗi ≤ 12 288 byte, nhãn ≤ 120 ký tự), mục lỗi bị bỏ + **một**
  `console.warn`: như [color picker](color-picker.md#màu-có-sẵn-presets). **Trùng màu → giữ mục đầu** (cả nhãn và id
  của nó): hai token cùng một mã hex không hiện được cả hai.
- Không đặt → 16 màu mặc định (`TdColorPanel.defaultPresets`). `presets=""` / `[]` → không lưới (chỉ "Xoá màu").

## Bàn phím

| Phím | Tác dụng |
|---|---|
| Tab | lưới là **một** điểm Tab (ô đang chọn, không có thì ô focus gần nhất / ô đầu); Tab tiếp → "Xoá màu" |
| ← / → | ô trước / sau (dừng ở đầu / cuối) |
| ↑ / ↓ | ô trên / dưới theo **số cột thật** (lưới xuống hàng khi hẹp / màn cảm ứng); không có ô ở đó → đứng yên |
| Home / End | ô đầu / cuối |
| Enter / Space | chọn (nút `<button>` gốc) |
| Escape | **không xử lý** — nổi bọt lên popover của site |

Mũi tên theo hướng vật lý.

## Thuộc tính

| Thuộc tính | Mặc định | Ý nghĩa |
|---|---|---|
| `presets` | 16 màu | Xem trên |
| `value` | `''` | Màu đang chọn (chuẩn hoá như color picker: `#ABC`, `rgb()`… → `#aabbcc`; không hợp lệ → `''`): ô trùng màu có `aria-pressed="true"` + dấu tick. Màu không có trong lưới → không ô nào |
| `label` | "Màu có sẵn" | Tên đọc của nhóm ô màu (`role="group"`) |
| `allow-clear` | bật | `"false"` (hoặc `0` / `off`) → ẩn "Xoá màu" |

## Property, method, sự kiện

| | |
|---|---|
| `value` | đọc: `#rrggbb` hoặc `''`; ghi: đặt thuộc tính (`''` / `null` → gỡ), **im lặng**, không dựng lại (focus giữ nguyên) |
| `presets` | đọc: `[{ value, label, id }]` đã chuẩn hoá; ghi: mảng (thắng thuộc tính) / chuỗi / `null` |
| `allowClear` | đọc `boolean`; ghi `false` / `'false'` → thuộc tính `"false"`, khác → gỡ |
| `focus()` | focus điểm Tab của lưới, không có thì "Xoá màu"; không có gì để chọn → **không làm gì** (popover site tự giữ focus) |
| `TdColorPanel.labels` | `{ presets, preset: '{name} {hex}', clear }` (tiếng Việt, ghi đè được) |
| `TdColorPanel.colorName` | `(hex) => tên màu` cho ô không có nhãn (mặc định = của color picker, gần đúng) |

| Sự kiện | `detail` | Khi nào |
|---|---|---|
| `pick` | `{ value, id, label }` | mỗi lần bấm / Enter / Space một ô (`value` `#rrggbb`, `id` / `label` của preset hoặc `null` / `''`) hoặc "Xoá màu" (`{ value: '', id: null, label: '' }`). `value` của panel đã được cập nhật trước khi phát. Bubbles, không huỷ được |

Thay đổi `presets` / `label` / `allow-clear` dựng lại lưới; focus đang ở trong thì quay về ô cùng màu (hoặc "Xoá màu",
hoặc điểm Tab mới). Gán property trước khi element được định nghĩa vẫn có hiệu lực.

## Trình đọc màn hình

Mỗi ô là `<button aria-pressed>`: tên = `label` của preset, không có thì `"{tên màu gần đúng} {hex}"`. Màu không
chỉ thể hiện bằng màu: ô đang chọn có vòng + dấu tick (đen / trắng tuỳ nền).

## Tuỳ biến

Không có token riêng: dùng token của color picker (`--td-color-picker-width`, `--td-color-swatch-border`) — xem
[color picker](color-picker.md#tuỳ-biến). Màn cảm ứng: ô ≥ 44px; màn thấp (≤ 500px): lưới thành một hàng cuộn ngang.

## Bảo mật

Màu ghi vào CSS chỉ qua CSSOM (`setProperty` custom property), là `#rrggbb` đã kiểm `^#[0-9a-f]{6}$`. Nhãn qua
`setAttribute` / `title` (không HTML); `id` không bao giờ vào DOM.
