[Tài liệu](../README.md) › Hướng dẫn › Adapter PHP

<a id="php-adapter"></a>

# Adapter PHP chính thức (`php/td.php`)

`php/td.php` là **một file PHP thuần** ship kèm gói (thư mục `php/` trong `npm pack`). Nó làm ba việc cho site PHP
(135, dwp, site sau này):

1. In `<link>` tới `td.css` và **import map** sinh từ `exports` của `package.json` đã vendor.
2. In **markup phía server** (SSR) đúng hợp đồng DOM của component: nút, nút dạng link, ô nhập, dropdown, switch,
   checkbox, icon, badge, khối thông báo (alert), empty state, ô mã OTP, nút copy, ô chọn ảnh (media field, 0.32.0).
3. Escape mọi giá trị và lọc tên attribute / URL / class — site không phải tự nhớ.

Yêu cầu: **PHP ≥ 8.0** (0.18.0; kiểm chứng trên PHP 8.0 thật bằng job CI `php80`), không framework, không composer. File chỉ khai báo class `TdComponents\Td` và các hàm toàn cục
có tiền tố `td_` — không biến toàn cục, không hàm `h()`, không autoload.

> Trang này là hướng dẫn cài đặt và cấu hình adapter. Tra cứu từng helper: [Helper PHP](../reference/php-helpers.md); lý lẽ và mô hình: [Mô hình adapter PHP](../concepts/php-adapter-model.md). Cách đặt kit lên server, import map trong WordPress, CSP… xem
> [WordPress & PHP](wordpress-php.md) và [CSP](csp.md).


## Mục lục

