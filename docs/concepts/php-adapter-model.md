[Tài liệu](../README.md) › [Khái niệm](README.md) › Mô hình adapter PHP

<a id="php-adapter-model"></a>
# Mô hình adapter PHP: vì sao helper in markup như vậy

Giải thích lý lẽ đằng sau `php/td.php`: khi nào chọn helper hay custom element, vì sao có chế độ element, markup SSR được tin tới đâu, escape ra sao. Bảng "helper nào in gì" nằm ở [Bảng helper](../reference/php-helpers.md#php-helpers-matrix); cách cài đặt ở [Adapter PHP](../guides/php-adapter.md).

<a id="php-adapter-model-when"></a>
## Khi nào dùng helper, khi nào dùng custom element

- Bốn helper đầu in **control native đứng riêng** mang đúng class BEM của component. `td.css` tạo dáng giống hệt
  component (có test so computed style), còn submit, `required`, `pattern`, `min`/`max`, `type=month`,
  `type=datetime-local`, nút submit có `name`/`value`… là **của trình duyệt**. Không cần JS, không có bước upgrade.
- Cần hành vi JS (nút `loading`/`run()`, bộ đếm ký tự, lỗi validate cập nhật động, `setError()`, toggle
  `controlled`/`commit()`…) → viết thẳng custom element `<td-button>`, `<td-input-field>`, `<td-checkbox>`,
  `<td-toggle>` trong template (xem trang từng component). Helper **không** in custom element cho các control này —
  **trừ** ở [chế độ element](../reference/php-helpers-controls.md#chế-độ-element-ssr--hydrate-tại-chỗ-0250): `td_button` / `td_link` (0.25.0) và
  `td_field` / `td_toggle` / `td_checkbox` (0.26.0). Khi bật, helper in host `<td-*>` kèm markup đầy đủ, nên vừa có
  control native khi chưa có JS (submit, validate, trình quản lý mật khẩu), vừa có hành vi component khi module đã
  nạp — không còn "nháy" như khi viết tay `<td-button>Nhãn</td-button>` / `<td-input-field>` rỗng.
- `td_dropdown` luôn upgrade (cả native mode): không có JS thì `<select>` hoạt động bình thường; nạp
  `@dazzxq/td-components/dropdown` thì component đọc `<option>` rồi thay select (xem [td_dropdown](../reference/php-helpers-controls.md#td_dropdown)).
  Chế độ element (0.26.0) tạo dáng select đúng hộp trigger nên lúc thay **không xô lệch**.
- `td_empty` (0.26.0) luôn in `<td-empty-state>` kèm markup đầy đủ (xem [td_empty](../reference/php-helpers-display.md#td_empty-0260)).
- `td_otp_input` (0.27.0) mặc định in ô nhập native; chế độ element in `<td-otp-input>` (xem
  [td_otp_input](../reference/php-helpers-inputs.md#td_otp_input-0270)). `td_copy` (0.27.0) luôn in `<td-copy>` (xem [td_copy](../reference/php-helpers-display.md#td_copy-0270)).
- `td_media_field` (0.32.0) luôn in `<td-media-field>` — không có control native tương đương (xem
  [td_media_field](../reference/php-helpers-media-datetime.md#td_media_field-0320)); `ssr_elements` / `element` không áp dụng.
- `td_media_gallery` (0.43.0) luôn in `<td-media-gallery>` (xem [td_media_gallery](../reference/php-helpers-media-datetime.md#td_media_gallery-0430)).

<a id="php-adapter-model-element-mode"></a>
## Vì sao có chế độ element

Viết tay `<td-button>Lưu</td-button>` thì trước khi module JS tải xong trình duyệt chỉ thấy
chữ "Lưu" trần, rồi đột ngột nhảy thành nút (nháy + xô layout). Chế độ element in **sẵn** cả host lẫn nút đã có dáng;
khi module `@dazzxq/td-components/button` nạp, component **nhận markup tại chỗ** (không thay node con) — không nháy,
không xô layout, nút đang focus vẫn focus. Quyết định kiến trúc: [ADR 0012](../internal/decisions/0012-ssr-hydration.md).

<a id="php-adapter-model-hydrate-trust"></a>
## Hydrate chỉ tin markup của helper

Component chỉ nhận control khi **mọi** node được giữ lại
(control, nhãn, ô icon, spinner) chỉ mang attribute nằm trong allowlist khớp đúng những gì `td_button` / `td_link`
và `render()` có thể in: tên component sở hữu, allowlist `attrs` (`aria-*`, `data-*`, `id`, `title`, `lang`,
`tabindex`, `role`, `accesskey`…) và `data-tooltip`. Có bất kỳ attribute nào khác — `on*`, `style`, `form`,
`formaction`, `formmethod`, `formenctype`, `formtarget`, `formnovalidate`, `srcdoc`, `popovertarget`, `commandfor`… —
thì **không nhận**, render lại sạch từ attribute của host. Spinner (và icon class cũ) phải khớp `render()` từng byte;
SVG của icon registry luôn được vẽ lại. Khi phần tử bị gỡ ra rồi gắn lại, markup được **kiểm lại**: bị sửa trong lúc
tách khỏi trang (cấu trúc hoặc attribute ngoài allowlist) → render lại thay vì gắn listener lại. Đừng tự dựng markup
`data-td-ssr` bằng tay hay từ dữ liệu người dùng — dùng helper.

<a id="php-adapter-model-escaping"></a>
## Escape ở đầu ra

**Mọi giá trị** (nhãn, value, id, placeholder, tooltip, URL, nonce…) qua
`htmlspecialchars(ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8')` và luôn nằm trong nháy kép. Truyền chuỗi **thô**, đừng
escape trước (sẽ bị escape hai lần: `&amp;amp;`).

Danh sách tên attribute, URL, class cho phép: [An toàn: escape và whitelist](../reference/php-helpers.md#an-toàn-escape-và-whitelist).

<a id="php-adapter-model-server-checks"></a>
## Giới hạn của adapter

Adapter **không** thay được kiểm tra phía server: `pattern`/`required`/`min` chỉ là UX, endpoint vẫn phải validate;
`disabled` không phải phân quyền. Xem [Bảo mật](../guides/security.md).
