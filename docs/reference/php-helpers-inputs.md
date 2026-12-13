[Tài liệu](../README.md) › [Tra cứu](README.md) › [Helper PHP](php-helpers.md) › ô nhập chuyên biệt

<a id="php-helpers-inputs"></a>
# Helper PHP: ô nhập chuyên biệt

Tham số, markup và hợp đồng SSR của `td_otp_input`, `td_multiselect`, `td_tree_select`, `td_number_input`, `td_scan_input`, `td_color_picker`, `td_icon_picker`, `td_choice_group`. Mục lục các trang helper và bảng hàm: [Helper PHP](php-helpers.md). Cách cài và cấu hình: [Adapter PHP](../guides/php-adapter.md).

<a id="php-helpers-inputs-td-otp-input"></a>
## td_otp_input (0.27.0)

```php
<?= td_otp_input('code', ['label' => 'Mã xác thực', 'required' => true, 'autofocus' => true]) ?>
<?= td_otp_input('code', ['label' => 'Mã từ ứng dụng xác thực', 'required' => true, 'id' => 'otp', 'element' => true]) ?>
<?= td_otp_input('code', ['aria_label' => 'Mã gồm 6 số', 'error' => $errors['code'] ?? '']) ?>
```

`td_otp_input($name, $opts)` in ô nhập mã một lần (mặc định 6 chữ số; `length` 1–10, `charset`, `case`) của [OTP input](../components/otp-input.md) (hợp đồng
`otp-input@1`). Helper **không bao giờ** tự submit form (markup không có JS); `complete` / gọi API là việc của JS trang.

- **Mặc định (native)**: `div.td-otp` > [nhãn] + `div.td-otp__box` > `input.td-otp__input` (`type="text"`,
  `inputmode="numeric"`, `autocomplete="one-time-code"`, `maxlength="6"`, `pattern="[0-9]{6}"` (mặc định; đổi theo `length` / `charset`), `name`, `value`,
  `required`…) [+ dòng lỗi]. Chạy đủ khi không có JS: bàn phím số, tự điền SMS, validate native. `td.css` vẽ nó đúng
  hộp của bản có JS.
- **Chế độ element** (`'element' => true` hoặc `Td::configure(…, ['ssr_elements' => true])`; `'element' => false` giữ
  native): host `<td-otp-input data-td-ssr="otp-input@1">` + cùng input + `span.td-otp__cells` (N ô `aria-hidden`, mặc định 6).
  Chưa có JS: ô ẩn, input là ô nhìn thấy; nạp `@dazzxq/td-components/otp-input` thì component nhận **tại chỗ** (giữ
  node input, mã đã gõ, vùng chọn, focus), dựng ElementInternals rồi gỡ `name` / `value` / `required` / `maxlength` /
  `pattern` khỏi input (FormData đúng một mục). Markup bị sửa → render an toàn ngay, trả lại mã + focus.

