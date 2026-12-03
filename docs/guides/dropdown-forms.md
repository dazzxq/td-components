[Tài liệu](../README.md) › [Hướng dẫn](README.md) › Dropdown trong form: phụ thuộc nhau, lỗi, nâng cấp từ select

# Dropdown trong form: phụ thuộc nhau, lỗi, nâng cấp từ select

Công thức dùng [`<td-dropdown>`](../components/dropdown.md) trong form: dropdown phụ thuộc nhau, báo lỗi, nâng cấp từ `<select>` native (SSR). Tra cứu attribute / property / event: [trang Dropdown](../components/dropdown.md).

<a id="td-dropdown-forms-6"></a>
## 6. Dropdown phụ thuộc nhau (Tỉnh → Quận)

```js
const province = document.getElementById('province');
const district = document.getElementById('district');
province.addEventListener('change', async (e) => {
  district.setValue(null);
  district.updateData(e.detail.value ? await loadDistricts(e.detail.value) : []);
});
```

<a id="td-dropdown-forms-8"></a>
## 8. Báo lỗi (lỗi server, lỗi tự kiểm)

```js
dd.setError('Vui lòng chọn thành phố hợp lệ');   // viền đỏ + dòng lỗi + aria-invalid
dd.clearError();
```

Hoặc bằng attribute: `<td-dropdown error-text="…">`. Xem [TdFormValidation](../components/form-validation.md) để map lỗi server hàng loạt.

<a id="td-dropdown-forms-9"></a>
## 9. Nâng cấp từ `<select>` native (SSR / không JS)

Từ 0.17.0, in một `<select>` bình thường **bên trong** `<td-dropdown>`. Chưa có JS (hoặc JS lỗi): select native hoạt
động và submit như thường. Khi component được nạp, nó **thay** select:

```html
<label for="city-sel">Thành phố</label>
<td-dropdown>
  <select id="city-sel" name="city" required>
    <option value="">Chọn…</option>
    <optgroup label="Miền Bắc">
      <option value="hn" selected>Hà Nội</option>
      <option value="hp">Hải Phòng</option>
    </optgroup>
    <optgroup label="Miền Nam" disabled>
      <option value="sg">Sài Gòn</option>
    </optgroup>
  </select>
</td-dropdown>
```

Khi gắn vào trang **lần đầu**, nếu host có con trực tiếp `<select>` và chưa có `options` gán bằng JS:

- **options**: mỗi `<option>` → `{ value, label }` (`label` = chữ hiển thị đã trim, hoặc attribute `label` của option
  nếu có), theo đúng thứ tự. `data-swatch` của `<option>` → `swatch` (0.82.0; qua cùng cổng màu, sai → bỏ). Từ 0.84.0 `<optgroup label>` thành **nhóm** (`groups` tự sinh khoá `g0`, `g1`…; option nằm ngoài mọi optgroup xếp cuối,
  không tiêu đề), và `<option>` đọc thêm `data-icon`, `data-icon-tone`, `data-description`, `data-status` +
  `data-status-tone`, `data-meta`, `data-keywords` (trước 0.84.0 optgroup bị làm phẳng). Từ 0.95.0 `data-image` →
  `image` (giữ nguyên chuỗi; cổng URL chạy lúc vẽ, sai → không ảnh). Từ 0.97.0 `data-font` → `font` (kiểm lúc vẽ). Option `disabled` hoặc nằm trong
  `<optgroup disabled>` → `disabled: true`. Key theo `value-key` / `label-key` nếu host có đặt.
- **lựa chọn**: (1) attribute `value` của host nếu có; (2) nếu không, giá trị **đang chọn** của select — gồm cả lựa chọn
  người dùng đã đổi trước khi JS chạy, và option đầu tiên (không bị vô hiệu) khi không option nào `selected`, như native.
- **reset form**: về mặc định theo luật `<select>` — option `selected` cuối cùng, không có thì option đầu tiên không bị
  vô hiệu hoá.
- `name`, `required`, `disabled`, `aria-label` lấy từ select nếu host chưa có.
- `<label for="{id của select}">` được đổi `for` sang id của `<td-dropdown>` (host tự được gán id nếu chưa có) — nhãn
  vẫn đặt tên và bấm vẫn focus dropdown.
