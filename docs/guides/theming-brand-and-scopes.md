[Tài liệu](../README.md) › [Hướng dẫn](README.md) › Theming: màu thương hiệu và vùng

# Theming: đổi màu thương hiệu và theme theo vùng

Hai công thức theming: ví dụ đầu-cuối đổi màu thương hiệu (accent) và theme theo vùng (`data-td-theme`, popup, phần tử gắn vào `<body>`). Luật cascade, light / dark, palette `td-theme` và token private: [Theming bằng token `--td-*`](../customization/theming.md).

<a id="theming-brand-and-scopes"></a>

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
  `--td-glass-*`, `--td-btn-primary-*`… — bảng [Hợp đồng theme](../customization/theming.md#hợp-đồng-theme-và-công-thức-nền-giấy-0410)) + `color-scheme`,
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
