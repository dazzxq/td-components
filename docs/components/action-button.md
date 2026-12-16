[Tài liệu](../README.md) › [Components](README.md) › Action button

# Nút thao tác — `<td-action-button>`

Nút **vuông chỉ có icon** cho thao tác trên một dòng / một mục (sửa, xem, xoá, gửi bài, nhả bài…) — bản kit của dcms2
`ActionButtons`. Mỗi `action` là một **preset** (icon + nhãn tiếng Việt + tone); nhãn là **tên truy cập + tooltip**,
không bao giờ là chữ hiển thị. Nền trong suốt, icon theo tone, hover nền nhạt, focus ring của kit.

| | |
|---|---|
| Import | `import '@dazzxq/td-components/action-button';` (class: `import { TdActionButton } from '@dazzxq/td-components';`) |
| Loại | Custom element (lớp con mỏng của [`<td-button>`](button.md)) |
| Form-associated | không (như `td-button`: `type="submit"` vẫn gửi form cha) |
| PHP | `td_action_button()` (`php/td.php`) |
| Từ phiên bản | 0.36.0 |

Cần `td.css`. Module tự nạp [`td-tooltip`](tooltip.md) (singleton tự khởi tạo) để nhãn hiện khi hover / focus.

## Ví dụ nhanh

```html
<div class="td-action-group">
  <td-action-button action="view" href="/bai-viet/12"></td-action-button>
  <td-action-button action="edit"></td-action-button>
  <td-action-button action="versions"></td-action-button>
  <td-action-button action="delete"></td-action-button>
</div>

<script type="module">
  import '@dazzxq/td-components/action-button';
  document.querySelector('td-action-button[action="delete"]').addEventListener('click', () => { /* … */ });
</script>
```

```php
<div class="td-action-group">
  <?= td_action_button('view', ['href' => '/bai-viet/12']) ?>
  <?= td_action_button('edit', ['element' => true]) ?>
  <?= td_action_button('delete', ['disabled' => !$canDelete]) ?>
</div>
```

## So với dcms2 `ActionButtons.generate`

| dcms2 | Kit |
|---|---|
| `ActionButtons.generate([{ action: 'edit', onClick }])` → chuỗi HTML + `onclick` | `<td-action-button action="edit">` + `addEventListener('click', …)` (CSP strict: không `onclick`) |
| khoá camelCase `sendToPublish`, `forceRelease` | tên kebab `send-to-publish`, `force-release` (alias camelCase vẫn nhận) |
| `type: standard / warning / danger` + màu riêng từng preset (xanh / tím / teal…) | `tone` 3 giá trị, **không** màu riêng (Minimal surfaces) |
| cỡ `small` / `default` / `large` = 32 / 36 / 40 | `size="sm|md|lg"` = 32 / 36 / 40 px (**khác** `td-button` 32 / 40 / 48); cảm ứng 44 × 44 |
| `title` | `aria-label` + `data-tooltip` (đọc một lần, không hai) |
| preset lạ → `''` + `console.warn` | như vậy: không render gì + cảnh báo **một lần** mỗi tên |

## Preset (26: 23 từ dcms2 + 3 của kit)