- Select bị **gỡ** khỏi DOM, nên không có giá trị gửi trùng.
- `<select multiple>` **không** được nâng cấp (dropdown chỉ chọn một): select giữ nguyên, hoạt động native, có
  `console.warn`. Dùng [`<td-chip-input>`](../components/chip-input.md) nếu cần chọn nhiều có giao diện td.
- Chỉ đọc **một lần**: đổi select sau đó (hoặc gắn lại host) không có tác dụng; dùng `options` / `updateData()`.

**Trước khi JS tải (0.51.1, [ADR 0025](../internal/decisions/0025-pre-upgrade-parity.md)).** Khi host **chưa được
define**, `td.css` cho select con trực tiếp (cả select trần lẫn `select.td-dropdown__native` của chế độ element) đúng
**hộp và dáng của trigger đóng**: cao `--td-field-h-md`, padding, viền, bo góc, font, màu chữ placeholder khi đang chọn
option `value=""`, **chevron vẽ bằng CSS gradient** (`appearance: none`; không ảnh, CSP không đổi), kiểu chữ nhãn của
`.td-dropdown`. Nạp module thì select → trigger **không dịch pixel nào** (đo ở Chromium / Firefox / WebKit, 390 và 1280
px). Không JS: vẫn là select native (chọn, submit, `required`), chỉ đẹp hơn. Cảm ứng: chữ select 16 px (iOS không
phóng to khi chạm), sau nâng cấp trigger 14 px — hộp vẫn khớp. Forced colors: mũi tên hệ thống. Host **đã define** không
bao giờ tạo kiểu cho một `<select>` con (chỉ trạng thái trước nâng cấp).

Nạp component bằng `<script type="module">` (mặc định chạy sau khi HTML parse xong). Nếu module được định nghĩa
**trước** khi parser đọc tới `<select>` bên trong (ví dụ `async` chạy sớm trên trang dài), component sẽ render trước khi
select tồn tại và không nâng cấp được.

Option `value=""` **đứng đầu** (dạng "Chọn…") là **placeholder**, giống quy ước của `td_dropdown()` trong
[adapter PHP](../guides/php-adapter.md#td_dropdown): nó không thành một mục chọn được; chữ của nó thành attribute
`placeholder` của host (nếu host chưa đặt); nếu nó là lựa chọn mặc định thì dropdown = chưa có giá trị (không gửi,
`required` báo thiếu, reset về chưa chọn). Option `value=""` ở vị trí khác vẫn là một mục bình thường.

**Vỏ SSR không xô lệch (0.26.0, hợp đồng `dropdown@1`).** Select native mặc định cao / viền / font khác trigger, nên khi
module tải xong trang bị xô lệch. Đánh dấu host `data-td-ssr="dropdown@1"` và cho select class `td-dropdown__native`
(đây chính là markup `td_dropdown(…, ['element' => true])` của [adapter PHP](../guides/php-adapter.md#td_dropdown-ở-chế-độ-element-vỏ-không-xô-lệch-0260)
in ra; từ 0.92.0 host cũng mang `name` ngay từ server, nên form tách rời / clone từ `<template>` tìm được `td-dropdown[name]` trước nâng cấp):

```html
<td-dropdown data-td-ssr="dropdown@1" id="city" name="city" label="Thành phố" searchable="false" allow-clear="false">
  <label class="td-field__label" for="city-select">Thành phố</label>
  <select class="td-dropdown__native" id="city-select" name="city">…</select>
</td-dropdown>
```

- `td.css` tạo dáng select **đúng hộp của trigger** (chiều cao, padding, viền, bo góc, font, màu theo token
  `--td-field-*`, rộng 100 %) và vẽ **chevron của trigger bằng CSS gradient** (từ 0.51.1: `appearance: none`, không ảnh `data:` — hợp CSP chặt; forced colors trả mũi tên hệ thống).
  Hộp và chevron trùng trigger: thay select → trigger không dịch pixel nào (test 3 engine).
- **Select đang focus khi module tới** (người dùng đang chọn): component không làm gì — không gỡ select, không render,
  không gắn listener — cho tới khi select **blur**; lúc đó nâng cấp đúng **một lần** với lựa chọn tại thời điểm blur,
  focus giữ ở chỗ người dùng vừa chuyển tới. Gỡ host khỏi trang trong lúc chờ → huỷ chờ; gắn lại → xét lại từ đầu.
- Dấu bị gỡ khi nâng cấp. Không có dấu / dấu lệch (`dropdown@2`) → hành vi nâng cấp như trên, không hoãn.
