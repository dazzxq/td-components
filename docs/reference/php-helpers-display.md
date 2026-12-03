[Tài liệu](../README.md) › [Tra cứu](README.md) › [Helper PHP](php-helpers.md) › icon, badge, alert, hiển thị

<a id="php-helpers-display"></a>
# Helper PHP: icon, badge, alert, hiển thị

Tham số và markup của `td_icon`, `td_card`, `td_badge`, `td_alert`, `td_empty`, `td_copy`, `td_masked_value`, `td_filter_chips`, `td_steps`, `td_timeline`, `td_diff`, `td_rating`, `td_carousel`, `td_page_actions`. Mục lục các trang helper và bảng hàm: [Helper PHP](php-helpers.md). Cách cài và cấu hình: [Adapter PHP](../guides/php-adapter.md).

<a id="php-helpers-display-td-icon-va-icon-rieng-cua-site"></a>
## td_icon và icon riêng của site

```php
<?= td_icon('download') ?>                       <!-- trang trí: aria-hidden -->
<?= td_icon('info', 'l', 'Thông tin') ?>         <!-- có nghĩa: role="img" + aria-label + <title> -->
<?= TdComponents\Td::icon('check', 'm', '', 'my-class') ?>
```

- Kích thước `s` `m` `l` (khác → `m`). Tên lạ → chuỗi rỗng (không lỗi).
- Tham số thứ 4 `$variant` (0.104.0): `td_icon('eye', 'm', '', 'filled')` vẽ bản tô đặc (15 icon có `*-filled`); giá trị khác `'filled'` hoặc icon chưa có bản tô đặc → bản nét, không cảnh báo. Danh sách icon tô đặc: [icons › Icon tô đặc (0.104.0)](../components/icons.md#icon-tô-đặc-01040).
- Hình lấy **đầy đủ** từ `src/icons/icons.json` — cùng markup với `tdIcon()` của JS (không phải slot rỗng
  `data-td-icon`). Vì thế icon trong markup SSR **không** bị `fillIconSlots()` ghi đè.
- Tên cũ của kit 135 được map khi tên đó không tồn tại: `x`→`close`, `chevron-left/right/up/down`→`prev/next/up/down`,
  `ellipsis`→`more`, `external-link`→`external`, `expand`→`fullscreen`, `pen`→`pencil` (0.56.0 / 0.59.0 thêm alias Lucide
  của icon core mới: `tag`→`brand`, `banknote`→`price`…). Bảng alias nằm trong object
  `aliases` của `src/icons/icons.json` (0.18.0 — JS `tdIcon()` đọc cùng bảng); icons.json cũ chưa có `aliases` thì
  adapter dùng bảng dự phòng trong `td.php`. `Td::iconAliases()` trả bảng đang dùng.

Icon riêng của site: đăng ký **dữ liệu** (không phải chuỗi SVG), cùng luật với `registerIcons()` của JS:

```php
TdComponents\Td::registerIcons(json_decode(file_get_contents(ROOT . '/data/icons-site.json'), true, 32, JSON_THROW_ON_ERROR)['icons']);
// { "site-film": { "viewBox": "0 0 24 24", "paint": "stroke", "nodes": [["rect", {"x": "3", "y": "3", "width": "18", "height": "18", "rx": "2"}]] } }
```

- Tên `[a-z][a-z0-9-]{0,63}`; trùng tên core hoặc đã đăng ký → `InvalidArgumentException` (**luôn** đặt tiền tố `site-`: 0.94.0 thêm 113 tên ngắn như `user`, `home`, `box`, tên không tiền tố sẽ va chạm khi kit thêm tên mới). Metadata tìm kiếm cho icon site: `Td::registerIconSearchData()` (xem [td_icon_picker](php-helpers-inputs.md#td_icon_picker-và-td_icon_value-0940)).
- Chỉ các thẻ `path circle rect line polyline polygon ellipse` và attribute hình học (`d`, `points`, `cx`…) với giá trị
  đúng định dạng; còn lại → `InvalidArgumentException`. Tối đa 64 hình.
- JS cũng cần icon đó (ví dụ trong `TdMenu`)? In dữ liệu ra trang rồi đăng ký bên JS:

```php
<script type="application/json" id="site-icons"><?= json_encode(TdComponents\Td::siteIcons(), TdComponents\Td::JSON_FLAGS) ?></script>
```

```js
import { registerIcons } from '@dazzxq/td-components/icons';
registerIcons(JSON.parse(document.getElementById('site-icons').textContent));
```

<a id="php-helpers-display-td-card"></a>
## td_card (0.95.0)

```php
<?= td_card('Tết 2026', [
    'href' => '/album/tet-2026',
    'image' => ['src' => $cover, 'srcset' => $srcset, 'sizes' => '240px', 'width' => 640, 'height' => 480],
    'meta' => ['42 ảnh', ['text' => '12/02/2026', 'datetime' => '2026-02-12']],
    'badges' => [['Live', ['variant' => 'danger']]],
]) ?>
```

In `a.td-card` hoặc `div.td-card` (card tĩnh), không JS. Bảng option đầy đủ và luật `srcset`: [Card](../components/card.md#php-td_card).

<a id="php-helpers-display-td-badge-va-td-alert"></a>
## td_badge và td_alert

```php
<?= td_badge('Đã duyệt', ['variant' => 'success']) ?>
<?= td_badge('Nháp', ['variant' => 'warning', 'stamp' => true]) ?>
<?= td_alert($flash['message'], ['variant' => $flash['type'], 'heading' => $flash['title'] ?? null, 'dismissible' => true]) ?>
```

`td_badge($text, $opts)` — `span.td-badge` **thuần CSS** ([Badge](../components/badge.md)):

| Option | Ý nghĩa |
|---|---|
| `variant` | `neutral` `accent` `success` `warning` `danger` `info` (mặc định `neutral`) |
| `outline` | `true` → `td-badge--outline` |
| `stamp` | `true` → `td-badge--stamp` (con dấu: in hoa, viền đôi, nghiêng) |
| `glass` | `true` → `td-badge--glass` (0.76.0; kính mờ opt-in, không tác dụng khi cùng `outline` / `stamp`) |
| `icon` (0.25.0) | tên icon registry (core, alias như `x`, hoặc icon site `site-*` đã `registerIcons`) → icon trang trí cỡ `s` trước nhãn. Tên lạ → **bỏ icon, giữ nhãn** (không span rỗng; markup y như không có `icon`) |
| `id`, `class`, `attrs` | trên `<span>` |

```php
<?= td_badge('Đã duyệt', ['variant' => 'success', 'icon' => 'check']) ?>
<!-- <span class="td-badge td-badge--success"><span class="td-badge__icon" aria-hidden="true"><svg class="td-icon td-icon--s" data-icon="check" …>…</svg></span><span class="td-badge__label">Đã duyệt</span></span> -->
```

Hành vi icon (trang trí, cỡ, màu, tương phản): xem [Badge có icon](../components/badge.md#badge-có-icon-0250).

`td_alert($message, $opts)` — in host `<td-alert>` chứa sẵn markup đầy đủ, nâng cấp tại chỗ khi nạp JS; hợp đồng SSR, markup DOM và việc không JS thì không có nút đóng: xem [Alert](../components/alert.md).

| Option | Ý nghĩa |
|---|---|
| `variant` | `info` `success` `warning` `danger` (mặc định `info`; `danger` → `role="alert"`, còn lại `role="status"`) |
| `heading` | tiêu đề (chữ; rỗng → không có) |
| `dismissible` | `true` → attribute `dismissible` (nút đóng khi có JS) |
| `id`, `class`, `attrs` | trên host `<td-alert>` |

`$message` là **chữ** (escape). Cần link trong thông báo thì viết `<td-alert>` bằng tay với markup của trang.

<a id="php-helpers-display-td-empty"></a>
## td_empty (0.26.0)

```php
<?= td_empty('Chưa có đơn hàng', 'Đơn hàng mới sẽ hiện ở đây.', [
    'icon' => 'inbox',
    'actions' => [
        ['label' => 'Tạo đơn', 'href' => '/orders/new', 'variant' => 'primary'],
        ['label' => 'Xem hướng dẫn', 'href' => '/help'],
    ],
]) ?>
```

`td_empty($title, $message = '', $opts)` **luôn** in phần tử `<td-empty-state data-td-ssr="empty-state@1">` chứa sẵn
**đúng cây** `render()` của [Empty state](../components/empty-state.md) — `td.css` tạo dáng ngay khi chưa có JS; nạp
`@dazzxq/td-components/empty-state` thì nhận markup **tại chỗ** (không nháy, không xô lệch). `$title` / `$message` là
**chữ** (escape); rỗng → chữ mặc định của component (`Không có dữ liệu` / `Chưa có mục nào được tạo.`).

| Option | Ý nghĩa |
|---|---|
| `icon` | tên icon registry (core, alias như `x`, icon site `site-*` đã `registerIcons`). **Không có / tên lạ → `inbox`** (không in attribute `icon`, như component fallback) |
| `size` | `sm` `md` `lg` (mặc định `md`; icon 28 / 40 / 56 px) |
| `compact` | `true` → padding gọn |
| `heading` | 2–6 (số hoặc chuỗi số) → `heading-level` + thẻ `h2`…`h6`; giá trị khác → `h3` của component |
| `actions` | danh sách `['label' => …, 'href' => …, 'variant' => 'primary'\|'secondary'\|'danger']` (mặc định `secondary`) → mỗi mục in bằng `td_link(…, ['size' => 'sm', 'element' => true])` trong `.td-empty-state__actions` (bỏ `hidden`). Mục **không có `href` an toàn** (thiếu, `javascript:`…) bị **bỏ** (không in nút chết); `label` rỗng → `Thực hiện` |
| `id`, `class` | trên host |
| `attrs` | trên host, qua allowlist; không đặt được `id`, `class`, `title`, `message`, `size`, `compact`, `heading-level`, `icon` (không phân biệt hoa thường) và `data-td-*` |

Markup (rút gọn):

```html
<td-empty-state data-td-ssr="empty-state@1" title="Chưa có đơn hàng" message="Đơn hàng mới sẽ hiện ở đây." size="md" icon="inbox">
  <div class="td-empty-state td-empty-state--md">
    <div class="td-empty-state__icon" aria-hidden="true"><span data-td-icon="inbox" data-td-icon-size="40"><svg class="td-icon" data-icon="inbox" … width="40" height="40">…</svg></span></div>
    <h3 class="td-empty-state__title">Chưa có đơn hàng</h3>
    <p class="td-empty-state__message">Đơn hàng mới sẽ hiện ở đây.</p>
    <div class="td-empty-state__actions">
      <td-button data-td-ssr="button@1" variant="primary" size="sm" label="Tạo đơn" href="/orders/new"><a class="td-btn td-btn--primary td-btn--sm" href="/orders/new">…</a></td-button>
      …
    </div>
  </div>
</td-empty-state>
```

- **Không JS**: thẻ hiện đủ dáng, link hành động bấm được (link thường).
- **Nạp module**: `td-empty-state` nhận markup tại chỗ (icon tạo lại từ registry JS, cùng hộp); **nút hành động của
  server giữ nguyên** (cùng node) tới khi trang gán property JS `actions` — lúc đó thay bằng nút JS như cũ. Đổi thuộc tính
  cấu trúc sau đó (`size`, `title`…) render lại nhưng vẫn giữ nút server.
- Nạp **gốc package** (`@dazzxq/td-components`): `td-button` được định nghĩa trước → nút hydrate trước, empty state nhận
  nút đã hydrate. Chỉ nạp `empty-state`: nút vẫn là `<td-button data-td-ssr="button@1">` chưa định nghĩa — vẫn hợp lệ,
  link vẫn bấm được; nạp `button` sau thì nút hydrate tại chỗ.
- Markup bị sửa (thuộc tính lạ `on*` / `style` / `data-td-*`, phần tử thừa, chữ khác thuộc tính…) → component render
  lại như cũ (không có state; nút server bị bỏ).

<a id="php-helpers-display-td-copy"></a>
## td_copy (0.27.0)

```php
<?= td_copy($requestId, ['label' => 'Copy request ID', 'size' => 'sm']) ?>
<?= td_copy($auditEventId, ['label' => 'Copy audit ID']) ?>
<?= td_copy(implode("\n", $recoveryCodes), ['label' => 'Copy mã khôi phục', 'sensitive' => true, 'duration' => 3000]) ?>
```

`td_copy($value, $opts)` **luôn** in phần tử [Copy](../components/copy.md) đầy đủ (hợp đồng `copy@1`; option `element`
/ `ssr_elements` không đổi gì). `$value` là **chữ** (escape). Cấu trúc host, hành vi không JS và khi nạp module:
[Hợp đồng SSR `copy@1`](../components/copy.md#hợp-đồng-ssr-copy1) và [Render phía server](../components/copy.md#7-render-phía-server-php).

| Option | Ý nghĩa |
|---|---|
| `label` | tên nút + tooltip (`aria-label` + `data-tooltip` trên nút; attribute `label` trên host). Rỗng / không truyền → `Copy` (không in `label` lên host) |
| `size` | `sm` `md` (mặc định `md`; luôn in) |
| `sensitive` | `true` → event `copy-success` / `copy-error` không mang `value` |
| `duration` | số ms giữ icon "đã copy" / lỗi — số nguyên ≥ 0; giá trị khác → không in (component dùng 2000) |
| `id`, `class` | trên host |
| `attrs` | trên **host** (allowlist). Giữ chỗ — bị bỏ, không phân biệt hoa thường: `id` `class` `label` `size` `sensitive` `duration` `value` `for` + mọi `data-td-*` (nguồn duy nhất là `$value`) |

```html
<!-- td_copy('req_01HZX9K2', ['label' => 'Copy request ID', 'size' => 'sm']) -->
<td-copy data-td-ssr="copy@1" label="Copy request ID" size="sm">
  <code class="td-copy__source">req_01HZX9K2</code>
  <button type="button" class="td-copy td-copy--sm" aria-label="Copy request ID" data-tooltip="Copy request ID">
    <span class="td-copy__icon" data-td-icon="copy" aria-hidden="true"><svg class="td-icon …" data-icon="copy" …>…</svg></span>
  </button>
  <span class="td-copy__status" role="status"></span>
</td-copy>
```

(Thực tế in liền một dòng.) Không truyền `label` mà site đã đổi `TdCopy.labels.copy` (ví dụ `'Sao chép'`) → tên nút PHP
(`Copy`) khác tên component render → component render lại (vẫn đúng, chỉ mất lợi ích "tại chỗ"). Site đã dịch nhãn thì
truyền `label` tường minh.

<a id="php-helpers-display-td-masked-value"></a>
## td_masked_value (0.31.0)

```php
<?php
// che theo loại dữ liệu là logic của app (server): SĐT giữ 2 số đầu + 3 số cuối
$masked = mb_substr($phone, 0, 2) . str_repeat('x', max(0, mb_strlen($phone) - 5)) . mb_substr($phone, -3);
?>
<?= td_masked_value($masked, ['label' => 'SĐT khách', 'attrs' => ['data-id' => (string) $customer->id]]) ?>
<?= td_masked_value('***', ['label' => 'Giá vốn', 'duration' => 15, 'copyable' => true]) ?>
```

`td_masked_value($masked, $opts)` **luôn** in phần tử [Masked value](../components/masked-value.md) đầy đủ (hợp đồng
`masked-value@1`; option `element` / `ssr_elements` không đổi gì): host `<td-masked-value data-td-ssr="masked-value@1"
class="td-masked">` + `span.td-masked__text` (chuỗi che) + nút `button.td-masked__toggle` (SVG `eye` có sẵn) + live
region. `$masked` là **chữ** (escape).

**Chữ ký không có tham số giá trị thật — cố ý.** Giá trị thật phải đi qua endpoint có quyền + 2FA + audit, lấy bằng hook
`reveal()` của phần tử. In nó vào HTML (kể cả `hidden` / `data-*` / JSON nhúng) là lộ qua mã nguồn trang, cache,
bfcache, extension, log — và vô hiệu audit. Helper cũng không có hàm che: che theo loại dữ liệu là logic của app.

- **Không JS**: chỉ thấy chuỗi che; nút giữ chỗ nhưng ẩn (`visibility: hidden`) — không có nút chết, không xô lệch.
- **Nạp `@dazzxq/td-components/masked-value`**: nhận markup **tại chỗ** (cùng node). Trang PHP gán hook **một lần**:

```js
import { TdMaskedValue } from '@dazzxq/td-components/masked-value';
TdMaskedValue.reveal = async ({ element, signal }) => {
  const res = await fetch(`/admin/customers/${element.dataset.id}/phone`, { method: 'POST', signal, headers: { 'X-CSRF-Token': csrf } });
  if (!res.ok) throw new Error(String(res.status));
  return (await res.json()).phone;
};
```

| Option | Ý nghĩa |
|---|---|
| `label` | đây là gì — nút đọc "Hiện {label}" (attribute `label` trên host). Rỗng / không truyền → "giá trị" (không in `label`) |
| `duration` | giây trước khi tự che: ép số nguyên, kẹp [2, 600] như component; không phải số → không in (component dùng 30) |
| `copyable` | `true` → nút copy (td-copy `sensitive`) khi đang hiện |
| `disabled` | `true` → nút `aria-disabled` |
| `id`, `class` | trên host (`class` sau `td-masked`) |
| `attrs` | trên **host** (allowlist + `aria-*` / `data-*`, vd. `data-id` cho hook). Giữ chỗ — bị bỏ, không phân biệt hoa thường: `id` `class` `masked` `label` `duration` `copyable` `disabled` `aria-busy` + mọi `data-td-*` |

```html
<!-- td_masked_value('09xx xxx 123', ['label' => 'SĐT khách', 'attrs' => ['data-id' => 'c-1']]) -->
<td-masked-value data-td-ssr="masked-value@1" class="td-masked" masked="09xx xxx 123" label="SĐT khách" data-id="c-1">
  <span class="td-masked__text" translate="no">09xx xxx 123</span>
  <button type="button" class="td-masked__toggle" aria-pressed="false" aria-label="Hiện SĐT khách" data-tooltip="Hiện SĐT khách">
    <span class="td-masked__icon" data-td-icon="eye" aria-hidden="true"><svg class="td-icon …" data-icon="eye" …>…</svg></span>
  </button>
  <span class="td-sr-only" role="status"></span>
</td-masked-value>
```

(Thực tế in liền một dòng.) Site đã đổi `TdMaskedValue.labels.value` / `.show` mà không truyền `label` → tên nút PHP khác
tên component render → component render lại (vẫn đúng, chỉ mất lợi ích "tại chỗ").

**Sortable:** không có helper PHP — mục là markup của app, tay nắm chỉ có nghĩa khi có JS. Mẫu ở
[Sortable › Hợp đồng markup](../components/sortable.md#1-hợp-đồng-markup).

<a id="php-helpers-display-td-filter-chips"></a>
## td_filter_chips (0.39.0)

```php
<?php
// URL "không còn bộ lọc này" do server tính (bỏ luôn page — về trang 1)
$without = static function (string $key, ?string $value = null): string {
    $q = $_GET;
    if ($value !== null && is_array($q[$key] ?? null)) {
        $q[$key] = array_values(array_diff($q[$key], [$value]));
    } else {
        unset($q[$key]);
    }
    unset($q['page']);
    return '?' . http_build_query($q);
};
$items = [['key' => 'shop', 'label' => 'Kho', 'value' => 'Hà Nội', 'removable' => false]];
if (($_GET['status'] ?? '') !== '') {
    $items[] = ['key' => 'status', 'label' => 'Trạng thái', 'value' => $statusLabel[$_GET['status']] ?? '?', 'href' => $without('status')];
}
foreach ((array) ($_GET['tag'] ?? []) as $t) {               // nhiều giá trị: một item mỗi giá trị, cùng key, khác id
    $items[] = ['id' => 'tag-' . $t, 'key' => 'tag', 'label' => 'Nhãn', 'value' => (string) $t, 'href' => $without('tag', (string) $t)];
}
?>
<?= td_filter_chips($items, ['clear_href' => '?', 'empty_focus' => 'search-q']) ?>
```

`td_filter_chips($items, $opts)` **luôn** in phần tử [Filter chips](../components/filter-chips.md) đầy đủ (hợp đồng
`filter-chips@1`; `element` / `ssr_elements` không đổi gì). Không có item → host `hidden`.

- **Không JS**: chip hiện ngay (không nháy). Item có `href` an toàn → × là `<a href>` — bấm là sang trang không còn bộ lọc
  đó (server tính lại danh sách). Không `href` / `href` bị từ chối → × là nút chỉ chạy khi có JS (vô hình, giữ chỗ — không có
  nút chết). Tương tự "Xoá tất cả" với `clear_href`.
- **Nạp `@dazzxq/td-components/filter-chips`**: nhận markup **tại chỗ** (cùng node); × là link vẫn phát `filter-remove`
  (huỷ được) rồi để trình duyệt mở link.
- **Item**: cùng bảng khoá, mặc định, giới hạn cắt và trần 200 chip / 800 mục như component — xem
  [Filter chips › Item](../components/filter-chips.md#1-item); PHP **giống hệt** (test parity PHP ↔ JS). Item sai kiểu hoặc
  vượt trần → bỏ + **một** `E_USER_WARNING` mỗi lần gọi.
- **Chính sách URL** (`href`, `clear_href`): `Td::safeUrl()` rồi **chỉ URL tương đối** (PHP không biết origin của trang; JS nhận
  thêm URL tuyệt đối cùng origin). Bị từ chối → × là nút chỉ-JS. Luật đầy đủ:
  [Filter chips › Bảo mật](../components/filter-chips.md#bảo-mật).

| Option | Ý nghĩa |
|---|---|
| `label` | tên nhóm (mặc định "Bộ lọc đang áp dụng") — attribute `label` trên host |
| `clear_href` | "Xoá tất cả" là link (cùng chính sách URL); bị từ chối → nút chỉ-JS, không in |
| `empty_focus` | id phần tử nhận focus khi chip cuối bị bỏ (attribute `empty-focus`) |
| `id`, `class` | trên host |
| `attrs` | trên **host** (allowlist + `aria-*` / `data-*`). Giữ chỗ — bị bỏ: `id` `class` `label` `clear-href` `empty-focus` `hidden` + mọi `data-td-*` |

Cây DOM và hợp đồng SSR `filter-chips@1` (markup bị sửa → component không nhận, `items` gán từ JS thắng):
[Filter chips › Cấu trúc DOM](../components/filter-chips.md#cấu-trúc-dom--class).

<a id="php-helpers-display-td-steps"></a>
## td_steps (0.45.0)

```php
<?= td_steps([
    ['label' => 'Tải tệp', 'description' => $file->name, 'href' => '?step=1'],
    ['label' => 'Kiểm tra dữ liệu', 'state' => $errors ? 'error' : null, 'description' => $errors ? "Dòng {$errors[0]}: thiếu IMEI" : null],
    ['label' => 'Nhập kho'],
], ['current' => '2', 'navigation' => 'back']) ?>
```

`td_steps($steps, $opts)` **luôn** in phần tử [Steps](../components/steps.md) đầy đủ (hợp đồng `steps@1`). Không có bước →
host `hidden`.

Khoá bước, giới hạn ký tự, luật trạng thái (một `E_USER_WARNING` khi xung đột), bảng option và hành vi không JS: xem
[steps.md › PHP](../components/steps.md#php--td_steps) (khoá bước ở [Dữ liệu](../components/steps.md#1-dữ-liệu-steps)).

<a id="php-helpers-display-td-timeline"></a>
## td_timeline (0.45.0)

```php
<?= td_timeline(array_map(fn ($a) => [
    'id' => $a->id,
    'time' => $a->created_at,                 // DateTimeInterface — hoặc ISO có Z / offset, hoặc epoch
    'title' => $a->description,
    'actor' => ['name' => $a->user->name, 'href' => '/nhan-vien/' . $a->user->id],
    'icon' => $a->icon, 'tone' => $a->tone,
    'details' => $a->changes_text,
], $activities), ['time_zone' => 'Asia/Ho_Chi_Minh', 'has_more' => $hasMore, 'more_href' => '?page=' . ($page + 1)]) ?>
```

`td_timeline($items, $opts)` **luôn** in phần tử [Timeline](../components/timeline.md) đầy đủ (hợp đồng `timeline@1`).

Luật thời điểm (epoch, ISO, múi giờ), `time_zone`, hành vi không JS, `more_href` (chỉ URL tương đối) và bảng option: xem
[timeline.md › PHP](../components/timeline.md#php--td_timeline).

<a id="php-helpers-display-td-diff-td-diff-snapshots"></a>
## td_diff / td_diff_snapshots (0.46.0)

```php
<?php
// dsuite audit: cột `changes JSON` — policy fields / keys = danh sách hàng, policy snapshot = { before, after }
$changes = json_decode($event['changes'], true);
?>
<?= td_diff($changes, ['label' => 'Thay đổi đơn ' . $order['code']]) ?>

<?= td_diff_snapshots($event['before_json'], $event['after_json'], [
    'fields' => [
        ['path' => 'status', 'label' => 'Trạng thái', 'type' => 'enum', 'options' => ['new' => 'Chờ xác nhận', 'ship' => 'Đang giao']],
        ['path' => 'lines', 'label' => 'Dòng hàng'],
        ['path' => ['lines', 0, 'qty'], 'label' => 'SL dòng 1'],   // đường dẫn có kiểu: 0 là chỉ số mảng
        ['path' => 'card', 'masked' => true],                       // cả nhánh → [ĐÃ ẨN], không bao giờ in
    ],
    'json' => true,
]) ?>
```

`td_diff($items, $opts)` / `td_diff_snapshots($before, $after, $opts)` **luôn** in phần tử [Diff](../components/diff.md) với
markup **cuối cùng** — giống hệt `render()` của component cho cùng dữ liệu (test parity model + markup, hợp đồng `diff@1`).

- **Không JS**: bảng hiện ngay; "n trường không đổi", "Xem đầy đủ", "Xem JSON" là `<details>` native. **Nạp
  `@dazzxq/td-components/diff`**: nhận tại chỗ (không render lại, không đọc dữ liệu ngược từ DOM — `counts` là `null` tới khi
  JS gán dữ liệu); gán `items` / `before` / `after` sau đó → render lại.
- Item (khoá `key`, `label`, `before`, `after`, `kind`, `masked`, `type`, `options`, `decimals`, `unit`), `masked`, kiểu snapshot nhận được (chuỗi JSON khuyên dùng, `stdClass`, `array` theo `array_is_list()`, `null`), luật số lớn, giới hạn 2 MB / 64 cấp và `Td::diffModel`: ghi đủ ở [diff.md › PHP](../components/diff.md#php-không-cần-js) và [mục 2](../components/diff.md#2-item-items) / [5](../components/diff.md#5-trường-bị-che-masked) / [7](../components/diff.md#7-giới-hạn).
- **Không che gì**: server bỏ / che bí mật trước khi gọi. Lỗi dữ liệu → **một** `E_USER_WARNING` mỗi lần gọi (chỉ mã lỗi, không giá trị).
- Options: `fields` (chỉ `td_diff_snapshots`), `view`, `unchanged`, `json`, `label`, `labels` (`Td::DIFF_LABELS` — site đổi chữ JS thì đổi cả ở đây để markup khớp), `id`, `class`, `attrs` (host, allowlist): mô tả từng option ở [diff.md › PHP](../components/diff.md#php-không-cần-js).

<a id="php-helpers-display-td-rating-td-carousel"></a>
## td_rating, td_carousel (0.50.0)

```php
<?= td_rating($p['rating_avg'], ['count' => $p['rating_count'], 'size' => 's']) ?>   <!-- null → "Chưa có đánh giá" -->

<?= td_carousel(array_map(fn ($p) => Td::html(render_product_card($p)), $related), ['label' => 'Sản phẩm liên quan', 'per_view' => 2]) ?>
```

- **`td_rating($value, $o)`** in [Rating](../components/rating.md) đầy đủ (hợp đồng `rating@1`): sao (hai icon `star`,
  `data-fill` bậc 10 %), chữ trợ năng, số lượt — **đủ hình không cần JS**, module nhận tại chỗ. `$value`: số hoặc chuỗi số
  thập phân thường; `null` / khác → "Chưa có đánh giá". Options: `max` (1–10; sai → 5 + `E_USER_WARNING`), `precision`,
  `count`, `show_value`, `size`, `id`, `class`, `attrs` (cho phép thêm `itemprop` — tên thuộc tính microdata — trên host). Kit
  **không** in `AggregateRating` / microdata — việc của site, chỉ từ đánh giá thật.
- **`td_carousel($slides, $o)`** in [Carousel](../components/carousel.md#php--td_carousel) (hợp đồng `carousel@1`). Mỗi slide là
  `Td::html($markup)` hoặc chuỗi thường; công thức số trang dự đoán, options và luật cảnh báo ở trang component.
- **Nhãn tĩnh toàn site (cả hai):** không có option `labels`; chi tiết ở [Rating](../components/rating.md) và
  [Carousel](../components/carousel.md#php--td_carousel).

<a id="php-helpers-display-td-page-actions"></a>
## td_page_actions (0.96.0)

Ví dụ gọi đầy đủ: [Page actions › PHP](../components/page-actions.md#4-php--td_page_actions).

`<td-page-actions data-td-ssr="page-actions@1" label mirror role="group" aria-label>` (hằng `Td::SSR_PAGE_ACTIONS`);
nút chính in **cuối** (đúng thứ tự cả khi không JS). Mỗi nút in bằng `td_button()` / `td_link()`.

| Khoá action | Kiểu | Ghi chú |
|---|---|---|
| `label` | string (bắt buộc) | escape; rỗng → bỏ action + warning |
| `href` | string | qua `Td::safeUrl`; hỏng → in `<button>` + warning |
| `target` | `_blank` \| … | trong `Td::TARGETS`; `_blank` thêm `rel="noopener noreferrer"` |
| `primary` | bool | > 1 → một warning, chỉ giữ cái đầu (các cái sau thành nút phụ) |
| `tone` | `danger` \| `primary` | khác → bỏ qua |
| `icon`, `aria_label` | string | như `td_button` |
| `in_menu`, `disabled`, `hidden` | bool | `in_menu` → `data-td-in-menu` |
| `menu` | string | `data-td-menu` (TdMenu đã `define`) |
| `type` | `button` \| `submit` | mặc định `button` |
| `element` | bool | in `<td-button>` (mặc định theo `$o['element']`, rồi `ssr_elements`) |
| `attrs` | array | allowlist như mọi helper; `data-td-*` bị bỏ (namespace kit) |
| `null` | — | bỏ qua (tiện cho điều kiện quyền) |

`$o`: `label`, `mirror` (id), `element`, `attrs` (host). Marker của kit (`data-td-tone`, `data-td-in-menu`,
`data-td-menu`, `hidden`) nằm trên con trực tiếp: `<button>` / `<a>` ở chế độ thường, host `<td-button>` ở chế độ
element (control giữ nguyên `button@1`, hydrate không render lại). Xem [Page actions](../components/page-actions.md).