| `action` | Icon | Nhãn | Tone |
|---|---|---|---|
| `edit` | `pencil` | Chỉnh sửa | standard |
| `view` | `eye` | Xem chi tiết | standard |
| `review` | `send` | Gửi bài | standard |
| `remove` | `arrow-down-to-line` | Gỡ bài viết | warning |
| `unpublish` | `arrow-down-to-line` | Gỡ xuống | danger |
| `withdraw` | `rewind` | Rút bài | warning |
| `return` | `undo-2` | Trả lại | warning |
| `log` | `history` | Xem log | standard |
| `versions` | `layers` | Lịch sử phiên bản | standard |
| `password` | `rotate-cw` | Reset mật khẩu | warning |
| `reset` | `key-round` | Reset mật khẩu | warning |
| `open` | `external` | Mở trong tab mới | standard |
| `copy` | `copy` | Sao chép | standard |
| `delete` | `trash` | Xoá | danger |
| `download` | `download` | Tải về | standard |
| `moveup` | `arrow-up` | Di chuyển lên | standard |
| `movedown` | `arrow-down` | Di chuyển xuống | standard |
| `publish` | `success` | Xuất bản | standard |
| `send-to-publish` | `send` | Gửi chờ xuất bản | standard |
| `submit` | `send` | Gửi bài | standard |
| `claim` | `hand` | Nhận bài | standard |
| `release` | `reply` | Nhả bài | warning |
| `force-release` | `user-x` | Nhả bài cho người khác | danger |
| `archive` (0.56.0) | `archive` | Lưu trữ | warning |
| `restore` (0.56.0) | `restore` | Khôi phục | standard |
| `discontinue` (0.56.0) | `ban` | Ngừng kinh doanh | warning |

`copy` chỉ là **nút** (phát `click`) — muốn copy thật dùng [`<td-copy>`](copy.md). 12 icon mới cho bảng này (Lucide,
ISC): `send`, `arrow-down-to-line`, `rewind`, `undo-2`, `history`, `layers`, `key-round`, `arrow-up`, `arrow-down`,
`hand`, `reply`, `user-x` — dùng được ở mọi nơi nhận tên icon.

Ba preset của kit (0.56.0, màn quản lý kho / sản phẩm): `archive` (ẩn khỏi danh sách nhưng đảo ngược được → `warning`,
như `remove`), `restore` (khôi phục khỏi lưu trữ — thao tác an toàn; **khác** `return` "Trả lại" của luồng duyệt bài),
`discontinue` (đổi trạng thái, đảo ngược được → `warning`; `danger` dành cho mất dữ liệu như `delete`). Không có xác nhận
trong preset — xác nhận là việc của app (`TdModal.confirm`), như `delete`. Đổi nhãn theo từng nút: `label` /
`aria-label`; theo cả site: `registerPreset()` (JS) + `Td::registerActionPresets()` (PHP), ví dụ dưới.

## Attribute

