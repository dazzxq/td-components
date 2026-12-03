[Tài liệu](../README.md) › [Hướng dẫn](README.md) › Chip input: chọn nhiều từ danh sách (multi-select)

# Chip input: chọn nhiều từ danh sách (multi-select)

Công thức multi-select cho [`<td-chip-input>`](../components/chip-input.md). Tra cứu attribute, property, method, event, hook, token: [trang chuẩn](../components/chip-input.md).

<a id="td-chip-multi-1"></a>
## 11. Chọn nhiều từ danh sách — multi-select (0.28.0)

Khi người dùng chỉ được **chọn** từ danh sách có sẵn (vai trò, thành phố, chuyên mục…), bật `selection-only`. Đây là
"multi-select" của kit — `<td-dropdown>` vẫn chỉ chọn **một** giá trị.

```html
<td-chip-input id="roles" name="roles[]" label="Vai trò" placeholder="Lọc vai trò…"
               selection-only select-all max-items="3"></td-chip-input>
```

```js
document.getElementById('roles').options = [
  { value: 'admin', label: 'Quản trị', description: 'Toàn quyền' },
  { value: 'editor', label: 'Biên tập viên' },
  { value: 'owner', label: 'Chủ sở hữu', disabled: true },            // không chọn được
  { label: 'Cộng tác', options: [                                       // nhóm (một cấp, như <optgroup>)
    { value: 'author', label: 'Tác giả' },
    { value: 'guest', label: 'Khách mời' },
  ] },
  { label: 'Ngừng dùng', disabled: true, options: [{ value: 'old', label: 'Cũ' }] }, // cả nhóm bị khoá
];
```

Khác với chế độ thường:

- **Chữ gõ chỉ để lọc**, không bao giờ thành chip. Enter khi không có mục đang trỏ → không làm gì và **không
  submit form** (kể cả khi ô trống). `allow-create` bị **bỏ qua** (cảnh báo `console.warn` một lần mỗi phần tử).
- Listbox có `aria-multiselectable="true"`; mục **đã chọn vẫn hiện** trong danh sách với ô đã tick. Từ 0.36.0 mỗi mục có
  [ô tick chung](../components/checkbox.md#phần-hình-dùng-chung-td-check-0360) cỡ `sm` **luôn hiện** (hộp rỗng = chưa chọn, đúng hình
  `td-checkbox`; trước là ✓ trần chỉ hiện khi chọn). Hai trạng thái tách
  riêng: `aria-selected="true|false"` = **có trong lựa chọn**; mục bàn phím đang trỏ = `data-active` trên option +
  `aria-activedescendant` trên ô nhập. Mũi tên chỉ di chuyển, **không** đổi lựa chọn.
- **Enter / click lật chọn** mục đang trỏ (chưa chọn → thêm, đã chọn → bỏ). **Space là dấu cách** (ô nhập là ô gõ chữ).
  Popup **giữ mở** sau mỗi lần chọn, chữ lọc giữ nguyên; thêm attribute `close-on-select` để đóng (và xoá chữ) sau mỗi lần
  chọn. Xoá hết chữ lọc khi popup đang mở → hiện lại toàn bộ danh sách.
- Backspace ở ô rỗng giữ hành vi cũ: focus nút xoá của chip cuối (không xoá).
- **Mục bị khoá** — `disabled: true`, thuộc nhóm `disabled`, hoặc **chưa chọn** khi đã đủ `max-items` — có
  `aria-disabled="true"`, chữ xám: click bị bỏ qua, mũi tên **nhảy qua**, chọn-tất-cả bỏ qua. Mục **đã chọn luôn bỏ chọn
  được** (kể cả khi đầy, kể cả mục `disabled` được gán sẵn bằng code). Khi đầy, popup **không** đóng (để bỏ chọn được) và
  trình đọc màn hình nghe "Đã đạt tối đa N mục".