- [Khi nào dùng helper, khi nào dùng `<td-*>`](#khi-nào-dùng-helper-khi-nào-dùng-td-)
- [Cài đặt và cấu hình](#cài-đặt-và-cấu-hình)
- [CSS và import map](#css-và-import-map)
  - [Thứ tự nạp và `Td::modulePreloads` (0.25.0)](#thứ-tự-nạp-và-tdmodulepreloads-0250)
  - [Bản minify và preload (0.64.0)](#bản-minify-và-preload-0640)
- [Chuyển từ adapter riêng của 135](#chuyển-từ-adapter-riêng-của-135)
- [Lỗi thường gặp](#lỗi-thường-gặp)
- [Xem thêm](#xem-thêm)
- [Neo tương thích: nội dung đã chuyển](#neo-tương-thích-nội-dung-đã-chuyển)

<a id="php-adapter-when"></a>
## Khi nào dùng helper, khi nào dùng `<td-*>`

Bảng từng helper in ra gì, cần JS không, có nâng cấp không: [Bảng helper](../reference/php-helpers.md#php-helpers-matrix). Lý lẽ chọn helper native hay custom element: [Khi nào dùng helper](../concepts/php-adapter-model.md#php-adapter-model-when). Tra cứu tham số từng helper: [Helper PHP](../reference/php-helpers.md).

<a id="php-adapter-install"></a>
## Cài đặt và cấu hình

File nằm trong thư mục kit đã vendor (có phiên bản trong đường dẫn):

```text
public/assets/vendor/td-components/0.95.0/
  td.css  index.js  package.json  src/  php/td.php  THIRD_PARTY_NOTICES.md
  dist/  module-graph.json                    (0.64.0+: bản minify + đồ thị preload)
```

Nạp **một lần** trong bootstrap của site, rồi cấu hình:

```php
<?php
const TD_VERSION = '0.95.0';
$tdDir = __DIR__ . '/public/assets/vendor/td-components/' . TD_VERSION;
require_once $tdDir . '/php/td.php';

TdComponents\Td::configure(
    '/assets/vendor/td-components/' . TD_VERSION, // URL gốc (có phiên bản) — dùng cho import map + td.css
    $tdDir                                         // đường dẫn file hệ thống — đọc package.json + src/icons/icons.json
);
```

- `baseUrl` phải là URL http(s) hoặc tương đối (`/…`); sai → `InvalidArgumentException`. Dấu `/` cuối bị bỏ.
- **Phiên bản nằm trong đường dẫn**, không dùng `?v=` cho module (hai URL = hai module, xem
  [WordPress & PHP](wordpress-php.md#đặt-phiên-bản-vào-đường-dẫn-không-dùng-ver-cho-module)).
- Không gọi `configure()` thì icon và markup vẫn chạy (kit mặc định là thư mục chứa `php/`), nhưng `td_import_map*`,
  `td_stylesheet_tag` và `Td::modulePreloads` ném `LogicException` (chúng cần URL).
- Tham số thứ ba (0.25.0, tuỳ chọn) — mảng option toàn cục:

  ```php
  TdComponents\Td::configure($baseUrl, $tdDir, ['ssr_elements' => true]);
  ```

  | Option | Kiểu | Mặc định | Ý nghĩa |
  |---|---|---|---|
  | `assets` (0.64.0) | `'source'` \| `'dist'` | `'dist'` (từ 0.65.0; 0.64: `'source'`) | URL của kit trỏ vào bản minify `{baseUrl}/dist` hay bản source (như trước 0.64) — [Bản minify và preload](#bản-minify-và-preload-0640) |
  | `ssr_elements` | `bool` | `false` | `td_button` / `td_link` (không `bare`) — từ 0.26.0 cả `td_field` / `td_toggle` / `td_checkbox` / `td_dropdown`, từ 0.27.0 cả `td_otp_input`, từ 0.30.0 cả `td_number_input`, từ 0.38.0 cả `td_scan_input` (đơn) — in [chế độ element](../reference/php-helpers-controls.md#chế-độ-element-ssr--hydrate-tại-chỗ-0250) cho **mọi** lần gọi; option `element` của từng lần gọi vẫn ghi đè |

  > **Nâng từ 0.25 lên 0.26 mà đã bật `ssr_elements`:** từ 0.26.0 cờ này áp thêm cho `td_field` / `td_toggle` /
  > `td_checkbox` (đúng hợp đồng ADR 0012: cờ toàn cục áp cho mọi helper **đã có** hợp đồng trong bản đó). Markup đổi
  > theo (host `<td-input-field>`…, `id` thành id của **control**, `class` lên host) — đọc
  > [td_field ở chế độ element](../reference/php-helpers-controls.md#td_field-ở-chế-độ-element-0260) trước khi nâng; muốn giữ native cho từng lần gọi thì
  > truyền `'element' => false`.

  Key lạ (gõ nhầm `ssr_element`…), `ssr_elements` không phải `bool` hoặc `assets` khác `'source'` / `'dist'` →
  `InvalidArgumentException` (không im lặng bỏ qua). Mỗi lần gọi lại `configure()` đặt lại option theo tham số mới (không
  truyền → mặc định). `Td::ssrElements()` / `Td::assets()` trả giá trị hiện tại.

<a id="php-adapter-css-import-map"></a>
## CSS và import map

```php
<head>
  <?= td_stylesheet_tag($nonce) ?>
  <link rel="stylesheet" href="/assets/app/tokens.css"> <!-- token riêng của site, SAU td.css -->
  <?= td_import_map_tag([
      'dompurify' => '/assets/vendor/dompurify/3.4.16/purify.es.js',
      'app/'      => '/assets/app/',
  ], $nonce) ?>
  <script type="module" src="/assets/app/boot.js" nonce="<?= htmlspecialchars($nonce) ?>"></script>
</head>
```

Một hợp đồng, hai cách gọi:

| Hàm | Trả về |
|---|---|
| `Td::importMap(array $extra = []): array` / `td_import_map(array $extra = [])` | mảng `specifier => URL`: mọi entry `.js` trong `exports` (kit trước, theo thứ tự `exports`), rồi `$extra` |
| `td_import_map_tag(array $extra = [], ?string $nonce = null): string` | `<script type="importmap" nonce="…">{"imports":…}</script>` |
| `td_stylesheet_tag(?string $nonce = null): string` | `<link rel="stylesheet" href="{baseUrl}/td.css" nonce="…">` (`assets` `'dist'`: `{baseUrl}/dist/td.css`) |
| `td_stylesheet_tags(array $keys, ?string $nonce = null): string` / `Td::stylesheetTags()` (0.149.0) | một `<link>` mỗi file CSS của các component `$keys` (`{baseUrl}/dist/css/…`, `base.css` đầu, hợp + khử trùng); `assets` `'source'`: một link `td.css`. Xem [CSS theo component](css-per-component.md#css-per-component-php) |
| `Td::cssFiles(array $keys): array` (0.149.0) | danh sách đường dẫn (tương đối `dist/css/`) mà `td_stylesheet_tags` in; key lạ → `InvalidArgumentException` |
| `Td::modulePreloads(array $names, ?string $nonce = null): string` (0.25.0) | `<link rel="modulepreload" href="…">` cho từng module kit trong `$names`, từ 0.64.0 kèm mọi module chúng import tĩnh |

### Thứ tự nạp và `Td::modulePreloads` (0.25.0)

Thứ tự khuyến nghị trong `<head>` — **stylesheet → import map → modulepreload → entry module của site**:

```php
<head>
  <?= td_stylesheet_tag($nonce) ?>                                  <!-- 1. CSS: control SSR có dáng ngay -->
  <?= td_import_map_tag(['app/' => '/assets/app/'], $nonce) ?>      <!-- 2. một import map, trước mọi module -->
  <?= TdComponents\Td::modulePreloads(['button', 'alert', 'dropdown'], $nonce) ?> <!-- 3. tải sớm module có trên trang -->
  <script type="module" src="/assets/app/boot.js" nonce="<?= htmlspecialchars($nonce) ?>"></script> <!-- 4. entry -->
</head>
```

- `$names`: tên export ngắn (`'button'`, `'icons'`, `'form-element'`…) **hoặc** specifier đầy đủ
  (`'@dazzxq/td-components/button'`). Mỗi tên được phân giải qua **cùng** bản đồ của `Td::importMap()` (đúng phiên bản
  đã `configure`), nên URL preload luôn trùng URL module thật (không tải hai lần).
- Trùng tên → in một lần (giữ thứ tự gặp đầu). Mảng rỗng → chuỗi rỗng.
- **0.64.0:** khi thư mục kit có `module-graph.json`, sau các module được nêu tên, hàm in thêm **mọi module chúng import tĩnh**
  (trực tiếp hoặc gián tiếp). Phần thêm này sắp theo đường dẫn, không trùng giữa các tên. Trình duyệt nhờ vậy tải song song
  cả chuỗi, không phải tải xong tầng này mới biết tầng sau. Thư mục kit thiếu file thì in như 0.25 (chỉ các tên).
  Module nạp lười bằng `import()` (ví dụ `td-modal.js` cho hộp xác nhận) không được preload — kể cả registry icon đầy đủ
  `src/icons/registry.js` (0.148.0: component chỉ import tĩnh icon nó tự vẽ). Icon SSR của `td_icon()` được `fillIconSlots` / `<td-icon>`
  giữ nguyên, không kích hoạt tải registry ([Icon](../components/icons.md#tải-icon-theo-component-01480)).
- Tên không phải module JS của kit (`'td.css'`, `'app'`, gõ nhầm…), tên rỗng hoặc không phải chuỗi →
  `InvalidArgumentException`.
- `href` và nonce được escape. Với CSP nonce, truyền cùng `$nonce` như các thẻ khác.
- Đây chỉ là **tối ưu** (module bắt đầu tải song song với HTML), **không** thay SSR: nút vẫn cần
  [chế độ element](../reference/php-helpers-controls.md#chế-độ-element-ssr--hydrate-tại-chỗ-0250) để không nháy khi module về muộn. Chỉ preload module
  thật sự có trên trang — preload thừa tốn băng thông. Từ 0.64.0 hàm tự in luôn module phụ thuộc (`base`, `icons`…).
  **Đừng preload barrel** (`'@dazzxq/td-components'`) trừ khi trang thật sự import nó: bao đóng của nó là gần như cả kit.

Luật:

- Trang chỉ có **một** import map, in **trước mọi** `<script type="module">`. Entry riêng của site (DOMPurify, module
  app…) đưa qua `$extra` — đừng in import map thứ hai.
- Key trong `$extra` **trùng** specifier của kit (ví dụ `@dazzxq/td-components/button`) → `InvalidArgumentException`.
  Adapter không cho vô tình ghi đè module của kit; muốn thay hẳn thì tự dựng import map, không dùng helper.
- Key/URL rỗng hoặc không phải chuỗi → `InvalidArgumentException`. URL là đường dẫn bắt đầu bằng `/`, `./`, `../` hoặc tuyệt đối `https://…`.
- JSON in với `JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT | JSON_UNESCAPED_SLASHES`: chuỗi
  `</script>` trong dữ liệu không đóng được thẻ. Nonce được escape.
- `./td.css`, `./icons.json`, `./package.json` không vào import map (không phải module JS); `./embed` (bundle đứng riêng cho userscript, trỏ vào `dist/`) cũng không.
- WordPress: dùng mảng `td_import_map()` để `wp_register_script_module()` từng entry (WordPress tự in import map) —
  xem [WordPress & PHP](wordpress-php.md#đăng-ký-css-và-module).

### Bản minify và preload (0.64.0)

```php
TdComponents\Td::configure('/assets/vendor/td-components/' . TD_VERSION, $tdDir, ['assets' => 'dist']);
```

- `'dist'` đổi **cả ba** cùng lúc: import map (`{baseUrl}/dist/src/…`, `{baseUrl}/dist/index.js`), stylesheet
  (`{baseUrl}/dist/td.css`) và preload. Entry `$extra` của site không đổi.
- Bản minify nhẹ hơn khoảng một nửa sau gzip; số đo ở [Cài đặt › Bản minify](../getting-started/installation.md#bản-minify-dist-0640).
  Hành vi giống hệt: CI chạy lại bộ test trình duyệt và gate CSP trên chính các file đã commit trong `dist/`.
- **Một trang chỉ dùng một bản.** Mọi URL tới kit phải đi qua cùng một `configure`. Một `<script src="…/src/…">` viết tay cạnh
  import map `dist` sẽ nạp mỗi class hai lần: `instanceof` sai, và đăng ký thẻ lần thứ hai báo lỗi. WordPress: dùng mảng
  `td_import_map()` (đã theo `assets`) thay cho đường dẫn gõ tay.
- **Copy cả package** (`src/`, `dist/`, `module-graph.json`, `php/`, `package.json`). Source map của `dist/` trỏ về `src/`;
  adapter đọc `package.json`, `src/icons/icons.json` và `module-graph.json` từ `$tdDir`.
- **Từ 0.65.0 mặc định là `'dist'`** (0.64: `'source'`). Thư mục kit thiếu `dist/td.css` thì `configure()` ném `RuntimeException` ngay, kèm cách sửa: copy `dist/`, hoặc truyền `['assets' => 'source']`. Lỗi hiện ngay ở bước cấu hình, không thành một trang mất hết CSS và module.
- `'source'` dành cho lúc debug, hoặc cho site nào còn đường dẫn `…/src/…` gõ tay chưa bỏ được.

Server phải trả `.js` (và `.mjs` nếu site dùng) với `Content-Type: text/javascript`; nginx cũ không map `.mjs`, kèm
`X-Content-Type-Options: nosniff` thì module bị chặn. Cấu hình nginx/Apache:
[WordPress & PHP › MIME của module JS](wordpress-php.md#mime-của-module-js).

<a id="php-adapter-migrate-135"></a>
## Chuyển từ adapter riêng của 135

135 đang có `src/Ui/Td.php` + `src/Ui/markup.php` (adapter tham chiếu). Kit giờ ship adapter chính thức cùng tên hàm
và option, nên:

1. Vendor bản kit mới (có `php/td.php`) vào thư mục phiên bản mới.
2. **Xoá** `require` tới `src/Ui/markup.php` (khai báo lại `td_button`… sẽ gây lỗi fatal "Cannot redeclare").
   Thay bằng `require_once {kit}/php/td.php` + `TdComponents\Td::configure(...)` trong bootstrap.
3. Import map: thay `T135\Ui\Td::importMap()` bằng `td_import_map_tag(['dompurify' => …, /* module app */], $nonce)`
   (hoặc `td_import_map([...])` nếu 135 tự gộp vào `$importMap`).
4. Icon riêng của 135 (`data/icons-135.json`): `TdComponents\Td::registerIcons($json['icons'])` — icon nào đã có
   trong core (ví dụ các icon CMS mới của 0.17.0) phải **bỏ khỏi** file của 135, nếu không sẽ báo trùng tên.
5. `td_dropdown` không còn cần `td-boot.js` gán `options` từ khối JSON: bỏ đoạn đó, chỉ cần import
   `@dazzxq/td-components/dropdown`.

Khác biệt hành vi so với `markup.php` của 135 (cố ý):

| 135 | Adapter chính thức |
|---|---|
| `variant => 'ghost'` bị map sang `secondary` | `ghost` thật (`td-btn--ghost`) |
| `td_link` in `a.td-link-action` (class của 135) | `td_link` = nút link `a.td-btn` (mặc định ghost). Giữ giao diện cũ: `['bare' => true, 'class' => 'td-link-action']` (0.18.0) → `<a>` chỉ có class của 135, không kiểu nút |
| `td_button` không có `href` | `href` → `<a class="td-btn">` (whitelist URL, `target`, `download`, trạng thái disabled/loading) |
| `td_toggle` mặc định `value="1"` | không có `value` → gửi `on` như `<td-toggle>`. Server kiểm `!empty($_POST['x'])` vẫn đúng; code so `=== '1'` thì truyền `'value' => '1'` |
| `td_toggle` không có class `td-switch--md` | luôn có class kích thước như component |
| `td_dropdown` in host rỗng + JSON | host bọc `<select>` native, chạy cả khi không JS |
| loading: `disabled` + `aria-busy` | thêm `aria-disabled="true"` (hợp đồng component) |
| `class` chỉ nhận token `td-…` | nhận mọi token class hợp lệ |
| hàm `h()` toàn cục của site | adapter không dùng/khai báo `h()`; `TdComponents\Td::e()` nếu cần |
| footer `.td-field` rỗng khi không có ghi chú | luôn có `.td-field__note` (ẩn khi rỗng) — cùng cây DOM với component |
| `inputmode`… qua `attrs` in nguyên văn | đi qua whitelist E1 (giá trị lạ bị bỏ) |

<a id="php-adapter-troubleshooting"></a>
## Lỗi thường gặp

| Triệu chứng | Nguyên nhân | Cách sửa |
|---|---|---|
| `Cannot redeclare td_button()` | còn nạp `markup.php` cũ (hoặc file kit bị `require` hai lần bằng `require`) | bỏ file cũ, dùng `require_once` |
| `LogicException: Td::configure…` | gọi `td_import_map*` / `td_stylesheet_tag` trước `configure()` | gọi `configure()` trong bootstrap |
| `InvalidArgumentException … kit specifier` | `$extra` có key trùng module của kit | đổi tên key của site, hoặc bỏ entry đó |
| `href` biến mất trên nút link | URL bị whitelist chặn (`javascript:`, `data:`, `blob:`…), hoặc nút `disabled`/`loading` | dùng URL http(s)/tương đối |
| attribute trong `attrs` không được in | tên không có trong danh sách cho phép (`on*`, `style`, `href`, `form*`…) hoặc trùng attribute helper đã in | dùng option tương ứng; event handler gắn trong module JS |
| Icon không hiện | tên sai / icon site chưa `registerIcons` | kiểm `TdComponents\Td::hasIcon('…')` |
| `Failed to load module script … MIME type "application/octet-stream"` (hoặc rỗng) | server không map đuôi `.mjs` (nginx cũ) / `.js` sang JavaScript; `X-Content-Type-Options: nosniff` khiến trình duyệt chặn | nginx: `types { text/javascript mjs; }` trong `http { }` ngay sau `include mime.types;` — Apache: `AddType text/javascript .js .mjs` ([chi tiết](wordpress-php.md#mime-của-module-js)) |
| Flash `td_alert` không có nút đóng | chưa nạp `@dazzxq/td-components/alert` (cố ý: không JS thì không có nút chết) | import module `alert` |
| Dropdown không đổi thành component | chưa import `@dazzxq/td-components/dropdown`, hoặc select có `multiple` (không upgrade) | import module; `multiple` giữ select native |
| `InvalidArgumentException … unknown option` / `ssr_elements must be a bool` | option thứ ba của `configure()` gõ nhầm key, hoặc truyền `'1'` / `1` | chỉ `['ssr_elements' => true\|false]` |
| `InvalidArgumentException … is not a JS module of the kit` | tên trong `Td::modulePreloads()` không phải export JS (`'td.css'`, gõ nhầm, module của site) | dùng tên export (`'button'`) — module của site tự in `<link rel="modulepreload">` |
| Nút element mode vẫn nháy / render lại | chưa nạp module `button`; hoặc script đổi `variant` / `label` / `icon`… trước khi module tải (cố ý render lại cho đúng) | import module; đổi thuộc tính sau khi `customElements.whenDefined('td-button')` |
| CSS / JS của site nhắm `#id` của nút không còn ăn | element mode đặt `id` / `class` trên host `<td-button>` | đổi selector sang `#id > .td-btn`, hoặc dùng API component |
| `td_field` element mode: `#id-control` / `#id` (wrapper) của site không còn ăn | element mode: `id` = id **control**, host = `{id}-host` (native: wrapper = `id`, control = `{id}-control`) | nhắm `#id` (control) / `#id-host` (host), hoặc dùng API component |
| Dropdown element mode vẫn là select native sau khi module tải | select đang được focus đúng lúc module tới (cố ý đợi blur) | bình thường: rời select thì nâng cấp; đừng `focus()` select bằng script trước khi module tải |
| `td_otp_input`: `#id` của site trỏ vào wrapper không còn ăn | `id` là id **input** (cả native lẫn element); element: host = `{id}-host` | nhắm `#id` (input) / `.td-otp` (wrapper) / `#id-host` (host) |
| `td_number_input` không JS không có dấu chấm hàng nghìn | giới hạn của `type=number` native (cố ý: giá trị gửi đi phải là số sạch) | nạp module `number-input` (element mode) |
| `td_number_input`: giá trị / `min` / `step` biến mất + `Warning` | không ở dạng chuẩn (`12.990.000`, `1,5`, nhiều số lẻ hơn `decimals`, `step` ≤ 0) | truyền số chuẩn (`12990000`, `1.5`), đặt `decimals` |
| `td_media_field` không JS không thấy ô mở / nút X | cố ý: nút `visibility: hidden` tới khi module tải (không nút chết); hidden input vẫn gửi `assetId` | import module `media-field` (và cấu hình adapter: `TdMediaPicker.configureDefaults`) |
| `td_media_field`: ảnh xem trước không in ra | `preview_src` bị từ chối (`javascript:`, `data:`, `mailto:`, `http:` khi chưa `allowHttpLinks`) | URL `https:` hoặc tương đối |
| `td_media_field` usage không gửi gì + `Warning` | `name` kết thúc `[]` | bỏ `[]` (`og`, không phải `og[]`) |
| `td_media_gallery` không gửi gì + `Warning` | `$items` hỏng (id trùng / id không phải string-int / > 100 / không phải list) hoặc `name` kết thúc `[]` → fail closed; hoặc nhiều ảnh hơn `max` → in đủ ô nhưng không `name` | sửa dữ liệu; `name` không có `[]`; `max` ≥ số ảnh thật (server vẫn tự kiểm) |
| `td_copy` không JS chỉ thấy mã, không có nút | cố ý: nút ẩn khi chưa có JS (không có nút chết), mã bôi đen được | import module `copy` |
| Ô nhập element mode vẫn render lại khi tải | script đổi `label` / `type` / `size`… trước khi module tải, hoặc markup bị sửa (cố ý render lại; chữ đã gõ được giữ) | đổi thuộc tính sau `customElements.whenDefined('td-input-field')` |

<a id="php-adapter-see-also"></a>
## Xem thêm

- [WordPress & PHP](wordpress-php.md) — vendor kit, phiên bản trong đường dẫn, WordPress Script Modules, CSP.
- [Button](../components/button.md) · [Input field](../components/input-field.md) ·
  [Dropdown](../components/dropdown.md) · [Checkbox](../components/checkbox.md) · [Toggle](../components/toggle.md) ·
  [Icons](../components/icons.md) · [Badge](../components/badge.md) · [Alert](../components/alert.md) ·
  [Empty state](../components/empty-state.md) · [OTP input](../components/otp-input.md) · [Copy](../components/copy.md) ·
  [Number input](../components/number-input.md) · [Repeater](../components/repeater.md) ·
  [Media field](../components/media-field.md) · [Media gallery](../components/media-gallery.md) · [Media picker](../components/media-picker.md)
- [Bảo mật](security.md) · [CSP](csp.md) · [Form](forms.md)

<a id="php-adapter-compat"></a>
## Neo tương thích: nội dung đã chuyển

Các mục dưới đây đã chuyển sang trang tra cứu / khái niệm; neo cũ giữ để link cũ vẫn chạy.

- <a id="bảng-hàm"></a>→ Chuyển sang [Bảng hàm](../reference/php-helpers.md#bảng-hàm).
- <a id="td_button-và-td_link"></a><a id="chế-độ-element-ssr--hydrate-tại-chỗ-0250"></a>→ Chuyển sang [td_button và td_link](../reference/php-helpers-controls.md#td_button-và-td_link).
- <a id="td_field"></a><a id="td_field-ở-chế-độ-element-0260"></a><a id="login-email"></a><a id="login-email-host"></a><a id="{id}"></a>→ Chuyển sang [td_field](../reference/php-helpers-controls.md#td_field).
- <a id="td_dropdown"></a><a id="td_dropdown-ở-chế-độ-element-vỏ-không-xô-lệch-0260"></a>→ Chuyển sang [td_dropdown](../reference/php-helpers-controls.md#td_dropdown).
- <a id="td_toggle-và-td_checkbox"></a><a id="nhãn-đứng-trước-label_position-0591"></a><a id="td_toggle--td_checkbox-ở-chế-độ-element-0260"></a>→ Chuyển sang [td_toggle và td_checkbox](../reference/php-helpers-controls.md#td_toggle-và-td_checkbox).
- <a id="td_icon-và-icon-riêng-của-site"></a>→ Chuyển sang [td_icon và icon riêng của site](../reference/php-helpers-display.md#td_icon-và-icon-riêng-của-site).
- <a id="td_card-0950"></a>→ Chuyển sang [td_card (0.95.0)](../reference/php-helpers-display.md#td_card-0950).
- <a id="td_badge-và-td_alert"></a>→ Chuyển sang [td_badge và td_alert](../reference/php-helpers-display.md#td_badge-và-td_alert).
- <a id="td_empty-0260"></a>→ Chuyển sang [td_empty (0.26.0)](../reference/php-helpers-display.md#td_empty-0260).
- <a id="td_otp_input-0270"></a>→ Chuyển sang [td_otp_input (0.27.0)](../reference/php-helpers-inputs.md#td_otp_input-0270).
- <a id="td_copy-0270"></a>→ Chuyển sang [td_copy (0.27.0)](../reference/php-helpers-display.md#td_copy-0270).
- <a id="td_multiselect-0280"></a>→ Chuyển sang [td_multiselect (0.28.0)](../reference/php-helpers-inputs.md#td_multiselect-0280).
- <a id="td_tree_select-0290"></a>→ Chuyển sang [td_tree_select (0.29.0)](../reference/php-helpers-inputs.md#td_tree_select-0290).
- <a id="td_number_input-0300"></a>→ Chuyển sang [td_number_input (0.30.0)](../reference/php-helpers-inputs.md#td_number_input-0300).
- <a id="td_masked_value-0310"></a>→ Chuyển sang [td_masked_value (0.31.0)](../reference/php-helpers-display.md#td_masked_value-0310).
- <a id="td_media_field-0320"></a>→ Chuyển sang [td_media_field (0.32.0)](../reference/php-helpers-media-datetime.md#td_media_field-0320).
- <a id="td_media_gallery-0430"></a>→ Chuyển sang [td_media_gallery (0.43.0)](../reference/php-helpers-media-datetime.md#td_media_gallery-0430).
- <a id="td_scan_input-0380"></a>→ Chuyển sang [td_scan_input (0.38.0)](../reference/php-helpers-inputs.md#td_scan_input-0380).
- <a id="td_filter_chips-0390"></a>→ Chuyển sang [td_filter_chips (0.39.0)](../reference/php-helpers-display.md#td_filter_chips-0390).
- <a id="td_datetime_range-0400"></a>→ Chuyển sang [td_datetime_range (0.40.0)](../reference/php-helpers-media-datetime.md#td_datetime_range-0400).
- <a id="td_datetime_picker--td_date-0560"></a>→ Chuyển sang [td_datetime_picker / td_date (0.56.0)](../reference/php-helpers-media-datetime.md#td_datetime_picker--td_date-0560).
- <a id="td_steps-0450"></a>→ Chuyển sang [td_steps (0.45.0)](../reference/php-helpers-display.md#td_steps-0450).
- <a id="td_timeline-0450"></a>→ Chuyển sang [td_timeline (0.45.0)](../reference/php-helpers-display.md#td_timeline-0450).
- <a id="td_diff--td_diff_snapshots-0460"></a>→ Chuyển sang [td_diff / td_diff_snapshots (0.46.0)](../reference/php-helpers-display.md#td_diff--td_diff_snapshots-0460).
- <a id="td_check_matrix-0470"></a>→ Chuyển sang [td_check_matrix (0.47.0)](../reference/php-helpers-media-datetime.md#td_check_matrix-0470).
- <a id="td_color_picker-và-td_color_value-0480"></a>→ Chuyển sang [td_color_picker và td_color_value (0.48.0)](../reference/php-helpers-inputs.md#td_color_picker-và-td_color_value-0480).
- <a id="td_icon_picker-và-td_icon_value-0940"></a>→ Chuyển sang [td_icon_picker và td_icon_value (0.94.0)](../reference/php-helpers-inputs.md#td_icon_picker-và-td_icon_value-0940).
- <a id="td_choice_group-0490"></a>→ Chuyển sang [td_choice_group (0.49.0)](../reference/php-helpers-inputs.md#td_choice_group-0490).
- <a id="td_toggle-tone--locked-0520"></a>→ Chuyển sang [td_toggle: tone / locked (0.52.0)](../reference/php-helpers-controls.md#td_toggle-tone--locked-0520).
- <a id="td_rating-td_carousel-0500"></a>→ Chuyển sang [td_rating, td_carousel (0.50.0)](../reference/php-helpers-display.md#td_rating-td_carousel-0500).
- <a id="gợi-ý-helper_text-054"></a><a id="gợi-ý-helper_text-0540"></a>→ Chuyển sang [Gợi ý: helper_text (0.54.0)](../reference/php-helpers-controls.md#gợi-ý-helper_text-0540).
- <a id="td_hint-0540"></a><a id="{for}-hint"></a>→ Chuyển sang [td_hint (0.54.0)](../reference/php-helpers-controls.md#td_hint-0540).
- <a id="td_page_actions-0960"></a>→ Chuyển sang [td_page_actions (0.96.0)](../reference/php-helpers-display.md#td_page_actions-0960).
- <a id="an-toàn-escape-và-whitelist"></a>→ Chuyển sang [An toàn: escape và whitelist](../reference/php-helpers.md#an-toàn-escape-và-whitelist).
