[Tài liệu](../README.md) › [Tra cứu](README.md) › Token `--td-*`

# Token `--td-*`: tra cứu

Bảng tra cứu đầy đủ mọi token công khai của td-components: mặc định, tác dụng, giá trị dark, và token riêng của từng component. Cách ghi đè ở đâu cho chắc thắng, light / dark / auto, palette tuỳ biến: xem [Theming bằng token](../customization/theming.md). Mô hình token và layer: [Mô hình theme](../concepts/theming-model.md).

<a id="tokens-catalog"></a>
## Danh mục token công khai

Giá trị mặc định lấy từ `src/styles/tokens.css` (light). Cột "Dark" chỉ ghi khi `theme-dark.css` đổi giá trị; ô trống
= dark dùng lại giá trị light.

### Bố cục

| Token | Mặc định | Dùng cho |
|---|---|---|
| `--td-w-text` | `640px` | Độ rộng cột chữ (dành cho site; component không dùng) |
| `--td-w-wide` | `960px` | Khung rộng (dành cho site) |
| `--td-w-wider` | `1280px` | Khung rất rộng (dành cho site) |
| `--td-gutter` | `16px` | Lề hai bên: site dùng cho bố cục; toast (lề + bề rộng tối đa) và loading (bề rộng tối đa) cũng đọc token này |
| `--td-gap` | `24px` | Khoảng cách khối (dành cho site) |
| [`--td-overlay-inset-block-start`](#overlay-inset-block-start) | `0px` | Chừa chỗ cho thanh cố định ở đầu trang: lớp phủ toàn viewport của kit bắt đầu dưới đó |
| [`--td-safe-area-inset-block-start`](#safe-area-inset-block-start) | `env(safe-area-inset-top, 0px)` | Vùng an toàn phía trên mà lớp phủ của kit cộng thêm (tai thỏ); trang không dùng `viewport-fit=cover` có thể đặt `0px` |

<a id="overlay-inset-block-start"></a>
**`--td-overlay-inset-block-start` (0.152.0):** site có thanh `position: fixed`/`sticky` ở đầu `<body>` (dải cảnh báo, banner) đặt token này bằng chiều cao thanh, ví dụ `:root { --td-overlay-inset-block-start: var(--ds-critical-h); }`. Modal, drawer (kể cả nền mờ), lightbox, loading overlay và gốc toast (toast neo trên) bắt đầu dưới thanh và thấp đi tương ứng; mọi chiều cao tối đa theo viewport trừ cùng giá trị. Mặc định `0px`: không đổi gì. Không đụng dropdown / menu / popover / tooltip (neo theo phần tử), nút lên đầu trang và toast neo đáy. Chỉ chiều dọc, tính từ mép trên viewport; thanh phải cố định trong viewport, thanh cuộn đi thì không dùng token này.

<a id="safe-area-inset-block-start"></a>
**`--td-safe-area-inset-block-start` (0.154.1):** khoảng vùng an toàn phía trên (tai thỏ, thanh trạng thái) mà mọi lớp phủ của kit cộng thêm: header của modal `fullViewport` và cropper toàn màn hình, header drawer, toast neo trên, popover lịch (datetime picker) và thanh công cụ lightbox. Mặc định `env(safe-area-inset-top, 0px)`, tức giống hệt bản trước. Trang **không** khai báo `viewport-fit=cover` thì nội dung vốn đã nằm trong vùng an toàn, nhưng Safari iOS 26 vẫn báo inset trên khác 0 khi thanh công cụ thu nhỏ, nên header lớp phủ có một dải trống. Trang như vậy đặt `:root { --td-safe-area-inset-block-start: 0px; }`. Trang có `viewport-fit=cover` giữ mặc định. Chỉ áp cho cạnh trên; inset đáy và hai bên vẫn dùng `env()`.

### Chữ

| Token | Mặc định |
|---|---|
| `--td-font-sans` | `-apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", Inter, Roboto, "Helvetica Neue", Arial, sans-serif` |
| `--td-font-mono` | `ui-monospace, "SFMono-Regular", "JetBrains Mono", Menlo, Consolas, monospace` |
| `--td-text-xs` | `0.75rem` |
| `--td-text-sm` | `0.875rem` |
| `--td-text-base` | `1rem` |
| `--td-text-md` | `1.125rem` |
| `--td-text-lg` | `1.25rem` |
| `--td-text-xl` | `1.5rem` |
| `--td-text-2xl` | `2rem` |
| `--td-leading-tight` | `1.25` |
| `--td-leading-normal` | `1.5` |
| `--td-leading-relaxed` | `1.7` |
| `--td-fw-normal` | `400` |
| `--td-fw-medium` | `500` |
| `--td-fw-semibold` | `600` |
| `--td-fw-bold` | `700` |

Component tự đặt `font-family: var(--td-font-sans)` trên khối gốc của nó, nên font của site **không** tự lan vào kit.
Muốn kit dùng font của site: đổi `--td-font-sans` (xem [styling.md › Font](../customization/styling.md#font)).
Badge có token font riêng (0.19.0): `--td-badge-font-family` (mặc định `var(--td-font-sans)`) và
`--td-badge-stamp-font-family` (mặc định `var(--td-font-mono)` — con dấu `.td-badge--stamp` dùng font mono), xem
[badge.md](../components/badge.md#tuỳ-biến-giao-diện).

### Khoảng cách

| Token | Mặc định |
|---|---|
| `--td-space-2xs` | `0.25rem` |
| `--td-space-xs` | `0.5rem` |
| `--td-space-sm` | `0.75rem` |
| `--td-space-md` | `1rem` |
| `--td-space-lg` | `1.5rem` |
| `--td-space-xl` | `2.25rem` |

### Thang xám

| Token | Mặc định |
|---|---|
| `--td-gray-50` | `#f7f7f8` |
| `--td-gray-100` | `#f0f0f2` |
| `--td-gray-200` | `#e4e4e7` |
| `--td-gray-300` | `#d4d4d8` |
| `--td-gray-400` | `#a1a1aa` |
| `--td-gray-500` | `#8a8a93` |
| `--td-gray-600` | `#6b6b73` |
| `--td-gray-700` | `#45454b` |
| `--td-gray-800` | `#2c2c30` |
| `--td-gray-900` | `#1c1c1e` |
| `--td-gray-950` | `#111113` |

Thang xám **không** đổi trong dark; dark đổi các token ngữ nghĩa bên dưới.

### Bo góc

| Token | Mặc định | Ghi chú |
|---|---|---|
| `--td-radius-sm` | `4px` | |
| `--td-radius-md` | `8px` | Mặc định của `--td-control-radius`, `--td-tooltip-radius` |
| `--td-radius-lg` | `14px` | Mặc định của `--td-btn-radius` |
| `--td-radius-xl` | `20px` | |
| `--td-radius-full` | `9999px` | |

### Bóng đổ và hairline

| Token | Mặc định | Dark |
|---|---|---|
| `--td-shadow-1` | `0 1px 2px rgb(0 0 0 / 6%)` | `0 1px 2px rgb(0 0 0 / 30%)` (0.41.0; trước đó không có giá trị dark) |
| `--td-shadow-2` | `0 2px 8px rgb(0 0 0 / 8%)` | `0 2px 8px rgb(0 0 0 / 40%)` |
| `--td-shadow-3` | `0 8px 24px rgb(0 0 0 / 12%)` | `0 8px 24px rgb(0 0 0 / 50%)` |
| `--td-hairline` | `rgb(0 0 0 / 7%)` | `rgb(255 255 255 / 8%)` |

### Z-index

| Token | Mặc định | Lớp |
|---|---|---|
| `--td-z-dropdown` | `100` | **Dự trữ**: không component nào dùng (menu của td-dropdown dùng `--td-z-popover`); giữ vì là token public |
| `--td-z-sticky` | `200` | `<td-scroll-top>` (qua `--td-scroll-top-z`), `<td-selection-bar>` (qua `--td-selection-bar-z`); site cũng có thể dùng cho header dính của mình |
| `--td-z-overlay` | `10300` | **Dự trữ**, dành cho site |
| `--td-z-lightbox` | `10350` | TdLightbox (dưới modal: confirm/menu mở được trên lightbox) |
| `--td-z-modal` | `10400` | TdModal (kể cả bottom sheet < 720px của td-datetime-picker) |
| `--td-z-popover` | `10450` | TdMenu, TdHovercard, menu của td-dropdown, popup gợi ý của td-chip-input, popup của td-tree-select / td-color-picker / td-icon-picker, lịch (calendar), popover của td-datetime-picker (≥ 720px) |
| `--td-z-loading` | `10480` | overlay loading chặn thao tác |
| `--td-z-toast` | `10500` | toast |
| `--td-z-tooltip` | `10510` | tooltip |

Các con số này phản chiếu hằng `LAYERS` trong `src/utils/layers.js` (JS dùng để quyết định lớp nào nhận phím Escape/Tab
và lớp nào bị `inert`). Đổi token chỉ đổi thứ tự **vẽ**, không đổi thứ tự **bàn phím**. Nếu site có thanh cố định cao
hơn 10400, hãy **dịch cả bộ** `--td-z-*` lên cùng một khoảng (giữ nguyên thứ tự tương đối), đừng đổi riêng một token.

**0.150.0:** các lớp nổi (`--td-z-overlay` … `--td-z-tooltip`) cộng thêm 10000 (trước đó 300 … 510), thứ tự giữ nguyên, để
lớp nổi của kit nằm trên header cố định của site (thường 999 / 9999) mà không cần ghi đè. `--td-z-dropdown` (dự trữ) và
`--td-z-sticky` (nút / thanh trong trang) không đổi. Site đã tự cộng bộ token (ví dụ `bridge.css` +10000 của dcms2) nên
bỏ phần ghi đè đó: giá trị mặc định của kit giờ đã nằm ở cùng khoảng.

<a id="scroll-lock-strategy"></a>
**Khoá cuộn (0.150.0):** `--td-scroll-lock-strategy` (không khai báo trong `td.css`; site đặt trên `:root`) — giá trị
`gutter` giữ cách giữ rãnh thanh cuộn của bản ≤ 0.149; bỏ trống = cách đệm mặc định. Khi khoá ở cách đệm, kit đặt
`--td-scroll-lock-gap` (bề rộng thanh cuộn) trên `<html>` cho phần tử cố định neo mép phải. Chi tiết:
[Modal › khoá cuộn](../components/modal.md#tuỳ-biến-giao-diện).

### Chuyển động

| Token | Mặc định |
|---|---|
| `--td-dur-fast` | `120ms` |
| `--td-dur-base` | `200ms` |
| `--td-dur-slow` | `320ms` |
| `--td-ease` | `cubic-bezier(0.4, 0, 0.2, 1)` |
| `--td-ease-out` | `cubic-bezier(0.22, 1, 0.36, 1)` |
| `--td-ease-spring` | `cubic-bezier(0.34, 1.56, 0.64, 1)` |

Người dùng bật "giảm chuyển động" (`prefers-reduced-motion: reduce`) thì kit tự tắt hiệu ứng co giãn / nhún; xem
[Kit tự thích ứng](../customization/theming.md#kit-tự-thích-ứng-với-cài-đặt-trợ-năng).

### Màu ngữ nghĩa

Đây là "hợp đồng theme" chính. Component dùng các token này, không dùng thẳng thang xám.

| Token | Mặc định | Dark | Dùng cho |
|---|---|---|---|
| `--td-color-bg` | `#fbfbfa` | `#111113` | Nền trang (tham chiếu khi tính màu tương phản) |
| `--td-color-surface` | `#fff` | `#1c1c1e` | Bề mặt đặc (bảng, thẻ, fallback tương phản cao) |
| `--td-color-surface-muted` | `var(--td-gray-50)` | `#242427` | Bề mặt phụ, readonly |
| `--td-color-surface-raised` | `var(--td-color-surface)` | (theo surface) | **0.41.0.** Bề mặt nổi: ô nhập (`--td-control-bg`), modal / popup đặc / fallback (`--td-glass-solid`). Đặt riêng khi muốn control + popup sáng hơn surface một bậc |
| `--td-color-text` | `var(--td-gray-900)` | `#f5f5f7` | Chữ chính |
| `--td-color-text-muted` | `var(--td-gray-600)` | `#acacb4` (0.41.0, trước `#a1a1aa`) | Chữ phụ — **mọi chữ nhỏ mang nội dung** dùng từ mức này trở lên (≥ 4.7:1) |
| `--td-color-text-subtle` | `var(--td-gray-500)` | `#8a8a93` | Chỉ cho icon, chữ lớn, disabled, trang trí (≈ 3.2:1) — **không** dùng cho chữ nhỏ mang nội dung |
| `--td-color-text-label` | `var(--td-gray-700)` | `#d4d4d8` | **0.41.0.** Nhãn field / control (`--td-field-label`, icon nút thao tác, nút gỡ filter chip) |
| `--td-color-border` | `var(--td-gray-200)` | `#333338` (0.41.0, trước `#2c2c30`) | Viền nhẹ (trang trí, ≈ 1.35:1 ở dark) |
| `--td-color-border-strong` | `var(--td-gray-300)` | `#45454b` | Viền đậm hơn |
| `--td-color-sheen` | `rgb(255 255 255 / 60%)` | `rgb(255 255 255 / 8%)` | Ánh sáng lướt của skeleton (qua `--td-skeleton-shine`) |
| `--td-color-hover` | `rgb(0 0 0 / 5%)` | `rgb(255 255 255 / 6%)` | Nền hover |
| `--td-color-hover-strong` | `rgb(0 0 0 / 8%)` | `rgb(255 255 255 / 10%)` | Nền hover đậm |
| `--td-color-overlay` | `rgb(10 10 12 / 45%)` | `rgb(0 0 0 / 60%)` | Scrim sau modal |
| `--td-color-skeleton` | `var(--td-gray-100)` | `#242427` | Khối skeleton (qua `--td-skeleton-bg`) |
| `--td-color-fill` | `var(--td-gray-100)` | `#2c2c30` | **0.41.0.** Nền phụ trung tính trên surface: switch tắt, nút secondary, badge neutral, filter chip, field disabled |
| `--td-color-fill-strong` | `#ebebeb` | `#3c3c3e` | **0.41.0.** Chip trong ô nhập (`--td-chip-bg`) |
| `--td-color-on-fill` | `#3f3f46` | `#e4e4e7` | **0.41.0.** Chữ trên `--td-color-fill` (badge neutral) |
| `--td-color-success` | `#15803d` | `#22c55e` | Chữ/biểu tượng trạng thái thành công |
| `--td-color-warning` | `#b45309` | `#f59e0b` | Cảnh báo |
| `--td-color-error` | `#b91c1c` | `#f87171` | Lỗi |
| `--td-color-info` | `#1d4ed8` | `#60a5fa` | Thông tin |
| `--td-color-on-status` | `#fff` | `#111113` | Chữ đặt trên nền màu trạng thái |

### Màu ngữ nghĩa đặc (0.36.0)

Bộ màu "bình thường" như dcms2 cho mọi bề mặt **đặc** mang nghĩa trạng thái: nút success / danger / warning / info và
badge (toast: token riêng `--td-toast-*`, cùng tinh thần). `-bg` = nền, `-fg` = chữ (≥ 4.7:1 trên `-bg` **và** trên
`-hover` — cổng tương phản đo), `-hover` = đậm hơn một bậc, `-border` = bậc hover. **Warning luôn chữ tối**: không sắc
vàng / cam nào còn "nhìn ra vàng" đạt 4.5:1 với chữ trắng (amber-500 2.15:1, amber-600 3.19:1). Theme tối dùng **cùng
giá trị** (chữ trắng trên 600/700 vẫn đọc tốt trên trang tối).

| Token (`-bg` / `-fg` / `-hover` = `-border`) | Giá trị | fg / bg | fg / hover |
|---|---|---|---|
| `--td-solid-success-*` | `#15803d` / `#fff` / `#166534` | 5.02 | 7.1 |
| `--td-solid-danger-*` | `#dc2626` / `#fff` / `#b91c1c` | 4.83 | 6.47 |
| `--td-solid-warning-*` | `#f59e0b` / `#18181b` / `#d97706` | 8.25 | 5.56 |
| `--td-solid-info-*` | `#2563eb` / `#fff` / `#1d4ed8` | 5.17 | 6.70 |

Đổi một bộ (ví dụ `--td-solid-danger-bg` + `-hover`) là nút và badge cùng loại đổi theo; muốn chỉ đổi nút, đặt
`--td-btn-{v}-*` (xem [Button](#button)), chỉ đổi badge: `--td-badge-{v}-*` ([badge.md](../components/badge.md)). Alert
giữ nền nhạt cho thân chữ, chỉ vạch mép + icon dùng màu đặc (`--td-alert-{v}-accent`, [alert.md](../components/alert.md)).
Muốn trả về pastel như 0.21–0.35: đoạn CSS ở [Thay đổi phá vỡ › 0.36.0](../upgrading/breaking-changes.md#0360).

### Màu pastel (0.21.0, deprecated 0.36.0)

**Deprecated 0.36.0:** vẫn khai báo (cả theme tối) nhưng **không component nào dùng làm nền mặc định nữa** — giữ để site
khôi phục giao diện pastel (đoạn CSS ở [Thay đổi phá vỡ › 0.36.0](../upgrading/breaking-changes.md#0360)).
Trước 0.36.0, bộ màu ngữ nghĩa **dịu** này dùng chung cho nút success / danger / warning / info, badge mềm và toast: nền nhạt (~100), viền
(~200) và chữ đậm cùng tông (~800/900). Theme tối: màu ngữ nghĩa ~18 % trộn sẵn trên nền tối `#111113` (giá trị **đặc**,
không trong suốt), viền ~30 %, chữ bậc ~200. Chữ đạt ≥ 4.7:1 trên cả nền và viền (cổng tương phản đo).

| Token | Light (`-bg` / `-border` / `-fg`) | Dark (`-bg` / `-border` / `-fg`) |
|---|---|---|
| `--td-pastel-success-*` | `#dcfce7` / `#bbf7d0` / `#14532d` | `#143121` / `#16472a` / `#bbf7d0` |
| `--td-pastel-danger-*` | `#fee2e2` / `#fecaca` / `#7f1d1d` | `#391a1c` / `#542022` / `#fecaca` |
| `--td-pastel-warning-*` | `#fef3c7` / `#fde68a` / `#78350f` | `#3a2a12` / `#553b11` / `#fde68a` |
| `--td-pastel-info-*` | `#dbeafe` / `#bfdbfe` / `#1e3a8a` | `#19253c` / `#1e3357` / `#bfdbfe` |

Từ 0.36.0 đổi `--td-pastel-*` **không** còn đổi nút / badge (chúng đọc `--td-solid-*`).

### Accent và focus

| Token | Mặc định | Dark | Dùng cho |
|---|---|---|---|
| `--td-accent` | `#2563eb` | `#4b8df8` (0.41.0, trước `#3b82f6`: làm chữ ghost trên surface tối chỉ 4.63:1) | Màu thương hiệu: checkbox, slider, pagination, nút ghost, viền focus ô nhập, link hovercard, spinner loading (từ 0.21.0 nút primary + `.td-glass-tint` là **đen**, không theo accent) |
| `--td-accent-contrast` | `#fff` | `#fff` | Chữ đặt trên accent |
| `--td-accent-fill` | `var(--td-accent)` | `color-mix(in srgb, var(--td-accent) 80%, #000)` (trình duyệt không có `color-mix()`: `#2563eb`) | Nền **đặc** mang chữ trắng: trang hiện tại của pagination (0.16.0); nút primary khi site map `--td-btn-primary-bg` về nó |
| `--td-focus` | `#2563eb` | `#60a5fa` | Màu focus đậm (trước 0.21.0 là viền focus ô nhập; nay ô nhập dùng `--td-field-focus` nhạt hơn, xem [input-field](../components/input-field.md#tuỳ-biến-giao-diện)) |
| `--td-focus-ring` | `0 0 0 1px var(--td-color-surface), 0 0 0 3px var(--td-focus)` (0.41.0; trước `0 0 0 3px rgb(37 99 235 / 35%)`) | cùng công thức (trước `rgb(96 165 250 / 45%)`) | Vòng focus bàn phím (`box-shadow`) dùng chung mọi control: vòng đặc 2px sau khe 1px màu bề mặt, ≥ 3:1 với nền ngoài và nền control (0.41.0, owner duyệt) |

`--td-accent-fill` đi theo `--td-accent`: ở dark nó là accent tối đi 20% (mặc định `#4b8df8` → ≈ `#3c71c6`, chữ trắng
≈ 4.8:1), nên đổi **một** token `--td-accent` là trang active (và nút primary nếu bạn map nó về accent) đổi theo ở cả
light lẫn dark. Muốn chỉnh riêng màu nền đặc (ví dụ accent của bạn quá sáng để mang chữ trắng), ghi đè
`--td-accent-fill`.

**Focus ô nhập (0.21.0):** `--td-field-focus` = `color-mix(in srgb, var(--td-accent) 85%, #fff)` (viền nhạt, vẫn
≥ 3:1) và `--td-field-focus-ring` = quầng 3px accent 12 % (dark 22 %) — tự theo `--td-accent`. Áp cho ô nhập, nút mở
dropdown, ô tìm dropdown, chip-input. Nút / checkbox / switch vẫn dùng `--td-focus-ring`.

Đổi `--td-accent` mà không đổi `--td-focus` thì vòng focus vẫn xanh dương. Từ 0.41 `--td-focus-ring` dựng từ
`--td-focus` (vòng đặc 2px sau khe 1px màu surface, ≥ 3:1) — chỉ cần đổi `--td-focus`, **đừng** ghi đè `--td-focus-ring`
bằng quầng trong suốt kiểu cũ (≈ 1.7:1, không đạt). Thường nên đổi cả hai,
xem [ví dụ thương hiệu](../customization/theming.md#ví-dụ-đầu-cuối-đổi-màu-thương-hiệu-accent).

### Link trong dòng chữ (0.152.0)

Năm token tuỳ chọn cho mọi link nằm giữa chữ của kit (hint, gợi ý hàng cài đặt, tổng hợp lỗi form, hovercard, timeline, usage của media-picker). **Không khai báo ở `:root`**: không đặt thì giao diện y như trước. Công thức và phạm vi: [Link trong dòng chữ](../customization/styling.md#link-trong-dòng-chữ).

| Token | Mặc định khi không đặt | Tác dụng |
|---|---|---|
| `--td-inline-link-decoration` | `underline` | `text-decoration-line` lúc nghỉ |
| `--td-inline-link-hover-decoration` | giá trị của `--td-inline-link-decoration` | `text-decoration-line` khi hover (con trỏ mịn) |
| `--td-inline-link-hover-fg` | màu lúc nghỉ của link đó | Màu chữ khi hover |
| `--td-inline-link-focus-fg` | giá trị của `--td-inline-link-hover-fg` | Màu chữ khi focus bàn phím (`:focus-visible`, cả cảm ứng) |
| `--td-inline-link-transition` | `0s` (không hiệu ứng) | `transition` của link; bỏ qua khi `prefers-reduced-motion: reduce` |

### Control (ô nhập, viền mềm)

| Token | Mặc định | Dark | Dùng cho |
|---|---|---|---|
| `--td-control-bg` | `var(--td-color-surface-raised)` (0.41.0, trước `#fff`) | (theo raised) | Nền ô nhập, nút không variant |
| `--td-control-fg` | `var(--td-color-text)` | (theo text) | Chữ trong control |
| `--td-control-border` | `var(--td-color-border-strong)` | (theo border-strong) | Viền control chung (nút không variant) |
| `--td-control-radius` | `var(--td-radius-md)` | | Bo góc control |
| `--td-control-border-strong` | `var(--td-gray-500)` | `#8a8a93` | Viền đạt ≥ 3:1 trên nền trắng (3.42:1) |
| `--td-control-border-soft` | `#d1d1d6` | `#76767c` (0.41.0, trước `#3a3a3c`) | **Viền lúc nghỉ** của field, dropdown, datetime, chip-input, toggle, checkbox (light ~1.5:1, v0.14.1; dark ≥ 3:1 với mọi nền kề, 0.41.0) |
| `--td-control-border-hover` | `#aeaeb2` | `#8e8e93` (0.41.0, trước `#636366`) | Viền khi hover, viền option đang active (light ~2.2:1, v0.14.2; dark ≥ 4.7:1) |
| `--td-touch-min` | `44px` | | Vùng chạm tối thiểu trên màn hình cảm ứng |

Xem [Viền control mềm và override chuẩn WCAG nghiêm ngặt](../customization/theming.md#viền-control-mềm-và-override-chuẩn-wcag-nghiêm-ngặt).

### Button

Button là **màu đặc** (0.20.0): nền `--td-btn-{variant}-bg` + **một** shadow `--td-btn-lift`, không blur / film /
sheen / viền sáng / glow / co khi nhấn. 0.21.0: **primary đen** (dark: đảo sáng). 0.36.0: success / danger / warning /
info **màu đặc** (trỏ vào [bộ màu đặc](#màu-ngữ-nghĩa-đặc-0360); warning chữ tối; 0.21–0.35 là pastel). Hover = nền đặc đọc
`--td-btn-{v}-hover`; nút có thuộc tính `color` và alias `-tint` pha 8 % đen bằng `color-mix()` (trình duyệt không có
`color-mix()` giữ nguyên nền). **Đổi `-bg` thì đặt kèm `-hover` và `-pressed`** (kit không suy hover / pressed từ `-bg` của site). Ghost và
disabled không có shadow.

| Token | Mặc định | Dark |
|---|---|---|
| `--td-btn-radius` | `var(--td-radius-lg)` | |
| `--td-btn-primary-bg` | `#18181b` | `#f4f4f5` |
| `--td-btn-primary-fg` | `#fff` | `#18181b` |
| `--td-btn-primary-hover` | `#3f3f46` | `#d4d4d8` |
| `--td-btn-primary-pressed` | `#52525b` | `#a1a1aa` |
| `--td-btn-primary-border` | `transparent` | |
| `--td-btn-secondary-bg` | `var(--td-color-fill)` | `#2c2c30` |
| `--td-btn-secondary-fg` | `var(--td-color-text)` | `#f5f5f7` |
| `--td-btn-secondary-border` | `rgb(0 0 0 / 12%)` | `rgb(255 255 255 / 12%)` |
| `--td-btn-secondary-hover` | `var(--td-gray-200)` | `#3a3a3e` |
| `--td-btn-secondary-pressed` | `var(--td-gray-300)` | `#45454b` |
| `--td-btn-{success,danger,info,warning}-bg` | `var(--td-solid-{v}-bg)` (0.36.0) | như light |
| `--td-btn-{success,danger,info,warning}-fg` | `var(--td-solid-{v}-fg)` | như light |
| `--td-btn-{success,danger,info,warning}-border` | `var(--td-solid-{v}-border)` | như light |
| `--td-btn-{success,danger,info,warning}-hover` | `var(--td-solid-{v}-hover)` (đậm hơn một bậc) | như light |
| `--td-btn-success-pressed` / `-danger-` / `-warning-` / `-info-` | `#14532d` / `#991b1b` / `#cc6d05` / `#1e40af` (0.36.2: một bậc sau hover; chữ vẫn ≥ 4.7:1) | như light |
| `--td-btn-disabled-bg` | `#f4f4f5` | `#202024` |
| `--td-btn-disabled-fg` | `#a1a1aa` | `#6b6b73` |
| `--td-btn-disabled-border` | `#e4e4e7` | `rgb(255 255 255 / 6%)` |
| `--td-btn-lift` | `0 1px 3px rgb(0 0 0 / 10%), 0 4px 10px -2px rgb(0 0 0 / 12%)` (0.21.0) | `0 1px 3px rgb(0 0 0 / 20%), 0 4px 10px -2px rgb(0 0 0 / 24%)` |
| `--td-btn-ghost-fg` | `var(--td-accent)` (#2563eb) | theo `--td-accent` dark (#4b8df8) |
| `--td-btn-ghost-hover-bg` | `var(--td-color-hover)` (`rgb(0 0 0 / 5%)`) | theo `--td-color-hover` dark (`rgb(255 255 255 / 6%)`) |
| `--td-btn-ghost-pressed` | `var(--td-color-pressed)` (0.36.2) | theo `--td-color-pressed` dark |

Ghi chú:

- **Alias tương thích (một chu kỳ, 0.20.0):** `--td-btn-{primary,success,danger,info,warning}-tint` — site nào còn đặt
  (ví dụ `--td-btn-danger-tint`) thì màu đó vẫn thành **nền đặc và viền** của nút, hover đậm 8 %. Chữ vẫn là
  `--td-btn-{v}-fg` (0.36.0: trắng, warning `#18181b`) — tint màu sáng thì đặt kèm `--td-btn-{v}-fg` tối. Kit không còn
  khai báo các token `-tint`; hãy chuyển sang `--td-btn-{v}-bg` + `-hover`.
- Nút **ghost** (0.17.0, `variant="ghost"`) không có nền / viền / shadow: chữ `--td-btn-ghost-fg` nằm thẳng trên nền
  trang, hover phủ `--td-btn-ghost-hover-bg`. Cổng tương phản đo chữ ghost ≥ 4.7:1 trên nền trắng (light) và đen
  (dark) — ghost không dành cho nền ảnh. Đổi `--td-btn-ghost-fg` sang màu khác thì tự kiểm tra tương phản trên nền
  trang của bạn. Hai token này tính ở `:root` (bẫy 2 ở trên): muốn đổi theo vùng, ghi đè thẳng `--td-btn-ghost-fg`.
  Nút **plain** (0.69.0, `variant="plain"`) **dùng lại đúng các token ghost** (`--td-btn-ghost-fg`, `-hover-fg`,
  `-hover-fg-fallback`): không có token riêng, ghi đè token ghost là đổi cả hai.
- **Primary về accent** (như trước 0.21.0): một khối `:root` không layer, đủ cho cả hai theme (`--td-accent-fill` tự
  tối đi 20 % ở dark):

  ```css
  :root {
    --td-btn-primary-bg: var(--td-accent-fill);
    --td-btn-primary-fg: var(--td-accent-contrast);
    --td-btn-primary-hover: color-mix(in srgb, var(--td-accent-fill) 92%, #000);
  }
  ```
- Nền nút ngữ nghĩa theo bộ màu đặc `--td-solid-*` (không theo `--td-color-*`) vì dark làm sáng `--td-color-*` cho mục
  đích **chữ**, không hợp làm nền nút.
- Kit có một gate đo tương phản thật (`npm run test:contrast`) cho mọi cặp giá trị mặc định. Gate này **không** chạy trên
  site của bạn: nếu bạn đổi `-bg` / `-fg`, tự kiểm tra chữ trên nút vẫn ≥ 4.5:1.

### Hàng option trong popup (0.36.0)

Dropdown, multi-select (`td-chip-input`), popup của tree-select và menu dùng chung kiểu hàng (giống dcms2): hàng **tràn
mép** (không bo, không khung viền), nền khi hover / chọn / đang active; danh sách chọn một: mục đã chọn **in đậm** + ✓ ở
cuối; danh sách chọn nhiều giữ ô tick chung ở đầu (ADR 0017). Hàng đang active bằng bàn phím có **vạch nhấn ở đầu dòng**
(chỉ báo focus, ≥ 3:1 so với nền popup — contrast gate).

| Token | Mặc định | Ý nghĩa |
|---|---|---|
| `--td-option-pad-x` | `12px` | Lề ngang của chữ trong hàng (và ô tìm phía trên) |
| `--td-option-hover-bg` | `var(--td-color-hover)` | Nền khi rê chuột |
| `--td-option-active-bg` | `var(--td-color-hover-strong)` | Nền hàng active (bàn phím) |
| `--td-option-selected-bg` | `var(--td-color-hover-strong)` | Nền hàng đã chọn |
| `--td-option-pressed-bg` | `var(--td-color-pressed)` (0.36.2) | Nền hàng khi đang nhấn (cảm ứng `:active` / `[data-td-pressed]`) |
| `--td-option-active-bar` | `var(--td-accent)` | Màu vạch nhấn của hàng active |
| `--td-option-active-bar-w` | `3px` | Độ dày vạch nhấn |

Token riêng cũ (`--td-dropdown-option-hover/-active/-selected`, `--td-menu-item-hover/-active`) vẫn chạy (mặc định trỏ về
token chung); `--td-dropdown-option-active-line` hết tác dụng.

### Checkbox / switch

| Token | Mặc định | Dark | Dùng cho |
|---|---|---|---|
| `--td-checkbox-color` | `var(--td-accent)` | | Nền checkbox khi được chọn |
| `--td-checkbox-border` | `var(--td-control-border-soft)` | | Viền checkbox lúc nghỉ |
| `--td-switch-on` | `#16a34a` | | Nền toggle khi bật (3.3:1 trên trang trắng) |
| `--td-switch-off` | `var(--td-color-fill)` | (theo fill) | Nền toggle khi tắt |
| `--td-switch-edge` | `var(--td-control-border-soft)` | | Viền toggle |
| `--td-switch-thumb` | `#fff` | | Núm toggle |
| `--td-switch-thumb-on` | `var(--td-switch-thumb)` | | Núm khi bật (0.52.0; `tone` đặt lại) |
| `--td-switch-state-fg` | `var(--td-color-text-muted)` | | Chữ `on-text` / `off-text` (0.54.0), ≥ 4.7:1 |
| `--td-switch-on-success` / `-on-warning` | `var(--td-color-success)` / `var(--td-color-warning)` | (theo hợp đồng) | Rãnh bật của `tone="success"` / `"warning"` (0.52.0) |
| `--td-switch-thumb-tone` | `var(--td-color-on-status)` | (theo hợp đồng: núm tối) | Núm trên rãnh có tone (0.52.0) |

Ngoài ra `--td-checkbox-radius` (mặc định `50%`, checkbox tròn) nằm trong `checkbox.css`, xem
[checkbox.md](../components/checkbox.md). Ô tick lấp đầy hộp do site đặt kích thước dùng **attribute** `fit` (0.155.0, không có token mới): xem
[checkbox.md › fit](../components/checkbox.md#ô-tick-lấp-đầy-hộp-của-site-fit-01550).

Từ 0.36.0 ba token `--td-checkbox-color` / `-border` / `-radius` vẽ **mọi ô tick** của kit (ô tick chung `.td-check`:
media grid / picker, tree chọn nhiều, multiselect, mục checkbox của menu) — xem
[checkbox.md › phần hình dùng chung](../components/checkbox.md#phần-hình-dùng-chung-td-check-0360).
`--td-media-grid-tick-*` chỉ còn cho tick do site in; `--td-tree-check-radius` deprecated (không tác dụng).

### Lỗi form

| Token | Mặc định | Dùng cho |
|---|---|---|
| `--td-field-error` | `var(--td-color-error)` | Màu dòng lỗi `.td-field-error` của mọi control (hợp đồng lỗi) |
| [`--td-field-inline-size`](../components/input-field.md#bề-rộng-cố-định---td-field-inline-size-01550) | không khai báo (`auto`; gốc `.td-field` native `100%`; stepper `--td-number-stepper-w`) | 0.155.0: bề rộng cố định của một `td-input-field` / `td-number-input` / `.td-field`; đặt trên chính field, không kế thừa |

### Icon

| Token | Mặc định |
|---|---|
| `--td-icon-s` | `1rem` |
| `--td-icon-m` | `1.25rem` |
| `--td-icon-l` | `1.5rem` |
| `--td-icon-stroke` | `2` |
| [`--td-icon-spin-duration`](../components/icons.md#icon-xoay-01580) | `1s` (0.158.0: một vòng quay của `<td-icon spin>` / `.td-icon--spin`) |

### Sortable

| Token | Mặc định | Dùng cho |
|---|---|---|
| [`--td-sortable-handle-w`, `--td-sortable-handle-h`](../components/sortable.md#tuỳ-biến-giao-diện) | không khai báo (fallback `2rem`) | 0.158.0: hộp tay nắm kéo; trên cảm ứng `max(--td-touch-min, token)` |
### Skeleton

Từ 0.27.0, khai báo trong `skeleton.css`. Dùng cho class `.td-skeleton` ([Loading › Skeleton](../components/loading.md#skeleton-khối-giữ-chỗ-thuần-css))
và hàng đang tải của td-table (`--td-table-skeleton` / `--td-table-sheen` trỏ vào hai token màu đầu). Dark không đổi
token nào ở đây: màu tự theo `--td-color-skeleton` / `--td-color-sheen`. 

| Token | Mặc định | Dùng cho |
|---|---|---|
| `--td-skeleton-bg` | `var(--td-color-skeleton)` | Màu khối |
| `--td-skeleton-shine` | `var(--td-color-sheen)` | Vệt sáng lướt |
| `--td-skeleton-radius` | `var(--td-radius-sm)` | Bo góc khối / dòng (cả ô skeleton của td-table) |
| `--td-skeleton-dur` | `1.3s` | Chu kỳ lướt (cả td-table) |
| `--td-skeleton-h` | `1rem` | Chiều cao `.td-skeleton` trơn |
| `--td-skeleton-line` | `0.875rem` | Chiều cao một dòng `--text` |
| `--td-skeleton-gap` | `0.5rem` | Khoảng cách giữa các dòng |
| `--td-skeleton-size` | `2.5rem` | Đường kính `--circle` |
| `--td-skeleton-ratio` | `16 / 9` | Tỉ lệ khung `--rect` |
| `--td-skeleton-field-h` | `40px` | 0.156.0: chiều cao `--field` (ô nhập giả, = `td-input-field` md 40px) |
| `--td-skeleton-field-radius` | `12px` | 0.156.0: bo góc `--field` (= `--td-field-radius-md`) |
| `--td-skeleton-lines` | `1` | Số dòng `--text`; đặt trên **phần tử** (`.td-skeleton` đặt lại giá trị này, `--lines-2` / `--lines-3` = `2` / `3`), ghi đè ở `:root` không có tác dụng |

### Bề mặt nổi (`--td-glass-*`)

Mỗi bề mặt nổi = **nền + một viền mảnh + một shadow mềm**. Popup nhỏ (menu, dropdown, gợi ý chip-input, hovercard)
dùng nền 94 % + `blur(12px)`; modal, thẻ loading và nút scroll-top là **đặc** (`--td-glass-solid`, không blur) —
riêng modal / drawer có **opt-in** kính mờ từng cái (`surface: 'glass'`, 0.96.0; token `--td-modal-glass-bg` /
`--td-modal-glass-blur` / `--td-drawer-glass-bg` / `--td-drawer-glass-blur`, mặc định = `--td-glass-bg-strong` / `--td-glass-blur`;
xem [modal](../components/modal.md#10-nền-kính-mờ-surface-glass-0960), [drawer](../components/drawer.md#5a-panel-kính-mờ-surfaceglass-0960));
tooltip đặc **màu đen** (`--td-tooltip-bg`, 0.21.0; dark 0.41.0: chip xám nổi `#3a3a3e` + viền sáng — xem [tooltip](../components/tooltip.md#tuỳ-biến-giao-diện)).
Toast (0.21.0; màu đặc từ 0.36.0) là viên **màu đặc** theo loại (`--td-toast-{type}-bg/-fg/-border`, trỏ vào [màu đặc](#màu-ngữ-nghĩa-đặc-0360) `--td-solid-*`),
không blur, không icon hiển thị — xem [toast](../components/toast.md).

| Token | Mặc định (light) | Dark | Ý nghĩa |
|---|---|---|---|
| `--td-glass-bg` | `rgb(255 255 255 / 90%)` | `rgb(28 28 30 / 90%)` | Nền mặc định của `.td-glass-surface` |
| `--td-glass-bg-strong` | `rgb(255 255 255 / 94%)` | `rgb(28 28 30 / 94%)` | Nền popup nhỏ (có blur) |
| `--td-glass-solid` | `var(--td-color-surface-raised)` (0.41.0, trước `#fff`) | (theo raised) | Nền **đặc** (modal, loading, scroll-top) và nền thay thế khi blur bị tắt / không hỗ trợ / giảm trong suốt |
| `--td-glass-fg` | `#18181b` | `#f5f5f7` | Chữ trên bề mặt |
| `--td-glass-border` | `rgb(0 0 0 / 7%)` | `rgb(255 255 255 / 14%)` (0.41.0, trước 10 %) | Viền mảnh (`border`) — ở dark là thứ tách popup / modal khỏi nền |
| `--td-glass-blur` | `blur(12px)` | | `backdrop-filter` của popup nhỏ |
| `--td-glass-blur-lg` | `blur(12px)` | | Giữ cho tương thích (không còn bề mặt nào blur dày hơn) |
| `--td-glass-shadow` | `0 2px 6px rgb(0 0 0 / 6%), 0 8px 24px rgb(0 0 0 / 12%)` | `0 2px 6px rgb(0 0 0 / 24%), 0 8px 24px rgb(0 0 0 / 40%)` (0.41.0) | Shadow mềm (0.21.0: rõ hơn — lớp tiếp xúc + lớp toả) |
| `--td-glass-shadow-lg` | `0 4px 12px rgb(0 0 0 / 8%), 0 20px 48px rgb(0 0 0 / 18%)` | `0 4px 12px rgb(0 0 0 / 32%), 0 20px 48px rgb(0 0 0 / 56%)` (0.41.0) | Shadow của modal (`.td-glass-surface--lg`) |

### Thanh lightbox (`--td-glass-clear-*`)

Thanh công cụ và bộ đếm của lightbox (`.td-glass-surface--clear`) luôn tối, không theo theme (nền là ảnh). Không còn
lớp dim cục bộ hay bóng riêng cho icon.

| Token | Mặc định | Ý nghĩa |
|---|---|---|
| `--td-glass-clear-bg` | `rgb(20 20 22 / 88%)` | Nền thanh (kèm `blur(12px)`) |
| `--td-glass-clear-solid` | `#141416` | Nền đặc: panel / sheet thông tin và fallback |
| `--td-glass-clear-fg` | `#fff` | Chữ / icon |
| `--td-glass-clear-border` | `rgb(255 255 255 / 12%)` | Viền mảnh |
| `--td-glass-clear-shadow` | `0 4px 16px rgb(0 0 0 / 24%)` | Shadow |

### Scrim, hình học, chuyển động

| Token | Mặc định | Ý nghĩa |
|---|---|---|
| `--td-glass-scrim` | `var(--td-color-overlay)` | Scrim sau modal / loading (không blur) |
| `--td-scroll-edge-size` | `40px` | Vùng mờ dưới thanh nổi |
| `--td-scroll-edge-hard-bg` | `var(--td-glass-bg-strong)` | Nền kiểu "hard" (header bảng ghim) |
| `--td-glass-dur` | `var(--td-dur-base)` | Thời lượng fade của popup |
| `--td-glass-ease` | `var(--td-ease-out)` | Easing |
| `--td-glass-ease-flex` | `var(--td-ease-spring)` | Easing "nhún" (trượt núm toggle, sheet modal) |
| `--td-glass-radius` | `20px` | Bo góc bề mặt nổi (modal, menu) |
| `--td-glass-pad` | `6px` | Padding trong bề mặt nổi |
| `--td-glass-radius-min` | `4px` | Bo góc tối thiểu phần tử con |
| `--td-glass-radius-inner` | `max(--td-glass-radius-min, --td-glass-radius − --td-glass-pad)` | Bo góc đồng tâm cho phần tử con (tự tính) |
| `--td-glass-capsule` | `9999px` | Bo tròn dạng viên thuốc |

### Token deprecated (0.20.0)

Vẫn được khai báo (đặt không lỗi) nhưng **không còn tác dụng**; sẽ xoá ở bản lớn sau. Thay bằng:

| Token deprecated | Thay bằng |
|---|---|
| `--td-glass-edge`, `-side-edge`, `-bottom`, `-outline`, `-sheen`, `-clear-edge`, `-clear-glyph-shadow` | — (bỏ rim, hairline, sheen, bóng icon) |
| `--td-glass-dim`, `-dim-text` (class `.td-glass-dim(--text)` giữ tên, không vẽ gì) | — (thanh lightbox đã tối sẵn) |
| `--td-glass-tint`, `-tint-alpha`, `-tint-fg`, `-tint-edge` | `.td-glass-tint` là nút đặc theo `--td-btn-primary-bg` / `-fg` |
| `--td-glass-glow`, `-glow-size`, `-press-scale`, `-lift-scale`, `-enter-scale` | — (không glow, không scale trang trí) |
| `--td-btn-{v}-alpha`, `--td-btn-{v}-film`, `--td-btn-sheen` | — (nút đặc) |
| `--td-btn-secondary-glass` | `--td-btn-secondary-bg` |
| `--td-btn-secondary-edge` | `--td-btn-secondary-border` |
| `--td-btn-{v}-tint` (không còn khai báo; **alias một chu kỳ**) | `--td-btn-{v}-bg` |
| `--td-toast-{success,info,warning,error}-wash` (0.20.0); `--td-toast-fg`, `-close-fg`, `-glass-bg`, `--td-toast-{type}-icon` (0.21.0) | `--td-toast-{type}-bg` / `-fg` / `-border` (toast màu đặc, không icon) |

`--td-toast-error-border` từng nằm trong danh sách deprecated của 0.20.0; từ 0.21.0 nó **có tác dụng trở lại** (viền
toast lỗi; từ 0.36.0 mặc định `--td-solid-danger-border`).

<a id="tokens-theme-contract"></a>
## Hợp đồng theme: bộ token ngữ nghĩa

Từ 0.41.0, token của component chỉ đọc từ bộ token dưới đây (hợp đồng theme). Cách đặt bộ này cho một nền khác (công thức giấy be, `td-theme`): [Theming](../customization/theming.md#hợp-đồng-theme-và-công-thức-nền-giấy-0410).

| Nhóm | Token |
|---|---|
| Bề mặt | `--td-color-bg` (nền trang), `--td-color-surface` (thẻ, bảng), `--td-color-surface-muted` (đầu bảng, readonly), `--td-color-surface-raised` (ô nhập + modal / popup đặc; mặc định = surface), `--td-glass-bg`, `--td-glass-bg-strong` (popup nhỏ, có alpha) |
| Mực | `--td-color-text`, `-text-muted`, `-text-subtle`, `-text-label`, `--td-glass-fg` |
| Cấu trúc | `--td-color-border`, `-border-strong`, `--td-hairline`, `--td-glass-border`, `--td-control-border-strong`, `-border-soft`, `-border-hover`, `--td-focus`, `--td-focus-ring` |
| Tương tác / nền phụ | `--td-color-hover`, `-hover-strong`, `-pressed`, `-skeleton`, `-sheen`, `-fill`, `-fill-strong`, `-on-fill` |
| Accent | `--td-accent`, `--td-accent-fill`, `--td-accent-contrast` |
| Trạng thái | `--td-color-{success,warning,error,info}`, `--td-color-on-status`, `--td-pastel-*`, `--td-alert-{info,success,warning,danger}-{bg,border,icon}` |
| Nút | `--td-btn-primary-{bg,fg,hover,pressed}`, `--td-btn-secondary-{hover,pressed,border}`, `--td-btn-disabled-{bg,fg,border}` |
| Độ nổi | `--td-shadow-1..3`, `--td-glass-shadow(-lg)`, `--td-btn-lift`, `--td-color-overlay`, `--td-tooltip-{bg,fg,border}` |

`--td-control-bg`, `--td-glass-solid` (= `surface-raised`), `--td-control-fg` (= text) và `--td-control-border`
(= border-strong) là **bí danh**: đặt token gốc là đủ; vẫn ghi đè riêng được.

<a id="tokens-per-component"></a>
## Token riêng của từng component

Từ 0.149.0 ([ADR 0055](../internal/decisions/0055-css-per-component.md)) token chỉ một tính năng đọc (`--td-btn-*`
phần riêng của nút, `--td-switch-*`, `--td-checkbox-border`, `--td-icon-l` / `-stroke`, `--td-glass-bg` / `-shadow-lg` /
`-clear-*`) được khai ở đầu file CSS của tính năng thay vì `tokens.css`: cùng giá trị, cùng selector, nên ghi đè như
cũ. Với [CSS theo component](../guides/css-per-component.md), token đó chỉ có khi file của tính năng được nạp.

Mỗi component có thêm token với tiền tố riêng; bảng đầy đủ (mặc định, tác dụng, ví dụ) nằm ở mục **Tuỳ biến giao
diện** của trang component. Cột "Khai báo ở" cho biết ghi đè ở đâu mới có tác dụng.

| Component | Tiền tố token | Khai báo ở | Trang |
|---|---|---|---|
| td-button | `--td-btn-*` (bảng trên), `--td-btn-bg` / `--td-btn-fg` (per-instance, do JS đặt) | `:root` | [button.md](../components/button.md) |
| td-input-field (và nhãn/ghi chú của mọi field) | `--td-field-*` (gồm cỡ chữ gợi ý / lỗi `-note-size` / `-error-size`, tiền tố / hậu tố `-affix-*`, nhãn nổi `-float-*`) | `:root` (màu: `:root, [data-td-theme]`) | [input-field.md](../components/input-field.md#tuỳ-biến-giao-diện), [hint.md](../components/hint.md#tuỳ-biến-giao-diện) |
| td-checkbox | `--td-checkbox-radius`, `--td-checkbox-box` | `:root` (`--sm` / `--lg` đặt lại `-box` trên phần tử) | [checkbox.md](../components/checkbox.md) |
| td-toggle | `--td-switch-w`, `--td-switch-h`, `--td-switch-thumb-d` | `:root` (`--sm` / `--lg` đặt lại trên phần tử); `--td-switch-pad` dẫn xuất, tính trên `.td-switch` | [toggle.md](../components/toggle.md) |
| td-slider | `--td-slider-*` | `:root` (riêng `--td-slider-h` / `--td-slider-thumb` trên phần tử) | [slider.md](../components/slider.md) |
| td-dropdown | `--td-dropdown-*`; 0.95.0 ảnh option: `--td-dropdown-image-size` (ô ảnh trong menu, 32px), `--td-dropdown-image-trigger-size` (trên trigger, 20px), `--td-dropdown-image-radius`; 0.152.0 `label-position="inline"`: `--td-dropdown-inline-gap` (`var(--td-space-xs)`), `--td-dropdown-inline-label-max` (50%), `--td-dropdown-inline-trigger-min` (14rem) | `:root` | [dropdown.md](../components/dropdown.md) |
| td-datetime-picker | `--td-dtp-*` (ô, bánh xe), 0.60.0 lịch: `--td-cal-cell`, `--td-cal-pad`, `--td-cal-fg`, `--td-cal-muted-fg`, `--td-cal-hover-bg`, `--td-cal-selected-bg` / `-fg`, `--td-cal-today-ring`, `--td-cal-focus` (trỏ tới token theme có sẵn — không thêm token màu) | `:root` / `[data-td-theme]` (có `@media (pointer: coarse)`) | [datetime-picker.md](../components/datetime-picker.md) |
| td-chip-input | `--td-chip-*` (gồm `--td-chip-pad-start`: đệm đầu của chip, mặc định `10px`) | `:root` (hoặc trên từng `td-chip-input`) | [chip-input.md](../components/chip-input.md) |
| td-tree (và cây trong popup của td-tree-select) | `--td-tree-*` — `--td-tree-indent` (thụt mỗi cấp, `1.25rem`), `--td-tree-row-h` (chiều cao hàng, `2rem`), `--td-tree-row-hover` / `-selected` / `-active` / `-active-line`, `--td-tree-check-radius` (0.29.0, deprecated 0.36.0, không còn tác dụng) | `:root` | [tree.md](../components/tree.md) |
| td-tree-select | dùng `--td-field-*` (ô) + `--td-dropdown-search-*` (ô tìm) + `--td-tree-*` (cây) | `:root` | [tree-select.md](../components/tree-select.md) |
| td-number-input | dùng `--td-field-*` (hộp = dáng ô nhập, 0.55.0: cùng một luật hộp với input-field có affix) + `--td-number-affix-fg` (chữ / icon tiền tố / hậu tố; 0.55.0: mặc định `var(--td-field-affix-fg)`), `--td-number-affix-gap` (0.55.0: mặc định `var(--td-field-affix-gap)`) (0.30.0) — cùng giá trị như trước; site đặt token cũ vẫn thắng | `:root` | [number-input.md](../components/number-input.md) |
| td-number-input `stepper` | `--td-number-step-size` (bề rộng nút − / +, `2.5rem`, ≥ 44px trên cảm ứng), `--td-number-step-fg` (icon, `var(--td-control-fg)`), `--td-number-stepper-w` (bề rộng host, `9rem`) (0.49.0) | `:root` (màu: `:root, [data-td-theme]`) | [number-input.md](../components/number-input.md#8-stepper) |
| td-choice-group | `--td-choice-*` (ô, màu chọn, swatch; `--td-choice-face-white-space` một dòng) và `--td-choice-seg-*` (segmented); bảng đủ + mặc định ở trang component | `:root` (màu: `:root, [data-td-theme]`) | [choice-group.md](../components/choice-group.md) |
| td-repeater | `--td-repeater-gap` (khoảng cách trong dòng + đệm dòng, `var(--td-space-sm)`), `--td-repeater-btn-size` (`2rem`, ≥ 44px trên cảm ứng), `--td-repeater-btn-fg` / `-fg-hover` / `-bg-hover` / `-disabled-fg`, `--td-repeater-divider` (0.30.0) | `:root` | [repeater.md](../components/repeater.md) |
| td-media-field | `--td-media-field-*`: bề rộng host / khung, cạnh ô vuông, bo góc khung, nền khung `-frame-bg` (0.152.0), nút X / cắt, vòng icon khung rỗng (bảng đủ ở trang component) | `:root` (hoặc trên từng host) | [media-field.md](../components/media-field.md) |
| td-media-gallery | `--td-media-gallery-*`: cỡ ô tối thiểu `-tile-min`, khe `-gap`, cao khung rỗng `-empty-h`, bo góc `-radius` (0.130.2; `0` = vuông, ảnh bị cắt theo), nút tròn nổi `-tool-*` / `-remove-*`; cỡ chữ + biểu tượng lời nhắc khi rỗng `-empty-prompt-size` / `-empty-icon-size` (dùng cùng attribute `empty-layout="tile"`; chỉ có giá trị dự phòng, không khai báo ở `:root`) (bảng đủ ở trang component) | `:root` (hoặc trên từng host) | [media-gallery.md](../components/media-gallery.md) |
| td-cropper | `--td-cropper-*` (chiều cao vùng cắt, vùng mờ, viền khung hai tông, tay nắm, vòng focus, `pan-inset`); `--_tdc-*` (vị trí do JS đặt) là private | `:root` (hoặc trên từng `td-cropper`) | [cropper.md](../components/cropper.md) |
| td-scan-input | `--td-scan-*` (danh sách mã, chỉ báo sẵn sàng / nghỉ, cỡ chữ ô nhập, nền + hairline danh sách, trạng thái dòng) | `:root` (hoặc trên từng `td-scan-input`) | [scan-input.md](../components/scan-input.md) |
| td-check-matrix | `--td-check-matrix-*` (hình học ô / cột, khung cuộn, nền header / nhóm, hàng active, dấu "đã đổi" / ghi chú; mode override: cấp / từ chối / kế thừa) | `:root` (màu: `:root, [data-td-theme]`) | [check-matrix.md](../components/check-matrix.md) |
| td-datetime-range | `--td-dtr-*` (chip preset, công tắc "Từ \| Đến"); trigger dùng `--td-field-*`, bánh xe `--td-dtp-*` | `:root` (hoặc trên từng `td-datetime-range`) | [datetime-range.md](../components/datetime-range.md) |
| td-color-picker | `--td-color-picker-*` (độ rộng popup, vùng 2 chiều, ô màu) + `--td-color-swatch-border` / `--td-color-checker` (màu, dẫn từ hợp đồng theme, theo vùng); ô nhập dùng `--td-field-*`, popup `--td-glass-*` | `:root` (hoặc trên từng `td-color-picker`) | [color-picker.md](../components/color-picker.md) |
| td-media-picker | `--td-media-picker-card-*` (viền trạng thái card: đang xem / hover / đã chọn); vỏ dùng `--td-modal-*`, lưới dùng `--td-media-grid-*` | `:root` | [media-picker.md](../components/media-picker.md) |
| td-media-grid | `--td-media-grid-*` (cột, khoảng cách, bo góc, tick, `fit` / `ratio`, vòng + scale ô đã chọn, tỉ lệ dòng của `layout="justified"`); ảnh trong ô do grid đặt kích thước bằng CSSOM: đổi bằng token, **không** đặt CSS lên `img` | `:root` (hoặc trên từng `td-media-grid`) | [media-grid.md](../components/media-grid.md) |
| td-selection-bar (0.95.0) | `--td-selection-bar-*` (bề mặt đặc, khoảng cách, `-position`, `-z`, nút nguy hiểm) và `--td-selection-bar-glass-*` (kiểu `surface="glass"`); bảng đủ + mặc định ở trang component | `:root` (màu: `:root, [data-td-theme]`) | [selection-bar.md](../components/selection-bar.md) |
| td-page-actions (0.96.0) | `--td-page-actions-gap` (khoảng giữa các nút, `--td-space-xs`), `--td-page-actions-justify` (căn hàng nút, `flex-end`) | `:root` | [page-actions.md](../components/page-actions.md) |
| td-action-button (0.154.0: nút bật) | `--td-action-btn-on-bg` / `-on-radius` (nền + bo góc của nút `aria-pressed="true"`; mặc định không đặt = như nút tắt); cỡ, tone, `-bg` / `-border` / `-shadow` ở trang component | bất kỳ phần tử cha | [action-button.md](../components/action-button.md#nút-bật--tắt-toggle--aria-pressedtrue-01540) |
| td-setting-row (0.145.0, thuần CSS) | `--td-setting-row-*` (đệm, khoảng, thụt + cấp thụt `--td-setting-row-level` (không khai báo mặc định), bề rộng control, màu nhãn / gợi ý / đường kẻ / khoá) | `:root` (màu: `:root, [data-td-theme]`) | [setting-row.md](../components/setting-row.md) |
| td-card (0.95.0, thuần CSS) | `--td-card-*` (bề mặt, media, tiêu đề, meta, lưới `-grid-*`); bảng đủ + mặc định ở trang component | `:root` (màu: `:root, [data-td-theme]`) | [card.md](../components/card.md) |
| TdFormValidation (summary) | `--td-form-summary-*` | `:root` | [form-validation.md](../components/form-validation.md) |
| TdModal | `--td-modal-*` | `:root` (per-instance `--td-modal-w` / `-h` / `-body-pad` / `-body-overflow` do JS đặt) | [modal.md](../components/modal.md) |
| TdToast | `--td-toast-*` | `:root` | [toast.md](../components/toast.md) |
| Tooltip | `--td-tooltip-*` | `:root` | [tooltip.md](../components/tooltip.md) |
| TdLoading / spinner | `--td-spinner-size` | `:root` (cỡ md; `--sm` / `--lg` đặt lại trên phần tử) | [loading.md](../components/loading.md) |
| | `--td-spinner-color`, `--td-spinner-track` | không khai báo (fallback trong CSS; JS đặt per-instance) | |
| TdMenu | `--td-menu-*` | `:root` | [menu.md](../components/menu.md) |
| TdHovercard | `--td-hovercard-*` | `:root` | [hovercard.md](../components/hovercard.md) |
| TdLightbox | `--td-lb-*` | `:root` (có `@media (pointer: coarse)` và safe-area); `--td-lb-bar-h` dẫn xuất, tính trên `.td-lightbox` | [lightbox.md](../components/lightbox.md) |
| td-table | `--td-table-*` (0.57.0: + `--td-table-tree-indent` / `-toggle-size` / `-card-indent` / `-card-levels` / `-guide` / `-line` của bảng cây) | `:root` (riêng `--td-table-cell-px` bị modifier `.td-table__cell--px-*` đặt lại; `--td-table-tree-guide` đi theo theme scope; 0.160.0: `--td-table-tree-line` (mặc định `var(--td-table-tree-guide)`) là màu đường nối của `tree-lines`; 0.157.0: `--td-table-cell-overflow-wrap` là token opt-in **không khai báo mặc định**, site đặt `anywhere` để chữ dài liền không làm cột rộng ra; 0.164.0: `--td-table-skeleton-row-size` (chiều cao ô skeleton, mặc định `auto`) và `--td-table-skeleton-lead-size` (khối tròn / vuông của cột `skeleton.lead`, mặc định `2rem`) cũng không khai báo, xem [công thức](../guides/table-layout.md#td-table-skeleton-shape)) | [table.md](../components/table.md) |
| td-filter-chips | `--td-filter-chip-*` (màu, bo góc, chiều cao, khoảng cách, bề rộng tối đa, nút ×) | `:root` | [filter-chips.md](../components/filter-chips.md) |
| td-steps | `--td-steps-*` (hình học marker / đường nối; màu theo trạng thái done / current / upcoming / error, mặc định là `var()` của hợp đồng theme nên dark / palette sinh / vùng không cần thêm gì) | hình học `:root`; màu `:root, [data-td-theme]` | [steps.md](../components/steps.md) |
| td-timeline | Hình học `--td-timeline-marker` (`28px`), `--td-timeline-line` (`2px`), `--td-timeline-gap`; màu `--td-timeline-marker-{bg,fg,border}`, `--td-timeline-connector`, `--td-timeline-day-fg` (0.45.0); mục hiện tại `--td-timeline-current-{bg,border}` ([§4a](../components/timeline.md#4a-mục-hiện-tại-current)); tông dùng `--td-alert-{v}-{bg,border,icon}` | hình học `:root`; màu `:root, [data-td-theme]` | [timeline.md](../components/timeline.md) |
| td-diff | `--td-diff-*` (nền ô "Sau" / "Trước" phụ thuộc sáng / tối, chữ, viền, `-label-w`, `-json-max-h`, `-font-mono`); palette `td-theme` tự tính nền cho site; bảng đủ + mặc định ở trang component | `:root` (màu: `:root, [data-td-theme]`) | [diff.md](../components/diff.md) |
| td-rating (0.50.0) | `--td-rating-*` — `-fill` (`--td-solid-warning-bg`), `-stroke` (`--td-color-warning`, viền sao tô ≥ 3.2), `-empty` (`--td-color-border-strong`, trang trí), `-value-fg`, `-count-fg`, `-size`, `-gap` | màu: `:root, [data-td-theme]` (alias token hợp đồng — palette `td-theme` tự đúng); hình học: `:root` | [rating.md](../components/rating.md#token-css) |
| td-carousel (0.50.0) | `--td-carousel-*` — `-per-view[-sm\|-md\|-lg\|-xl]` (không đặt mặc định), `-slide-size`, `-peek`, `-gap`, `-gutter`, `-btn-size` (36 / coarse 44), `-dot-size`, `-dot` / `-dot-active` (`--td-color-text-subtle` / `--td-color-text`); nút dùng `--td-btn-secondary-*` | màu: `:root, [data-td-theme]`; hình học: `:root` | [carousel.md](../components/carousel.md#token-css) |
| td-tabs | `--td-tabs-*` | `:root` | [tabs.md](../components/tabs.md) |
| td-pagination | `--td-pagination-*` | `:root` (có `@media (pointer: coarse)`) | [pagination.md](../components/pagination.md) |
| td-empty-state | `--td-empty-state-*` | `:root` (`--sm` / `--lg` / `--compact` đặt lại `-pad` / `-gap` trên phần tử) | [empty-state.md](../components/empty-state.md) |
| Icon | `--td-icon-*` (bảng trên) | `:root` | [icons.md](../components/icons.md) |
| Badge (`.td-badge`) | `--td-badge-*` — 0.76.0: nền tinted + chữ đậm, `-ink` (outline / stamp), `-border` (trong suốt), `--td-badge-shadow`, opt-in `.td-badge--glass` (`-glass-fg`, `--td-badge-glass-{alpha,blur,edge,highlight}`); gồm font `--td-badge-font-family` (mặc định `var(--td-font-sans)`) và `--td-badge-stamp-font-family` (mặc định `var(--td-font-mono)`, 0.19.0). Ghi đè `--td-badge-*-fg` / `-bg` thì site tự kiểm tương phản (gate chỉ đo mặc định) | `:root` | [badge.md](../components/badge.md) |
| td-drawer | `--td-drawer-*` (per-instance `--td-drawer-w` và `--td-drawer-edge-gap` — dải trang chừa lại dưới 720px, mặc định `3rem`: trên host, chép sang root lúc mở) | `:root` | [drawer.md](../components/drawer.md) |
| Skeleton (`.td-skeleton`) | `--td-skeleton-*` (bảng trên) | `:root` (riêng `--td-skeleton-lines` trên phần tử) | [loading.md](../components/loading.md#skeleton-khối-giữ-chỗ-thuần-css) |

Ví dụ (từ 0.16.0 ghi đè trên `:root` là đủ; ghi trên class cũ vẫn chạy):

```css
:root { --td-lb-panel-w: 26rem; }
```

Lưu ý: rule không layer của bạn thắng **mọi** rule trong layer, kể cả rule có `@media` của kit (ví dụ `:root
{ --td-lb-btn: 36px }` thắng cả giá trị 44px trên màn cảm ứng). Nếu bạn chỉ muốn đổi trên desktop, tự bọc override trong
media query tương ứng.

## Xem thêm

- [Theming bằng token](../customization/theming.md): ghi đè, light / dark / auto, palette, theme theo vùng.
- [Mô hình theme](../concepts/theming-model.md): token hoạt động thế nào, `td-theme` tính gì.
- [styling.md](../customization/styling.md): cascade layer, class BEM, CSSOM.