- **Nhóm**: object `{ label, disabled?, options: [mục…] }` (một cấp). Hiển thị: `div[role="group"]` có
  `aria-labelledby` trỏ tới tiêu đề nhóm (`role="presentation"`), các mục bên trong. Lọc chữ chỉ áp lên **mục lá** (gõ tên
  nhóm không khớp gì); nhóm rỗng sau lọc bị ẩn. `search()` cũng có thể trả nhóm theo cùng hình dạng. Ngoài
  `selection-only`, nhóm **không** được hỗ trợ (giữ nguyên hành vi cũ: object không có `value` bị bỏ).
- Gán `value` chỉ bằng value (`['editor']`, attribute `value='["editor"]'`) → chip lấy **label từ `options`** (kể cả khi
  `options` được gán sau).

**Chọn tất cả (`select-all`, chỉ có tác dụng cùng `selection-only`)**: dòng đầu listbox
`.td-chip-input__option--all` (là một `role="option"`, tới được bằng bàn phím như mọi mục) ghi "Chọn tất cả (N)" — N = số
mục **đang hiện** (sau lọc) không bị `disabled`. Chọn → thêm mọi mục đang hiện chưa chọn (dừng ở `max-items`, thông báo
"Đã thêm n mục"). Khi không thêm được gì nữa (đã chọn hết, hoặc đã đầy) dòng đổi thành "Bỏ chọn tất cả (N)" → gỡ các mục
**đang hiện** đã chọn (mục đã chọn nhưng đang bị lọc khuất thì giữ). Ô tick của dòng (0.36.0): rỗng khi chưa chọn mục
đang hiện nào, **vạch ngang (lưng chừng)** khi đã chọn một phần và còn thêm được, đã tick khi dòng là "Bỏ chọn tất cả". Phát **một** `change` với `addedItems` /
`removedItems`. Không bao giờ chọn mục chưa tải (kết quả server ngoài trang hiện tại là việc của app).

**Nâng cấp từ `<select multiple>` (progressive enhancement)** — như `<td-dropdown>` 0.17 nhưng cho chọn nhiều:

```html
<label for="city">Thành phố</label>
<td-chip-input select-all>
  <select multiple id="city" name="cities[]" required>
    <optgroup label="Miền Bắc">
      <option value="hn" selected>Hà Nội</option>
      <option value="hp">Hải Phòng</option>
    </optgroup>
    <optgroup label="Miền Nam" disabled><option value="hcm">TP Hồ Chí Minh</option></optgroup>
    <option value="hue" data-description="Cố đô" data-swatch="#f59e0b">Huế</option>
  </select>
</td-chip-input>
```

- Lần connect đầu, `<select multiple>` là **con trực tiếp** → `options` (option → mục, `<optgroup>` → nhóm, `disabled`
  giữ nguyên, `data-description` → `description`, `data-swatch` → `swatch` (0.82.0; qua cổng màu, sai → bỏ)), `name` / `required` / `disabled` / `aria-label` của select lên host (khi
  host chưa có), `<label for="{id select}">` bên ngoài trỏ sang host, `selection-only` **tự bật**, rồi select bị gỡ
  (component gửi form thay nó). Không có select (hoặc `<select>` không `multiple`) → hành vi như cũ.
- **Lựa chọn ban đầu**, theo thứ tự ưu tiên: (1) property JS gán sớm (`value` / `options` gán trước khi phần tử nâng
  cấp), (2) attribute `value` của host, (3) lựa chọn **đang sống** của select (người dùng đã chọn trước khi JS chạy). Option
  `selected` nhưng `disabled` (hoặc trong `<optgroup disabled>`) **vẫn được giữ** trong lựa chọn (và trong mặc định
  reset), kèm thông tin khoá: không thêm lại được, nhưng **bỏ chọn được** như mọi mục đã chọn bị khoá. Lưu ý: sau nâng
  cấp component gửi cả giá trị đó, khác select native (native bỏ qua option disabled khi gửi form).
