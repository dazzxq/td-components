[Tài liệu](../README.md) › [Tra cứu](README.md) › [Helper PHP](php-helpers.md) › nút, ô nhập, dropdown, switch / checkbox

<a id="php-helpers-controls"></a>
# Helper PHP: nút, ô nhập, dropdown, switch / checkbox

Tham số, markup, chế độ element và hợp đồng SSR của `td_button`, `td_link`, `td_field`, `td_dropdown`, `td_toggle`, `td_checkbox`, cùng gợi ý `helper_text` / `td_hint`. Mục lục các trang helper và bảng hàm: [Helper PHP](php-helpers.md). Cách cài và cấu hình: [Adapter PHP](../guides/php-adapter.md).

<a id="php-helpers-controls-td-button-va-td-link"></a>
## td_button và td_link

```php
<?= td_button('Lưu', ['type' => 'submit', 'variant' => 'primary', 'icon' => 'check']) ?>
<?= td_button('Xoá bộ', ['type' => 'submit', 'name' => 'action', 'value' => 'delete', 'variant' => 'ghost', 'size' => 'sm', 'icon' => 'trash']) ?>
<?= td_button('', ['icon' => 'menu', 'aria_label' => 'Mở menu', 'attrs' => ['aria-controls' => 'side', 'aria-expanded' => 'false']]) ?>
<?= td_button('Tải báo cáo', ['href' => '/reports/9.pdf', 'download' => 'bao-cao.pdf', 'icon' => 'download']) ?>
<?= td_link('Xem trang', $url, ['icon' => 'external-link', 'target' => '_blank']) ?>
```

