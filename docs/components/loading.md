[Tài liệu](../README.md) › [Components](README.md) › Loading

# Loading — `TdLoading` + `TdLoadingSpinner`

Module loading có hai phần:

- **`TdLoading`**: lớp phủ **toàn màn hình, chặn thao tác** (scrim + thẻ nền đặc có spinner và dòng chữ) khi cả trang phải
  chờ một việc xong (lưu, chuyển bước, tải lại dữ liệu).
- **`TdLoadingSpinner`**: tạo một spinner **inline** nhỏ đặt ở bất kỳ đâu (trong ô bảng, cạnh chữ, trong khung đang
  tải).
- **Skeleton** (`.td-skeleton`, từ 0.27.0): khối giữ chỗ **thuần CSS** có ánh sáng lướt, vẽ hình dạng nội dung sắp
  tới (dòng chữ, avatar, ảnh) trong lúc tải. Không cần import JS — xem [mục Skeleton](#skeleton-khối-giữ-chỗ-thuần-css).

Đừng dùng overlay cho việc chỉ ảnh hưởng một phần trang — dùng spinner inline hoặc trạng thái `loading` của
[button](button.md). Trong một [modal](modal.md), nút footer async đã tự có spinner; không cần overlay.

| | |
|---|---|
| Import | `import { TdLoading, TdLoadingSpinner } from '@dazzxq/td-components/loading'` · skeleton: không import, chỉ `td.css` |
| Loại | API JS tĩnh (skeleton: class CSS) |
| Form-associated | không |
| Từ phiên bản | 0.1.0 (token-native, focus/inert, `wrap()` đếm tham chiếu từ 0.7.0) · skeleton 0.27.0 |

Cần `td.css` (`loading.css` + `spinner.css`; skeleton: `skeleton.css`). Overlay được tạo ở lần gọi đầu; không cần khởi tạo.

## Ví dụ nhanh

```js
import { TdLoading } from '@dazzxq/td-components/loading';

TdLoading.show('Đang lưu...');
try {
  await savePost();
} finally {
  TdLoading.hide();
}
```

## Cách dùng

### `wrap()` — cách an toàn nhất

`wrap(asyncFn, message)` hiện overlay, chạy hàm, và **luôn** ẩn overlay khi hàm xong (kể cả khi lỗi). Giá trị trả về
và lỗi được chuyển nguyên cho bạn. Tham số thứ hai nhận chuỗi, hoặc (từ 0.16.0) object `{ message, maxDuration }` giống
`show()`.

```js
const post = await TdLoading.wrap(() => fetch('/api/post/1').then((r) => r.json()), 'Đang tải bài viết...');
const report = await TdLoading.wrap(() => exportReport(), { message: 'Đang xuất báo cáo...', maxDuration: 120000 });
```

Nhiều `wrap()` chạy song song được **đếm tham chiếu**: overlay chỉ tắt khi cái **cuối cùng** xong.

```js
await Promise.all([
  TdLoading.wrap(() => loadUsers()),
  TdLoading.wrap(() => loadStats()),
]); // overlay ở lại tới khi cả hai xong
```

### Đổi chữ giữa chừng

Gọi `show()` lần nữa khi overlay đang hiện chỉ đổi chữ (và khởi động lại hẹn giờ an toàn), không tạo overlay thứ hai.

```js
TdLoading.show('Đang tải ảnh lên...');
await upload();
TdLoading.show('Đang xử lý ảnh...');
await process();
TdLoading.hide();
```

### Việc chạy lâu: chỉnh hoặc tắt hẹn giờ an toàn

Mặc định overlay **tự ẩn sau 30 giây** (và ghi `console.warn`) để một lỗi quên `hide()` không khoá trang vĩnh viễn.

```js
TdLoading.show({ message: 'Đang xuất báo cáo...', maxDuration: 120000 }); // 2 phút
TdLoading.show({ message: 'Đang tải…', themeRoot: section });    // 0.42.0: theo theme của vùng chứa `section`
TdLoading.show({ message: 'Đang đồng bộ...', maxDuration: false });       // tắt hẹn giờ (nhớ tự hide!)
```

### Đổi chữ mặc định cho cả site

```js
TdLoading.labels.loading = 'Loading...';   // mặc định 'Đang tải...' (0.16.0); đặt một lần khi khởi động
```

### Spinner inline

```js
import { TdLoadingSpinner } from '@dazzxq/td-components/loading';

const cell = document.querySelector('#stats');
cell.replaceChildren(TdLoadingSpinner.create({ size: 'sm', label: 'Đang tải thống kê' }));
```

Có `label` → spinner là `role="status"` và được đọc lên; không có `label` → spinner chỉ để trang trí (`aria-hidden`),
khi đó bạn nên có chữ hiển thị bên cạnh.

### Spinner render sẵn phía server (không cần JS)

Spinner chỉ là CSS, nên PHP có thể in thẳng markup:

```php
<span class="td-spinner td-spinner--sm" aria-hidden="true">
  <svg class="td-spinner__svg" viewBox="0 0 50 50" aria-hidden="true" focusable="false">
    <circle class="td-spinner__track" cx="25" cy="25" r="20"></circle>
    <circle class="td-spinner__arc" cx="25" cy="25" r="20"></circle>
  </svg>
</span>
<span>Đang tải...</span>
```

## Property & method

### `TdLoading`

| Chữ ký | Mô tả |
|---|---|
| `TdLoading.show(message?)` | `message` là chuỗi: hiển thị **nguyên văn** (`''` → không có chữ). Thiếu → `TdLoading.labels.loading`. |
| `TdLoading.show({ message?, maxDuration?, themeRoot? })` | `message` rỗng / thiếu → `TdLoading.labels.loading`. `maxDuration`: mili-giây trước khi tự ẩn, mặc định `30000`; `false` hoặc `0` → không tự ẩn. `themeRoot` (0.42.0, `Element`; giá trị khác bị bỏ qua): overlay theo theme của phần tử đó — chỉ đọc **lúc overlay mở**, nên `show()` khi overlay đang hiện giữ theme cũ. |
| `TdLoading.hide()` | Ẩn overlay ngay, **và** huỷ mọi bộ đếm `wrap()` đang chờ (các `wrap()` đó xong sau này sẽ không đụng tới overlay nữa). Gọi khi overlay không hiện → không làm gì. |
| `TdLoading.wrap(asyncFn, messageOrOptions?)` | `Promise<T>` — chạy `asyncFn()` dưới overlay; resolve / reject đúng như `asyncFn`. Overlay tắt khi `wrap()` cuối cùng xong. Tham số thứ hai giống `show()`: chuỗi hoặc `{ message, maxDuration, themeRoot }` (object từ 0.16.0; `wrap()` chuyển nguyên tham số cho `show()`). |
| `TdLoading.labels` | (0.16.0) `{ loading: 'Đang tải...' }` — chữ mặc định khi không truyền `message`. |
| `TdLoading.init()` | Tạo phần tử overlay (tự gọi trong `show()`). |
| `TdLoading.element` | Phần tử `#td-loading` hoặc `null`. Chỉ đọc. |

`show()` **không** đếm tham chiếu: gọi `show()` 3 lần thì chỉ cần 1 `hide()` để tắt. Chỉ `wrap()` mới đếm.

### `TdLoadingSpinner`

`TdLoadingSpinner.create(options?) → HTMLSpanElement`

| Tuỳ chọn | Kiểu | Mặc định | Mô tả |
|---|---|---|---|
| `size` | `'sm' \| 'md' \| 'lg'` | `'md'` | `sm` = 1.25rem, `md` = 2rem, `lg` = 3rem. Giá trị lạ → `md`. |
| `color` | màu CSS | màu chữ hiện tại (`currentColor`) | Màu cung quay. Qua bộ lọc `safeColor`; không hợp lệ → bỏ qua. |
| `trackColor` | màu CSS | 18% của màu chính | Màu vòng nền (đặc hoàn toàn khi được đặt). Qua `safeColor`. |
| `className` | `string` | `''` | Class thêm vào (cách nhau bởi khoảng trắng). |
| `label` | `string` | `''` | Có → `role="status"` + `aria-label`; không → `aria-hidden="true"`. |

## Hành vi của overlay

Trong lúc overlay hiện:

- **Focus** chuyển vào thẻ loading; khi ẩn, focus được trả về phần tử đang có focus trước đó. Nếu phần tử đó đã biến
  mất (ví dụ nằm trong một modal bị đóng trong lúc chờ), focus đi theo "đường chuyển giao" tới opener của modal đó, hoặc
  dialog đang ở trên cùng.
- **Trang bên dưới bị `inert`** (không click, không focus, trình đọc màn hình bỏ qua), kể cả modal và lightbox đang mở.
  Toast vẫn hiện và vẫn đóng được.
- **Tab** bị giữ trong thẻ loading; **Escape** bị nuốt (không đóng gì — kể cả modal bên dưới).
- **Cuộn trang bị khoá** (khoá chia sẻ với modal / lightbox; trang chỉ mở khoá khi mọi lớp đã đóng).
- Mọi đường thoát — `hide()`, hết `maxDuration`, `wrap()` cuối cùng xong — đi qua **một** hàm dọn dẹp duy nhất nên
  inert, khoá cuộn và focus được khôi phục đúng một lần.

Lớp: `--td-z-loading` (10480) — trên [modal](modal.md) (10400), dưới [toast](toast.md) (10500) và [tooltip](tooltip.md) (10510).

## Tuỳ biến giao diện

Overlay không có token riêng; nó dùng token chung:

| Token | Tác dụng |
|---|---|
| `--td-glass-scrim` | Màu lớp phủ (không làm mờ nền). |
| `--td-accent` | Màu spinner trong overlay. |
| `--td-color-text` | Màu chữ thông báo. |
| `--td-z-loading` | Z-index (mặc định `10480`). |
| `--td-glass-*` | Bề mặt của thẻ: nền đặc `--td-glass-solid`, viền `--td-glass-border`, bóng `--td-glass-shadow` (0.20.0, không blur). |

Token của spinner:

| Token | Mặc định | Tác dụng |
|---|---|---|
| `--td-spinner-color` | `currentColor` | Màu cung quay (ghi theo từng spinner khi dùng `color`). |
| `--td-spinner-track` | màu chính, độ mờ 0.18 | Màu vòng nền (ghi khi dùng `trackColor`, kèm `[data-track]`). |
| `--td-spinner-size` | md `2rem` (sm `1.25rem`, lg `3rem`) | Kích thước. Cỡ md khai báo trên `:root` (từ 0.16.0), nên `:root { --td-spinner-size: 1.5rem; }` đổi mọi spinner cỡ md; `.td-spinner--sm` / `--lg` đặt lại biến trên phần tử (overlay TdLoading dùng `--lg`). |

```css
/* Spinner trong overlay dùng màu thương hiệu riêng */
.td-loading__spinner { color: #7c3aed; }

/* Spinner cỡ tuỳ ý */
.my-spinner.td-spinner { --td-spinner-size: 1rem; }
```

```js
// Đổi màu một spinner cụ thể bằng CSSOM (an toàn với CSP)
spinner.style.setProperty('--td-spinner-color', '#16a34a');
```

`prefers-reduced-motion: reduce` → spinner ngừng quay (cung đứng yên, vẫn thể hiện "đang bận"); overlay không có hiệu
ứng mờ. Forced colors → spinner dùng `CanvasText`.

<a id="overlay-inset"></a>
**Thanh cố định đầu trang (0.152.0):** Lớp phủ bắt đầu dưới thanh đó. Site có thanh dính ở đầu `<body>` (ví dụ dải cảnh báo) đặt `:root { --td-overlay-inset-block-start: var(--chieu-cao-thanh); }`; mặc định `0px` không đổi gì. Chi tiết: [Token › Lớp phủ dưới thanh đầu trang](../reference/tokens.md#overlay-inset-block-start).

## Cấu trúc DOM & class

Overlay (một phần tử duy nhất, gắn vào `<body>`):

```html
<div id="td-loading" class="td-loading" role="status" aria-live="polite" aria-busy="true" data-state="open">
  <div class="td-loading__card td-glass-surface td-glass-surface--strong" tabindex="-1">
    <span class="td-loading__spinner td-spinner td-spinner--lg" aria-hidden="true"><svg class="td-spinner__svg" viewBox="0 0 50 50" aria-hidden="true" focusable="false"><circle class="td-spinner__track" cx="25" cy="25" r="20"></circle><circle class="td-spinner__arc" cx="25" cy="25" r="20"></circle></svg></span>
    <p id="td-loading-message" class="td-loading__message">Đang tải...</p>
  </div>
</div>
```

| Class / attribute | Ý nghĩa |
|---|---|
| `[hidden]` | Overlay đang ẩn. |
| `[data-state="open"]` | Đã hiện xong (độ mờ 1). |
| `[aria-busy="true"]` | Có trong lúc hiện. |

Spinner:

| Class / attribute | Ý nghĩa |
|---|---|
| `.td-spinner`, `.td-spinner--{sm\|md\|lg}` | Khung spinner và kích thước. |
| `.td-spinner__svg`, `.td-spinner__track`, `.td-spinner__arc` | SVG, vòng nền, cung quay. |
| `[data-track]` | Có màu vòng nền tuỳ chỉnh (vòng nền đặc hoàn toàn). |
| `[hidden]` | Ẩn spinner (dùng cho spinner nút đang rảnh). |

## Bàn phím & trợ năng

- Overlay là `role="status"` + `aria-live="polite"`: trình đọc màn hình đọc dòng chữ thông báo.
- Focus được giữ trong overlay; Escape không làm gì; không có nút huỷ — việc "huỷ" (nếu có) là của code của bạn.
- Người dùng bàn phím không thể lỡ tay thao tác trang bên dưới trong lúc chờ (trang bị `inert`).
- Spinner inline: luôn cho người dùng biết đang tải gì, bằng `label` hoặc chữ hiển thị bên cạnh.

## Bảo mật

Chữ thông báo của overlay và `label` của spinner được render dạng **text** — đưa dữ liệu người dùng vào là an toàn.
`color` / `trackColor` đi qua bộ lọc `safeColor` (chỉ hex, `rgb/rgba/hsl/hsla` với tham số số, hoặc tên màu), ghi bằng
CSSOM — không dùng `style="…"`, chạy được dưới CSP nghiêm ngặt.

## Lưu ý & lỗi thường gặp

- **Luôn tắt overlay trong `finally`** (hoặc dùng `wrap()`). Nếu quên, trang bị khoá tới khi hết `maxDuration` (30s).
- **`wrap()` mặc định dùng hẹn giờ an toàn 30 giây**; việc chạy lâu hơn sẽ bị tắt overlay giữa chừng (Promise của
  `wrap()` vẫn chạy tiếp bình thường). Với việc dài, truyền `wrap(fn, { message, maxDuration })` (từ 0.16.0).
- **`hide()` tắt cả các `wrap()` đang chạy.** Nếu một phần code gọi `hide()` trong khi phần khác đang `wrap()`, overlay
  tắt ngay.
- **`show('')` và `show({ message: '' })` khác nhau:** chuỗi rỗng trực tiếp → không có chữ; object với `message` rỗng →
  chữ mặc định (`TdLoading.labels.loading`).
- Overlay nằm **trên** modal: mở loading khi đang có modal là hợp lệ (modal bị `inert` trong lúc chờ, focus trả lại
  đúng chỗ khi xong).

## Skeleton (khối giữ chỗ, thuần CSS)

Từ 0.27.0, `td.css` có sẵn class `.td-skeleton` để vẽ "bộ xương" của nội dung đang tải: dòng chữ, khối, avatar tròn,
khung ảnh. Không có JS, không có custom element — chỉ cần `td.css`. Hợp khi bạn biết **hình dạng** của nội dung sắp tới
(danh sách thẻ, hồ sơ, bài viết); khi không biết, dùng spinner inline.

```html
<section id="profile" aria-busy="true">
  <div class="profile-row">
    <span class="td-skeleton td-skeleton--circle" aria-hidden="true"></span>
    <span class="td-skeleton td-skeleton--text td-skeleton--lines-2" aria-hidden="true"></span>
  </div>
  <span class="td-skeleton td-skeleton--rect" aria-hidden="true"></span>
</section>

<script type="module">
  const region = document.getElementById('profile');
  const data = await loadProfile();
  region.replaceChildren(renderProfile(data)); // thay bộ xương bằng nội dung thật
  region.removeAttribute('aria-busy');
</script>
```

| Class | Hình dạng |
|---|---|
| `.td-skeleton` | Khối chữ nhật rộng 100%, cao `--td-skeleton-h` (mặc định `1rem`). Dùng một mình hoặc làm gốc cho các modifier dưới. |
| `.td-skeleton--text` | Dòng chữ: mỗi dòng cao `--td-skeleton-line`, cách nhau `--td-skeleton-gap`. Mặc định 1 dòng. |
| `.td-skeleton--lines-2` / `--lines-3` | Thêm vào `--text`: 2 / 3 dòng. Từ 2 dòng trở lên, **dòng cuối rộng 60 %** (giống đoạn văn thật). Cần số dòng khác thì đặt `--td-skeleton-lines` (số nguyên) bằng CSS hoặc CSSOM. |
| `.td-skeleton--circle` | Đĩa tròn (avatar), đường kính `--td-skeleton-size` (mặc định `2.5rem`); không co trong flex. |
| `.td-skeleton--rect` | Khung media theo tỉ lệ `--td-skeleton-ratio` (mặc định `16 / 9`), rộng 100%. |
| `.td-skeleton--w-25` / `--w-50` / `--w-75` | 0.156.0: thanh / dòng ngắn hơn, rộng 25 / 50 / 75 % của cha. Đi kèm khối trơn hoặc `--text` (không cần CSS của site, không `style="…"`). |
| `.td-skeleton--field` | 0.156.0: ô nhập giả — cao `--td-skeleton-field-h` (`40px`), bo `--td-skeleton-field-radius` (`12px`): đúng khung `td-input-field` cỡ md. |

Gọi tên theo hình: **line** = `.td-skeleton--text` (hoặc khối trơn `.td-skeleton` cho thanh mảnh), **block** = `.td-skeleton`
trơn / `--rect`, **circle** = `--circle`, **form field** = `--field`, **card** = ghép `--rect` + `--text` (công thức dưới).
Độ rộng mặc định vẫn là 100% của cha; muốn ngắn hơn dùng `--w-*`, hoặc (cần độ rộng khác 25 / 50 / 75) bọc trong một
phần tử đã có chiều rộng — không dùng `style="…"`. Màu và vệt sáng theo `--td-color-skeleton` / `--td-color-sheen` nên
tự đổi theo theme sáng / tối; `prefers-reduced-motion` tắt vệt sáng.

### Công thức

Quy ước chung: vùng đang tải mang `aria-busy="true"`, mỗi khối skeleton `aria-hidden="true"`, kèm **một** dòng chữ trạng thái
cho trình đọc màn hình (`role="status"` + `.td-sr-only`) thay cho chữ "Đang tải cấu hình…". Khi dữ liệu về: thay nội dung
và gỡ `aria-busy`.

**Form cài đặt** (nhãn + ô nhập):

```html
<form aria-busy="true">
  <p class="td-sr-only" role="status">Đang tải cấu hình…</p>
  <div class="settings-field">
    <span class="td-skeleton td-skeleton--w-25" aria-hidden="true"></span>      <!-- nhãn -->
    <span class="td-skeleton td-skeleton--field" aria-hidden="true"></span>     <!-- ô nhập -->
  </div>
  <div class="settings-field">
    <span class="td-skeleton td-skeleton--w-50" aria-hidden="true"></span>
    <span class="td-skeleton td-skeleton--field" aria-hidden="true"></span>
  </div>
</form>
```

Khoảng cách giữa nhãn và ô là việc của layout site (`display: grid; gap`), như với form thật.

**Card** (ảnh + tiêu đề + mô tả):

```html
<article class="card" aria-busy="true">
  <p class="td-sr-only" role="status">Đang tải…</p>
  <span class="td-skeleton td-skeleton--rect" aria-hidden="true"></span>
  <span class="td-skeleton td-skeleton--w-75" aria-hidden="true"></span>
  <span class="td-skeleton td-skeleton--text td-skeleton--lines-2" aria-hidden="true"></span>
</article>
```

**Khối hàng bảng** (danh sách / bảng tự dựng; với [td-table](table.md) dùng `loading` có sẵn):

```html
<div class="rows" aria-busy="true">
  <p class="td-sr-only" role="status">Đang tải danh sách…</p>
  <div class="row" aria-hidden="true">                       <!-- lặp N lần; .row = flex + gap của site -->
    <span class="td-skeleton td-skeleton--circle"></span>
    <span class="td-skeleton td-skeleton--text"></span>
    <span class="td-skeleton td-skeleton--w-25"></span>
  </div>
</div>
```

```css
/* CSS của site — không bọc trong @layer để thắng td.tokens */
:root { --td-skeleton-radius: 999px; }                      /* thanh bo tròn hẳn */
.avatar-lg.td-skeleton--circle { --td-skeleton-size: 4rem; }
.post-excerpt.td-skeleton--text { --td-skeleton-lines: 5; }
```

```js
// Per-instance bằng CSSOM (an toàn với CSP)
el.style.setProperty('--td-skeleton-lines', String(n));
```

Token `--td-skeleton-*` (khai báo trên `:root`; mặc định và tác dụng từng token: bảng đầy đủ ở [Theming › Skeleton](../customization/theming.md#skeleton)). Riêng `--td-skeleton-lines` đặt **trên phần tử** (không có tác dụng ở `:root`, vì `.td-skeleton` đặt lại giá trị này).

Hàng đang tải của [td-table](table.md) dùng chung bộ token này (`--td-table-skeleton` / `--td-table-sheen` mặc định trỏ
vào `--td-skeleton-bg` / `--td-skeleton-shine`, bo góc và chu kỳ cũng theo `--td-skeleton-*`), nên đổi một chỗ là bảng và
skeleton của site khớp nhau. Markup của bảng không đổi.

**Trợ năng là việc của markup** (kit không tự thêm):

- Mỗi khối skeleton mang `aria-hidden="true"` — nó chỉ để trang trí, trình đọc màn hình không cần đọc "khối xám".
- Vùng đang tải mang `aria-busy="true"`, gỡ đi khi nội dung thật đã vào. Muốn thông báo "Đang tải…" cho trình đọc màn
  hình, thêm một vùng `role="status"` ẩn (`.td-sr-only`) như td-table.
- `prefers-reduced-motion: reduce` → không có vệt sáng lướt (khối đứng yên). Forced colors → khối tô `GrayText`.

## Xem thêm

- [Button](button.md) (trạng thái loading của nút) · [Modal](modal.md) (nút footer async) · [Toast](toast.md)
- [Table](table.md) (hàng skeleton khi `loading`)
- [Lớp nổi, inert và focus](../concepts/how-it-works.md)
- [Theming](../customization/theming.md) · [Trợ năng](../guides/accessibility.md)
