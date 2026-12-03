[Tài liệu](../README.md) › Tuỳ biến › Theming (token `--td-*`)

# Theming bằng token `--td-*`

Toàn bộ màu, cỡ chữ, bo góc, khoảng cách, chuyển động và bề mặt nổi (minimal surfaces, từ 0.20.0) của td-components đều đi qua
**CSS custom property** tên `--td-*` (gọi là *token*). Component không bao giờ "cứng" một giá trị màu: chúng chỉ đọc
`var(--td-…)`. Vì vậy muốn đổi giao diện cho một site, bạn **không sửa lõi**, chỉ ghi đè token trong CSS của site.

Trang này trả lời: token là gì, có những token công khai nào, ghi đè ở đâu cho chắc thắng, bật light / dark / auto /
tắt kính thế nào, site đổi màu nền (vd. giấy be) bằng **hợp đồng theme** ra sao, và kit tự xử lý các chế độ trợ năng
của hệ điều hành thế nào.

> **0.42.0 — palette tuỳ biến + theme theo vùng:** đưa `bg` + `accent` cho CLI `td-theme` (hoặc trang builder trong
> package) → một file CSS tĩnh với chữ, viền, hover, focus, màu trạng thái đạt WCAG AA, hoặc mã lỗi khi về toán học không
> đạt ([Palette tuỳ biến](#palette-tuỳ-biến-td-theme-0420)). `<section data-td-theme="dark">` trong trang sáng (và ngược
> lại) chạy bằng token gốc, popup mở từ trong vùng theo vùng ([Theme theo vùng](#theme-theo-vùng)).

> **0.41.0 — theme chính thức:** `data-td-theme="light" | "dark" | "auto"` (`auto` theo hệ điều hành, CSS thuần, không
> chớp trắng); dark hết nhãn "thử nghiệm" và được tinh chỉnh trên trang thật; token component đọc từ một bộ token ngữ
> nghĩa (hợp đồng theme) nên site đặt nền / bề mặt một lần là ô nhập, popup, bảng đi theo. Không đặt attribute = light
> **giống từng pixel** 0.40 — trừ hai thay đổi light đã duyệt: vòng focus bàn phím ≥ 3:1 và viền checkbox chọn dòng của
> bảng (lỗi từ 0.37).

> **0.20.0 — minimal surfaces:** bỏ hiệu ứng Liquid Glass giả lập (sheen, rim, film, glow, scale). Mỗi bề mặt chỉ còn
> nền + một viền mảnh + một shadow mềm; blur 12px chỉ cho popup nhỏ; nút là màu đặc. Tên token `--td-glass-*` giữ
> nguyên; token không còn tác dụng được đánh dấu **deprecated** bên dưới (vẫn khai báo, xoá ở bản lớn sau).

> Trang liên quan: [styling.md](styling.md) (cascade layer, override class BEM, CSSOM per-instance) ·
> [hooks.md](hooks.md) (tuỳ biến bằng JS) · [../guides/accessibility.md](../guides/accessibility.md).

## Mục lục

- [Token hoạt động thế nào](../concepts/theming-model.md#theming-model-tokens) (khái niệm)
- [Ghi đè ở đâu: CSS không layer vs `@layer`](#ghi-đè-ở-đâu-css-không-layer-vs-layer)
- [Ba bẫy hay gặp khi ghi đè token](#ba-bẫy-hay-gặp-khi-ghi-đè-token)
- [Danh mục token công khai](../reference/tokens.md#tokens-catalog) (tra cứu)
- [Viền control mềm và override chuẩn WCAG nghiêm ngặt](#viền-control-mềm-và-override-chuẩn-wcag-nghiêm-ngặt)
- [Light / dark / auto](#light--dark--auto)
- [Hợp đồng theme và công thức nền giấy (0.41.0)](#hợp-đồng-theme-và-công-thức-nền-giấy-0410)
- [Palette tuỳ biến: `td-theme` (0.42.0)](#palette-tuỳ-biến-td-theme-0420)
- [Tắt kính: `data-td-glass="off"`](#tắt-kính-data-td-glassoff)
- [Kit tự thích ứng với cài đặt trợ năng](#kit-tự-thích-ứng-với-cài-đặt-trợ-năng)
- [Tinh chỉnh bề mặt cho hợp site](#tinh-chỉnh-bề-mặt-cho-hợp-site)
- [Ví dụ đầu-cuối: đổi màu thương hiệu (accent)](#ví-dụ-đầu-cuối-đổi-màu-thương-hiệu-accent)
- [Theme theo vùng](#theme-theo-vùng)
- [Không bao giờ đụng vào token private](#không-bao-giờ-đụng-vào-token-private)
- [Token riêng của từng component](../reference/tokens.md#tokens-per-component) (tra cứu)

<a id="token-hoạt-động-thế-nào"></a>
→ Chuyển sang [Mô hình theme: token hoạt động thế nào](../concepts/theming-model.md#theming-model-tokens) (layer `td.tokens`, token public / private).

<a id="theming-override"></a>
## Ghi đè ở đâu: CSS không layer vs `@layer`

Luật cascade quan trọng nhất: **CSS không nằm trong `@layer` nào luôn thắng CSS nằm trong layer**, bất kể
specificity hay thứ tự file. Vì `td.css` đặt mọi thứ trong layer, bạn chỉ cần viết CSS "thường":

```css
/* site.css — KHÔNG bọc trong @layer */
:root {
  --td-accent: #b3261e;
  --td-font-sans: "Be Vietnam Pro", system-ui, sans-serif;
  --td-radius-lg: 10px;
}
```

Thứ tự `<link>` không quan trọng với cách này: `site.css` nạp trước hay sau `td.css` đều thắng.

Nếu site của bạn **bắt buộc** dùng `@layer` (ví dụ Tailwind v4 hay một design system có layer riêng): layer khai báo sau thắng
layer khai báo trước, nên phải khai báo `@layer td, site;` ở file CSS nạp sớm nhất. Công thức đầy đủ + ví dụ code ở
[styling.md](styling.md#nếu-site-dùng-layer).

Chi tiết về layer và cách override class: [styling.md](styling.md#thứ-tự-cascade-layer).

<a id="theming-pitfalls"></a>
## Ba bẫy hay gặp khi ghi đè token

**1. Override "light" của bạn cũng áp dụng cho dark.** Dark theme của kit nằm trong `@layer td.tokens` với selector
`:root[data-td-theme="dark"]` (và bản sao `auto` dưới `@media (prefers-color-scheme: dark)`). Rule không layer
`:root { --td-color-bg: #fffaf0 }` của bạn thắng cả rule dark đó (layer thắng specificity). Nếu site có dark theme, hãy
khai báo riêng cho dark, hoặc giới hạn override light:

```css
:root:not([data-td-theme="dark"]) { --td-color-bg: #fffaf0; }
:root[data-td-theme="dark"]       { --td-color-bg: #14120f; }
/* site dùng auto: thêm nhánh tối của auto (xem Light / dark / auto) */
@media (prefers-color-scheme: dark) {
  :root[data-td-theme="auto"]     { --td-color-bg: #14120f; }
}
```

(Với `auto`, rule `:root:not([data-td-theme="dark"])` ở trên cũng khớp nhánh tối của auto — viết nhánh tối sau nó, cùng
specificity nên rule sau thắng.)

**2. Token được tính tại nơi khai báo.** `--td-checkbox-color: var(--td-accent)` (cũng như `--td-btn-ghost-fg`,
`--td-accent-fill`) được khai báo trên `:root`, nên `var(--td-accent)` được "giải" tại `:root` rồi mới kế thừa xuống.
Hệ quả:

- Ghi đè `--td-accent` trên `:root` → checkbox, slider, pagination, nút ghost, viền focus ô nhập… đổi theo. Đúng ý.
  Nút primary và `.td-glass-tint` thì **không** đổi: từ 0.21.0 chúng mặc định **đen** (`--td-btn-primary-bg: #18181b`),
  chỉ theo accent khi site map lại (xem [Button](../reference/tokens.md#button)).
- Ghi đè `--td-accent` trên **một vùng** (`.sidebar { --td-accent: red }`) → **không** làm checkbox trong vùng đó
  đổi, vì `--td-checkbox-color` đã được tính ở `:root`. Muốn đổi theo vùng, ghi đè thẳng token con
  (`.sidebar { --td-checkbox-color: red; --td-btn-ghost-fg: red; }`). Xem [Theme theo vùng](#theme-theo-vùng).
- **Từ 0.42.0:** phần tử có `data-td-theme` (bất kỳ giá trị nào) là một *vùng theme*: token **màu** dẫn xuất được giải
  lại ngay trên nó. Với `<aside class="sidebar" data-td-theme="light">`, đặt `--td-accent` trên chính phần tử có
  attribute (CSS của site: `.sidebar[data-td-theme] { --td-accent: red }`) là checkbox, ghost, slider trong vùng đổi theo.

**3. Modifier kích thước đặt token trên chính phần tử.** Từ 0.16.0 mọi token kích thước **mặc định** đều khai báo trên
`:root` (trước đó `--td-lb-*`, `--td-checkbox-box`, `--td-switch-w/-h/-thumb-d`, `--td-spinner-size`,
`--td-empty-state-pad/-gap` nằm trên phần tử và ghi đè ở `:root` không có tác dụng). Nhưng class cỡ (`--sm`, `--lg`,
`--compact`, `.td-table__cell--px-*`) vẫn cố ý đặt lại token trên phần tử, nên `:root { --td-checkbox-box: 30px }` chỉ
đổi checkbox cỡ mặc định; muốn đổi cỡ `sm` thì nhắm `.td-checkbox--sm`. Hai token **dẫn xuất** (`--td-switch-pad`,
`--td-lb-bar-h`) được tính trên phần tử từ các token kia, nên chúng tự đi theo. Danh sách ở
[Token riêng của từng component](../reference/tokens.md#token-riêng-của-từng-component).

<a id="danh-mục-token-công-khai"></a>
<a id="bố-cục"></a>
<a id="chữ"></a>
<a id="khoảng-cách"></a>
<a id="thang-xám"></a>
<a id="bo-góc"></a>
<a id="bóng-đổ-và-hairline"></a>
<a id="z-index"></a>
<a id="chuyển-động"></a>
<a id="màu-ngữ-nghĩa"></a>
<a id="màu-ngữ-nghĩa-đặc-0360"></a>
<a id="màu-pastel-0210-deprecated-0360"></a>
<a id="accent-và-focus"></a>
<a id="control-ô-nhập-viền-mềm"></a>
<a id="button"></a>
<a id="hàng-option-trong-popup-0360"></a>
<a id="checkbox--switch"></a>
<a id="lỗi-form"></a>
<a id="icon"></a>
<a id="skeleton"></a>
<a id="bề-mặt-nổi---td-glass-"></a>
<a id="thanh-lightbox---td-glass-clear-"></a>
<a id="scrim-hình-học-chuyển-động"></a>
<a id="token-deprecated-0200"></a>
→ Chuyển sang [Token `--td-*`: tra cứu](../reference/tokens.md#tokens-catalog).

<a id="theming-soft-border"></a>
## Viền control mềm và override chuẩn WCAG nghiêm ngặt

Từ v0.14.1 (theo yêu cầu của owner), viền **lúc nghỉ** của field, dropdown, datetime-picker, chip-input, toggle,
checkbox dùng `--td-control-border-soft` (`#d1d1d6`, kiểu Apple systemGray4, khoảng **1.5:1** so với nền trắng). Từ
v0.14.2, viền **khi hover** và viền của option đang active dùng `--td-control-border-hover` (`#aeaeb2`, khoảng 2.2:1).
Khi focus bằng bàn phím luôn có vòng focus (ô nhập / dropdown / chip-input: `--td-field-focus-ring` nhạt + viền
`--td-field-focus` ≥ 3:1 từ 0.21.0; checkbox / toggle: `--td-focus-ring`).

Đây là **đánh đổi có chủ đích**: WCAG 2.2 tiêu chí 1.4.11 (Non-text Contrast) yêu cầu ranh giới của control đạt 3:1.
Viền mềm đẹp hơn nhưng không đạt mức đó. Site cần tuân thủ nghiêm (cơ quan nhà nước, khách hàng yêu cầu audit a11y) nên
map **cả hai** token về viền đậm:

```css
/* Chuẩn WCAG 1.4.11 nghiêm ngặt: viền control ≥ 3:1 ở mọi trạng thái */
:root {
  --td-control-border-soft: var(--td-control-border-strong);
  --td-control-border-hover: var(--td-control-border-strong);
  --td-btn-secondary-border: var(--td-control-border-strong); /* nút secondary: token riêng (0.20.0) */
}
```

- Từ 0.41.0 **dark đã ≥ 3:1 sẵn** (viền mềm `#76767c` đạt 3:1 với ô nhập, surface, surface-muted, nền trang — quyết
  định owner); khối dưới chỉ còn đổi light.
- Chỉ cần một khối này cho **cả hai theme**: `--td-control-border-strong` tự có giá trị riêng cho dark (`#8a8a93`),
  và vì override nằm trên cùng phần tử `:root` (không layer, thắng cả giá trị dark của kit) nên dark cũng dùng đúng
  giá trị dark.
- Token con dùng viền mềm (như `--td-field-border`, `--td-checkbox-border`, `--td-switch-edge`) đều đi theo. Nút
  secondary **không** nằm trong danh sách này: từ 0.20.0 viền của nó là `--td-btn-secondary-border` riêng, nên khối
  trên đặt thẳng token đó.
- Ghi chú lịch sử: CHANGELOG 0.14.1 chỉ nhắc `--td-control-border-soft`; từ 0.14.2 phải map **cả hai** như trên.

<a id="theming-light-dark"></a>
## Light / dark / auto

Đặt **một** attribute trên `<html>` (từ 0.41.0, dark chính thức — hết "thử nghiệm"):

| `data-td-theme` | Kết quả | `color-scheme` (thanh cuộn, ô native) |
|---|---|---|
| *(không đặt)* | Light, **giống từng pixel** 0.40 (trừ vòng focus và checkbox chọn dòng, xem trên). Không bao giờ tự lật theo hệ điều hành | không đặt (như cũ) |
| `"light"` | Light tường minh | `light` |
| `"dark"` | Dark | `dark` |
| `"auto"` | Light khi hệ điều hành sáng, dark khi hệ điều hành tối — **CSS thuần** (`@media (prefers-color-scheme: dark)`), không JS, đổi ngay khi người dùng đổi cài đặt máy | theo nhánh: `light` / `dark` |

```html
<html lang="vi" data-td-theme="auto">
```

- Đặt attribute trên `<html>` cho cả trang (không phải `<body>`). Từ 0.42.0 attribute cũng chạy trên **một vùng**
  (`<section data-td-theme="dark">`) — xem [Theme theo vùng](#theme-theo-vùng).
- Dark chỉ **đổi token** (trong `@layer td.tokens`), không có CSS component riêng. `auto` không phải bản viết tay: lúc
  build, mỗi rule dark của kit được sao sang nhánh `auto` (nên hai bản không bao giờ lệch).
- Dark 0.41.0 được tinh chỉnh trên trang thật (3 trình duyệt): viền ô nhập / checkbox chưa chọn / switch ≥ 3:1 với mọi
  nền kề, chữ phụ ≥ 4.7:1 cả trên nền hover, accent đọc được làm chữ, tooltip là chip xám nổi, bề mặt nổi có viền sáng
  mảnh + bóng thật. Danh sách giá trị đổi: [breaking-changes § 0.41.0](../upgrading/breaking-changes.md#0410).

### Không chớp trắng (no-FOUC)

Theme phải có **trước lần vẽ đầu**, nếu không trang chớp màu sáng rồi mới tối:

1. **Attribute render từ server.** PHP in sẵn `data-td-theme` theo lựa chọn người dùng — lưu lựa chọn bằng **cookie**
   (server đọc được), không chỉ `localStorage`:

   ```php
   <?php
   $theme = $_COOKIE['td_theme'] ?? 'auto';
   if (!in_array($theme, ['light', 'dark', 'auto'], true)) $theme = 'auto'; // whitelist, không in chuỗi thô
   $scheme = ['light' => 'light', 'dark' => 'dark', 'auto' => 'light dark'][$theme];
   ?>
   <html lang="vi" data-td-theme="<?= $theme ?>">
   <head>
     <meta name="color-scheme" content="<?= $scheme ?>">
     <link rel="stylesheet" href="/assets/td.css">
   ```

2. **`<meta name="color-scheme">` khớp attribute** (`light` / `dark` / `light dark` cho auto) để nền mặc định, thanh cuộn
   và ô tự điền của trình duyệt đúng màu ngay cả trước khi CSS tải xong.
3. **`auto` không cần JS**: chỉ cần attribute; CSS tự chọn nhánh theo hệ điều hành, kể cả khi JavaScript tắt.
4. Nếu site đổi theme bằng JS phía client (nút chuyển light / dark / auto): script **đồng bộ, không phải module**, đặt
   trong `<head>` trước stylesheet (file ngoài `'self'` hoặc có nonce theo CSP — không inline khi CSP cấm). Module
   (`type="module"`, luôn `defer`) chạy **sau** lần vẽ đầu → chớp. Script đó đặt attribute + ghi cookie:

   ```js
   // theme-boot.js — <script src="/assets/theme-boot.js"></script> trong <head>, KHÔNG type="module"
   (function () {
     var m = document.cookie.match(/(?:^|; )td_theme=(light|dark|auto)/);
     document.documentElement.setAttribute('data-td-theme', m ? m[1] : 'auto');
   })();
   ```

   Nút chuyển (code của site, ví dụ trong module của trang): `document.documentElement.setAttribute('data-td-theme', v)`
   rồi `document.cookie = 'td_theme=' + v + '; path=/; max-age=31536000; SameSite=Lax'`. Kit không có component
   chuyển theme (việc của site).

Trước 0.41.0 docs gợi ý một script `matchMedia` tự đặt / gỡ `data-td-theme="dark"`. Bỏ script đó, dùng
`data-td-theme="auto"` (không JS, không chớp, theo kịp khi hệ điều hành đổi).

### Tinh chỉnh riêng cho dark

Rule không layer của site:

```css
:root[data-td-theme="dark"] {
  --td-color-bg: #0d0f12;
  --td-color-surface: #16181d;
}
/* site dùng auto: cùng giá trị cho nhánh tối của auto */
@media (prefers-color-scheme: dark) {
  :root[data-td-theme="auto"] {
    --td-color-bg: #0d0f12;
    --td-color-surface: #16181d;
  }
}
```

Override của site thắng mọi giá trị của kit (kit nằm trong `@layer td.tokens`). Site ghi đè giá trị dark cũ (trước
0.41.0) thì đối chiếu lại với [danh sách đổi](../upgrading/breaking-changes.md#0410).

<a id="theming-contract"></a>
## Hợp đồng theme và công thức nền giấy (0.41.0)

Từ 0.41.0, token của component (ô nhập, popup, bảng, badge, chip, switch, nút secondary, alert…) **chỉ đọc** từ một
bộ token ngữ nghĩa — *hợp đồng theme*. Site đặt bộ đó (trong CSS không layer) là cả kit đi theo; không còn ô nhập /
popup trắng cứng trên nền màu.

Bảng đầy đủ các token của hợp đồng (bề mặt, mực, cấu trúc, tương tác, accent, trạng thái, nút, độ nổi) và các bí danh: [Token — Hợp đồng theme](../reference/tokens.md#tokens-theme-contract).

Đổi **một vài** token của bộ này là đủ cho một nền sáng khác (ví dụ dưới). Bộ đầy đủ chỉ cần khi nền tối mà không bật
`data-td-theme="dark"` — từ 0.42.0 dùng [`td-theme`](#palette-tuỳ-biến-td-theme-0420) để sinh cả bộ từ `bg` + `accent`
(tự cân tương phản) thay vì viết tay.

**Luật chữ:** `--td-color-text-subtle` (≈ 3.2:1) chỉ cho icon, chữ lớn, disabled, trang trí. Chữ nhỏ mang nội dung dùng
`--td-color-text-muted` trở lên (≥ 4.7:1). Khi đổi màu nền, kiểm `-text-muted` trên **nền tệ nhất** nó nằm (surface-muted,
ô nhập, nền hover).

### Công thức 135: trang giấy be, bảng / menu / ô nhập trắng

```css
/* site-theme.css — không layer, nạp SAU td.css */
:root {
  --td-color-bg: #ece5d8;            /* nền trang giấy */
  --td-color-surface-muted: #ece5d8; /* đầu bảng, ô readonly, nền trang của layout dùng muted */
  --td-color-surface: #fff;          /* thẻ, bảng */
  --td-color-surface-raised: #fff;   /* ô nhập, modal, popup đặc: cùng trắng với bảng */
  --td-color-text-muted: #5c5850;    /* 5.65 trên giấy, 4.75 trên giấy + hover — xám lạnh #6b6b73 chỉ 4.1 */
  --td-color-text-subtle: #78736a;
  --td-color-text-label: #46423b;
  --td-color-border: #d9cfbd;
  --td-color-border-strong: #c9bfae;
  --td-control-border-soft: #cfc6b6;
  --td-control-border-hover: #a89f8f;
  --td-control-border-strong: #7f7668; /* ≥ 3:1 trên giấy và trên trắng */
  --td-color-fill: #f2ede4;          /* switch tắt, nút secondary, badge neutral: ngả ấm */
  --td-color-fill-strong: #e8e1d4;
  --td-color-skeleton: #e6dfd1;      /* tối hơn surface: không thành "lỗ trắng" */
}
```

- Muốn ô nhập / popup **sáng hơn** bảng một bậc: đặt `--td-color-surface-raised` khác `--td-color-surface`. Muốn tất
  cả theo giấy: đặt `surface` + `surface-raised` cùng màu giấy (ô nhập không còn trắng cứng).
- Bộ này là fixture `test/tokens/palettes/beige.css` của gate toàn trang (chữ ≥ 4.7, viền control, không "đảo trắng",
  3 trình duyệt) — copy nguyên là có số đo.
- Dùng cả dark? Bộ trên chỉ cho light; khai báo dưới `:root:not([data-td-theme="dark"])` hoặc thêm bộ dark riêng
  (bẫy số 1).

<a id="theming-palette"></a>
## Palette tuỳ biến: `td-theme` (0.42.0)

Bộ hợp đồng theme ở trên có ~90 token. Viết tay cho một nền màu (be, navy, xanh thương hiệu…) vừa mệt vừa dễ trượt tương
phản. Từ 0.42.0 kit **tự tính** cả bộ từ vài màu gốc (*seed*) và sinh ra một **file CSS tĩnh**: không JS lúc chạy, không
chớp trắng, chạy được trên sàn trình duyệt cũ (giá trị là hex sRGB tính sẵn, không `color-mix()` / `oklch()`).

### Seed

| Seed | Bắt buộc | Mặc định khi bỏ trống |
|---|---|---|
| `bg` — nền trang | có | — (không bao giờ bị đổi) |
| `accent` — màu nhấn (link, checkbox, nút ghost, focus) | có | — |
| `surface` — thẻ, bảng | | sáng hơn `bg` một bậc (OKLCH +0.04) |
| `raisedSurface` — popup, modal | | = `surface` |
| `controlSurface` — ô nhập, trigger | | = `raisedSurface`; `#fff` = ép ô nhập trắng |
| `success` / `warning` / `danger` / `info` | | màu trạng thái của kit (light hoặc dark theo nền) |

Seed chỉ nhận `#rgb`, `#rrggbb`, `rgb(r g b)` / `rgb(r, g, b)` — **không alpha**, tối đa 64 ký tự. Sai → lỗi input (CLI
thoát mã 2), không sinh gì.

<a id="kit-tính-gì"></a>
<a id="dải-chết-vì-sao-có-màu-nền-không-đạt-và-kit-làm-gì"></a>
→ Chuyển sang [Mô hình theme: palette tự tính](../concepts/theming-model.md#theming-model-palette) (kit tính gì, dải chết).

### CLI

```bash
npx td-theme --bg '#ece5d8' --accent '#b3261e' --surface '#fff' > td-theme.css
npx td-theme --bg '#16233a' --accent '#3b82f6' --mode dark > td-theme-dark.css   # khe dark + nhánh tối của auto
npx td-theme --bg '#f4faf9' --accent '#0f766e' --name paper > td-theme-paper.css  # data-td-theme="paper"
npx td-theme --preset dark --name night > night.css                                 # giá trị dark CỦA KIT dưới tên "night"
```

| Tham số | Ý nghĩa |
|---|---|
| `--bg`, `--accent`, `--surface`, `--raised-surface`, `--control-surface`, `--success`, `--warning`, `--danger`, `--info` | seed |
| `--mode light` (mặc định) | khe trang: `:root, [data-td-theme]` |
| `--mode dark` | khe `data-td-theme="dark"` + nhánh tối của `auto` |
| `--name <tên>` | theme có tên `data-td-theme="<tên>"` (chữ thường, số, `-`, ≤ 32 ký tự, không `light` / `dark` / `auto`) |
| `--preset light\|dark` | giá trị có sẵn của kit (không sinh) — light / dark dựng sẵn chỉ lấy qua preset, generator không tái tạo chúng |
| `--diagnostics=json` | chẩn đoán dạng một JSON trên stderr (token chuẩn hoá + mã) |
| `--allow-aa-failure` | thoát 0 dù có cặp bắt buộc trượt; file mở đầu bằng comment cảnh báo |
| `--version`, `--help` | |

**Đầu ra:** CSS ra **stdout** (chỉ CSS), chẩn đoán ra **stderr**. CLI không đọc / ghi file — bạn tự chuyển hướng `>`.

| Mã thoát | Nghĩa | stdout |
|---|---|---|
| `0` | ổn (hoặc trượt AA nhưng có `--allow-aa-failure`) | CSS |
| `1` | có cặp bắt buộc trượt WCAG AA (dải chết) | CSS, dòng đầu `/* td-theme: WARNING — … NOT accepted … */` |
| `2` | input / tham số sai | rỗng |
| `3` | lỗi nội bộ (báo lại cho kit) | rỗng |

**Đọc chẩn đoán** (mỗi dòng: mức · mã · token · nền tệ nhất · tỉ lệ < cần):

| Mã | Mức | Nghĩa |
|---|---|---|
| `TD_THEME_CONTRAST_UNSATISFIABLE` | error-AA | không màu nào đạt ngưỡng trên mọi nền của token (dải chết); token giữ cực tốt nhất |
| `TD_THEME_CONTRAST_MISS` | error-AA | trượt dù có màu đạt — lỗi của generator, hãy báo lại |
| `TD_THEME_PREFERRED_MISS` | info | chữ chính dưới mục tiêu 7:1 (vẫn ≥ 4.7) |
| `TD_THEME_ACCENT_ADJUSTED` | warn | mực / nền accent khác seed (đã chỉnh độ sáng để đọc được), kèm `từ → thành` |
| `TD_THEME_GAMUT_REDUCED` | info | màu chỉnh đã mất chroma để nằm trong sRGB |
| `TD_THEME_APCA` | info | Lc APCA của chữ chính / phụ — chỉ tham khảo, cổng là WCAG 2.x |

Chỉ `error-AA` làm CLI thoát 1. Trong CI: để mặc định (fail khi trượt); chỉ dùng `--allow-aa-failure` khi đã chấp nhận rủi ro.

### Trang builder (không cần Node)

Package có sẵn `src/theme/builder/theme-builder.html`: nhập seed (ô text + bảng màu), xem trước control / bảng / menu /
trạng thái / thứ bậc chữ ngay trên palette, bảng tỉ lệ từng cặp bắt buộc + mã chẩn đoán, nút **Copy** / **Tải về**.
Cùng module + serializer với CLI: **cùng seed → cùng từng byte**. Khi có cặp trượt AA, nút xuất bị khoá cho tới khi tick
**"Xuất dù trượt AA"** (file có cùng comment cảnh báo như CLI).

Mở nó qua **bất kỳ web server tĩnh** đang phục vụ thư mục package — `file://` **không chạy** (trình duyệt chặn module
script):

```bash
cd node_modules/@dazzxq/td-components && php -S 127.0.0.1:8080
# hoặc: python3 -m http.server 8080
# mở http://127.0.0.1:8080/src/theme/builder/theme-builder.html
```

Site PHP vốn đã phục vụ `td.css` + module của kit thì mở thẳng đường dẫn tương ứng. Trang tuân CSP strict (không
inline script / style; xem trước bằng constructable stylesheet).

### Dùng file sinh ra

**Thứ tự nạp: `td.css` → file sinh → CSS của site.** File sinh bọc `@layer td.tokens` với **đúng selector + specificity**
của khe kit tương ứng, nạp sau nên thắng kit; CSS không layer của site vẫn thắng cả hai.

Với site PHP, đặt file vào thư mục asset public với **tên có hash nội dung** để cache không giữ bản cũ:

```bash
npx td-theme --bg '#ece5d8' --accent '#b3261e' --surface '#fff' > td-theme.css
h=$(shasum -a 256 td-theme.css | cut -c1-8)   # Linux: sha256sum
mv td-theme.css "public/assets/td-theme.$h.css" && echo "td-theme.$h.css"
```

```php
<link rel="stylesheet" href="/assets/td.css">
<link rel="stylesheet" href="/assets/td-theme.7d92c1ab.css">   <!-- tên in ra ở trên -->
<link rel="stylesheet" href="/assets/site.css">
```

Header của file ghi phiên bản thuật toán (hiện 5; từng bậc đổi gì: [breaking-changes](../upgrading/breaking-changes.md) — thuật toán 4 ở § 0.52.0, 5 ở § 0.76.0) + hợp đồng (`palette algorithm 5, THEME_TOKENS v1`) và seed đã chuẩn hoá về
hex. **Sinh lại khi nâng `td-components`** (so header với `npx td-theme --version`); không sửa tay file sinh.
Thuật toán 2 (0.42.1) chỉ thêm một dòng `--td-form-summary-pressed-bg` (= `--td-color-pressed` của palette), mọi giá trị
khác như thuật toán 1; file thuật toán 1 vẫn chạy đúng (thiếu token → mặc định `var(--td-color-pressed)` của kit).
Thuật toán 3 (0.46.0) chỉ thêm hai dòng `--td-diff-added-bg` / `--td-diff-removed-bg` (nền ô của `td-diff`: success /
error phủ lên surface, kẹp để chữ / nhãn / chữ muted ≥ 4.7), mọi giá trị khác như thuật toán 2; file cũ vẫn chạy (thiếu
token → giá trị light / dark của kit — chỉ lệch nếu nền của palette khác xa nền kit).

Dùng palette cho dark: sinh thêm một file `--mode dark` (hoặc `--preset dark` nếu muốn giữ dark của kit) và nạp sau file
light — khe dark có specificity cao hơn, thứ tự giữa hai file không quan trọng.

Từ JS (build của site, hoặc trang admin): `import { generatePalette, toCss } from '@dazzxq/td-components/theme'` — module
thuần, không DOM.

<a id="theming-glass-off"></a>
## Tắt kính: `data-td-glass="off"`

```html
<html lang="vi" data-td-glass="off">
```

Khi có attribute này, mọi bề mặt (`.td-glass-surface`, `.td-glass-tint`) chuyển sang **nền đặc**, không blur: nền lấy
từ `--td-glass-solid` (thanh lightbox lấy `--td-glass-clear-solid`). Nút vốn đã đặc nên không đổi.

Lý do cần attribute: Safari / iOS **chưa có** media query `prefers-reduced-transparency`, nên site nên có một tuỳ chọn
cho người dùng ("Giảm hiệu ứng trong suốt") và bật attribute này. Nó cũng hữu ích khi máy yếu (blur tốn GPU).

```js
// Ví dụ: công tắc trong trang cài đặt của site
document.documentElement.setAttribute('data-td-glass', 'off');   // tắt
document.documentElement.removeAttribute('data-td-glass');       // bật lại
```

Giá trị khác `"off"` không có tác dụng.

<a id="theming-a11y-auto"></a>
## Kit tự thích ứng với cài đặt trợ năng

Bạn không cần viết gì. Các fallback nằm trong `glass.css` và `tokens.css`, được áp **với `!important` trong layer đầu
tiên**, nên override token của site (kể cả có `!important`) **không thể** phá chúng.

Bảng đủ các điều kiện (không hỗ trợ `backdrop-filter`, `prefers-reduced-transparency`, `data-td-glass="off"`,
`prefers-contrast: more`, `forced-colors`, `prefers-reduced-motion`) và cơ chế `--_td-*` nằm ở
[accessibility.md](../guides/accessibility.md#media-query-trợ-năng).

Vì fallback dùng `--td-glass-solid` (0.41.0: = `--td-color-surface-raised`), nếu site đổi nền bề mặt (`--td-glass-bg` /
`-bg-strong`) sang tông giấy riêng thì **nhớ đổi cả** `--td-color-surface-raised` (hoặc `--td-glass-solid`) cho khớp.

<a id="theming-surface-tuning"></a>
## Tinh chỉnh bề mặt cho hợp site

| Muốn | Chỉnh | Lưu ý |
|---|---|---|
| Bề mặt ngả màu giấy của site | `--td-color-surface-raised` (0.41.0: modal, ô nhập, fallback), `--td-glass-bg`, `--td-glass-bg-strong` | `-bg-strong` đủ đục để chữ ≥ 4.5:1 trên nền tối nhất có thể nằm sau. Cả trang: [công thức nền giấy](#công-thức-135-trang-giấy-be-bảng--menu--ô-nhập-trắng) |
| Mờ hơn / ít mờ hơn | `--td-glass-blur` | Giữ nhẹ (≤ 20px) — blur tốn GPU |
| Bóng nhẹ / đậm hơn | `--td-glass-shadow`, `--td-glass-shadow-lg`, `--td-btn-lift` | Một lớp shadow mềm là đủ |
| Viền rõ hơn | `--td-glass-border` | |
| Bo góc | `--td-glass-radius`, `--td-glass-pad` | `--td-glass-radius-inner` tự tính lại |
| Bỏ blur | `--td-glass-blur: none;` (chỉ bỏ blur) hoặc `data-td-glass="off"` trên `<html>` (bỏ blur + nền đặc) | Fallback trợ năng vẫn đúng |

```css
:root {
  --td-glass-bg: oklch(98% 0.01 80 / 0.9);
  --td-glass-bg-strong: oklch(98% 0.01 80 / 0.94);
  --td-color-surface-raised: #f7f3ea;      /* 0.41.0: modal, ô nhập + nền đặc khi fallback (tooltip: --td-tooltip-bg) */
}
:root[data-td-theme="dark"] {
  --td-color-surface-raised: #1a1714;
}
```

<a id="theming-brand-example"></a>
## Ví dụ đầu-cuối: đổi màu thương hiệu (accent)

Giả sử site dùng đỏ `#b3261e` làm màu chính.

**Bước 1 — token gốc (light).**

```css
/* site-theme.css — không layer */
:root {
  --td-accent: #b3261e;           /* checkbox, slider, pagination, ghost, viền focus ô nhập, link hovercard */
  --td-accent-contrast: #fff;     /* chữ trên nền đỏ: 6.5:1 */
  --td-focus: #b3261e;            /* vòng focus của nút / checkbox / switch tự theo (0.41: vòng đặc 2px + khe 1px) */
  /* 0.21.0: primary mặc định đen — muốn primary đỏ theo thương hiệu, map đủ ba token: */
  --td-btn-primary-bg: var(--td-accent-fill);
  --td-btn-primary-fg: var(--td-accent-contrast);
  --td-btn-primary-hover: color-mix(in srgb, var(--td-accent-fill) 92%, #000);
}
```

**Bước 2 — dark theme (nếu site dùng dark).** Từ 0.16.0 bước 1 là đủ: `:root` không layer của bạn thắng cả giá trị
dark của kit (kể cả primary đảo sáng của dark), và nền trang active + nút primary đã map ở bước 1 (`--td-accent-fill`)
ở dark tự lấy accent tối đi 20% (`#b3261e` →
≈ `#8f1e18`). Chỉ khai báo thêm khi muốn accent dark khác light, ví dụ đỏ sáng hơn để làm chữ/viền trên nền tối:

```css
:root[data-td-theme="dark"] {
  --td-accent: #f2665c;                      /* chữ/viền trên nền tối */
  --td-accent-fill: #b3261e;                 /* nền đặc mang chữ trắng: tự chọn thay vì 80% của #f2665c */
  --td-focus: #f2665c;                       /* vòng focus tự theo */
}
```

Không đặt `--td-accent-fill` thì nền sẽ là 80% của `#f2665c` (≈ `#c2524a`, chữ trắng chỉ ≈ 4.6:1, sát ngưỡng) — với
accent sáng, nên tự chọn fill.

**Bước 3 — kiểm tra những thứ không đi theo accent** (quyết định có đổi không):

- `--td-switch-on` (toggle bật) mặc định xanh lá `#16a34a`, không theo accent.
- Nút primary mặc định **đen** (0.21.0) — chỉ theo accent khi bạn map như bước 1.
- Nút `success` / `danger` / `info` / `warning` dùng bộ [màu đặc](../reference/tokens.md#màu-ngữ-nghĩa-đặc-0360) (`--td-btn-{v}-bg`).
- Toast dùng bộ [màu đặc](../reference/tokens.md#màu-ngữ-nghĩa-đặc-0360) theo loại (`--td-toast-{type}-bg/-fg/-border` trỏ `--td-solid-*`, 0.36.0), không dùng accent.

**Bước 4 — kiểm tra tương phản.** Kit chỉ gate giá trị mặc định. Với màu mới, kiểm tra bằng DevTools (hoặc
`contrastRatio()` trong [dom-utils](../components/utilities.md)): chữ trắng trên `--td-accent-fill` ≥ 4.5:1 (light và dark), accent
làm chữ/viền trên nền trang ≥ 3:1.

**Bước 5 — xem thử** trên các trang có nút primary, checkbox đã chọn, slider, pagination, toggle, và bật
`data-td-theme="dark"` nếu có.

<a id="theming-scopes"></a>
## Theme theo vùng

Từ 0.42.0 ([ADR 0020](../internal/decisions/0020-theme-scope-portal.md)) attribute `data-td-theme` chạy trên **bất kỳ
phần tử nào**, không chỉ `<html>`:

```html
<html lang="vi">                                  <!-- trang sáng -->
  …
  <section class="promo" data-td-theme="dark">     <!-- vùng tối: bảng, ô nhập, badge, nút… theo dark -->
    <td-dropdown label="Gói"></td-dropdown>       <!-- menu của nó (ra <body>) cũng tối -->
    <div data-td-theme="light">…</div>             <!-- lồng: sáng lại trong vùng tối -->
  </section>
  <aside data-td-theme="paper">…</aside>          <!-- theme có tên do td-theme --name paper sinh -->
```

- Mọi token **màu / bóng** được giải lại trên phần tử có attribute, nên token gốc là đủ (không cần ghi đè từng token
  con như trước). `color-scheme` (thanh cuộn, ô native) cũng theo vùng.
- Token **hình học** (độ rộng, chữ, khoảng cách, bo góc, z-index, chuyển động) ở lại `:root`: `:root { --td-radius-lg:
  10px }` của site vẫn tới được trong vùng.
- Ghi đè màu **theo vùng**: đặt trên chính phần tử có attribute (CSS của site):

  ```css
  .promo[data-td-theme] { --td-accent: #f59e0b; }   /* checkbox, ghost, focus, slider… trong vùng đổi theo */
  [data-td-theme="dark"] { --td-color-surface: #18181b; } /* mọi vùng dark */
  ```

### Popup mở từ trong vùng

Dropdown, chip-input, tree-select, menu, hovercard, tooltip, modal, drawer, toast, loading, media picker được đưa ra
`<body>` (để không bị cắt). Khi mở từ trong một vùng (phần tử có `data-td-theme` **không phải** `<html>`), kit chép
attribute + **ảnh chụp các token ngữ nghĩa của vùng** lên gốc popup (CSSOM, hợp CSP), và gỡ đúng những gì đã chép khi
đóng. Hợp đồng:

- chỉ **token ngữ nghĩa của hợp đồng theme** (`THEME_TOKENS`: `--td-color-*`, `--td-accent*`, `--td-control-*`,
  `--td-glass-*`, `--td-btn-primary-*`… — bảng [Hợp đồng theme](#hợp-đồng-theme-và-công-thức-nền-giấy-0410)) + `color-scheme`,
  **đặt trên phần tử có `data-td-theme`**, được chép sang popup. Token component trong popup tự giải lại từ chúng;
- token **riêng của component** đặt trên vùng (`.promo[data-td-theme] { --td-checkbox-color: red; --td-option-hover-bg: … }`)
  **không** được chép. Ngoại lệ tự nhiên: rule của site chọn theo **giá trị** attribute (`[data-td-theme="dark"] { … }`,
  file sinh `td-theme --name x`) cũng khớp gốc popup vì attribute được chép theo — kể cả token component trong rule đó;
- override **cục bộ không đánh dấu** (`.card { --td-accent: red }` bên trong vùng, `.card` không có `data-td-theme`) →
  **không** đi theo popup, kể cả token ngữ nghĩa. Muốn popup theo: chuyển override (token ngữ nghĩa) lên phần tử có
  attribute, hoặc viết rule theo giá trị attribute;
- popup lồng (menu mở trong modal của vùng) tự đúng;
- ảnh chụp lấy **lúc mở**: đổi theme khi popup đang mở thì đóng / mở lại;
- lightbox không theo vùng (luôn tối, nền là ảnh).

Overlay gọi bằng code không có "trigger" trong vùng → truyền `themeRoot` (một phần tử bất kỳ trong vùng); không truyền thì
theo theme của trang:

```js
TdModal.show({ title: 'Xoá?', body, themeRoot: section });
TdModal.confirm({ message: 'Chắc chắn?', themeRoot: section });
TdToast.success('Đã lưu', { themeRoot: section });
TdLoading.show({ message: 'Đang tải…', themeRoot: section });
TdMenu.open(button, items, { themeRoot: section });
TdDrawer.open({ title: 'Chi tiết', body, themeRoot: section });
TdMediaPicker.open({ adapter, themeRoot: section });
TdCropper.openDialog({ src, themeRoot: section });
```

Component của kit tự truyền host của nó (datetime-picker / -range, scan-input, media-field), nên không cần làm gì.

### Phần tử tự gắn vào `<body>` (0.130.0)

Thanh công cụ nổi, popup riêng… mà site hoặc package **tự** gắn vào `<body>` dùng chính cầu nối của kit:

```js
import { bridgeTheme } from '@dazzxq/td-components/theme-bridge'; // không đăng ký custom element nào

let unbridge = () => {};
function showBar() {
  unbridge = bridgeTheme(bar, editorEl); // bar: phần tử trong <body>; editorEl: phần tử nó thuộc về (trong vùng)
  bar.hidden = false;
}
function hideBar() {
  bar.hidden = true;
  unbridge();                            // gỡ đúng attribute + token đã chép
}
```

- Chữ ký: `bridgeTheme(portalRoot, anchor, { themeRoot })` → `unbridge()`. Không có `anchor` thì truyền `themeRoot`.
- Hợp đồng giống popup của kit (mục trên): chép `data-td-theme` + token ngữ nghĩa (`BRIDGE_TOKENS`, cùng
  `BRIDGE_TOKENS_VERSION`) + `color-scheme` của vùng; không vùng, hoặc vùng là `<html>` → không làm gì (trả `unbridge` rỗng).
- **Ảnh chụp lúc gọi**: gọi lại mỗi lần hiện, gọi `unbridge()` khi ẩn. Đổi theme khi đang hiện thì ẩn / hiện lại.
- Giá trị inline có sẵn trên phần tử (của người khác) được giữ nguyên. `unbridge()` gọi nhiều lần vô hại.
- Cũng có trong barrel: `import { bridgeTheme } from '@dazzxq/td-components'` (barrel đăng ký mọi custom element).

**Đổi hành vi so với 0.41 (chỉ khi site dùng vùng):** override **màu** không layer trên `:root` (`:root { --td-accent:
red }`) không còn chảy vào bên trong `[data-td-theme]` — vùng khai báo lại giá trị của theme đó. Ghi đè thêm trên
`[data-td-theme="…"]` nếu muốn. Trang không dùng vùng: không đổi gì. Chi tiết: [breaking-changes § 0.42.0](../upgrading/breaking-changes.md#0420).

<a id="token-riêng-của-từng-component"></a>
→ Chuyển sang [Token riêng của từng component](../reference/tokens.md#token-riêng-của-từng-component).

<a id="theming-private"></a>
## Không bao giờ đụng vào token private

Token có gạch dưới (`--_td-glass-fill`, `--_td-glass-filter`, `--_td-btn-lift`…) là **private**: kit gán chúng trong
các khối fallback trợ năng ở trên. Component đọc theo mẫu `var(--_td-glass-X, var(--td-glass-X))`: khi không có
fallback nào kích hoạt, biến private không tồn tại và token public được dùng.

- Ghi đè `--_td-*` có thể vô hiệu hoá chế độ giảm trong suốt / tương phản cao của người dùng.
- Tên private có thể đổi ở bất kỳ phiên bản nào mà không báo trước.
- Nếu bạn thấy cần chỉnh một thứ chỉ có dạng private, đó là thiếu sót của kit: ghi lại và đề xuất thêm token public.

<a id="theming-see-also"></a>
## Xem thêm

- [styling.md](styling.md): cascade layer, hợp đồng class BEM, CSSOM per-instance, font.
- [hooks.md](hooks.md): tuỳ biến bằng JS (callback, option, nhãn).
- [../guides/accessibility.md](../guides/accessibility.md): các đánh đổi trợ năng có chủ đích.
- [../guides/csp.md](../guides/csp.md): vì sao kit không dùng `style="…"`.