- **Reset form** → các option có `selected` gốc (`defaultSelected`), như select đã thay; không có select → attribute
  `value`.
- Select **đang được focus** lúc module nạp (mọi `<select multiple>` con trực tiếp, có hay không vỏ PHP
  `data-td-ssr="chip-input@1"`) → không đụng gì cho tới khi nó **blur**, rồi nâng cấp một lần với lựa chọn lúc đó.

**PHP**: `td_multiselect('roles[]', $options, $selected, [...])` in sẵn `<select multiple>` (chạy không cần JS); chế độ
element in `<td-chip-input data-td-ssr="chip-input@1" name="…" selection-only>` + select đó → component nâng cấp như trên. Xem
[Adapter PHP › td_multiselect](../guides/php-adapter.md#td_multiselect-0280). Từ 0.92.0 host cũng mang `name` ngay từ server (form tách rời / clone tìm được `td-chip-input[name]` trước nâng cấp).

**Dòng tạo mới trong multi-select (0.87.0).** `selection-only` không tạo chip từ chữ gõ (`allow-create` bị bỏ qua). Muốn
có lối "thêm mục chưa có" thì đặt `create-label`: cuối danh sách có một dòng ghim đáy (luôn thấy khi cuộn), icon `+`.
Ô gõ rỗng → dòng ghi `create-label`; có chữ → `Thêm “{chữ}”` (`labels.create`), hoặc, từ 0.117.0, nếu `create-label`
chứa `{text}` thì chính `create-label` với `{text}` thay bằng chữ gõ. Bấm / Enter trên dòng đó → popup đóng,
chữ lọc bị xoá, focus ở lại ô gõ, rồi phát event `create` với `{ query }` (chữ đã gõ, `''` nếu rỗng). Component **không**
tự thêm gì và không phát `change`: site tự tạo bản ghi (mở form, gọi API…) rồi gán `options` + `value`.

```js
roles.setAttribute('create-label', 'Tạo vai trò mới');
roles.addEventListener('create', async (e) => {
  const item = await api.createRole(e.detail.query); // site tự hỏi tên nếu query rỗng
  roles.options = [...roles.options, item];
  roles.value = [...roles.getValue(), item];
});
```

- Bàn phím: dòng tạo là mục cuối; ↓ đi tới, ↑ từ mục đầu vòng về nó. Home / End vẫn là phím con trỏ của ô gõ.
- Dòng hiện cả khi lọc không ra kết quả và khi chưa có option nào; không hiện lúc đang tải / lỗi. Đầy `max-items` vẫn
  bấm được. "Chọn tất cả" không tính dòng này.
- Không có `selection-only` và cũng không có `allow-create` → `create-label` không có tác dụng (cảnh báo console một lần:
  cần `selection-only` hoặc `allow-create`). Với `allow-create` xem [mục 6](../guides/chip-input-create.md#6-tạo-mục-mới-allow-create-create).

<a id="td-chip-multi-2"></a>
## 12. Trước khi JS tải — `td_multiselect` element mode (0.51.1)

Khi trình duyệt chạy JS (`@media (scripting: enabled)`), select `select.td-chip-input__native` của host chưa define cao
**đúng một hộp chip** (`--td-field-h-md`, cuộn được) → nâng cấp không xô lệch **khi chip đã chọn vừa một dòng**.
**Ngoại lệ có chủ đích** ([ADR 0025](../internal/decisions/0025-pre-upgrade-parity.md)): nhiều chip / chip dài xuống
dòng sau nâng cấp → trang dịch xuống **đúng bằng số dòng chip thêm**, không có cú nhảy nào khác (nhãn, mép trên hộp, bề
rộng giữ nguyên). CSS không biết trước số dòng nếu không in sẵn chip (đổi contract `chip-input@1`). Tắt JS: list giữ
nguyên số dòng như cũ. Chế độ native (`div.td-multiselect`) không nâng cấp nên không liên quan.