| Option | Giá trị | Mặc định |
|---|---|---|
| `variant` | `primary` `secondary` `success` `danger` `info` `warning` `ghost` `plain` (0.69.0: nút chữ không padding cho hành động trong dòng chữ, xem [Button](../components/button.md#nút-plain--hành-động-dạng-chữ-trong-dòng-chữ-0690)) | `secondary` (giữ như 135; `<td-button>` mặc định `primary`) |
| `size` | `sm` `md` `lg` (`xs` → `sm`) | `md` |
| `icon` | tên icon registry (hoặc icon site đã `registerIcons`) | — |
| `icon_position` | `left` `right` | `left` |
| `type` | `button` `submit` `reset` (chỉ `<button>`) | `button` |
| `name`, `value` | nút submit gửi `name=value` khi nó là submitter (native) | — |
| `disabled` | `true` → `disabled` native (link: xem dưới) | — |
| `loading` | spinner hiện + `aria-busy="true"` `aria-disabled="true"` **và** `disabled` native (không có JS nên phải chặn submit lần hai bằng native) | — |
| `full_width` | `td-btn--full` | — |
| `density` | 0.160.0, **chỉ element mode**: `compact` \| `field` → attribute `density` trên host `<td-button>` ([Button](../components/button.md#mật-độ-nút-theo-từng-instance-density-01600), ADR 0059). Giá trị khác (kể cả `COMPACT`, `true`) và chế độ native: không in gì. `attrs` không đặt được `density` lên control | — |
| `aria_label` | tên truy cập (bắt buộc với nút chỉ có icon) | — |
| `tooltip` | `data-tooltip` (tooltip tự khởi tạo khi site import `@dazzxq/td-components/tooltip`) | — |
| `href` | có key này → in `<a class="td-btn …">` thay `<button>` | — |
| `target` | `_blank` `_self` `_parent` `_top` (khác → bỏ). `_blank` tự thêm `rel="noopener noreferrer"` | — |
| `download` | `true` → `download`; chuỗi → tên file (bỏ `/ \ : * ? " < > \|` và ký tự điều khiển, tối đa 200 ký tự) | — |
| `bare` | **chỉ `td_link`** (0.18.0): `true` → `<a>` thường, không class `td-btn…`, không span con của nút | — |

Bật bận lúc chạy (AJAX, submit) cho nút `td_button()` / `td_link()` in sẵn: dùng thẳng `setButtonBusy` / `runWithButton`
(0.96.0) trên nút đó, không cần option PHP nào — xem [Button: nút `.td-btn` thường](../components/button.md#nút-td-btn-thường-setbuttonbusy--runwithbutton-0960).

Markup (cấu trúc con giống `<td-button>`):

```html
<button class="td-btn td-btn--primary td-btn--md" type="submit">
  <span class="td-btn__icon" aria-hidden="true"><svg class="td-icon td-icon--s" data-icon="check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M20 6 9 17l-5-5"/></svg></span>
  <span class="td-btn__label">Lưu</span>
  <span class="td-btn__spinner td-spinner td-spinner--sm" aria-hidden="true" hidden><svg class="td-spinner__svg" viewBox="0 0 50 50" aria-hidden="true" focusable="false"><circle class="td-spinner__track" cx="25" cy="25" r="20"></circle><circle class="td-spinner__arc" cx="25" cy="25" r="20"></circle></svg></span>
</button>
```

**Nút dạng link** (`href`, cùng hợp đồng với `<td-button href>`):

- URL qua whitelist: `https:`, `mailto:`, `tel:`, đường dẫn tương đối, `#…`; `http:` **chỉ khi** site gọi
  `Td::allowHttpLinks(true)` (mặc định không cho hạ HTTPS → HTTP). Scheme khác (`javascript:`, `data:`, `vbscript:`,
  `blob:`, `file:`…) → **không in `href`**, link thành **disabled** (`role="link"`, `aria-disabled="true"`,
  `tabindex="-1"`).
- `disabled` → không có `href`, `aria-disabled="true"`, `tabindex="-1"` (ra khỏi thứ tự Tab); td.css tô như nút
  disabled.
- `loading` → không có `href`, `aria-busy="true"`, `aria-disabled="true"`, `tabindex="0"` (vẫn focus được), spinner hiện.
- `type`, `name`, `value` không áp cho link.

`td_link($label, $href, $opts)` = `td_button($label, $opts + href)` với `variant` mặc định **`ghost`** (link trông như
nút trong suốt chữ màu accent). Muốn link trông như nút đặc: `td_link('Cuộn mới', '/admin/rolls/new',
['variant' => 'primary', 'icon' => 'plus'])`.

**Link không mang kiểu nút** (`'bare' => true`, 0.18.0 — chỉ cho `td_link`): in `<a>` với **chỉ** class của site,
nội dung là nhãn đã escape, không `td-btn…`, không icon/spinner. Vẫn qua cùng whitelist URL, `target` (+ `rel`),
`download`, `disabled` (URL bị chặn / `disabled` → không `href`, `aria-disabled`); `variant`, `size`, `full_width`,
`icon`, `loading` bị bỏ qua.

```php
<?= td_link('Tài liệu', '/docs', ['bare' => true, 'class' => 'nav-link']) ?>
<!-- <a class="nav-link" href="/docs">Tài liệu</a> -->
```

### Chế độ element: SSR + hydrate tại chỗ (0.25.0)

Lý do có chế độ element và quyết định kiến trúc ([ADR 0012](../internal/decisions/0012-ssr-hydration.md)): [Vì sao có chế độ element](../concepts/php-adapter-model.md#php-adapter-model-element-mode).

**Bật thế nào — tự chọn (opt-in), mặc định vẫn native như cũ:**

| Toàn cục `ssr_elements` (`Td::configure`) | Option `element` của lần gọi | Kết quả |
|---|---|---|
| `false` (mặc định) | không truyền | native (như trước 0.25.0, từng byte) |
| `false` | `false` | native |
| `false` | `true` | **element** |
| `true` | không truyền | **element** |
| `true` | `false` | native |
| `true` | `true` | **element** |

`td_link(…, ['bare' => true])` **không bao giờ** in element (không có hợp đồng component). Bảng trên áp y hệt cho
`td_field` ([chi tiết](#td_field-ở-chế-độ-element-0260)), `td_toggle` và `td_checkbox`
([chi tiết](#td_toggle--td_checkbox-ở-chế-độ-element-0260)) từ 0.26.0, và `td_dropdown`
([chi tiết](#td_dropdown-ở-chế-độ-element-vỏ-không-xô-lệch-0260)) cũng từ 0.26.0, và `td_otp_input`
([chi tiết](php-helpers-inputs.md#td_otp_input-0270)) từ 0.27.0. `td_empty` và `td_copy` (0.27.0) thì **luôn** in element (component không
có dạng native; option `element` / `ssr_elements` không đổi gì).

```php
<?= td_button('Lưu', ['type' => 'submit', 'name' => 'action', 'value' => 'save', 'variant' => 'primary', 'icon' => 'check', 'element' => true]) ?>
```

```html
<td-button data-td-ssr="button@1" variant="primary" size="md" icon="check" label="Lưu" type="submit" name="action" value="save">
  <button class="td-btn td-btn--primary td-btn--md" type="submit" name="action" value="save">
    <span class="td-btn__icon" data-td-icon="check" data-td-icon-size="s" aria-hidden="true"><svg class="td-icon td-icon--s" data-icon="check" …>…</svg></span>
    <span class="td-btn__label">Lưu</span>
    <span class="td-btn__spinner td-spinner td-spinner--sm" aria-hidden="true" hidden>…</span>
  </button>
</td-button>
```

(Thực tế in liền một dòng, không khoảng trắng giữa thẻ.) Control bên trong **đúng từng thuộc tính** với cái
`<td-button>` tự render — có test fixture chung PHP ↔ JS chạy trên Chromium, Firefox và WebKit.

**Bảng chiếu option → host ↔ control:**

| Option PHP | Host `<td-button>` | Control `<button>` / `<a>` (chạy khi chưa có JS) |
|---|---|---|
| `$label` | `label` (chỉ khi khác rỗng) | text của `.td-btn__label` |
| `variant` / `size` / `full_width` | `variant` / `size` / `full-width` — **luôn in** `variant` và `size` (mặc định PHP `secondary` ≠ JS `primary`) | class `td-btn--{variant}` `td-btn--{size}` `td-btn--full` |
| `icon` / `icon_position` | `icon` (chỉ khi icon có trong registry) / `icon-position="right"` | `span.td-btn__icon[data-td-icon][data-td-icon-size="s"]` có sẵn SVG |
| `type` (nút) | `type` (luôn in) | `type` |
| `name` / `value` (nút) | `name` / `value` | `name` / `value` (submitter) |
| `disabled` | `disabled` | nút: `disabled` native · link: không `href` + `tabindex="-1"` + `role="link"` + `aria-disabled` |
| `loading` | `loading` | như native: nút `disabled` + `aria-busy` + `aria-disabled`, link không `href`; spinner hiện |
| `aria_label` | `aria-label` | `aria-label` |
| `tooltip` | — | `data-tooltip` |
| `href` / `target` / `download` (link) | `href` (đã lọc; URL bị chặn → `href=""`, link trơ) / `target` / `download` | `href` (đã lọc) / `target` + `rel` / `download` |
| `id` | `id` (API của component) | — |
| `class` | `class` (của site) | — (control chỉ mang class kit) |
| `attrs` | — | lên control (cùng allowlist). **Element mode giữ chỗ mọi tên component sở hữu** kể cả khi option tương ứng tắt: `class`, `type`, `id`, `name`, `value`, `disabled`, `aria-busy`, `aria-disabled`, `aria-label`, `data-tooltip`, `href`, `target`, `rel`, `download` (+ `role` / `tabindex` khi link đang trơ) → bị bỏ khỏi `attrs`, để trạng thái trước và sau hydrate luôn như nhau (ví dụ `attrs['disabled' => true]` không còn khoá nút). `tabindex` / `role` trên link đang bật là pass-through thật: giữ khi hydrate và được khôi phục khi `loading` / `disabled` tắt. Native mode không đổi |
| `attrs` có `aria-label` / `aria-pressed` / `aria-expanded` / `aria-haspopup` / `aria-controls` | **nâng lên host** (component chuyển xuống control khi có JS) | vẫn in trên control (cho lúc chưa có JS) |
| — | `data-td-ssr="button@1"` (dấu hợp đồng; component gỡ sau khi nhận) | — |

**Hành vi khi chưa có JS** (module chưa tải / bị chặn): control native chạy đầy đủ — nút submit gửi `name=value`,
link điều hướng, nút `loading` bị `disabled` native (không submit lần hai). **Sau khi hydrate**, nút `loading`
chuyển sang hợp đồng JS hiện có: `aria-busy` + `aria-disabled`, vẫn focus được, click bị chặn, **không** còn
`disabled` native — giống hệt `<td-button loading>` viết tay.

**Khi nào component từ chối nhận markup (và render lại như cũ):** dấu sai, cấu trúc lạ hoặc thuộc tính cấu trúc trên
host không khớp control (ví dụ script của site đổi `variant` trước khi module tải → nút render lại đúng `variant` mới);
thuộc tính trạng thái thì áp tại chỗ. Điều kiện nhận (`canHydrate()`) và danh sách trạng thái áp tại chỗ:
xem [Hợp đồng SSR `button@1`](../components/button.md#hợp-đồng-ssr-button1--hydrate-tại-chỗ-0250). Hai trường hợp biên đã biết render lại: nhãn rỗng mà không có icon + `aria_label`
(JS hiện chữ mặc định "Button"), và icon không có trong registry kèm nhãn rỗng.

**Hydrate chỉ tin markup do helper của kit sinh ra** (đừng tự dựng `data-td-ssr` bằng tay): allowlist attribute và cơ chế kiểm lại ở [Hydrate chỉ tin markup của helper](../concepts/php-adapter-model.md#php-adapter-model-hydrate-trust).

**Lưu ý khi chuyển sang element mode:**

- `id` và `class` nằm trên **host** chứ không trên `<button>` — CSS / JS của site đang nhắm `#id` / `.class` vào
  thẳng nút cần đổi sang `#id > .td-btn` hoặc dùng API component (`document.getElementById('save').run(…)`).
- `Td::allowHttpLinks(true)` cho phép `http:` ở PHP, nhưng component trên trang HTTPS vẫn bỏ `href` `http:` khi hydrate
  (link thành trơ) — như `<td-button href>` viết tay.
- Nạp `@dazzxq/td-components/button` (qua import map) mới có hydrate; nên thêm
  [`Td::modulePreloads(['button'])`](../guides/php-adapter.md#thứ-tự-nạp-và-tdmodulepreloads-0250).

<a id="php-helpers-controls-td-field"></a>
## td_field

```php
<?= td_field('username', '', ['label' => 'Tên đăng nhập', 'autocomplete' => 'username', 'required' => true, 'autofocus' => true]) ?>
<?= td_field('password', '', ['label' => 'Mật khẩu', 'type' => 'password', 'autocomplete' => 'current-password', 'required' => true]) ?>
<?= td_field('story', $story, ['label' => 'Câu chuyện', 'type' => 'textarea', 'rows' => 8, 'max_length' => 20000, 'hint' => 'văn bản thuần']) ?>
<?= td_field('b_month', '', ['label' => 'Tháng', 'type' => 'month']) ?>
<?= td_field('email', $old['email'] ?? '', ['label' => 'Email', 'type' => 'email', 'error' => $errors['email'] ?? '']) ?>
```

| Option | Ý nghĩa |
|---|---|
| `label` | nhãn (`label.td-field__label[for]`); `required` thêm dấu `*` |
| `type` | `text` `password` `email` `number` `date` `month` `datetime-local` `time` `search` `url` `tel` `textarea` (khác → `text`). Là type **native** thật (email/url/number được trình duyệt validate) |
| `size` | `sm` `md` `lg` (mặc định `md`) |
| `placeholder`, `required`, `disabled`, `readonly` | như native (`required` thêm `aria-required="true"`) |
| `max_length` (hoặc `maxlength`), `minlength`, `pattern`, `min`, `max`, `step` | ràng buộc native |
| `rows` | số dòng textarea (mặc định 3) |
| `hint` | ghi chú dưới ô (`.td-field__note`, nối vào `aria-describedby`) |
| `error` | lỗi từ server: `span.td-field-error` + `aria-invalid="true"` + `aria-errormessage` + `aria-describedby` |
| `autocomplete` | token list `[a-z0-9 -]` (ví dụ `current-password`, `new-password`, `username`, `one-time-code`); khác → bỏ |
| `inputmode` | `none` `text` `decimal` `numeric` `tel` `search` `email` `url` |
| `enterkeyhint` | `enter` `done` `go` `next` `previous` `search` `send` |
| `autocapitalize` | `off` `none` `on` `sentences` `words` `characters` |
| `spellcheck` | `true` / `false` |
| `autofocus` | `true` → attribute `autofocus` |
| `id` | id của wrapper; control = `{id}-control`, nhãn `{id}-label`, ghi chú `{id}-note`, lỗi `{id}-error` |
| `class` | class thêm: native trên gốc `.td-field`, element mode trên host (cả hai là nơi site đặt `--td-field-inline-size`, xem [Bề rộng cố định](../components/input-field.md#bề-rộng-cố-định---td-field-inline-size-01550)) |
| `full_width` | 0.153.0: truthy → element mode: host `<td-input-field full-width>`; native: class `td-field--full` trên gốc `.td-field`. Chỉ CSS: field lấp hết hàng flex / ô grid ([Field vừa hàng](../components/input-field.md#field-vừa-hàng-full-width-01530)). Không truyền → markup y hệt cũ; `wrap_attrs` không đặt được attribute này |
| `attrs` | attribute thêm trên **control** |
| `wrap_attrs` | 0.145.0: mảng attribute thêm trên **wrapper** (native: `div.td-field`; element mode: host `<td-input-field>`) để site móc hook (`data-*`, `aria-*`) mà không cần thêm một `div`. Cùng danh sách tên cho phép và cách escape như `attrs` (không `on*`, `style`, tên URL); `id` / `class` (dùng option), `data-td-*` và — element mode — mọi tên component đọc từ host (`type`, `value`, `label`, `error-text`, `field-id`, `aria-label`…) bị bỏ. Không phải mảng → bỏ qua. Không dùng → markup giống từng byte |
| `prefix`, `suffix` | 0.55.0: chữ trang trí trước / sau giá trị (`https://`, `mAh`, `đ`) — escape. Control vào `div.td-field__box`, wrapper thêm `td-field--affix`, mỗi bên một `span.td-field__affix--{prefix\|suffix}[aria-hidden]` |
| `prefix_icon`, `suffix_icon` | 0.55.0: tên icon registry (`Td::icon`; tên lạ → ô rỗng), ở mép ngoài của bên đó, SVG inline sẵn |
| `unit_label` | 0.55.0: chữ đơn vị đọc to (mặc định `suffix`, rồi `prefix`), in `span#{id}-unit[hidden]` và đứng **đầu** `aria-describedby` |
| `label_mode` | 0.58.0: `'top'` (mặc định) \| `'floating'` — [nhãn nổi](../components/input-field.md#nhãn-nổi--label-modefloating-0580). Cần `label` (không có → như `top`); giá trị khác → `top`, im lặng. Cấu trúc DOM (thứ tự control / label, các class `td-field--floating` / `--always-float` / `--ph-label` và điều kiện của từng class) và luật `placeholder`: [input-field.md › Cấu trúc DOM & class](../components/input-field.md#cấu-trúc-dom--class), [Nhãn nổi](../components/input-field.md#nhãn-nổi--label-modefloating-0580). Chế độ element: host thêm `label-mode="floating"` |
| `revealable` | 0.115.0: `true` + `type` `password` + chế độ element → host `revealable` + nút hiện / ẩn mật khẩu `button.td-field__reveal` trong `div.td-field__box` (trạng thái ẩn, icon `eye` inline, ẩn bằng `td.css` tới khi module nạp) — [Hiện / ẩn mật khẩu](../components/input-field.md#hiện--ẩn-mật-khẩu-revealable-01150). Chế độ native và type khác: bỏ qua (không JS thì nút không làm gì) |

Affix (0.55.0) chỉ cho `type` `text` `search` `email` `url` `tel` `password` `number`; type khác → bỏ + một `E_USER_WARNING`
(chỉ tên option). Không dùng option affix → markup giống từng byte 0.54. Nút hiện mật khẩu chuẩn: `revealable` (0.115.0,
ở trên). Phần tử giàu khác (nút tự dựng…) **không** đi
qua PHP: viết `<button slot="suffix">` trong `<td-input-field>` (JS / markup tay — [Input field](../components/input-field.md#tiền-tố--hậu-tố-chữ-icon-phần-tử-của-trang-0550)).

```php
<?= td_field('site', '', ['label' => 'Website', 'prefix' => 'https://', 'suffix' => '.vn']) ?>
<?= td_field('q', '', ['label' => 'Tìm sản phẩm', 'type' => 'search', 'prefix_icon' => 'search', 'element' => true]) ?>
<?= td_field('price', $price, ['label' => 'Giá', 'suffix' => 'đ', 'unit_label' => 'đồng']) ?>
```

Nhãn nổi (0.58.0): trạng thái nổi / nằm là CSS thuần nên chạy khi chưa có JS và giống hệt sau khi module nạp. Không dùng
`label_mode` (hoặc `'top'`) → markup giống từng byte 0.57.

```php
<?= td_field('full_name', '', ['label' => 'Họ tên', 'label_mode' => 'floating', 'required' => true]) ?>
<?= td_field('phone', '', ['label' => 'Điện thoại', 'label_mode' => 'floating', 'type' => 'tel', 'placeholder' => 'vd: 0901 234 567', 'element' => true]) ?>
```

Sáu thuộc tính `autocomplete` … `autofocus` truyền qua `attrs` (kiểu 135: `'attrs' => ['inputmode' => 'numeric']`)
cũng đi qua cùng whitelist; option cùng tên thắng `attrs`.

Markup (khớp hợp đồng `<td-input-field>`, không có bộ đếm vì không có JS):

```html
<div class="td-field td-field--md" id="f-password-2">
  <label class="td-field__label" id="f-password-2-label" for="f-password-2-control">Mật khẩu<span class="td-field__required" aria-hidden="true"> *</span></label>
  <input type="password" class="td-field__control" id="f-password-2-control" name="password" required aria-required="true" autocomplete="current-password" value="">
  <div class="td-field__footer" hidden><div class="td-field__note" id="f-password-2-note" hidden></div></div>
</div>
```

Lỗi validate sau POST (không AJAX): render lại với `value` cũ và `error`. Muốn lỗi hiện/ẩn động phía client, dùng
`TdFormValidation` (nó xử lý cả control native — xem [Form validation](../components/form-validation.md)) hoặc
`<td-input-field>`.

Đừng echo lại mật khẩu vào `value` sau POST.

### td_field ở chế độ element (0.26.0)

Bật như [chế độ element của nút](#chế-độ-element-ssr--hydrate-tại-chỗ-0250): `'element' => true` từng lần gọi, hoặc
`Td::configure(…, ['ssr_elements' => true])` (lần gọi truyền `'element' => false` thì vẫn native). Mặc định **không
đổi**: native từng byte như 0.25. Helper in host `<td-input-field data-td-ssr="input-field@1">` chứa **đúng cây
`.td-field` mà `<td-input-field>` tự render** (nhãn + dấu `*`, control, footer có ghi chú / lỗi / **bộ đếm** nếu có
`max_length`) — không còn ô trống rồi nhảy khi module `@dazzxq/td-components/input-field` tải muộn (trang đăng nhập
của 135). Không có JS: control native vẫn submit, validate (`required`, `pattern`, `type=email`…), trình quản lý mật
khẩu thấy `autocomplete`.

```php
<?= td_field('email', '', ['label' => 'Email', 'type' => 'email', 'autocomplete' => 'email', 'required' => true, 'id' => 'login-email', 'hint' => 'Email công ty', 'element' => true]) ?>
```

```html
<td-input-field data-td-ssr="input-field@1" id="login-email-host" type="email" size="md" name="email" label="Email" helper-text="Email công ty" required field-id="login-email" autocomplete="email">
  <div class="td-field td-field--md">
    <label class="td-field__label" id="login-email-host-label" for="login-email">Email<span class="td-field__required" aria-hidden="true"> *</span></label>
    <input type="email" class="td-field__control" id="login-email" name="email" required aria-required="true" autocomplete="email" aria-describedby="login-email-host-note" value="">
    <div class="td-field__footer"><div class="td-field__note" id="login-email-host-note">Email công ty</div></div>
  </div>
</td-input-field>
```

**Id (hợp đồng trợ năng, ADR 0012 mục 9):**

| Trường hợp | Control (`input` / `textarea`) | Host `<td-input-field>` | Nhãn / ghi chú / bộ đếm / lỗi |
|---|---|---|---|
| Có `id` (`'id' => 'login-email'`) | `id="login-email"` (= thuộc tính `field-id` của host) — `<label for="login-email">` của site trỏ đúng **trước và sau** JS | `id="login-email-host"` | `login-email-host-label` / `-note` / `-counter` / `-error` |
| Không `id` | `{host}-control` (mặc định của component) | `td-{name đã làm sạch}-{n}` (bộ đếm trong request, ví dụ `td-email-3`) | `{host}-label` … |

Khác native mode: ở native `id` là id **wrapper** và control là `{id}-control`; ở element mode `id` là id **control**.
Không có id trùng trong trang (có test).

**Bảng chiếu option → host ↔ control:**

| Option PHP | Host | Control (chạy khi chưa có JS) | Sau hydrate |
|---|---|---|---|
| `$name` / `$value` | `name` / `value` (khi khác rỗng) | `name` / `value` | control **mất `name`** (host gửi qua ElementInternals → FormData đúng **một** mục, cả tên `x[]`) |
| `type` | `type` (luôn in) | type **native** (`email` / `url` / `number` thật — bàn phím + validate khi chưa JS) | `email` / `url` / `number` → `type="text"` + `inputmode` (`email` / `url` / `decimal`) **trên cùng node**, như component render; type khác giữ nguyên |
| `size` | `size` (luôn in) | class `td-field--{size}` | — |
| `label` | `label` | `label.td-field__label` (+ `span.td-field__required` khi `required`) | giữ nguyên |
| `placeholder`, `disabled`, `readonly` | cùng tên | cùng tên | component tự đặt lại như bình thường |
| `required` | `required` | `required` + `aria-required` | `required` gỡ (host báo `valueMissing`), `aria-required` giữ |
| `max_length` / `maxlength` | `max-length` | `maxlength` + **bộ đếm** `.td-field__counter` (`n/max ký tự`, `data-state="limit"` khi đủ) | giữ (component cũng in) |
| `counter => 'off'` (0.158.0, đúng chuỗi `off`; cần `max_length`) | `counter="off"` | `maxlength` giữ, **không** in bộ đếm / id bộ đếm trong `aria-describedby`; `.td-field__footer` `hidden` khi không có gợi ý / lỗi | giữ (component cũng không vẽ bộ đếm) |
| `minlength`, `pattern` | cùng tên | cùng tên (validate native) | gỡ (host tự kiểm `tooShort` / `patternMismatch`) |
| `min` / `max` / `step` | cùng tên | cùng tên | giữ đúng tập component vẫn đặt: `date` → `min` `max`; `month` / `datetime-local` / `time` → `min` `max` `step`; type khác → gỡ (host tự kiểm range / step) |
| `rows` (textarea) | `rows` (luôn in, mặc định `3` của PHP) | `rows` | giữ |
| `hint` | `helper-text` | `.td-field__note` + `aria-describedby` | giữ |
| `error` | `error-text` | `span.td-field-error` + `aria-invalid` + `aria-errormessage` | component nhận đúng nút lỗi đó (không tạo thêm) |
| `autocomplete`, `inputmode`, `enterkeyhint`, `autocapitalize`, `spellcheck` | cùng tên | cùng tên | giữ (component chuyển tiếp từ host) |
| `autofocus` | `autofocus` | `autofocus` | gỡ (component tự focus một lần nếu chưa có gì focus) |
| `id` | `{id}-host` + `field-id="{id}"` | `id` | giữ |
| `class` | `class` | — | — |
| `attrs` | `aria-label` trong `attrs` **nâng lên host** | các attribute còn lại (cùng allowlist). **Giữ chỗ** mọi tên component sở hữu, không phân biệt hoa thường: `class` `type` `id` `name` `value` `placeholder` `required` `aria-required` `disabled` `readonly` `maxlength` `minlength` `pattern` `min` `max` `step` `rows` `aria-describedby` `aria-invalid` `aria-errormessage` `aria-label` `aria-labelledby` + 6 thuộc tính gợi ý nhập (đi qua option) + mọi `data-td-*` → bị bỏ | pass-through giữ nguyên |
| — | `data-td-ssr="input-field@1"` (component gỡ sau khi nhận) | — | — |

`type => 'contenteditable'` không có ở helper (không có control native tương ứng) — không có chế độ element.

**Hydrate làm gì (theo thứ tự, ADR 0012 mục 3–4):** (1) chụp state sống của control: chữ người dùng đã gõ **trước**
khi module tải, vùng chọn nếu đang focus; `el.value = …` gán từ script **trước** define thắng chữ đã gõ; (2) đổi
`type` trên cùng node nếu cần, chỉ ghi lại `value` khi bắt buộc (rồi trả lại vùng chọn); (3) khởi tạo
ElementInternals (giá trị + validity) **trước**; (4) rồi mới gỡ `name` + ràng buộc nằm ngoài tập trên; (5) `<label
for="{id control}">` **nằm ngoài** host chuyển `for` sang host (bấm vẫn focus đúng control); nhãn nội bộ giữ nguyên.
Không phát `input` / `change`. `form.reset()` về **giá trị mặc định native** (`value` PHP in ra), không về chữ lúc
nâng cấp.

**Khi markup không khớp** (script đổi `label` / `type` / `size`… trước khi module tải, markup bị sửa, attribute ngoài
allowlist như `onclick`, `style`, `form`, `formaction`, control thừa, dấu sai schema, hoặc `name` / ràng buộc /
`disabled` của control khác host): component **render an toàn ngay** và trả lại chữ đã gõ, vùng chọn và — nếu người
dùng đang ở trong ô — focus vào control mới (toggle / checkbox: giữ `checked` / `indeterminate`). Không phát event,
không có giai đoạn "hoãn tới blur" (đã bỏ sau review v0.26, ADR 0012 mục 5).

<a id="php-helpers-controls-td-field-label"></a>
## td_field_label

Nhãn `.td-field__label` đứng riêng, cho control mà kit không in (control ghép, nhóm ô nhập, widget của site) — đúng markup nhãn `td_field()` in, không wrapper, không CSS riêng. Đừng viết tay `class="td-field__label"`.

```php
<?= td_field_label('Địa chỉ giao hàng', ['id' => 'addr-label', 'required' => true]) ?>
<div role="group" aria-labelledby="addr-label"><?= td_field('street', '', ['id' => 'street']) ?>…</div>

<?= td_field_label('Số điện thoại', ['for' => 'phone-control']) ?>   <!-- <label class="td-field__label" for="phone-control"> -->
```

| Option | Ý nghĩa |
|---|---|
| `for` | id của control được gắn nhãn (không có khoảng trắng) → `label.td-field__label[for]`. Không có `for` → `span.td-field__label` (nhãn của một **nhóm**: đặt `aria-labelledby` = id của nhãn trên nhóm) |
| `id` | id của nhãn. `span` luôn có id: giá trị này, không thì `f-label-{n}` sinh theo request. 0.164.0: `false` → không in id (span hay label; markup trong `<template>` / hàng `td-repeater` nhân bản nhiều lần — đặt tên nhóm cách khác) |
| `aria_hidden` | 0.164.0: `true` → `aria-hidden="true"` trên nhãn (nhãn chỉ để nhìn, control đã có tên bằng cách khác) |
| `required` | thêm `span.td-field__required` " *" (`aria-hidden`), như `td_field` |
| `class` | class phụ (chỉ token hợp lệ; token lạ bị bỏ) |

Chữ nhãn được escape (luôn là text). Lỗi / ghi chú bằng JS cho field không có host: [`setFieldError`](../components/input-field.md#input-field-hostless-error).

<a id="php-helpers-controls-td-dropdown"></a>
## td_dropdown

```php
<?= td_dropdown('film_id', $films, $roll['film_id'] ?? '', ['label' => 'Film', 'placeholder' => '— chưa chọn —']) ?>
<?= td_dropdown('role', ['user' => 'Người dùng', 'admin' => 'Quản trị'], 'user', ['label' => 'Vai trò', 'required' => true]) ?>
<?= td_dropdown('size', [
    ['value' => 's', 'label' => 'Nhỏ'],
    ['value' => 'xl', 'label' => 'Rất lớn (hết hàng)', 'disabled' => true],
], 's', ['label' => 'Cỡ']) ?>
```

`$options`: `value => label`, hoặc danh sách `['value' => …, 'label' => …, 'disabled' => bool]`. `$value` được so sánh
dạng chuỗi với value của option; khớp → `selected`.
`swatch` (0.82.0, tuỳ chọn, trong dạng danh sách): một màu CSS → `data-swatch="…"` (đã escape) trên `<option>`, qua
`Td::safeColor` (cùng cổng với `td_choice_group`; sai → không in). Khi JS nạp, component vẽ chấm màu trước nhãn;
không JS thì select native không đổi. `td_multiselect` nhận `swatch` y như vậy.
`image` (0.95.0, tuỳ chọn, trong dạng danh sách): URL ảnh → `data-image="…"` trên `<option>`, qua `td__media_url` (`https:` /
không scheme; `http:` chỉ khi `Td::allowHttpLinks(true)`; bị từ chối → không in) — cùng cổng với ảnh của `td_choice_group`.
Khi JS nạp, component vẽ ảnh 32px đầu mỗi dòng menu và trên trigger cho option đang chọn.

| Option | Ý nghĩa |
|---|---|
| `label` | nhãn: in `<label for="{id}-select">` cho bản không JS **và** attribute `label` trên host (component tự vẽ nhãn khi upgrade) |
| `placeholder` | thêm `<option value="">placeholder</option>` đầu tiên (được phép để trống) + attribute `placeholder` trên host; không có placeholder → `allow-clear="false"` |
| `searchable` | không truyền / `null` → tự bật khi > 8 option. **Tắt**: `false`, `0` và chuỗi `'false'` `'0'` `'off'` `'no'` `''` (bỏ khoảng trắng, không phân biệt hoa thường — 0.18.0, tiện khi giá trị đến từ config/DB). Mọi giá trị khác theo truthiness của PHP (`true`, `1`, `'1'`, `'true'`, `'yes'`, `'on'`… → bật) |
| `required`, `disabled`, `aria_label` | đặt trên `<select>` (component lấy lại khi upgrade) |
| `id` | id host; select = `{id}-select` |
| `create_label` | (0.22.0) chuỗi → attribute `create-label` trên host (escape như mọi attribute): dòng "Thêm mới" cố định ở đáy menu, phát event `create` với `{ query }`. Chỉ có khi JS đã nạp. Rỗng / không truyền / không phải chuỗi-số → không in. Không đặt được qua `attrs` (không nằm trong allowlist) |
| `label_position` | 0.152.0: `'inline'` → attribute `label-position="inline"` trên host (nhãn cùng hàng với trigger, chỉ CSS, cả vỏ native lẫn element; xem [Dropdown](../components/dropdown.md#nhãn-cùng-hàng-label-positioninline-01520)). Giá trị khác / không phải chuỗi → không in, markup giống hệt bản cũ; không đặt được qua `attrs` ở chế độ element |
| `class`, `attrs` | trên host `<td-dropdown>` |
| `full_width` | 0.153.0: truthy → host `<td-dropdown full-width>`. Chỉ CSS: host lấp hết hàng flex / ô grid ([Field vừa hàng](../components/input-field.md#field-vừa-hàng-full-width-01530)). Không truyền → markup y hệt cũ; `attrs` không đặt được attribute này |
| `error` | 0.145.0: lỗi từ server (chuỗi không rỗng, escape): host `error-text`; `<select>` thêm `aria-invalid="true"` + `aria-errormessage="{id}-error"`; `aria-describedby` = token của site + id ghi chú (chỉ khi không có lỗi) + `{id}-error`. Sau select: ghi chú `helper_text` (`hidden` khi có lỗi) rồi `span.td-field-error#{id}-error[data-for="{id}"]` — đúng cây component tự vẽ. Không phải chuỗi (mảng, `true`, rỗng) → bỏ qua |
| `select_attrs` | 0.145.0: mảng attribute thêm trên **`<select>` native** (`attrs` vẫn lên host). Cùng danh sách tên cho phép và cách escape như `attrs`; `class` `id` `name` `required` `disabled` `size` `multiple` `aria-label` `aria-labelledby` `aria-invalid` `aria-errormessage` và `data-td-*` bị bỏ (tên cho select: option `aria_label`). `aria-describedby` của site được giữ và đứng **trước** id của kit. Component gỡ select khi nâng cấp nên attribute này chỉ có tác dụng trước upgrade / không JS |

Markup:

```html
<td-dropdown id="dd-role-3" name="role" label="Vai trò" searchable="false" allow-clear="false">
  <label class="td-field__label" for="dd-role-3-select">Vai trò<span class="td-field__required" aria-hidden="true"> *</span></label>
  <select id="dd-role-3-select" name="role" required>
    <option value="user" selected>Người dùng</option><option value="admin">Quản trị</option>
  </select>
</td-dropdown>
```

- **Không JS**: `<td-dropdown>` chỉ là thẻ lạ `display: block`; select native chạy, submit `role=user`.
- **Nạp `@dazzxq/td-components/dropdown`**: component đọc `<option>` thành `options`, lấy lựa chọn **sống** của select
  (kể cả khi người dùng đã đổi trước khi JS tới), lấy `name`/`required`/`disabled` từ select, rồi gỡ select (component
  form-associated thay nó — không submit trùng). Giá trị khi reset form = option `selected` trong HTML. `required` nằm trên select, **không** trên host. Từ 0.92.0 `name` có trên **cả** host lẫn select (form tách rời / clone
  tìm được `td-dropdown[name]` trước nâng cấp); sau nâng cấp select bị gỡ và host form-associated gửi đúng một giá trị,
  nên vẫn không trùng. Chi tiết: [Dropdown](../components/dropdown.md).
- Option `value=""` **đứng đầu** (placeholder của `td_dropdown`) **không** thành mục sau upgrade: nó thành
  `placeholder` của component và trạng thái "chưa chọn" (không gửi giá trị, `required` báo thiếu). Chỉ option
  `value=""` **không đứng đầu** mới là một mục chọn được (gửi `''`, thoả `required` — như `<select>` native). Nút
  "Không chọn" (`allow-clear`) xoá hẳn lựa chọn.
- Không cần khối JSON `options` + script gán `el.options` như cách cũ.
- **Thêm mục mới ngay trong dropdown** (0.22.0): `create_label` in `create-label` lên host; JS của trang nghe event
  `create` (mở modal thêm mới, lưu, rồi `dd.options = [...]` + `dd.setValue(id)` — `setValue` không phát `change`).
  Bỏ cách tạm option giả `__new__` + nghe `change`: dòng tạo không bao giờ là giá trị nên không lẫn vào submit /
  `required`. Ví dụ đầy đủ: [Dropdown — mục 10](../components/dropdown.md#10-dòng--thêm-mới-ở-cuối-menu-create-label-0220).

```php
<?= td_dropdown('film_id', $films, $roll['film_id'] ?? '', ['label' => 'Film', 'create_label' => 'Thêm film mới']) ?>
```

### td_dropdown ở chế độ element: vỏ không xô lệch (0.26.0)

Native mode: khung hình đầu là `<select>` mặc định của trình duyệt (cao / viền / font khác), JS tải xong thì nhảy sang
trigger → trang xô lệch. Element mode (bật như [nút](#chế-độ-element-ssr--hydrate-tại-chỗ-0250): `'element' => true`
từng lần gọi hoặc `Td::configure(…, ['ssr_elements' => true])`; `'element' => false` giữ native) in **đúng markup
native** cộng hai thứ:

```html
<td-dropdown data-td-ssr="dropdown@1" id="dd-role-3" name="role" label="Vai trò" searchable="false" allow-clear="false">
  <label class="td-field__label" for="dd-role-3-select">Vai trò<span class="td-field__required" aria-hidden="true"> *</span></label>
  <select class="td-dropdown__native" id="dd-role-3-select" name="role" required>…</select>
</td-dropdown>
```

- Dáng của select (đúng hộp + chevron của trigger, vẽ bằng CSS, không ảnh), việc hoãn nâng cấp khi select đang focus và
  dấu `data-td-ssr` lệch phiên bản: hợp đồng đầy đủ ở [Dropdown — mục 9](../components/dropdown.md#9-nâng-cấp-từ-select-native-ssr--không-js).
- **`name` ở cả host và select (0.92.0)**: host `<td-dropdown name="…">` mang `name` ngay từ server (cả chế độ native),
  nên `form.querySelector('td-dropdown[name="x"]')` tìm thấy trên form tách rời / clone từ `<template>` trước khi
  nâng cấp. Sau nâng cấp DOM không đổi (JS vốn chép đúng giá trị này lên host). `attrs` không đặt / không lặp được `name`.
  Cùng quy tắc cho `td_multiselect` (element mode, `<td-chip-input>`) và `td_tree_select`.
- **Không JS**: y như native (chọn, submit, `required` chặn submit, nhãn ngoài `<label for="{id}-select">`).
- **`attrs` ở element mode**: không đặt được tên component đọc từ host (`required`, `disabled`, `name`, `value`,
  `label`, `placeholder`, `searchable`, `allow-clear`, `create-label`, `aria-label`, `aria-labelledby`, `value-key`, `label-key`,
  `max-height`, `error-text`, `helper-text`, `id`, `class` — không phân biệt hoa thường) và `data-td-*` — dùng option tương ứng.
  `attrs['aria-label']` (khi không có option `aria_label`) đặt lên **select** (component chuyển lên host khi nâng cấp).
  Native mode giữ nguyên như cũ.
- Id không đổi so với native: host = `id` (hoặc `dd-{name}-{n}`), select = `{id}-select`.

<a id="php-helpers-controls-td-toggle-va-td-checkbox"></a>
## td_toggle và td_checkbox

```php
<?= td_toggle('allow_dl_orig', !empty($roll['allow_dl_orig']), 'Cho tải bản gốc') ?>
<?= td_checkbox('agree', false, 'Tôi đồng ý điều khoản', ['required' => true]) ?>
<?= td_checkbox('', false, '', ['size' => 'sm', 'class' => 'td-frame-check', 'input_attrs' => ['aria-label' => 'Chọn khung 3', 'data-frame-check' => '1']]) ?>
```

| Option | Ý nghĩa |
|---|---|
| `size` | `sm` `md` `lg` (mặc định `md`; luôn in class `td-switch--{size}` / `td-checkbox--{size}` như component) |
| `value` | giá trị gửi khi bật. **Không truyền → không có attribute `value`, trình duyệt gửi `on`** (giống `<td-toggle>`/`<td-checkbox>`) |
| `required`, `disabled` | native trên input |
| `id` | id của **input** |
| `aria_label` | tên truy cập khi không có `$label` |
| `class`, `attrs` | trên `<label>` bao ngoài |
| `input_attrs` | attribute thêm trên `<input>` |
| `label_position` | **0.59.1** `'start'` \| `'end'` (mặc định `'end'`): `'start'` = nhãn đứng **trước** control — [chi tiết](#nhãn-đứng-trước-label_position-0591) |
| `fit` | **0.156.0**, chỉ `td_checkbox` (`td_toggle` bỏ qua): `true` → checkbox **không nhãn** (cần `aria_label`) lấp đầy và nằm giữa hộp site đặt kích thước ([CSS từ 0.155.0](../components/checkbox.md#ô-tick-lấp-đầy-hộp-của-site-fit-01550)): `<div class="photo__check"><?= td_checkbox('pick[]', false, '', ['fit' => true, 'aria_label' => 'Chọn ảnh']) ?></div>`. Native in class `td-checkbox--fit` trên `<label>` (sau size / `--label-start`, trước `class` của caller); element in attribute `fit` trên host (không đặt được qua `attrs`). Vắng / falsy → markup giống hệt bản cũ |

`$name = ''` → không có `name` (checkbox chỉ dùng cho JS, như ô chọn khung của 135).

Markup switch (`input` native ẩn thị giác, nhận focus/Space/label):

```html
<label class="td-switch td-switch--md">
  <input type="checkbox" role="switch" class="td-switch__input" name="wifi" checked>
  <span class="td-switch__track" aria-hidden="true"><span class="td-switch__thumb">
    <span class="td-switch__icon td-switch__icon--off"><svg class="td-icon td-icon--m" data-icon="close" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg></span>
    <span class="td-switch__icon td-switch__icon--on"><svg class="td-icon td-icon--m" data-icon="check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M20 6 9 17l-5-5"/></svg></span>
  </span></span>
  <span class="td-switch__label">Wifi</span>
</label>
```

### Nhãn đứng trước: `label_position` (0.59.1)

```php
<?= td_toggle('show', $visible, 'Hiển thị', ['label_position' => 'start']) ?>
<?= td_checkbox('agree', false, 'Đồng ý', ['label_position' => 'start', 'element' => true]) ?>
```

Thứ tự markup **không đổi** (input, phần hình, rồi chữ nhãn); nhãn được đưa ra trước bằng CSS (`order`), nên áp ngay
khi `td.css` nạp xong — trước cả khi module tới, không xê dịch lúc upgrade — và tự đảo theo RTL.

| Chế độ | PHP in thêm | Ví dụ |
|---|---|---|
| native (mặc định) | class modifier trên `<label>`, ngay sau class size | `<label class="td-switch td-switch--md td-switch--label-start">` / `td-checkbox--label-start` |
| element | attribute trên host (cũng là attribute của component) | `<td-toggle data-td-ssr="toggle@1" … size="md" label-position="start">` |




- Chỉ đúng chuỗi `'start'` mới có tác dụng. `'end'`, giá trị khác, sai hoa thường, không phải chuỗi → mặc định: **không in
  gì thêm**, không warning, output giống từng byte bản 0.59.0.
- Không ép chế độ element (khác `tone` / `helper_text`): native vẫn là native.
- Chế độ element: `label-position` là attribute của kit — `attrs` không đặt / ghi đè được nó.
- Hợp đồng SSR `toggle@1` / `checkbox@1` không đổi (thêm một attribute trên host, markup bên trong y nguyên).
- `td_toggle` có `on_text` / `off_text`: nhãn — công tắc — chữ trạng thái. Có `helper_text`: ghi chú thẳng mép đầu của nhãn.
- Site tự viết markup native cũng dùng được class `td-switch--label-start` / `td-checkbox--label-start`.

### td_toggle / td_checkbox ở chế độ element (0.26.0)

Bật / tắt như [td_field](#td_field-ở-chế-độ-element-0260) (`'element' => true` hoặc `ssr_elements`). Helper in host
`<td-toggle data-td-ssr="toggle@1">` / `<td-checkbox data-td-ssr="checkbox@1">` chứa **đúng markup component tự
render** (ô icon có sẵn SVG + `data-td-icon`); input native giữ `name` / `value` / `checked` / `required` để form chạy
khi chưa có JS.

```php
<?= td_checkbox('remember', false, 'Ghi nhớ', ['id' => 'remember', 'element' => true]) ?>
```

```html
<td-checkbox data-td-ssr="checkbox@1" id="remember-host" name="remember" label="Ghi nhớ" size="md">
  <label class="td-checkbox td-checkbox--md">
    <input type="checkbox" class="td-checkbox__input" id="remember" name="remember">
    <span class="td-checkbox__mark" aria-hidden="true"><span class="td-checkbox__icon" data-td-icon="check" data-td-icon-class="td-checkbox__svg"><svg …>…</svg></span></span>
    <span class="td-checkbox__label">Ghi nhớ</span>
  </label>
</td-checkbox>
```

| Option PHP | Host | Input (chạy khi chưa có JS) | Sau hydrate |
|---|---|---|---|
| `$name` | `name` | `name` | input mất `name` (host gửi — đúng một mục, cả `x[]`) |
| `$checked` | `checked` | `checked` | trạng thái **sống** (người dùng bỏ / tích trước khi JS tới) chép lên host; input mất attribute `checked` (giữ trạng thái) |
| `$label` | `label` | `span.td-switch__label` / `.td-checkbox__label` | giữ |
| `value` | `value` | `value` | input mất `value`; host gửi `value` (không có → `on`) |
| `required` | `required` | `required` | gỡ khỏi input (host báo `valueMissing`) |
| `disabled` | `disabled` | `disabled` | component đặt lại như bình thường |
| `size` | `size` (luôn in) | class `td-switch--{size}` / `td-checkbox--{size}` | — |
| `aria_label` | `aria-label` | `aria-label` **chỉ khi không có `$label`** (có nhãn thấy được thì nhãn đặt tên, như component) | như component |
| `id` | `{id}-host` | `id` (= id caller — `<label for>` của site trỏ đúng trước + sau JS) | **giữ trên input**, kể cả khi phải render lại |
| không `id` | `td-{name}-{n}` | không có id (như component render) | — |
| `class`, `attrs` | **lên host** (native mode: lên `<label>` bao ngoài). `attrs` giữ chỗ: `id` `class` `name` `value` `checked` `required` `disabled` `label` `size` `aria-label` `color` `controlled` `error-text` + `data-td-*` | — | — |
| `input_attrs` | — | lên input (allowlist). Giữ chỗ: `type` `role` `class` `id` `name` `value` `checked` `required` `disabled` `aria-label` `aria-labelledby` `aria-invalid` `aria-errormessage` `aria-busy` + `data-td-*` (không nâng lên host — dùng option `aria_label`) | pass-through giữ nguyên (cả `aria-describedby` của site) |

Thứ tự ưu tiên trạng thái khi hydrate: `el.checked` / `el.value` gán từ script **trước** define > trạng thái sống của
input (người dùng đã tích / bỏ tích, script đổi `input.value`) > attribute do PHP in. (0.52.0: `attrs` giữ chỗ thêm `tone`
`status-text` `locked` `locked-reason`; `input_attrs` thêm `aria-readonly` — xem
[td_toggle: tone / locked](#td_toggle-tone--locked-0520).) `form.reset()` về **mặc định
native** (`checked` / `value` PHP in ra). `indeterminate` của input được giữ. Markup không khớp → render an toàn
**ngay**, giữ `checked` / `value` / `indeterminate` / `id` và focus (nếu input đang focus); không phát `change`.

<a id="php-helpers-controls-td-toggle-tone-locked"></a>
## td_toggle: tone / locked (0.52.0)

```php
<?= td_toggle('require_2fa', $user['otp_enabled'], '', [
    'id' => "tfa-{$user['id']}",
    'aria_label' => 'Bắt buộc 2FA cho ' . $user['username'],   // escape sẵn bởi helper
    'size' => 'sm',
    'tone' => $user['otp_verified'] ? 'success' : 'warning',
    'status_text' => $user['otp_verified'] ? '2FA đã thiết lập — người dùng nhập mã khi đăng nhập'
        : 'Chờ người dùng quét mã QR khi đăng nhập',
]) ?>
<?= td_toggle('require_2fa', true, 'Bắt buộc 2FA', ['locked' => true, 'locked_reason' => 'Chính sách công ty']) ?>
```

Chỉ cần **có khoá** `tone` / `status_text` / `locked` / `locked_reason` trong `$opts` (`array_key_exists` — giá trị gì
cũng vậy, kể cả `null` / `false` / `''`) là **ép chế độ element** (kể cả `'element' => false`): công tắc native trần không có host để mang chúng. `td_checkbox` bỏ qua cả bốn.

| Option | Host | Input / phần in thêm |
|---|---|---|
| `tone` | `tone` (`'success'` \| `'warning'`; khác → bỏ + **một** `E_USER_WARNING` cố định `td_toggle: unknown tone ignored (expected success \| warning)`) | ô icon bật = `clock` khi `warning`; `span.td-switch__status.td-sr-only#{host}-status` (chữ mặc định `Td::TOGGLE_LABELS` = `TdToggle.messages`) |
| `status_text` | `status-text` (cắt ở 200 code point — `Td::TOGGLE_TEXT_MAX`) | chữ của span status; `aria-describedby` của input trỏ tới nó **khi đang bật** |
| `locked` | `locked` | input `aria-readonly="true"`; ô icon `lock` trong núm; `span.td-switch__lock-reason.td-sr-only#{host}-lock` = "Không thể thay đổi[: lý do]"; luôn trong `aria-describedby` |
| `locked_reason` | `locked-reason` (cắt 200) | phần sau `": "` của mô tả khoá |

- `aria-describedby` của site trong `input_attrs` được **giữ** và nối trước id của kit (`"page-note {host}-status {host}-lock"`).
- Màu tone + ổ khoá đúng **trước khi JS tải** (CSS theo attribute host) — không nháy; `toggle@1` giữ số (phần thêm).
- **`locked` là UI, không phải kiểm soát truy cập**: trước khi module tải / khi tắt JS, checkbox native vẫn lật được bằng
  Space hoặc `<label for>` ngoài (CSS chỉ chặn chuột / chạm trên công tắc). **Server phải bỏ qua / từ chối** thay đổi của
  field đang khoá.
- `controlled` không phải option PHP: bật bằng JS (`el.controlled = true`) trước khi nghe `change` (công thức 2FA:
  [Toggle](../components/toggle.md#công-thức-cột-2fa-trong-danh-sách-người-dùng-0520)).

<a id="php-helpers-controls-goi-y-helper-text"></a>
<a id="gợi-ý-helper_text-054"></a>

## Gợi ý: `helper_text` (0.54.0)

Mọi helper form có option `'helper_text'` (chữ, escape): `td_field`, `td_number_input`, `td_choice_group`,
`td_media_field`, `td_media_gallery`, `td_dropdown`, `td_multiselect`, `td_tree_select`, `td_toggle`, `td_checkbox`,
`td_otp_input`, `td_scan_input`, `td_datetime_range`, `td_datetime_picker` / `td_date` (0.56.0), `td_check_matrix`,
`td_color_picker`, `td_icon_picker` (0.94.0).

```php
echo td_dropdown('city', $cities, '', ['label' => 'Thành phố', 'helper_text' => 'Nơi giao hàng', 'element' => true]);
echo td_toggle('notify', true, 'Nhận email', ['helper_text' => 'Tối đa một email mỗi tuần']);
echo td_otp_input('code', ['label' => 'Mã xác thực', 'helper_text' => '6 chữ số trong SMS', 'error' => $err]);
```

- In `div.td-field__note#{id host}-note` ngay **trước** dòng lỗi (media: giữ `span.__help#{id}-help`), attribute
  `helper-text` trên host, và id ghi chú trong `aria-describedby` của control.
- Có cả gợi ý lẫn lỗi (`error` / `error_text`): ghi chú `hidden` và **không** trong `aria-describedby` — giống component sau
  khi chạy (đổi so với ≤ 0.53: `td_field` / `td_number_input` / `td_choice_group` / media in cả hai).
- `td_field` / `td_number_input`: tên cũ `hint` vẫn chạy; có cả hai thì `helper_text` thắng.
- `td_toggle` / `td_checkbox`: có khoá `helper_text` (kể cả rỗng) → luôn **chế độ element** (switch / checkbox native trần
  không có chỗ cho mô tả). `td_toggle` thêm `on_text` / `off_text` (chữ trạng thái nhìn thấy, ≤ 200 ký tự, cũng buộc
  element): in trong `<label>`, CSS đổi chữ khi không JS, **không** nối vào `aria-describedby` (mô tả tĩnh sẽ sai khi người
  dùng bật / tắt — component nối chữ của trạng thái hiện tại sau khi chạy). Có `on_text` thì chữ mặc định của `tone` không
  in nữa (`status_text` tường minh vẫn in).
- Không có `helper_text` → markup **giống từng byte** bản 0.53.1. Contract SSR vẫn `*@1` (phần thêm).
- Không có link / markup trong `helper_text`. Cần link: [`td_hint()`](#td_hint-0540) cho control của site, hoặc
  `<td-hint>` con viết trong template cho control của kit.

<a id="php-helpers-controls-td-hint"></a>
## td_hint (0.54.0)

```php
echo '<textarea id="note" name="note" aria-describedby="note-hint"></textarea>';
echo td_hint('note', 'Không ghi số điện thoại ở đây.');
```

In `<td-hint for="{for}" id="{for}-hint">`. Options (`id`, `class`, `attrs`), luật `$for` rỗng, chữ so với `Td::html()` và việc tự in `aria-describedby`: [Hint › PHP](../components/hint.md#php).
