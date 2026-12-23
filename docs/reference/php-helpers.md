[Tài liệu](../README.md) › [Tra cứu](README.md) › Helper PHP

<a id="php-helpers"></a>
# Helper PHP (`php/td.php`): tra cứu

Tra cứu các hàm `td_*` của adapter PHP chính thức: chữ ký, bảng "in ra gì", danh sách an toàn. Cách cài, cấu hình, import map: [Adapter PHP](../guides/php-adapter.md). Lý lẽ chọn helper hay `<td-*>`, mô hình escape: [Mô hình adapter PHP](../concepts/php-adapter-model.md).

Tham số, markup và hợp đồng SSR từng helper nằm ở:

- [Nút, ô nhập, dropdown, switch / checkbox](php-helpers-controls.md): `td_button`, `td_link`, `td_field`, `td_field_label`, `td_dropdown`, `td_toggle`, `td_checkbox`, `helper_text`, `td_hint`.
- [Icon, badge, alert, hiển thị](php-helpers-display.md): `td_icon`, `td_card`, `td_badge`, `td_alert`, `td_empty`, `td_copy`, `td_masked_value`, `td_filter_chips`, `td_steps`, `td_timeline`, `td_diff`, `td_rating`, `td_carousel`, `td_page_actions`, `td_setting_row` ([Setting row](../components/setting-row.md#php)).
- [Thẻ (tabs)](../components/tabs.md#php-td_tabs): `td_tabs`.
- [Ô nhập chuyên biệt](php-helpers-inputs.md): `td_otp_input`, `td_multiselect`, `td_tree_select`, `td_number_input`, `td_scan_input`, `td_color_picker`, `td_icon_picker`, `td_choice_group`.
- [Media, ngày giờ, ma trận](php-helpers-media-datetime.md): `td_media_field`, `td_media_gallery`, `td_datetime_range`, `td_datetime_picker` / `td_date`, `td_check_matrix`.

<a id="php-helpers-matrix"></a>
## Bảng helper: in ra gì, cần JS không, có nâng cấp không

Đây là quyết định quan trọng nhất, nên nói rõ trước:

| Helper | In ra | Cần JS? | Upgrade? |
|---|---|---|---|
| `td_button`, `td_link` | `<button class="td-btn …">` / `<a class="td-btn …">` **native** (mặc định) | Không | Không |
| `td_button`, `td_link` — **chế độ element** (0.25.0, tự bật) | host `<td-button data-td-ssr="button@1">` chứa sẵn đúng control trên | Không (control native chạy ngay) | **Có** — nạp module `button`: nhận markup **tại chỗ**, không nháy |
| `td_field` | `div.td-field` + `input` / `textarea.td-field__control` **native** | Không | Không |
| `td_field` — **chế độ element** (0.26.0, tự bật) | host `<td-input-field data-td-ssr="input-field@1">` chứa sẵn đúng cây `.td-field` của component, control native giữ `name` / ràng buộc | Không (form native chạy ngay) | **Có** — nạp module `input-field`: nhận markup **tại chỗ**, giữ chữ đang gõ |
| `td_checkbox` | `label.td-checkbox` + `input.td-checkbox__input` **native** | Không | Không |
| `td_toggle` | `label.td-switch` + `input[role=switch]` **native** | Không | Không |
| `td_toggle`, `td_checkbox` — **chế độ element** (0.26.0, tự bật) | host `<td-toggle data-td-ssr="toggle@1">` / `<td-checkbox data-td-ssr="checkbox@1">` chứa sẵn đúng markup component | Không | **Có** — nạp module `toggle` / `checkbox`: nhận tại chỗ, giữ trạng thái tích |
| `td_dropdown` | host `<td-dropdown>` bọc `<select>` **native** (0.51.1: trước nâng cấp `td.css` cho select đúng hộp + chevron của trigger) | Không (chạy như select) | **Có** — khi nạp module dropdown, **không xô lệch** (0.51.1) |
| `td_dropdown` — **chế độ element** (0.26.0, tự bật) | như trên + dấu `data-td-ssr="dropdown@1"` + `select.td-dropdown__native` đã tạo dáng **đúng hộp trigger** | Không | **Có** — nâng cấp select → trigger **không xô lệch**; select đang focus thì đợi blur |
| `td_empty` (0.26.0) | **luôn** host `<td-empty-state data-td-ssr="empty-state@1">` chứa sẵn đúng cây component (icon, tiêu đề, lời nhắn, nút hành động) | Không (link hành động bấm được) | **Có** — nạp module `empty-state`: nhận **tại chỗ**, không nháy |
| `td_otp_input` (0.27.0) | `div.td-otp` + `input.td-otp__input` **native** (`maxlength="6"`, `pattern="[0-9]{6}"`, `autocomplete="one-time-code"`) | Không | Không |
| `td_otp_input` — **chế độ element** (0.27.0, tự bật) | host `<td-otp-input data-td-ssr="otp-input@1">` chứa sẵn cùng input + 6 ô trang trí | Không (input native chạy ngay) | **Có** — nạp module `otp-input`: nhận **tại chỗ**, giữ mã đang gõ |
| `td_number_input` (0.30.0) | `div.td-field.td-number` + `input.td-number__control` **native** `type=number` (giá trị chuẩn, `min` ngầm `0`, `step` theo `decimals`) | Không | Không |
| `td_number_input` — **chế độ element** (0.30.0, tự bật) | host `<td-number-input data-td-ssr="number-input@1">` chứa sẵn cùng cây | Không (input native chạy ngay, gửi số sạch) | **Có** — nạp module `number-input`: nhận **tại chỗ**, hiện `12.990.000` |
| `td_masked_value` (0.31.0) | **luôn** host `<td-masked-value data-td-ssr="masked-value@1">` chứa chuỗi che + nút toggle + live region — **không bao giờ** giá trị thật | Không (chưa có JS: chỉ thấy chuỗi che, nút ẩn) | **Có** — nạp module `masked-value`: nhận **tại chỗ** |
| `td_media_field` (0.32.0) | **luôn** host `<td-media-field data-td-ssr="media-field@2">` chứa sẵn khung (tỉ lệ bằng SVG sizer), ảnh xem trước, ô mở + nút X (gỡ) / cắt + chữ tỉ lệ dưới khung + **hidden input** gửi `assetId` (và ô alt / crop ở chế độ usage) | Không (form gửi đúng hình dạng; chưa có JS thì nút ẩn, giữ chỗ) | **Có** — nạp module `media-field`: nhận **tại chỗ**, gỡ hidden input |
| `td_media_gallery` (0.43.0) | **luôn** host `<td-media-gallery data-td-ssr="media-gallery@2">` chứa sẵn lưới ô (tỉ lệ bằng SVG sizer), ảnh, tay nắm / X gỡ / Cắt / Mô tả / Đặt bìa, ô "+" Thêm ở cuối lưới (0.81, `@2`) + **hidden input** gửi danh sách (`name[]` / `name[i][…]`, ô alt có `name`) | Không (form gửi đúng hình dạng theo thứ tự server in; chưa có JS thì nút ẩn, giữ chỗ) | **Có** — nạp module `media-gallery`: nhận **tại chỗ**, gỡ hidden input |
| `td_scan_input` (0.38.0) | `div.td-scan` + `input.td-scan__input` **native** (`autocomplete="off"`, `enterkeyhint="done"`…) | Không (Enter submit form) | Không |
| `td_scan_input` — **chế độ element** (0.38.0, tự bật) / **`multiple`** (luôn element) | host `<td-scan-input data-td-ssr="scan-input@1">` + cùng input; `multiple`: + `textarea` nhập tay + danh sách + một **hidden input** mỗi mã | Không (form gửi mã in sẵn + dòng textarea) | **Có** — nạp module `scan-input`: nhận **tại chỗ**, gỡ hidden / textarea, dòng textarea qua `validate` |
| `td_filter_chips` (0.39.0) | **luôn** host `<td-filter-chips data-td-ssr="filter-chips@1">` chứa sẵn đúng cây component (nhóm, mỗi chip một `li` với nhãn / giá trị / ×, "Xoá tất cả", live region) | Không (× có `href` là **link** chạy ngay; × không link thì vô hình, giữ chỗ) | **Có** — nạp module `filter-chips`: nhận **tại chỗ** |
| `td_tabs` | host `<td-tabs>` + khối `.td-tabs` đúng như td-tabs dựng (tablist, viên chỉ báo ẩn, mỗi thẻ một `button` với nhãn / icon / số đếm hoặc chấm) | Không (chỉ tạo dáng; thẻ chưa bấm được) | **Không nhận tại chỗ**: site gán `tabs`, td-tabs dựng lại đúng hàng — [tabs.md](../components/tabs.md#php-td_tabs) |
| `td_steps` (0.45.0) | **luôn** host `<td-steps data-td-ssr="steps@1">` chứa sẵn đúng cây component (mỗi bước một `li` với marker / nhãn / chữ trạng thái / mô tả, dòng tóm tắt) | Không (bước có `href` là **link**; bước bấm được không link in như bước thường) | **Có** — nạp module `steps`: nhận **tại chỗ** |
| `td_timeline` (0.45.0) | **luôn** host `<td-timeline data-td-ssr="timeline@1" time-zone="…">` chứa sẵn nhóm ngày, mục, `<details>` chi tiết, "Xem thêm" (link) | Không (chi tiết mở bằng `<details>`, "Xem thêm" là link `more_href`) | **Có** — nạp module `timeline`: nhận **tại chỗ** (tính lại chữ nhãn ngày) |
| `td_datetime_picker` / `td_date` (0.56.0; hợp đồng `@2` từ 0.60.0) | **luôn** host `<td-datetime-picker data-td-ssr="datetime-picker@2">` + **một** `<input type="date\|datetime-local">` **native** (`name`, `min` / `max`, `required`, `disabled`) tạo dáng như trigger + trigger ẩn | Không (ô ngày native chạy ngay) | **Có** — nạp module `datetime-picker`: nhận **tại chỗ**, giữ giá trị đã sửa, gỡ ô native (cùng hộp: không xô lệch) |
| `td_datetime_range` (0.40.0) | **luôn** host `<td-datetime-range data-td-ssr="datetime-range@1">` + hai `<input type="date\|datetime-local">` **native** (`{name}[start]` / `{name}[end]`, `min` / `max`, `required` theo mốc) + trigger ẩn | Không (hai ô ngày native chạy ngay) | **Có** — nạp module `datetime-range`: nhận **tại chỗ**, giữ giá trị đã sửa, gỡ ô native (0.51.1: khi JS bật, hai ô nằm trong một hộp giống trigger — không xô lệch) |
| `td_diff` / `td_diff_snapshots` (0.46.0) | **luôn** host `<td-diff data-td-ssr="diff@1">` chứa sẵn bảng so sánh đầy đủ (hàng không đổi / JSON / giá trị dài là `<details>` native) | Không (đọc được ngay, `<details>` mở được không cần JS) | **Có** — nạp module `diff`: nhận **tại chỗ** (không đọc dữ liệu ngược từ DOM) |
| `td_check_matrix` (0.47.0) | **luôn** host `<td-check-matrix data-td-ssr="check-matrix@1" data="{JSON}">` + **form không JS đầy đủ**: một hidden `name[col]=""` mỗi cột (đầu), một checkbox `name[col][]=row` mỗi ô áp dụng được (ô khoá-tick: checkbox `disabled` + hidden ngay sau), `name[_v]=1` (cuối); ô hàng loạt / nút nhóm / chọn cột `disabled`. **0.95.0** `'mode' => 'override'`: `check-matrix@2`, một `<select>` `name[col][row]` mỗi ô, `name[_v]=2` — component đọc lựa chọn trước JS rồi render lại (không nhận tại chỗ) | Không (form gửi đúng FormData của component, từng byte) | **Có** — nạp module `check-matrix`: so **từng node** với `data`, nhận **tại chỗ** (giữ ô đã tick trước khi JS tải), gỡ marker / hidden / sentinel |
| `td_color_picker` (0.48.0) | `div.td-color` + ô màu xám + `input.td-color__input` **chữ** (`pattern="#[0-9a-fA-F]{6}"` — **không** `type=color`) | Không (chỉ nhận `#RRGGBB`) | Không |
| `td_color_picker` — **chế độ element** (0.48.0, tự bật) | host `<td-color-picker data-td-ssr="color-picker@1">` + cùng ô | Không (ô chữ native chạy ngay) | **Có** — nạp module `color-picker`: nhận **tại chỗ**, bọc ô màu vào nút mở popup |
| `td_icon_picker` (0.94.0) | **luôn** host `<td-icon-picker data-td-ssr="icon-picker@1">` + nút ô (icon + tên canonical; nhãn VI khi `trigger_text => 'label'`, 0.96.1) + nút xoá + `input type=hidden` mang `name` / `value` | Không (form vẫn gửi giá trị qua input ẩn; không mở được lưới) | **Có** — nạp module `icon-picker`: nhận **tại chỗ**, gỡ input ẩn |
| `td_choice_group` (0.49.0) | **luôn** host `<td-choice-group data-td-ssr="choice-group@1">` + radio **native** mang `name` thật (`required` trên mọi radio, `checked` trên lựa chọn đang chọn), ô màu = `fill` của SVG, ảnh = `<img>` | Không (radio native: form gửi `name=value`, mũi tên chạy) | **Có** — nạp module `choice-group`: nhận **tại chỗ** (cùng radio, giữ lựa chọn + focus), radio sang nhóm riêng không form owner |
| `td_number_input` — **`stepper`** (0.49.0, chỉ element) | như element + hai nút − / + trong hộp (ẩn, giữ chỗ tới khi module tải) | Không (ô native chạy) | **Có** — nhận tại chỗ cả hai nút |
| `td_copy` (0.27.0) | **luôn** host `<td-copy data-td-ssr="copy@1">` chứa nguồn `<code>` + nút icon + live region | Không (chưa có JS: hiện mã để bôi đen, ẩn nút) | **Có** — nạp module `copy`: nhận **tại chỗ** (0.51.1: host đã cao bằng nút khi JS bật — bề rộng đổi theo thiết kế) |
| `td_rating` (0.50.0) | **luôn** host `<td-rating data-td-ssr="rating@1">` chứa sẵn đủ cây (sao tô theo `data-fill`, chữ "4,3 trên 5 sao", số lượt) | Không (chỉ đọc, đủ hình không JS) | **Có** — nạp module `rating`: nhận tại chỗ khi khớp, ngược lại render lại (không state) |
| `td_carousel` (0.50.0) | **luôn** host `<td-carousel data-td-ssr="carousel@1">` + khung (viewport > track > slide **HTML tin cậy của site**) + thanh điều khiển JS-only giữ chỗ + live region | Không (dải cuộn snap native) | **Có** — nạp module `carousel`: nhận khung tại chỗ, **không chạm slide**, thêm nút / chấm |
| `td_icon` | `svg.td-icon` đủ hình (có `viewBox`) | Không | — |
| `td_badge` | `span.td-badge…` (thuần CSS) | Không | — |
| `td_card` (0.95.0) | `a.td-card` (cả card là một link) hoặc `div.td-card` (thuần CSS) | Không | — |
| `td_setting_row` (0.145.0) | `div.td-setting-row` (thuần CSS; `depends_on => false` bọc control trong `fieldset[disabled]`) | Có (khoá dòng con bằng fieldset) | Tuỳ chọn — `bindSettingRows` ([Setting row](../components/setting-row.md#php)) |
| `td_alert` | host `<td-alert>` chứa sẵn khối `div.td-alert` đầy đủ | Không (có dáng ngay) | **Có** — nạp module `alert`: nâng cấp tại chỗ + nút đóng |
| `td_form_summary` (0.162.0) | `div.td-form-summary[role=alert][tabindex=-1]` + danh sách lỗi, mục gắn ô là `<a href="#id">` (thuần CSS) | Không (link nhảy tới ô chạy ngay) | — ([Form validation › PHP](../components/form-validation.md#php-td-form-summary)) |

<a id="php-helpers-bang-ham"></a>
## Bảng hàm

Tên và thứ tự tham số trùng adapter tham chiếu của 135 (`src/Ui/markup.php`):

```php
td_icon(string $name, string $size = 'm', string $label = '', string $variant = ''): string   // $variant 'filled': 0.104.0
td_button(string $label, array $opts = []): string
td_link(string $label, string $href, array $opts = []): string
td_field(string $name, string $value = '', array $opts = []): string
td_dropdown(string $name, array $options, string|int|null $value = '', array $opts = []): string
td_toggle(string $name, bool $checked = false, string $label = '', array $opts = []): string
td_checkbox(string $name, bool $checked = false, string $label = '', array $opts = []): string
td_badge(string $text, array $opts = []): string          // 0.18.0
td_card(string $title, array $o = []): string              // 0.95.0
td_alert(string $message, array $opts = []): string       // 0.18.0
td_empty(string $title, string $message = '', array $opts = []): string   // 0.26.0 (luôn element)
td_otp_input(string $name, array $opts = []): string      // 0.27.0
td_copy(string $value, array $opts = []): string          // 0.27.0 (luôn element)
td_multiselect(string $name, array $options, array $selected = [], array $opts = []): string   // 0.28.0
td_tree_select(string $name, array $tree, string|int|array|null $selected = null, array $opts = []): string   // 0.29.0
td_number_input(string $name, mixed $value = null, array $opts = []): string   // 0.30.0
td_masked_value(string $masked, array $opts = []): string   // 0.31.0 (luôn element, không có tham số giá trị thật)
td_media_field(string $name, mixed $assetId = null, array $o = []): string    // 0.32.0 (luôn element; $assetId chỉ string | int)
td_action_button(string $action, array $o = []): string   // 0.36.0 (xem docs/components/action-button.md)
td_media_gallery(string $name, array $items = [], array $o = []): string   // 0.43.0 (luôn element)
td_steps(array $steps, array $o = []): string        // 0.45.0 (luôn element)
td_timeline(array $items, array $o = []): string     // 0.45.0 (luôn element)
td_diff(array $items, array $o = []): string         // 0.46.0 (luôn element)
td_diff_snapshots(string|\stdClass|array|null $before, string|\stdClass|array|null $after, array $o = []): string   // 0.46.0
td_scan_input(string $name, array $o = []): string   // 0.38.0 (multiple: luôn element)
td_filter_chips(array $items, array $o = []): string        // 0.39.0 (luôn element)
td_form_summary(array $errors, array $o = []): string      // 0.162.0: khung tổng hợp lỗi server (markup thuần CSS), xem docs/components/form-validation.md#php-td-form-summary
td_field_label(string $label, array $o = []): string        // nhãn .td-field__label đứng riêng (for → label, không → span), xem php-helpers-controls.md#php-helpers-controls-td-field-label
td_tabs(array $tabs, array $o = []): string                 // hàng thẻ in sẵn của <td-tabs>, xem docs/components/tabs.md#php-td_tabs
td_datetime_range(string $name, ?string $start = null, ?string $end = null, array $o = []): string   // 0.40.0 (luôn element)
td_datetime_picker(string $name, ?string $value = null, array $o = []): string   // 0.56.0 (luôn element; mặc định mode datetime)
td_date(string $name, ?string $value = null, array $o = []): string              // 0.56.0 (= td_datetime_picker, ép mode date)
td_check_matrix(string $name, array $columns, array $rows, array $value = [], array $o = []): string   // 0.47.0 (luôn element + form không JS)
td_color_picker(string $name, array $o = []): string   // 0.48.0
td_color_value(mixed $v): ?string                      // 0.48.0: chuẩn hoá màu POST → '#rrggbb' | '' | null
td_icon_picker(string $name, array $o = []): string    // 0.94.0 (luôn element)
td_icon_value(mixed $v, array $o = []): ?string          // 0.94.0: chuẩn hoá icon POST → tên canonical | '' | null; $o['none_value'] 0.96.1
Td::iconSearchData(): array                            // 0.94.0: nhãn + từ khoá tìm kiếm (kit + site), đọc lười
Td::registerIconSearchData(array $defs): void          // 0.94.0: metadata tìm kiếm cho icon site
td_avatar(?string $src, string $name = '', string $size = 'm'): string   // 0.105.0 (xem docs/components/avatar.md)
td_dropzone(string $name, array $o = []): string        // 0.100.0 (xem docs/components/dropzone.md#php-01000)
td_choice_group(string $name, array $options, string|int|null $value = null, array $o = []): string   // 0.49.0 (luôn element)
td_rating(int|float|string|null $value, array $o = []): string   // 0.50.0 (luôn element, chỉ đọc)
td_carousel(array $slides, array $o = []): string   // 0.50.0 (luôn element; slide = Td::html(markup của template) | chuỗi = chữ)
td_hint(string $for, string|TdTrustedHtml $content, array $o = []): string   // 0.54.0 (gợi ý cho control của site)
td_setting_row(string $label, string|TdTrustedHtml $control, array $o = []): string   // 0.145.0 (xem docs/components/setting-row.md#php)
Td::html(string $html): TdTrustedHtml   // 0.50.0: đánh dấu markup TIN CẬY (opt-in hatch của td_carousel) — không bao giờ cho input người dùng
td_import_map(array $extra = []): array
td_import_map_tag(array $extra = [], ?string $nonce = null): string
td_stylesheet_tag(?string $nonce = null): string
td_stylesheet_tags(array $keys, ?string $nonce = null): string   // 0.149.0: CSS theo component (dist/css/), xem docs/guides/css-per-component.md
```

Class `TdComponents\Td` (static): `configure` (+ option `ssr_elements`, 0.25.0), `ssrElements()`, `baseUrl`, `kitDir`,
`importMap`, `importMapTag`, `stylesheetTag`, `stylesheetTags` / `cssFiles` (0.149.0), `modulePreloads` (0.25.0),
`registerIcons`, `siteIcons`, `hasIcon`, `iconAliases()`, `icon($name, $size, $label, $class, $variant)` (`$variant = 'filled'` vẽ bản tô đặc như `tdIcon(name, { variant: 'filled' })`, 0.104.0; tên chưa có bản tô đặc vẽ bản nét, xem [icons › Icon tô đặc](../components/icons.md#icon-tô-đặc-01040); 0.26.0: `$size` nhận cả số
nguyên 8–128 = px → `width` / `height`, như `tdIcon(name, { size: n })`), và các tiện ích an toàn dùng lại được
trong template của site: `e()` (escape), `attrs()` (in attribute đã lọc), `safeUrl()`, `classTokens()`, `uid()`,
`safeFilename()`, `safeColor()` (0.49.0: màu CSS an toàn hoặc `''`, cùng bảng ca với `safeColor` của JS), `registerActionPresets()` / `actionPreset()` (0.56.0: đăng ký / tra preset của `td_action_button`, xem [action-button](../components/action-button.md)). Hằng
`Td::JSON_FLAGS` cho JSON in vào HTML.

Mọi option không nhận ra bị **bỏ qua** (không lỗi); giá trị ngoài whitelist rơi về mặc định.

Option chung cho các control:

| Option | Ý nghĩa |
|---|---|
| `id` | id tường minh. Không có → id duy nhất trong request (`f-{name}-1`, `dd-{name}-2`…) |
| `class` | class thêm của site — chỉ nhận token hợp lệ `[A-Za-z_][A-Za-z0-9_-]*`, token khác bị bỏ |
| `attrs` | attribute thêm (mảng `tên => giá trị`; `true` = attribute rỗng, `null`/`false` = bỏ). Tên qua whitelist (xem [An toàn](#an-toàn-escape-và-whitelist)); tên helper đã in (ví dụ `class`, `type`) không bị ghi đè hay nhân đôi |

<a id="php-helpers-an-toan-escape-va-whitelist"></a>
## An toàn: escape và whitelist

Mọi giá trị được escape ở đầu ra, nhãn / value truyền chuỗi **thô**: xem [Escape ở đầu ra](../concepts/php-adapter-model.md#php-adapter-model-escaping).
- **Tên attribute** trong `attrs` / `input_attrs` — **danh sách cho phép** (0.17.0): `aria-*`, `data-*`, và `id`,
  `title`, `lang`, `dir`, `role`, `tabindex`, `hidden`, `translate`, `accesskey`, `autofocus`, `autocomplete`,
  `inputmode`, `enterkeyhint`, `autocapitalize`, `spellcheck`, `placeholder`, `readonly`, `required`, `disabled`,
  `maxlength`, `minlength`, `min`, `max`, `step`, `pattern`, `size`, `rows`, `cols`. Mọi tên khác bị bỏ im lặng —
  gồm event handler `on*`, `style`, thuộc tính mang URL, và thuộc tính **đổi hành vi form** (`form`, `formmethod`,
  `formenctype`, `formtarget`, `formnovalidate`, `formaction`, `dirname`, `popovertarget`, `commandfor`) vì chúng có
  thể làm lộ mật khẩu qua URL (`formmethod="get"`) hay gắn nút vào form khác. Cần một thuộc tính ngoài danh sách thì
  in markup riêng. URL chỉ vào qua option có kiểm tra (`href` của `td_button`/`td_link`).
- **URL** (`href`): whitelist `https:` `mailto:` `tel:` + tương đối + `#` (`http:` chỉ với `Td::allowHttpLinks(true)`); tab/xuống dòng bị bỏ và khoảng trắng
  đầu/cuối bị cắt trước khi kiểm tra (như trình duyệt), nên `java\tscript:` hay ` javascript:` cũng bị chặn.
- **Class**: chỉ token `[A-Za-z_][A-Za-z0-9_-]*`.
- **JSON** (import map, icon cho JS): cờ `JSON_HEX_*`.
- Giá trị enum (variant, size, type, target, inputmode…) ngoài whitelist → mặc định, không bao giờ in nguyên văn.

Adapter không thay kiểm tra phía server: [Giới hạn của adapter](../concepts/php-adapter-model.md#php-adapter-model-server-checks).