| Option | Ý nghĩa |
|---|---|
| `$name` | tên field (rỗng → không có `name`) |
| `label` | nhãn `label.td-otp__label[for={id input}]` (element: thêm attribute `label` trên host) |
| `length` | 0.36.0: độ dài mã, số nguyên 1–10 (mặc định 6; sai → 6 + `E_USER_WARNING`). Đổi `maxlength` / `pattern` và số ô |
| `charset` | 0.36.0: `numeric` (mặc định) \| `alphanumeric` \| `alpha` — đổi `pattern` (`[0-9]{N}` · `[A-Za-z0-9]{N}` · `[A-Za-z]{N}`), `inputmode`; luật chi tiết: [otp-input.md](../components/otp-input.md) |
| `case` | 0.36.0: `upper` (mặc định) \| `lower` \| `preserve` (chỉ bộ có chữ) |
| `value` | giá trị mặc định, **chuẩn hoá như component** (cùng luật, xem [otp-input.md](../components/otp-input.md)): chữ số full-width / Ả Rập – Ấn → ASCII, ký tự khác bị bỏ, tối đa `length` ký tự (mặc định: `'12-34 56'` → `123456`). Rỗng sau chuẩn hoá → không in |
| `required`, `disabled`, `readonly` | native trên input (element: cả trên host) |
| `autofocus` | `true` → `autofocus` trên input |
| `error` | lỗi từ server: `span.td-field-error` + `aria-invalid` + `aria-errormessage` + `aria-describedby` trên input (element: thêm `error-text` trên host) |
| `aria_label` | tên truy cập khi **không** có `label`; mặc định `Mã xác thực` (element: in `aria-label` lên host chỉ khi truyền) |
| `id` | id của **input** (`<label for>` của site trỏ đúng trước và sau JS) — xem bảng id dưới |
| `class` | class thêm: native → wrapper `div.td-otp`; element → host |
| `full_width` | 0.153.0, **chỉ chế độ element**: host `<td-otp-input full-width>` ([Field vừa hàng](../components/input-field.md#field-vừa-hàng-full-width-01530)); native bỏ qua. Không truyền → markup y hệt cũ |
| `attrs` | attribute thêm trên **input** (allowlist). Giữ chỗ — bị bỏ khỏi `attrs`, không phân biệt hoa thường: `type` `class` `id` `inputmode` `autocomplete` `name` `maxlength` `minlength` `pattern` `value` `required` `disabled` `readonly` `autofocus` `aria-label` `aria-labelledby` `aria-invalid` `aria-errormessage` `aria-describedby` + mọi `data-td-*` |

**Id:**

| Trường hợp | Input | Host `<td-otp-input>` | Dòng lỗi |
|---|---|---|---|
| Native, có `id` | `id` | — | `{id}-error` |
| Native, không `id` | `td-{name đã làm sạch}-{n}-input` (ví dụ `td-code-3-input`) | — | `{input}-error` |
| Element, có `id` | `id` | `{id}-host` | `{id}-host-error` |
| Element, không `id` | `{host}-input` | `td-{name đã làm sạch}-{n}` (bộ đếm trong request) | `{host}-error` |

Giống `td_field` element mode: `id` luôn là id **control**, không phải wrapper / host.

```html
<!-- td_otp_input('code', ['label' => 'Mã xác thực', 'required' => true, 'id' => 'otp', 'element' => true]) -->
<td-otp-input data-td-ssr="otp-input@1" id="otp-host" name="code" label="Mã xác thực" required>
  <div class="td-otp">
    <label class="td-otp__label" for="otp">Mã xác thực</label>
    <div class="td-otp__box">
      <input type="text" class="td-otp__input" id="otp" inputmode="numeric" autocomplete="one-time-code" name="code" maxlength="6" pattern="[0-9]{6}" required>
      <span class="td-otp__cells" aria-hidden="true"><span class="td-otp__cell"></span>…(6 ô)</span>
    </div>
  </div>
</td-otp-input>
```

Native mode in đúng khối `div.td-otp` trên (không có `span.td-otp__cells`; dòng lỗi nằm **trong** `div.td-otp`).

<a id="php-helpers-inputs-td-multiselect"></a>
## td_multiselect (0.28.0)

```php
<?= td_multiselect('roles[]', ['admin' => 'Quản trị', 'editor' => 'Biên tập', 'viewer' => 'Người xem'],
    $user->roles, ['label' => 'Vai trò', 'required' => true]) ?>

<?= td_multiselect('cities[]', [
        ['label' => 'Miền Bắc', 'options' => ['hn' => 'Hà Nội', 'hp' => 'Hải Phòng']],
        ['label' => 'Miền Nam', 'disabled' => true, 'options' => [['value' => 'hcm', 'label' => 'TP Hồ Chí Minh']]],
        ['value' => 'hue', 'label' => 'Huế', 'description' => 'Cố đô'],
    ], ['hn'], ['label' => 'Thành phố', 'element' => true, 'select_all' => true, 'max_items' => 3]) ?>
```

`td_multiselect($name, $options, $selected = [], $opts = [])` — chọn nhiều giá trị (bản chọn nhiều của
[chip input](../components/chip-input.md#11-chọn-nhiều-từ-danh-sách--multi-select-0280); `td_dropdown` vẫn chỉ chọn
một).

- **Mặc định (native)**: `div.td-multiselect` > [`label.td-field__label`] + `select.td-multiselect__native` có
  `multiple` (`size` mặc định 4). Chạy đủ khi **không có JS**: mỗi option đã chọn (không `disabled`) gửi một entry dưới
  `name` **nguyên văn** — đặt `name="roles[]"` để PHP / Laravel nhận mảng (helper không tự thêm `[]`).
- **Chế độ element** (`'element' => true` hoặc `Td::configure(…, ['ssr_elements' => true])`; `'element' => false` giữ
  native): `<td-chip-input data-td-ssr="chip-input@1" name="…" selection-only …>` + [nhãn] + cùng select nhưng class
  `td-chip-input__native`. Chưa có JS: select multiple gốc (được tạo kiểu như khung chip, `min-height` bằng chiều cao tối
  thiểu của khung). Nạp `@dazzxq/td-components/chip-input` → component **nâng cấp** select (không phải hydrate tại chỗ):
  đọc option / nhóm / lựa chọn đang sống, lấy `name` / `required` / `disabled` / `aria-label` của select, gỡ select, vẽ
  chip. Select **đang focus** lúc module nạp → chờ nó blur rồi mới nâng cấp. **Xô lệch**: chiều cao sau nâng cấp do số
  chip quyết định (thường thấp hơn danh sách `size=4`), nên không triệt tiêu được hẳn — `min-height` chỉ giảm bớt; muốn
  sát hơn thì truyền `size` nhỏ (ví dụ 2).

**`$options`** — cùng hình dạng `td_dropdown`, thêm nhóm:

| Hình dạng | Ví dụ | Kết quả |
|---|---|---|
| `value => label` | `['admin' => 'Quản trị']` | `<option value="admin">Quản trị</option>` (key số → chuỗi) |
| mục lá | `['value' => 'x', 'label' => 'X', 'disabled' => true, 'description' => 'phụ']` | `<option value="x" disabled data-description="phụ">X</option>` (`label` thiếu → dùng `value`; không có `value` → bỏ) |
| nhóm | `['label' => 'Nhóm', 'disabled' => true, 'options' => [lá…]]` | `<optgroup label="Nhóm" disabled>…</optgroup>` — **một cấp** (nhóm lồng bị bỏ); lá trong nhóm `disabled` bị khoá theo |

**`$selected`**: mảng value đã chọn (so sánh dạng chuỗi: `[2]` khớp key `2`). Thứ tự gửi khi không JS = thứ tự option;
sau khi nâng cấp = thứ tự **chọn** của người dùng.

| Option | Ý nghĩa |
|---|---|
| `label` | nhãn `label.td-field__label[for={id}-select]` (+ dấu `*` khi `required`); element: thêm attribute `label` trên host |
| `id` | id của wrapper / host; select = `{id}-select`. Không có → `td-{name đã làm sạch}-{n}` (ví dụ `roles[]` → `td-roles-1`) |
| `class` | class thêm trên wrapper / host |
| `required`, `disabled` | native trên select (component lấy lên host khi nâng cấp) |
| `aria_label` | `aria-label` của select (tên khi không có `label`) |
| `size` | số dòng của danh sách native (mặc định 4) |
| `placeholder` | element: placeholder ô lọc |
| `select_all` | element: `true` → dòng "Chọn tất cả (N)" |
| `max_items` | element: số mục tối đa (≥ 1) → `max-items` (chế độ native không giới hạn được — server tự kiểm) |
| `close_on_select` | element: đóng popup sau mỗi lần chọn |
| `density` | 0.141.0, element: `'compact'` → `density="compact"` trên host (số đo desktop trên con trỏ thô, nút xoá 24 × 24, vỏ SSR cao bằng ô desktop — [chip input](../components/chip-input.md#cảm-ứng), [ADR 0051](../internal/decisions/0051-chip-input-density-compact.md)); giá trị khác bị bỏ qua; chế độ native không in |
| `full_width` | 0.153.0, **chỉ chế độ element**: host `<td-chip-input full-width>` ([Field vừa hàng](../components/input-field.md#field-vừa-hàng-full-width-01530)); native bỏ qua. Không truyền → markup y hệt cũ |
| `attrs` | attribute thêm trên **wrapper / host** (allowlist). Element: giữ chỗ (bỏ khỏi `attrs`, không phân biệt hoa thường) `id` `class` `label` `placeholder` `selection-only` `select-all` `max-items` `close-on-select` `name` `value` `required` `disabled` `aria-label` `aria-labelledby` `value-key` `label-key` `min-chars` `search-delay` `allow-create` `show-on-focus` `max-length` `error-text` `helper-text` `density` + mọi `data-td-*` |

Kết quả (element, thực tế in liền một dòng):

```html
<td-chip-input data-td-ssr="chip-input@1" id="roles" name="roles[]" label="Vai trò" selection-only>
  <label class="td-field__label" for="roles-select">Vai trò</label>
  <select class="td-chip-input__native" id="roles-select" name="roles[]" multiple size="4">
    <option value="admin">Quản trị</option><option value="editor" selected>Biên tập</option>
  </select>
</td-chip-input>
```

<a id="php-helpers-inputs-td-tree-select"></a>
## td_tree_select (0.29.0)

```php
<?= td_tree_select('parent_id', $categoryTree, $category->parent_id, [
    'label' => 'Danh mục cha', 'placeholder' => '— Không có (gốc) —', 'display' => 'path',
    'disable_subtree' => [$category->id],
    'element' => true,
]) ?>

<?= td_tree_select('categories[]', $categoryTree, $post->categoryIds, [
    'label' => 'Chuyên mục', 'multiple' => true, 'required' => true,
]) ?>
```

`td_tree_select($name, array $tree, string|int|array|null $selected = null, array $opts = [])` — chọn một / nhiều nút
của một cây ([`<td-tree-select>`](../components/tree-select.md)). Một lời gọi cho ra `<select>` **dùng được khi không
JS** (thay cho danh sách cha phẳng tự viết) và, ở chế độ element, nâng cấp **không xô lệch** (ADR 0012).

**`$tree`** — mảng nút `['value' => …, 'label' => …, 'children' => [...], 'disabled' => bool, 'description' => …]`:

- duyệt **lặp** (không đệ quy), sâu tối đa **16** cấp;
- `value` chỉ nhận chuỗi khác rỗng / số; `''` / `null` / mảng / bool (hoặc nút không phải mảng) → **bỏ cả nhánh**;
  value trùng → bỏ nút sau; mọi thứ bị bỏ trong một lần gọi → **một** `E_USER_WARNING`;
- `disabled` khoá nút **và cả nhánh** (như `td-tree`).

**`$selected`**: một value hoặc mảng value (cùng luật, bỏ `''`; một → giá trị đầu tiên hợp lệ; `cascade` → chỉ lá; value
không có trong cây bị bỏ).

**Select native** (`select.td-tree-select__native`, option theo **preorder**):

```html
<option value="apple" data-level="1" data-label="Apple">&nbsp;&nbsp;Apple</option>
```

Thụt lề = **NBSP ở đầu chữ** (2 mỗi cấp; popup native của Safari / iOS bỏ khoảng trắng thường) + `data-level` + `data-label`
(nhãn sạch cho bộ nâng cấp). **Không** dùng ký tự "—" trong nhãn (bẩn ô tìm, trình đọc màn hình đọc "gạch gạch").

| Option | Ý nghĩa |
|---|---|
| `multiple` | chọn nhiều (`<select multiple>`; native: `size` hàng) |
| `cascade` | chỉ với `multiple`: option **cha** in `disabled data-native-only` (không JS chỉ chọn được lá — khớp luật cascade) |
| `placeholder` | một: option `value=""` đầu tiên + `allow-clear` trên host (không in khi lựa chọn đang khoá); nhiều: chỉ là chữ khi trống |
| `label` | `label.td-field__label[for={id}-select]` (+ `*` khi `required`) + attribute `label` trên host |
| `required` | trên host **và** select (trừ trường hợp khoá ở dưới) |
| `disabled` | select `disabled` (+ mọi input khoá) |
| `disable_subtree` | mảng value → nút đó **và cả nhánh** bị khoá: công thức "chọn danh mục cha" chống vòng (truyền id của chính danh mục đang sửa) |
| `display` | `'path'` → `display="path"` |
| `size` | số hàng của `multiple` ở chế độ native (mặc định 8); element mode không in `size` |
| `id` | id của host; select = `{id}-select`. Không có → `td-{name đã làm sạch}-{n}` |
| `class` | class thêm trên host |
| `full_width` | 0.153.0: truthy → host `<td-tree-select full-width>`. Chỉ CSS: host lấp hết hàng flex / ô grid ([Field vừa hàng](../components/input-field.md#field-vừa-hàng-full-width-01530)). Không truyền → markup y hệt cũ; `attrs` không đặt được attribute này |
| `aria_label` | `aria-label` của select (tên khi không có `label`); `attrs['aria-label']` cũng vậy |
| `attrs` | attribute thêm trên host (allowlist). Giữ chỗ (không phân biệt hoa thường): `id` `class` `label` `placeholder` `multiple` `cascade` `searchable` `allow-clear` `display` `name` `value` `value-label` `value-labels` `required` `disabled` `aria-label` `aria-labelledby` `error-text` + mọi `data-td-*` |
| `element` | `true` / `false` ghi đè `Td::configure(…, ['ssr_elements' => …])` |

**Khoá đang chọn — gửi đúng một lần, `required` vẫn đúng:**

- mọi option của nút khoá có **`data-locked`** (marker khoá cho bộ nâng cấp, độc lập với `disabled`);
- **một** có lựa chọn khoá: option đó `selected data-locked` (**không** `disabled` → chính select gửi nó), **mọi option
  khác** `disabled data-native-only`, không option rỗng → không đổi / xoá được, `required` thoả;
- **nhiều**: option khoá đã chọn `disabled selected` (không gửi, không bỏ chọn được) + **một**
  `<input type="hidden" class="td-tree-select__locked" name value>` mỗi giá trị. Có ≥ 1 giá trị khoá → select **không**
  có `required` (trường đã khác rỗng — tránh `valueMissing` giả); host vẫn có `required`. Thứ tự gửi khi không JS khác bản đã nâng cấp (cùng tập giá trị): xem [tree-select › Form](../components/tree-select.md#form); server đừng dựa vào thứ tự;
- control `disabled` → input khoá cũng `disabled`: không gửi gì, như control native bị tắt.

> Server vẫn phải tự kiểm quyền / khoá — HTML gửi lên có thể bị sửa.

**Hai chế độ:**

- **Native** (mặc định): `<td-tree-select …>` (không dấu) + [nhãn] + select (+ input khoá). Không JS: select thường
  (kiểu field; `multiple` cao theo `size`). Nạp `@dazzxq/td-components/tree-select` → nâng cấp (có thể xô lệch chiều cao
  với `multiple`).
- **Element** (`'element' => true` / `ssr_elements`): thêm `data-td-ssr="tree-select@1"` + `value-label` (một) /
  `value-labels` (nhiều, JSON) = nhãn của giá trị đã chọn; **không** `size`. `td.css` tạo dáng select **đúng hộp ô chọn**
  (kích thước, padding, viền, bo góc, chữ) cho **cả một lẫn nhiều** (nhiều: cao một ô, cuộn được — vẫn dùng được khi
  không JS) → nâng cấp không xô lệch. Select đang focus lúc module nạp → chờ blur.

Kết quả (element, thực tế in liền một dòng):

```html
<td-tree-select data-td-ssr="tree-select@1" id="parent" name="parent_id" label="Danh mục cha" placeholder="— Gốc —" allow-clear value-label="Apple">
  <label class="td-field__label" for="parent-select">Danh mục cha</label>
  <select class="td-tree-select__native" id="parent-select" name="parent_id">
    <option value="">— Gốc —</option>
    <option value="phone" data-level="0" data-label="Điện thoại">Điện thoại</option>
    <option value="apple" data-level="1" data-label="Apple" selected>&nbsp;&nbsp;Apple</option>
    <option value="samsung" data-level="1" data-label="Samsung" data-locked disabled>&nbsp;&nbsp;Samsung</option>
  </select>
</td-tree-select>
```

Không có helper cho `<td-tree>` dạng cây luôn hiện (cây quyền là trang admin có JS).

<a id="php-helpers-inputs-td-number-input"></a>
## td_number_input (0.30.0)

```php
<?= td_number_input('price', $product->price, ['label' => 'Giá bán', 'suffix' => '₫', 'unit_label' => 'đồng', 'required' => true, 'min' => '1000']) ?>
<?= td_number_input('rate', '12.5', ['label' => 'Tỉ lệ', 'suffix' => '%', 'decimals' => 2, 'max' => '100', 'element' => true]) ?>
<?= td_number_input('adjust', null, ['label' => 'Điều chỉnh', 'min' => '-1000000', 'error' => $errors['adjust'] ?? '']) ?>
```

`td_number_input($name, string|int|null $value = null, $opts)` in ô nhập số / tiền của
[Number input](../components/number-input.md) (hợp đồng `number-input@1`). Giá trị **luôn ở dạng chuẩn** (`12990000`,
`12.5`) — form gửi số sạch cả khi không có JS.

- **Mặc định (native)**: `div.td-field.td-number` > [nhãn] + `div.td-number__box` > [tiền tố] `input.td-number__control`
  `type="number"` (`name`, `value` chuẩn, `min` = `min` hoặc **`0`** khi vắng — không nhận số âm, `max`, `step` = `step`
  hoặc `10^-decimals` — `1`, `0.01`…, `required`, `inputmode`) [hậu tố] [chữ đơn vị ẩn] + footer (lỗi / ghi chú) + live
  region. Trình duyệt tự kiểm khoảng / bước / ký tự và gửi số sạch. **Không có dấu phân cách hàng nghìn khi chưa có
  JS** (giới hạn của `type=number`); `td.css` ẩn nút xoay để hộp giống hệt bản có JS.
- **Chế độ element** (`'element' => true` hoặc `Td::configure(…, ['ssr_elements' => true])`; `'element' => false` giữ
  native): host `<td-number-input data-td-ssr="number-input@1">` (+ attribute của component) + đúng cây trên với giá trị
  **chuẩn** (không in sẵn `12.990.000`: không-JS submit chuỗi đó thì `(int) "12.990.000"` = 12). Nạp
  `@dazzxq/td-components/number-input` thì component nhận **tại chỗ** (giữ node input, giá trị đã gõ, focus), trình tự và
  giới hạn: [number-input › hợp đồng SSR](../components/number-input.md#hợp-đồng-ssr-number-input1--hydrate-tại-chỗ).

| Option | Ý nghĩa |
|---|---|
| `$name` | tên field (rỗng → không có `name`) |
| `$value` | **chỉ `string` hoặc `int`** — `float` (`12.5`, `INF`, `NAN`), `bool`, mảng… bị **từ chối** + cảnh báo (không ép kiểu: `12.5` không lặng lẽ thành `12`; muốn số lẻ thì truyền chuỗi `'12.5'`). Giá trị mặc định, **dạng chuẩn**: `-?(0\|[1-9][0-9]*)(\.[0-9]+)?`, ≤ 30 chữ số, không nhiều chữ số lẻ hơn `decimals`; `int` được nhận. Sai (`'12.990.000'`, `'1,5'`, `'1e5'`, `'1.234'` với `decimals=2`…) → **bỏ** + một `E_USER_WARNING` (không làm tròn, không cắt). `'-0'` → `0` |
| `min`, `max`, `step` | cùng cổng kiểm và cùng luật kiểu (`string` / `int`) như `$value` (sai → bỏ + cảnh báo). `step` phải **> 0** (`0` / âm → bỏ + cảnh báo, in bước mặc định) |
| `decimals` | số chữ số lẻ tối đa, `0`–`10` (mặc định `0`) |
| `group_separator` | `'.'` (mặc định) \| `','` \| `' '` \| `''` (không nhóm) — chỉ có tác dụng khi có JS |
| `decimal_separator` | `','` (mặc định; `'.'` khi nhóm là `','`) \| `'.'`; trùng dấu nhóm → bỏ |
| `locale` | 0.55.0: thẻ BCP 47 tra trong `Td::NUMBER_LOCALES` (cùng bảng với JS, không cần ext-intl; không phân biệt hoa thường, tra cả thẻ) → hai dấu phân cách, giải theo cặp với `group_separator` / `decimal_separator` tường minh. Element in `group-separator` / `decimal-separator` lên host (không in `locale`). Thẻ ngoài bảng (`de-CH`, `pt-PT`…) → mặc định + `E_USER_WARNING` (không in giá trị). Giá trị vẫn chuẩn |
| `prefix`, `suffix` | đơn vị trang trí trong hộp (`$`, `₫`, `%`), `aria-hidden` |
| `prefix_icon`, `suffix_icon` | 0.55.0: icon registry **trong** span affix của bên đó (mép ngoài), SVG inline sẵn; host `prefix-icon` / `suffix-icon` |
| `unit_label` | chữ đọc cho đơn vị (ví dụ `đồng`); mặc định = `suffix` / `prefix`. In trong `span#{base}-unit[hidden]`, nối vào `aria-describedby` |
| `label`, `helper_text` (bí danh `hint`), `error`, `placeholder` | như `td_field` (nhãn có `*` khi `required`; `error` → `span.td-field-error` + `aria-invalid`) |
| `required`, `disabled`, `readonly` | native trên input (element: cả trên host) |
| `clamp` | element: attribute `clamp` trên host (kẹp vào khoảng khi rời ô — chỉ có JS) |
| `size` | `sm` \| `md` (mặc định) \| `lg` |
| `aria_label` | tên truy cập khi **không** có `label` |
| `id` | id của **input** (`<label for>` của site). Element: host = `{id}-host`; native: ghi chú / lỗi / đơn vị = `{id}-note`… |
| `class` | native → wrapper `div.td-field`; element → host |
| `attrs` | attribute thêm trên **input** (allowlist). Giữ chỗ (bị bỏ, không phân biệt hoa thường): `type` `class` `id` `inputmode` `autocomplete` `spellcheck` `name` `value` `min` `max` `step` `placeholder` `required` `aria-required` `disabled` `readonly` `aria-label` `aria-labelledby` `aria-describedby` `aria-invalid` `aria-errormessage` `pattern` `maxlength` `minlength` `list` + mọi `data-td-*` |
| `stepper` | 0.49.0, **chỉ chế độ element**: host `stepper` + `td-number--stepper` + hai `button.td-number__step` (`type=button`, `tabindex=-1`, `aria-controls`, icon `minus` / `plus`) ở hai đầu hộp — `td.css` ẩn chúng (vẫn giữ chỗ) tới khi module định nghĩa element; tên nút ("Giảm / Tăng {label}") do component đặt. Chế độ native bỏ qua (`type=number` có nút xoay của trình duyệt) |
| `signed` | 0.59.0, **chỉ chế độ element**: host `signed` — sau khi JS chạy, số dương hiện `+` (`+300.000`); giá trị in và gửi vẫn là số chuẩn (`300000`). Chế độ native bỏ qua im lặng (`type=number` không hiện được `+`) |
| `full_width` | 0.153.0: element: host `<td-number-input full-width>`; native: class `td-field--full` trên gốc `.td-field` ([Field vừa hàng](../components/input-field.md#field-vừa-hàng-full-width-01530)). Không truyền → markup y hệt cũ |

```html
<!-- td_number_input('price', '12990000', ['label' => 'Giá bán', 'suffix' => '₫', 'required' => true, 'element' => true]) -->
<td-number-input data-td-ssr="number-input@1" id="td-price-1" name="price" value="12990000" label="Giá bán" required suffix="₫">
  <div class="td-field td-field--md td-number">
    <label class="td-field__label" id="td-price-1-label" for="td-price-1-control">Giá bán<span class="td-field__required" aria-hidden="true"> *</span></label>
    <div class="td-number__box">
      <input type="number" class="td-number__control" id="td-price-1-control" inputmode="numeric" autocomplete="off" spellcheck="false"
             name="price" value="12990000" min="0" step="1" required aria-required="true" aria-describedby="td-price-1-unit">
      <span class="td-number__affix td-number__affix--suffix" aria-hidden="true">₫</span><span id="td-price-1-unit" hidden>₫</span>
    </div>
    <div class="td-field__footer" hidden><div class="td-field__note" id="td-price-1-note" hidden></div></div>
    <span class="td-sr-only" id="td-price-1-status" role="status"></span>
  </div>
</td-number-input>
```

Cảnh báo (`E_USER_WARNING`) chỉ ghi tên option, kiểu PHP và độ dài (`value (string, 19 chars)`) — **không bao giờ** in giá trị
thô vào log.

Server **vẫn phải kiểm** giá trị nhận được (khoảng, bước, số lẻ) và lưu bằng `BIGINT` / `DECIMAL` — đừng ép qua `float`.
Laravel: `ConvertEmptyStringsToNull` biến ô trống (`''`) thành `null` — rỗng **không bao giờ** thành `0`.

**Repeater:** không có helper PHP — nội dung dòng là markup của app. Mẫu Blade / PHP ở
[Repeater › Lưu ý](../components/repeater.md#lưu-ý--lỗi-thường-gặp).

<a id="php-helpers-inputs-td-scan-input"></a>
## td_scan_input (0.38.0)

```php
<?= td_scan_input('order', ['label' => 'Mã đơn hàng', 'required' => true, 'placeholder' => 'Quét mã vạch trên phiếu']) ?>
<?= td_scan_input('order', ['label' => 'Mã đơn hàng', 'element' => true, 'value' => $order->code, 'beep' => true]) ?>
<?= td_scan_input('imei[]', ['multiple' => true, 'label' => 'IMEI nhập kho', 'values' => $receipt->imeis, 'max' => 50, 'inputmode' => 'numeric']) ?>
```

`td_scan_input($name, $opts)` in ô của [Scan input](../components/scan-input.md) (hợp đồng `scan-input@1`).

- **Đơn, mặc định (native)**: `div.td-scan` > [nhãn] + `div.td-scan__box` > `input.td-scan__input` (`type="text"`,
  `autocomplete` / `autocapitalize` / `autocorrect="off"`, `spellcheck="false"`, `enterkeyhint="done"`, `name`, `value`,
  `required`…) [+ dòng lỗi]. Không JS: Enter của máy quét **submit form** (chấp nhận khi không có JS).
- **Đơn, chế độ element** (`'element' => true` hoặc `ssr_elements`): host `<td-scan-input data-td-ssr="scan-input@1">` +
  cùng ô; module nhận **tại chỗ** qua cổng chung của form (giữ node input, chữ đang gõ, focus), rồi gỡ `name` / `value` /
  `required` khỏi input (FormData đúng một mục).
- **`multiple`** (luôn element, `element => false` không đổi gì): host `[multiple]` > `div.td-scan[data-mode="multiple"]` >
  [nhãn] + box > input (**không** `name`) + `textarea.td-scan__fallback[name]` (nhập tay khi không có JS, mỗi dòng một mã)
  + `ul.td-scan__list` > `li.td-scan__item[data-value]` > `span.td-scan__value` mỗi mã; rồi một
  `input[type=hidden].td-scan__hidden[name][value]` mỗi mã (cùng thứ tự), dòng lỗi cuối. `values` = **trạng thái hợp lệ
  đã có** (kit không gọi lại `validate`, cũng là mặc định `form.reset()`). Không JS: **server phải tách dòng** mục textarea
  (một mục `imei[]` có thể chứa nhiều dòng) — xem ví dụ ở [trang component](../components/scan-input.md#php-ssr).

| Option | Ý nghĩa |
|---|---|
| `$name` | tên field (`multiple`: nên kết thúc `[]`) |
| `label` / `aria_label` | nhãn `label.td-scan__label[for]` / tên truy cập khi không có nhãn (mặc định `Mã quét`) |
| `value` (đơn) / `values` (`multiple`) | chuẩn hoá như component: bỏ ký tự điều khiển C0 / C1, trim, ≤ 128 code point; `values` bỏ rỗng / trùng, tối đa 1000 |
| `placeholder`, `inputmode` | truyền vào input (`inputmode` ngoài `none` / `text` / `numeric` / `decimal` / `tel` / `search` / `email` / `url` → bỏ) |
| `min_length` (1–64), `max` (`multiple`, ≥ 1), `beep` | attribute của host (`min-length`, `max`, `beep`); giá trị sai → bỏ |
| `required`, `disabled` | đơn: native trên input; `multiple`: `disabled` trên input / textarea / hidden; cả trên host |
| `error` | dòng lỗi `span.td-field-error` (+ `aria-invalid` trên input ở chế độ đơn); element: `error-text` trên host |
| `id` | id của **input**; element: host = `{id}-host` (giống `td_otp_input`) |
| `class` | native → wrapper `div.td-scan`; element → host |
| `full_width` | 0.153.0, **chỉ chế độ element**: host `<td-scan-input full-width>` ([Field vừa hàng](../components/input-field.md#field-vừa-hàng-full-width-01530)); native bỏ qua. Không truyền → markup y hệt cũ |
| `attrs` | attribute thêm trên **input** (allowlist). Giữ chỗ: `type` `class` `id` `autocomplete` `autocapitalize` `autocorrect` `spellcheck` `enterkeyhint` `inputmode` `placeholder` `name` `value` `required` `disabled` `readonly` `autofocus` `maxlength` `minlength` `pattern` `aria-label` `aria-labelledby` `aria-invalid` `aria-errormessage` `aria-describedby` + mọi `data-td-*` |

Markup `multiple` bị sửa (hidden lệch danh sách, hidden thừa, `formaction`…) → component render an toàn, danh sách
**rỗng** + một cảnh báo console (không lấy giá trị từ markup đáng ngờ); server vẫn là nguồn sự thật khi lưu.

<a id="php-helpers-inputs-td-color-picker-va-td-color-value"></a>
## td_color_picker và td_color_value (0.48.0)

`td_color_picker($name, $opts)` in ô của [Color picker](../components/color-picker.md) (hợp đồng `color-picker@1`): mặc định
**native** (`div.td-color` + ô chữ `#RRGGBB`, chạy không JS), `'element' => true` / `ssr_elements` → host
`<td-color-picker data-td-ssr="color-picker@1">` nhận **tại chỗ** khi nạp module. Option, luật `value` / `presets`
(giữ / bỏ giá trị lỗi, giới hạn 48 / 192 / 12 288) và `attrs` giữ chỗ (và `placement` = `'top'` | `'bottom'`, 0.131.0: phía popup, chỉ chế độ element): xem
[Không JS (SSR)](../components/color-picker.md#không-js-ssr) và [Phía server](../components/color-picker.md#phía-server-bắt-buộc).
Option `full_width` (0.153.0, chỉ chế độ element) → host `full-width`: field lấp hết hàng flex / ô grid, xem [Field vừa hàng](../components/input-field.md#field-vừa-hàng-full-width-01530).

`td_color_value(mixed $v): ?string` — **gọi khi nhận POST, trước khi kiểm / lưu**: `#rgb` / `#rrggbb` → `#rrggbb` chữ thường,
rỗng → `''`, còn lại → `null` (trả 422). Bảng vào / ra + mã mẫu (PHP thuần, Laravel):
[Phía server](../components/color-picker.md#phía-server-bắt-buộc).

<a id="php-helpers-inputs-td-icon-picker-va-td-icon-value"></a>
## td_icon_picker và td_icon_value (0.94.0)

`td_icon_picker($name, $opts)` in ô của [Icon picker](../components/icon-picker.md) (hợp đồng `icon-picker@1`). **Luôn**
chế độ element (không có bản native): host `<td-icon-picker data-td-ssr="icon-picker@1" name value label …>` chứa sẵn cây
mà component dựng (nhãn, nút ô với icon + **tên canonical** — hoặc nhãn VI ở chế độ `trigger_text => 'label'` (0.96.1), nút xoá, chevron) và một `input type="hidden"` mang `name` /
`value` để form gửi được trước khi JS tải. Có JS: nhận **tại chỗ**, gỡ input ẩn (không trùng FormData). `name` in cả trên
host.
Option `full_width` (0.153.0) → host `full-width`: field lấp hết hàng flex / ô grid, xem [Field vừa hàng](../components/input-field.md#field-vừa-hàng-full-width-01530).

```php
<?= td_icon_picker('menu_icon', [
    'label' => 'Icon mục menu',
    'value' => $menu->icon,                       // 'x' in ra 'close'
    'suggestions' => ['home', 'user', 'settings'], // hoặc chuỗi 'home user settings'; tối đa 24
    'icons' => 'home user settings folder bell',   // giới hạn tập lưới; rỗng = mọi icon
    'required' => true,
]) ?>
```

- Option, luật `value` / `suggestions` / `icons` (kể cả giới hạn danh sách), `label` / `aria_label` và chữ trên ô (`trigger_text`): ghi đầy đủ ở [icon-picker › Không JS (SSR)](../components/icon-picker.md#không-js-ssr) và [Tuỳ chọn thêm (0.96.1)](../components/icon-picker.md#tuỳ-chọn-thêm-0961). Mặc định chữ trên ô là tên canonical, không đọc dữ liệu tìm kiếm; chỉ `trigger_text => 'label'` (0.96.1) mới đọc `Td::iconSearchData()`.
- Hằng: `Td::SSR_ICON_PICKER` (`icon-picker@1`), `Td::ICON_PICKER_LABELS` (`placeholder` / `clear` / `none`, = `TdIconPicker.labels`).

**`td_icon_value(mixed $v, array $o = []): ?string` — gọi khi nhận POST, trước khi kiểm / lưu** (client bất kỳ POST được chuỗi tuỳ ý;
picker không phải ranh giới an toàn):

```php
$v = td_icon_value($_POST['menu_icon'] ?? null);
if ($v === null) { http_response_code(422); exit; }   // lưu $v: tên icon đã đăng ký hoặc ''
```

| Vào | Ra |
|---|---|
| `'trash'`, `'x'` (alias của `close`) | `'trash'`, `'close'` |
| `''`, `null` | `''` |
| tên lạ, `'Trash'`, `'../x'`, chuỗi > 64 ký tự, mảng, số | `null` |

Chỉ nhận tên mà `Td::hasIcon()` biết (core hoặc `Td::registerIcons()`); tên chỉ đăng ký bên JS → `null`.

**0.96.1 (opt-in).** `td_icon_picker()` nhận thêm `trigger_text` (`'label'`: ô hiện nhãn VI; in cả `value-label`), `value_label` (nhãn tường minh, 1–48 ký tự NFC; sai thì bỏ + warning), `none_option` (ô "Không icon") và `none_value` (giá trị của ô đó: khớp `^[a-z][a-z0-9-]{0,47}$`, không phải icon đã đăng ký, sai thì `''` + warning; khi `value` bằng nó, ô in sẵn trạng thái `none`). `td_icon_value($v, ['none_value' => 'none'])` coi đúng từ đó là hợp lệ và trả lại nguyên văn; không truyền option thì hành vi cũ. Không bật gì thì markup giống 0.94.0; chỉ chế độ nhãn mới đọc dữ liệu tìm kiếm.
`Td::iconName($name): ?string` là phần lõi: tên đã đăng ký → chính nó, alias → tên đích, khác → `null`.

**Dữ liệu tìm kiếm phía PHP.** `Td::iconSearchData()` trả `[tên => ['label' => …, 'keywords' => ['en' => […], 'vi' => […]]]` của
kit (đọc lười `src/icons/icons-search.json` ở lần gọi đầu, cache theo request; file thiếu / hỏng → chỉ phần của site +
một `E_USER_WARNING`) gộp phần của site. Dùng cho server tự render danh sách / tìm kiếm; **không** cần để render picker.
`Td::registerIconSearchData($defs)` là bản đôi của `registerIconSearchData()` (JS): tên không phải icon core, chưa có
metadata, `label` + `keywords.en` + `keywords.vi` đúng luật (chuỗi NFC, 1–48 ký tự, 1–12 từ khoá mỗi ngôn ngữ, tối đa 2000
mục); sai → `InvalidArgumentException`, không mục nào được đăng ký. Hai phía không tự đồng bộ: đăng ký metadata ở JS để
picker tìm được, ở PHP nếu server cần.

<a id="php-helpers-inputs-td-choice-group"></a>
## td_choice_group (0.49.0)

```php
<?= td_choice_group('capacity', [
    ['value' => '128', 'label' => '128GB', 'hint' => '21.990.000₫'],
    ['value' => '256', 'label' => '256GB', 'hint' => '24.990.000₫', 'unavailable' => true],
    ['value' => '1tb', 'label' => '1TB', 'disabled' => true],
], $variant->capacity, ['label' => 'Dung lượng', 'required' => true]) ?>
<?= td_choice_group('color', [
    ['value' => 'titan-den', 'label' => 'Titan đen', 'swatch' => '#3b3b3d'],
    ['value' => 'titan-sa-mac', 'label' => 'Titan sa mạc', 'image' => $media->url('sw-sa-mac'), 'unavailable' => true, 'unavailable_label' => 'Sắp về'],
], $variant->color, ['label' => 'Màu sắc', 'variant' => 'swatch']) ?>
```

`td_choice_group($name, $options, $value, $opts)` in nhóm lựa chọn của [Choice group](../components/choice-group.md) (hợp
đồng `choice-group@1`, **luôn element**): host + đúng cây component, với **radio native** mang `name` thật, `required` trên
**mọi** radio (khi `required`), `checked` trên lựa chọn bằng `$value`, `disabled` trên lựa chọn `disabled` (và mọi radio khi
host `disabled`).

- **Không JS**: form gửi `name=value` của radio đang chọn (chưa chọn → không có mục), trình duyệt kiểm `required` (mọi lựa
  chọn `disabled` → hợp lệ), mũi tên / Space / Tab chạy. Dòng "lựa chọn hiện tại" của swatch là chữ tĩnh lúc in.
- **Có JS** (nạp module `choice-group`): component nhận markup tại chỗ, FormData còn đúng một mục (của host), lựa chọn và
  focus được giữ; markup lệch thì render an toàn. Các bước đầy đủ: [Choice group › Hợp đồng SSR `choice-group@1`](../components/choice-group.md#hợp-đồng-ssr-choice-group1).

| Option | Ý nghĩa |
|---|---|
| `$name` | tên field. `''` → radio dùng tên nhóm riêng `{id}-group` + `form=""` (bàn phím vẫn là một nhóm, không bao giờ được gửi) |
| `$options` | danh sách `['value' => string\|int\|float, 'label' => string, 'hint'?, 'swatch'?, 'image'?, 'disabled'?, 'unavailable'?, 'unavailable_label'?]`. Sai (không phải mảng, `value` không chuẩn — xem dưới —, `label` không phải chuỗi hoặc rỗng sau khi bỏ khoảng trắng theo ECMAScript (`Td::JS_WS`: cả NBSP, U+2000–U+200A, U+3000, U+FEFF…), `value` trùng) → **bỏ** lựa chọn; `hint` / `unavailable_label` sai kiểu → bỏ khoá đó. `disabled` / `unavailable` chỉ nhận `true`. **Giới hạn** `Td::CHOICE_LIMITS` (= JS `CHOICE_LIMITS`): con số đầy đủ ở [Choice group › Giới hạn](../components/choice-group.md#1-lựa-chọn-options); vượt thì cắt hoặc từ chối lựa chọn đó. `value` chuẩn (`td__choice_value`): `int` / `float` hữu hạn → chuỗi như `String()` của JS (`5` → `"5"`, `1.5` → `"1.5"`; `INF` / `NAN` bị từ chối), chuỗi hợp lệ UTF-8, 1–200 code point, không ký tự điều khiển (kể cả `\r` `\n` `\t`), không trim |
| `swatch` | qua `Td::safeColor()` → thuộc tính `fill` của SVG (không phải inline style). Sai → không màu (ô trung tính) |
| `image` | qua `td__media_url()`: `https:` hoặc không scheme (tương đối, `/…`, `//…`). **`http:` bị từ chối** trừ khi site gọi `Td::allowHttpLinks(true)` (site chạy HTTP); trang thực tế HTTPS mà vẫn bật cờ → JS khi nhận markup từ chối ảnh đó → vẽ lại không ảnh. `data:` / `javascript:` / `blob:` / > 8 KiB → từ chối |
| `$value` | lựa chọn được chọn (`string` / `int`); không có trong `$options` → không chọn gì (ghi vào cảnh báo gộp) |
| `label`, `aria_label` | nhãn nhóm (tên của `role="radiogroup"`); `aria_label` khi không có `label` |
| `variant` | `'button'` (mặc định) \| `'swatch'` \| `'segmented'` (0.52.0: thanh viên thuốc, icon + nhãn — [Choice group › mục 7](../components/choice-group.md#7-thanh-chọn-segmented-0520)) |
| `size` | 0.52.0, chỉ `segmented`: `'sm'` \| `'md'` (mặc định) \| `'lg'`; khác → `md` |
| `icon_only` | 0.52.0, chỉ `segmented`: `true` → nhãn của lựa chọn **có icon** thành `td-sr-only` (vẫn là tên truy cập) |
| `stretch` | 0.53.1, chỉ `segmented`: `true` → attribute `stretch` trên host (thanh lấp cột; markup bên trong không đổi, không `stretch` → giống từng byte 0.53.0). Bố cục ở chỗ hẹp: [Choice group › Bố cục ở chỗ hẹp](../components/choice-group.md#bố-cục-ở-chỗ-hẹp-0531) |
| `columns` | 0.155.0, chỉ `segmented`: số nguyên `2`–`12` (hoặc chuỗi số tương ứng) → attribute `columns` trên host (các ô thành lưới N cột tự xuống hàng thay vì một hàng cuộn ngang; markup bên trong không đổi; khác / không có → giống từng byte lời gọi không có khoá). [Choice group › mục 7](../components/choice-group.md#7-thanh-chọn-segmented-0520) |
| option `icon` | 0.52.0: tên icon (`/^[a-z][a-z0-9-]{0,63}$/`, `Td::icon()` biết — core hoặc icon site đã đăng ký **ở cả PHP lẫn JS**); sai / không có → bỏ khoá (tính vào cảnh báo gộp), lựa chọn giữ. Chỉ in ở `segmented`; `segmented` không in `swatch` / `image`, `hint` chỉ là mô tả `td-sr-only` |
| `required`, `disabled` | trên host + mọi radio |
| `helper_text`, `error_text` | ghi chú / lỗi dưới nhóm (`aria-describedby` / `aria-invalid` trên radiogroup) |
| `id` | id của **host** (radio: `{id}-o0`, `{id}-o1`…; mặc định `td-{name}-{n}`, phần `{name}` bị cắt để cả id ≤ 100 ký tự — giữ tiền tố `td-` và hậu tố số duy nhất) |
| `class` | class thêm trên host |
| **Giới hạn nhóm** | `Td::CHOICE_LIMITS` (= JS `CHOICE_LIMITS`; con số ở [Choice group › Giới hạn](../components/choice-group.md#1-lựa-chọn-options)); chuỗi không hợp lệ UTF-8 cũng tính là vượt. `class` được chặn **trước** khi lọc token (chuỗi ≤ 1024 byte; mảng ≤ 64 phần tử, tổng ≤ 1024 byte). Vượt bất kỳ → **không in gì** (`''`) + **một** `E_USER_WARNING` cố định `td_choice_group: {n} group field(s) over the limits — nothing rendered` (chỉ số đếm) — kit không bao giờ in markup mà component sẽ từ chối khi nhận (preflight SSR chấp nhận đúng tới các giới hạn này) |

Ghi chú "Hết hàng" mặc định = `Td::CHOICE_LABELS['unavailable']` (= `TdChoiceGroup.messages.unavailable`) — là **trạng thái**:
site đổi chữ phía JS thì component tự áp lại khi nhận markup (không bị coi là lệch). Ghi chú riêng (`unavailable_label`) mang
`data-td-custom` và được giữ nguyên.

Cảnh báo: **tối đa một** `E_USER_WARNING` mỗi lần gọi, chỉ có số đếm — `td_choice_group: {n} option(s) dropped, {m}
field(s) ignored or shortened (…)` (+ "the selected value is not one of the options" khi `$value` không khớp) — không bao
giờ in giá trị. Server **vẫn phải** kiểm giá trị gửi lên thuộc tập lựa chọn
hợp lệ (và tồn kho) của sản phẩm.
