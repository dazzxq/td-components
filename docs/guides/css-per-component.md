[Tài liệu](../README.md) › Hướng dẫn › CSS theo component

# CSS theo component (`dist/css/`)

Từ **0.149.0** gói có thêm `dist/css/`: CSS của kit cắt theo component, để một trang chỉ nạp phần nó dùng thay vì cả
`td.css` (77 KB gzip). `td.css` vẫn giữ nguyên và vẫn là cách đơn giản nhất. Quyết định thiết kế:
[ADR 0055](../internal/decisions/0055-css-per-component.md).

| File | Nội dung |
|---|---|
| `dist/css/base.css` | Câu khai báo `@layer td.tokens, td.component, td.utilities;`, token lõi (sáng, tối, `auto`), `.td-sr-only`. Không có class component nào. Khoảng 2,3 KB gzip |
| `dist/css/components/<file>.css` | CSS của **một** file nguồn `src/styles/components/<file>.css` (và `glass.css`), đã minify. Không tự đứng một mình |
| `dist/css/profiles/frontsite.css` | Profile do kit giữ: một file gồm base + mọi file cần cho trang public (xem [Profile](#css-per-component-profile)). Khoảng 20 KB gzip |
| `dist/css/manifest.json` | `order` (thứ tự tổng) và `components`: với mỗi key, danh sách file **đã giải sẵn** (`base.css` đứng đầu, phụ thuộc đã gộp, khử trùng, đúng thứ tự) |

Subpath npm: `@dazzxq/td-components/css/*` → `dist/css/*`.

<a id="css-per-component-rules"></a>
## Luật nạp

1. **`base.css` trước mọi file kit.** Chỉ `base.css` khai thứ tự `@layer`; một file component nạp trước nó sẽ đảo
   thứ tự layer và làm sai cascade.
2. **Dùng đúng danh sách trong `manifest.json`**, theo đúng thứ tự. Đừng tự sắp: file chung (`glass`, `icon`,
   `button`, `field`…) phải đứng trước file dùng nó.
3. **Nhiều key trên một trang = một danh sách hợp lại** (khử trùng, sắp theo `order`). Nối hai danh sách closure
   bằng tay sẽ nạp trùng file và đảo thứ tự. Helper PHP `td_stylesheet_tags()` làm việc này.
4. **Profile không ghép với file lẻ.** `profiles/frontsite.css` đã chứa `base.css`; thêm link file lẻ sau nó sẽ nạp
   trùng và đảo cascade. Trang cần nhiều hơn profile thì dùng danh sách key (luật 3) thay cho profile.
5. **CSS của site nạp sau kit** (token `--td-*` riêng, CSS không layer), như với `td.css`.
6. **Một trang chỉ dùng một cách**: `td.css` hoặc `dist/css/`, không trộn.

<a id="css-per-component-keys"></a>
## Key

Key là tên export của component (bỏ `./`): `button`, `input-field`, `lightbox`… Vài key nội bộ không có export
(`field`, `check`, `glass`, `icon`, `spinner`) dùng được khi trang chỉ in markup SSR. Bảng dưới liệt kê file
(ngoài `base.css`) theo đúng thứ tự nạp; nguồn sự thật là `dist/css/manifest.json` của phiên bản bạn vendor.

| Key | File (ngoài `base.css`), theo thứ tự |
|---|---|
| `action-button` | glass, icon, spinner, button, action-button, tooltip |
| `alert` | glass, icon, spinner, button, alert |
| `avatar` | icon, avatar |
| `badge` | icon, badge |
| `button` | glass, icon, spinner, button |
| `button-busy` | glass, icon, spinner, button |
| `calendar` | icon, field, calendar |
| `card` | icon, badge, card |
| `carousel` | glass, icon, spinner, button, carousel |
| `check` | check |
| `check-matrix` | glass, icon, field, hint, spinner, button, action-button, check, tooltip, check-matrix |
| `checkbox` | icon, field, hint, check, checkbox |
| `chip-input` | glass, icon, field, native-select, hint, spinner, button, action-button, check, tooltip, dropdown, chip-input, badge |
| `choice-group` | icon, field, hint, choice-group |
| `color-panel` | glass, icon, field, hint, spinner, button, check, color-picker |
| `color-picker` | glass, icon, field, hint, spinner, button, check, color-picker |
| `copy` | icon, field, copy |
| `cropper` | glass, icon, field, hint, spinner, button, slider, modal, cropper |
| `datetime-picker` | glass, icon, field, hint, spinner, button, modal, datetime-picker, calendar |
| `datetime-range` | glass, icon, field, hint, spinner, button, modal, datetime-picker, calendar, datetime-range |
| `diff` | diff |
| `drawer` | glass, icon, spinner, button, drawer |
| `dropdown` | glass, icon, field, native-select, hint, dropdown, badge |
| `dropzone` | glass, icon, field, hint, spinner, button, progress, dropzone, badge |
| `empty-state` | glass, icon, spinner, button, empty-state |
| `field` | icon, field |
| `filter-chips` | glass, icon, spinner, button, filter-chips |
| `form-validation` | icon, field, form-validation |
| `glass` | glass |
| `hint` | icon, field, hint |
| `hovercard` | glass, skeleton, hovercard |
| `icon` | icon |
| `icon-element` | icon |
| `icon-picker` | glass, icon, field, hint, spinner, button, icon-picker |
| `icons` | icon |
| `icons/runtime` | icon |
| `input-field` | icon, field, hint |
| `lightbox` | glass, icon, check, lightbox, menu |
| `loading` | glass, spinner, loading |
| `masked-value` | icon, field, spinner, copy, masked-value |
| `media-field` | glass, icon, field, native-select, hint, spinner, skeleton, button, action-button, check, switch, slider, pagination, tabs, empty-state, toast, tooltip, modal, dropdown, datetime-picker, calendar, chip-input, progress, dropzone, badge, alert, media-grid, copy, thumb, media-picker, media-picker-upload, media-field, cropper |
| `media-gallery` | glass, icon, field, native-select, hint, spinner, skeleton, button, action-button, check, switch, slider, pagination, tabs, empty-state, toast, tooltip, modal, dropdown, datetime-picker, calendar, chip-input, progress, dropzone, badge, alert, media-grid, copy, sortable, thumb, media-picker, media-picker-upload, media-field, media-gallery, cropper |
| `media-grid` | icon, check, media-grid |
| `media-picker` | glass, icon, field, native-select, hint, spinner, skeleton, button, action-button, check, switch, slider, pagination, tabs, empty-state, toast, tooltip, modal, dropdown, datetime-picker, calendar, chip-input, progress, dropzone, badge, alert, media-grid, copy, thumb, media-picker, media-picker-upload, cropper |
| `media-picker-upload` | glass, icon, field, hint, spinner, button, tabs, progress, dropzone, badge, media-picker-upload |
| `menu` | glass, icon, check, menu |
| `modal` | glass, icon, field, spinner, button, modal |
| `native-select` | icon, field, native-select |
| `number-input` | icon, field, hint, number-input |
| `otp-input` | icon, field, hint, otp-input |
| `page-actions` | glass, icon, spinner, button, check, menu, page-actions |
| `pagination` | glass, icon, field, native-select, spinner, button, pagination |
| `password-meter` | icon, field, password-meter |
| `progress` | progress |
| `rating` | icon, rating |
| `repeater` | glass, icon, field, spinner, button, repeater, sortable |
| `rich-text` | glass, icon, field, hint, spinner, button, action-button, check, checkbox, tooltip, modal, rich-text |
| `sample` | glass, icon, spinner, button, sample |
| `scan-input` | glass, icon, field, native-select, hint, spinner, button, modal, dropdown, badge, scan-input |
| `scroll-top` | glass, icon, scroll-top |
| `selection-bar` | glass, icon, spinner, button, action-button, check, tooltip, menu, media-grid, selection-bar |
| `setting-row` | icon, field, setting-row |
| `skeleton` | skeleton |
| `slider` | icon, field, hint, slider |
| `sortable` | icon, sortable |
| `spinner` | spinner |
| `steps` | glass, icon, spinner, button, alert, steps |
| `table` | glass, icon, field, native-select, spinner, skeleton, button, check, pagination, empty-state, table, menu |
| `tabs` | icon, tabs, badge |
| `thumb` | skeleton, thumb |
| `thumb-loader` | skeleton, thumb |
| `timeline` | glass, icon, spinner, skeleton, button, alert, timeline |
| `toast` | glass, icon, spinner, button, toast |
| `toggle` | icon, field, hint, switch |
| `toolbar` | glass, icon, spinner, button, action-button, tooltip, toolbar |
| `tooltip` | glass, tooltip |
| `tree` | icon, field, hint, check, checkbox, tree |
| `tree-select` | glass, icon, field, native-select, hint, check, checkbox, dropdown, badge, tree, tree-select |

Lưu ý:

- `td_dropdown()` in một `<select>` native trước khi nâng cấp: key `dropdown` đã kèm `native-select`.
- Module JS không có CSS (`theme`, `datetime`, `modal-stack`, `breakpoints`, `base`, `form-element`…) không có key.
- Component mở một component khác (lightbox mở menu, modal có nút) đã có file đó trong closure. Closure chỉ chứa file
  component thật sự in ra: lightbox tự vẽ nút (`.td-lightbox__btn`) và vòng chờ (`.td-lightbox__spinner`), không dùng
  `.td-btn` / `.td-spinner`, nên từ bản sau 0.150.0 closure của nó không còn `button.css` + `spinner.css` (nạp
  `button.css` còn đổi chiều cao `.td-btn--lg` của chính trang). Trang tự in `.td-btn` thêm key `button`.
- Key `check` (`components/check.css`) là **dấu tick dùng chung**: `.td-check` (menu, tree, media-grid, chip-input)
  và `.td-checkbox__mark`; nó **không** phải td-checkbox. Component `td-checkbox` (nhãn, cỡ, hint) là key
  `checkbox` và đã kèm `check`. Trang chỉ cần checkbox dùng `checkbox`, không dùng `check` (key `check` giữ nguyên
  tên và đường dẫn đã công bố; không đổi tên).

<a id="css-per-component-profile"></a>
## Profile `frontsite.css`

Một file cho trang public, gồm các key: `lightbox`, `glass`, `icon`, `menu`, `input-field`, `checkbox`, `toggle`, `button`, `dropdown`, `native-select`, `modal`. Một request thay cho
16 link. Byte của nó đúng bằng nối các file lẻ của closure đó, nên hành vi giống hệt danh sách link.

Profile do kit giữ: thêm component vào profile là thay đổi của kit (ghi trong CHANGELOG). Trang cần component ngoài
danh sách trên thì dùng danh sách key thay cho profile (luật 4).

<a id="css-per-component-php"></a>
## PHP

```php
<?php
TdComponents\Td::configure('/vendor/td-components/0.149.0', __DIR__ . '/vendor/td-components/0.149.0');
?>
<head>
  <?= td_stylesheet_tags(['input-field', 'checkbox', 'button'], $nonce) ?>
  <!-- hoặc profile: một link tĩnh -->
  <link rel="stylesheet" href="/vendor/td-components/0.149.0/dist/css/profiles/frontsite.css">
</head>
```

- `td_stylesheet_tags(array $keys, ?string $nonce = null)` / `Td::stylesheetTags()`: một `<link>` mỗi file của
  closure hợp lại, `base.css` đầu tiên. `Td::cssFiles(array $keys)` trả danh sách đường dẫn (tương đối
  `dist/css/`) nếu bạn cần tự in.
- Key lạ, key rỗng hoặc không phải chuỗi, mảng rỗng: `InvalidArgumentException`. `dist/css/manifest.json` thiếu
  hoặc hỏng: `RuntimeException`.
- `assets: 'source'`: in một link `td.css` (bản đầy đủ, luôn đúng), vì `dist/css/` chỉ có bản minify.
- `td_stylesheet_tag()` (một link `td.css`) không đổi.

Bảng hàm: [Adapter PHP](php-adapter.md#bảng-hàm), [PHP helpers](../reference/php-helpers.md).

<a id="css-per-component-vite"></a>
## Vite / bundler

```js
import '@dazzxq/td-components/css/profiles/frontsite.css';
// hoặc từng file, đúng danh sách components["input-field"] của dist/css/manifest.json:
import '@dazzxq/td-components/css/base.css';
import '@dazzxq/td-components/css/components/icon.css';
import '@dazzxq/td-components/css/components/field.css';
import '@dazzxq/td-components/css/components/hint.css';
```

Bundler giữ thứ tự import trong một entry. Import CSS ở nhiều chunk thì thứ tự giữa chunk không chắc chắn: đặt mọi
import CSS của kit vào **một** module.

<a id="css-per-component-csp"></a>
## CSP

File tĩnh cùng origin: `style-src 'self'` là đủ. Với `style-src 'nonce-…'`, mỗi link cần nonce: helper PHP in
nonce cho từng link ([CSP](csp.md)).

<a id="css-per-component-pitfalls"></a>
## Lỗi hay gặp

| Triệu chứng | Nguyên nhân | Sửa |
|---|---|---|
| Component mất màu / sai cỡ | thiếu `base.css`, hoặc nó nạp sau file component | `base.css` đứng đầu (luật 1) |
| Ghi đè của component này thua component khác | tự sắp hoặc nối hai closure | dùng danh sách hợp lại (luật 3) |
| Một phần tử con không có style | key của component con không có trên trang (ví dụ markup tự in dùng `.td-btn`) | thêm key của nó |
| CSS nạp hai lần | profile cộng file lẻ | chỉ một trong hai (luật 4) |
| Tự cắt subset từ `src/styles/` thiếu token `--td-btn-*`, checkbox, switch, glass | từ 0.149.0 token tính năng nằm trong file của tính năng, không còn trong `tokens.css` | lấy kèm file component, hoặc chuyển sang `dist/css/` |