| Attribute | Kiểu | Mặc định | Mô tả |
|---|---|---|---|
| `action` | string | — | Khoá preset (kebab-case; alias camelCase dcms). Tra `Object.hasOwn` — không đi prototype. |
| `label` | string | nhãn preset | Ghi đè nhãn (tên truy cập + tooltip). |
| `icon` | string | icon preset | Ghi đè icon (tên registry / alias). Tên lạ → dùng icon preset (không có preset → không render) **+ một cảnh báo** (0.59.0, [dưới](#icon-lạ--cảnh-báo-0590)). Giá / tag: `price`, `tag` ([Icons](icons.md)). |
| `tone` | `standard` \| `warning` \| `danger` | tone preset | Giá trị khác → tone preset (`standard` nếu không có). |
| `size` | `sm` \| `md` \| `lg` | `md` | 32 / 36 / 40 px vuông; icon 16 / 18 / 20. |
| `density` | `compact` \| `field` | | 0.159.0: mật độ trên con trỏ thô ([dưới](#cảm-ứng), ADR 0059). Giá trị khác = mặc định (44 × 44). Property `density`. |
| `disabled`, `loading` | boolean | | Như `td-button` (disabled native → **không có tooltip**: trình duyệt không phát sự kiện chuột trên nút disabled). |
| `href`, `target`, `download` | string | | Chế độ link (`<a>`), cùng allowlist URL với `td-button`. |
| `type`, `name`, `value` | | | Như `td-button`. |
| `aria-label` | string | | **Ưu tiên cao nhất** cho tên: host `aria-label` > `label` > nhãn preset (tooltip dùng cùng chuỗi). |
| `aria-pressed` / `aria-expanded` / `aria-controls` / `aria-haspopup` | | | Chuyển xuống control như `td-button`. `aria-labelledby` **không** chuyển (tên luôn là chuỗi trên). |

Bỏ qua: `variant`, `color`, `text-color`, `icon-position`, `full-width` (control luôn trong suốt, vuông, chỉ icon).
Property `action` / `tone` / `size` / `label` / `icon` phản chiếu thuộc tính. Đổi `action` / `tone` / `size` / `icon` =
render lại; đổi `label` / `aria-label` = **tại chỗ** (cùng node, focus giữ; tooltip đang hiện thì ẩn).

### Icon lạ → cảnh báo (0.59.0)

Trước 0.59.0, `icon` gõ sai **im lặng** dùng icon preset (hoặc không render gì, kèm câu "unknown action" sai nguyên nhân).
Giờ mỗi nguyên nhân có **một** `console.warn` cho mỗi tên (không throw, không đổi markup):

| Trường hợp | Kết quả | Cảnh báo |
|---|---|---|
| `icon` lạ, preset có icon | icon preset | `td-action-button: unknown icon "x" (1 UTF-16 units) — using the preset icon "pencil"` |
| `icon` lạ, không có icon preset | không render | `td-action-button: unknown icon "x" (1 UTF-16 units) — nothing rendered` |
| preset (sửa `presets` trực tiếp) trỏ icon lạ | không render | `td-action-button: preset "k" has an unknown icon "x" (1 UTF-16 units)` |
| action lạ, thiếu `icon` hoặc `label` | không render | `td-action-button: unknown action "k" (no preset; give icon + label)` (như 0.36) |

Tên icon trong cảnh báo được khử (CWE-117, `src/utils/log-safe.js` dùng chung với `td-repeater`): ký tự điều khiển, DEL /
C1, U+2028 / U+2029 và ký tự điều khiển hướng chữ (bidi: U+061C, U+200E/F, U+202A–U+202E, U+2066–U+2069) → `\uXXXX`; `"` và
`\` được escape; cắt còn 64 ký tự (không chép cả chuỗi) + độ dài gốc (đơn vị UTF-16); sau 200 thông điệp khác nhau thì ngừng
cảnh báo (và không dựng thông điệp nữa).

PHP `td_action_button`: `icon` lạ → một `E_USER_WARNING` `td_action_button: unknown icon "x" (N bytes) — preset icon used`
/ `— nothing rendered` (tên đã khử như cảnh báo action: chỉ ASCII in được, ≤ 64 ký tự, kèm số byte).

```html
<!-- icon cho thao tác "sửa giá" / "gắn nhãn": dùng icon core -->
<td-action-button action="edit" icon="price" label="Sửa giá"></td-action-button>
<td-action-button action="edit" icon="tag" label="Gắn nhãn"></td-action-button>
```

## Static API

- `TdActionButton.presets` — object `{ name: { icon, label, tone } }`, site sửa được.
- `TdActionButton.registerPreset(name, { icon, label, tone? })` — `name` kebab-case, `label` chuỗi khác rỗng, `tone`
  thuộc 3 giá trị, `icon` có trong registry; sai → `TypeError`.

**Đăng ký trước khi in host** (hoặc trước khi `define`): registry không giữ danh sách instance, nên host đã render giữ
markup cũ tới khi đổi `action`. Preset chỉ đăng ký ở JS thì PHP phải truyền `icon` + `label` — hoặc đăng ký cùng preset
ở PHP (0.56.0, dưới).

```js
import { TdActionButton } from '@dazzxq/td-components/action-button';
TdActionButton.registerPreset('pin-top', { icon: 'star', label: 'Ghim lên đầu' });
// đổi nhãn một preset của kit cho cả site:
TdActionButton.registerPreset('discontinue', { icon: 'ban', label: 'Ngừng bán', tone: 'warning' });
```

## Nhóm `.td-action-group`

Class CSS (không JS): `inline-flex`, xuống dòng khi hẹp, khoảng cách 4 px (cảm ứng 8 px). Trên `pointer: coarse` mỗi nút
**to thật 44 × 44** — không dùng vùng chạm `::before` mở rộng vì nút sát nhau sẽ chồng vùng chạm (ADR 0014 §5).

## PHP — `td_action_button(string $action, array $o = [])`

Option: `label`, `icon`, `tone`, `size`, `disabled`, `href`, `target`, `aria_label`, `id`, `class`, `attrs` (allowlist
`Td::ALLOWED_ATTRS` + `aria-*` / `data-*`; tên kit sở hữu và `data-td-*` bị bỏ), `element` (mặc định theo
`Td::configure(…, ['ssr_elements' => …])`). Bảng preset chép trong `Td::ACTION_PRESETS` (parity với JS bằng test).

**`Td::registerActionPresets(array $defs)`** (0.56.0) — bản PHP của `registerPreset()`, cùng luật: tên kebab-case,
`label` khác rỗng, `tone` thuộc 3 giá trị (mặc định `standard`), `icon` có trong `Td::hasIcon()`. Sai bất kỳ mục nào →
`InvalidArgumentException` và **không** mục nào của lô được đăng ký. Preset của site thắng preset cùng tên của kit.

```php
Td::registerActionPresets([
    'pin-top' => ['icon' => 'star', 'label' => 'Ghim lên đầu'],
    'discontinue' => ['icon' => 'ban', 'label' => 'Ngừng bán', 'tone' => 'warning'],
]);
echo td_action_button('pin-top', ['element' => true]);
```

Đổi preset ở PHP thì **phải** đổi cùng ở JS (`registerPreset` với cùng dữ liệu): host element mode có nhãn / icon khác
bản JS sẽ bị render lại (an toàn) bằng dữ liệu JS — không nháy sai nhưng mất lợi ích nhận tại chỗ.

- **Element mode**: `<td-action-button data-td-ssr="action-button@1" action="…">` + control y hệt `render()` (SVG icon
  in sẵn) → module nhận **tại chỗ** (cùng `<button>`, không nháy). Markup lệch (nhãn / icon khác, thuộc tính lạ như
  `onclick` / `formaction`, có `td-btn__label`, sai thẻ so với `href`) → render lại an toàn.
- **Native mode**: chỉ control `button.td-btn.td-btn--action…` (chạy không cần JS; tooltip khi trang có `td-tooltip`).
- Tên = `aria_label` > `label` > preset (cùng luật JS). Action lạ không có `icon` + `label` → `''` + một
  `E_USER_WARNING`. 0.59.0: `icon` lạ → một `E_USER_WARNING` nêu tên icon (dùng icon preset, hoặc `''` khi không có).

## Tuỳ biến giao diện

| Token | Mặc định | Tác dụng |
|---|---|---|
| `--td-action-btn-size-sm` / `-md` / `-lg` | `2rem` / `2.25rem` / `2.5rem` | Cạnh nút (chuột) |
| `--td-action-btn-radius` | `var(--td-radius-md)` | Bo góc |
| `--td-action-btn-standard-fg` / `-hover-bg` | `var(--td-color-text-label)` (gray-700; 0.41.0) / `var(--td-color-hover)` | Tone standard |
| `--td-action-btn-warning-fg` / `-hover-bg` | `var(--td-color-warning)` (`#b45309`; 0.41.0) / `#fffbeb` | Tone warning |
| `--td-action-btn-danger-fg` / `-hover-bg` | `var(--td-color-error)` (`#b91c1c`; 0.41.0) / `var(--td-pastel-danger-bg)` | Tone danger |
| `--td-action-btn-bg` / `-border` / `-shadow` | `transparent` / `transparent` / `none` | 0.152.0: nền, viền, bóng lúc nghỉ (mọi tone; nút bị khoá giữ nền + viền, không đổ bóng). Cho nút nổi trên ảnh, xem công thức dưới |

Nút nổi trên ảnh (không cần viết lại selector của kit):

```css
.photo-tools { --td-action-btn-bg: rgb(255 255 255 / 92%); --td-action-btn-border: var(--td-color-border); --td-action-btn-shadow: 0 1px 3px rgb(0 0 0 / 25%); }
```

Hover và nhấn vẫn đổi nền theo tone (`-hover-bg`, `-pressed-bg`).

### Nút bật / tắt (toggle) — `aria-pressed="true"` (0.154.0)

Nút dùng như công tắc (in đậm, chế độ xem…) tự quản `aria-pressed` (chuyển xuống control như `td-button`). Kit **không** tự
đảo trạng thái; mặc định nút "bật" trông **giống hệt** nút "tắt" (không đổi gì cho site cũ). Muốn nhìn thấy trạng thái bật,
đặt hai token (mặc định chưa đặt) trên một phần tử cha:

| Token | Mặc định | Tác dụng |
|---|---|---|
| `--td-action-btn-on-bg` | không đặt (= nền lúc nghỉ `--td-action-btn-bg`) | Nền nút `aria-pressed="true"` (mọi tone); giữ nguyên khi hover (nhấn vẫn đổi nền theo tone) |
| `--td-action-btn-on-radius` | `var(--td-action-btn-radius)` | Bo góc riêng của nút đang bật |

```css
.fmt-bar { --td-action-btn-on-bg: var(--td-color-hover-strong); --td-action-btn-on-radius: var(--td-radius-sm); }
```

```html
<td-action-button action="edit" icon="bold" label="In đậm" aria-pressed="true"></td-action-button>
```

Trong [`td-toolbar`](toolbar.md) và công cụ của [`td-rich-text`](rich-text.md) nút bật đã có nhìn riêng
(`--td-toolbar-on-bg`, `--td-rich-text-tool-on-bg`): `--td-action-btn-on-bg` **không** đổi nền của chúng; `--td-action-btn-on-radius` thì có áp
(mọi nút `aria-pressed="true"` đều bo theo token này).

Icon ≥ 4.7:1 trên trắng **và** trên nền hover của nó (gate `npm run test:contrast`). Warning hover dùng amber-50
`#fffbeb` thay pastel `#fef3c7` (trên đó `#b45309` chỉ 4.5:1).

## Cảm ứng

- Hover chỉ áp trên con trỏ mịn (chuột / trackpad); trên điện thoại không có màu hover sau khi chạm. Hình nhấn: `--td-action-btn-{standard,warning,danger}-pressed-bg` (warning: icon đậm thêm `--td-action-btn-warning-pressed-fg`).
- **Nút chỉ có icon không có nhãn nhìn thấy trên cảm ứng** (tooltip không bật khi chạm). Trên điện thoại, dùng nút có chữ hoặc gom thao tác vào menu "Thêm"; tên cho trình đọc màn hình vẫn đúng.

- **Mật độ theo từng instance** (`density` trên chính `<td-action-button>`, 0.159.0, [ADR 0059](../internal/decisions/0059-button-density.md)): mặc định vẫn
  44 × 44. `density="compact"`: trên con trỏ thô nút giữ hình vuông desktop (`--td-action-btn-size-sm` / `-md` / `-lg` =
  32 / 36 / 40 px, kẹp để token của site không đưa xuống dưới 32 px; vùng chạm ≥ 24 × 24 px theo WCAG 2.5.8). `density="field"`: cạnh vuông =
  `--td-field-h-sm` / `-md` / `-lg` (32 / 40 / 48 px) để nút ngang hàng ô nhập; trên cảm ứng `max(--td-field-h-*, 44px)` =
  44 / 44 / 48 px. Vẫn là hình vuông; ancestor hay token ở `:root` không bật được. Công thức: thanh header / footer
  editor đặt `<td-action-button action="edit" density="compact">` thay cho luật `@media (pointer: coarse)` đè biến nội bộ.

Chuẩn chung: [Cảm ứng](../guides/touch.md).

## Trợ năng & bảo mật

- Tên luôn có (`aria-label` = nhãn); tooltip không lặp lại tên (td-tooltip bỏ mô tả trùng tên).
- Nhãn là **text** trong thuộc tính (escape theo ngữ cảnh ở cả JS và PHP) — không bao giờ là HTML.
- CSP strict: không `style="…"`, không `onclick`; mọi giá trị qua class + token.
