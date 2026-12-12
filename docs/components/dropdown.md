[Tài liệu](../README.md) › [Components](README.md) › Dropdown

# Dropdown — `<td-dropdown>`

Ô chọn **một** giá trị từ danh sách (thay `<select>`), có ô tìm kiếm trong menu, điều khiển bằng bàn phím theo mẫu
APG "select-only combobox", tự đặt vị trí menu và gửi giá trị trong `<form>` như control gốc. Dùng khi người dùng chọn
đúng 1 mục trong danh sách biết trước (tỉnh/thành, trạng thái, danh mục…).

Không dùng khi: cần chọn **nhiều** mục hoặc gợi ý lấy từ server theo từ khoá → dùng [`<td-chip-input>`](chip-input.md);
cần một menu hành động (Sửa / Xoá…) chứ không phải một giá trị form → dùng [TdMenu](menu.md).

| | |
|---|---|
| Import | `import '@dazzxq/td-components/dropdown'` (class: `import { TdDropdown } from '@dazzxq/td-components/dropdown'`) |
| Loại | Custom element |
| Form-associated | có (`ElementInternals`) |
| Từ phiên bản | 0.1.0 (token-native + APG combobox từ 0.9.0) |

<a id="td-dropdown-example"></a>
## Ví dụ nhanh

```html
<link rel="stylesheet" href="/node_modules/@dazzxq/td-components/td.css">

<form id="f">
  <td-dropdown id="city" name="city" label="Thành phố" required placeholder="Chọn thành phố"></td-dropdown>
  <button type="submit">Lưu</button>
</form>
```

```js
import '@dazzxq/td-components/dropdown';

const dd = document.getElementById('city');
dd.options = [
  { value: 'hn', label: 'Hà Nội' },
  { value: 'sg', label: 'Sài Gòn' },
  { value: 'dn', label: 'Đà Nẵng' },
];
dd.addEventListener('change', (e) => {
  console.log(e.detail.value, e.detail.item); // 'hn', { value: 'hn', label: 'Hà Nội' }
});
```

Danh sách lựa chọn gán bằng JS (property `options` hoặc `updateData()`), **hoặc** (từ 0.17.0) đặt một `<select>`
native làm con trực tiếp — component đọc nó khi gắn vào trang (xem [mục 9](#9-nâng-cấp-từ-select-native-ssr--không-js)).
Gán `options` (và `onChange` / `onSelect`) **trước** khi script component được nạp cũng được: giá trị được nhận khi
phần tử nâng cấp.

<a id="td-dropdown-usage"></a>
## Cách dùng

### 1. Định dạng dữ liệu `options`

`options` là một mảng **object**. Mặc định component đọc key `value` (giá trị gửi đi) và `label` (chữ hiển thị). Các key
khác được giữ nguyên và trả lại cho bạn trong `e.detail.item` / `getSelectedItem()`.

```js
dd.options = [
  { value: 1, label: 'Bản nháp', color: 'gray' },
  { value: 2, label: 'Đã đăng', color: 'green' },
];
```

- So khớp giá trị luôn theo chuỗi: `String(item.value) === String(v)`. Vì vậy `setValue('1')` và `setValue(1)` chọn
  cùng một mục.
- Giá trị gửi lên form là `String(value)`.
- Mảng không hợp lệ (không phải array) được coi là `[]`.
- `disabled: true` (từ 0.17.0; đúng giá trị boolean `true`) → option vẫn hiện (mờ, `aria-disabled="true"`) nhưng
  người dùng **không chọn được** bằng chuột/phím, và bị bỏ qua khi di chuyển bằng ↑↓ / Home / End / PageUp / PageDown /
  type-ahead / tìm kiếm. `setValue()` vẫn chọn được nó (như `<select>` native).
- `swatch` (từ 0.82.0, tuỳ chọn): một **màu CSS** → chấm tròn 12px trước nhãn, ở dòng trong menu và ở trigger khi
  option đó đang được chọn (placeholder không có chấm). Cùng cổng với `swatch` của
  [`td-choice-group`](choice-group.md): hex `#rgb` / `#rgba` / `#rrggbb` / `#rrggbbaa`, `rgb()` / `hsl()`, tên màu, tối đa
  64 ký tự; giá trị khác (`url(…)`, `var(…)`, có `;`…) → **không có chấm**, không báo lỗi. Màu chỉ vào thuộc tính `fill`
  của SVG (không `style`, hợp CSP). Chấm là trang trí (`aria-hidden`): **nhãn phải nói tên màu** ("Đỏ", "Titan đen"), vì
  tên truy cập của option và trigger chỉ là nhãn.
- Từ 0.84.0: icon, dòng mô tả, trạng thái, chữ phụ, từ khoá tìm kiếm và nhóm có tiêu đề, xem
  [mục 1b](#1b-dòng-giàu-thông-tin-và-nhóm-0840).
- Từ 0.95.0: ảnh nhỏ đầu dòng (`image`), xem [mục 1c](#1c-ảnh-đầu-dòng-image-0950).
- Từ 0.97.0: mỗi option hiện bằng phông riêng (`font`), xem [mục 1d](#1d-xem-trước-phông-chữ-font-0970).
- Không hỗ trợ: HTML trong label, chọn nhiều.

```js
dd.options = [
  { value: 'red', label: 'Đỏ', swatch: '#ff0000' },
  { value: 'blue', label: 'Xanh dương', swatch: 'rgb(0, 0, 255)' },
  { value: 'none', label: 'Không màu' }, // không swatch → không chấm
];
```

```js
dd.options = [
  { value: 'hn', label: 'Hà Nội' },
  { value: 'sg', label: 'Sài Gòn', disabled: true }, // hết hàng: thấy nhưng không chọn được
];
```

<a id="1b-dòng-giàu-thông-tin-và-nhóm-0840"></a>
<a id="1c-ảnh-đầu-dòng-image-0950"></a>
<a id="1d-xem-trước-phông-chữ-font-0970"></a>
→ Chuyển sang [Dropdown: dòng giàu thông tin, ảnh, phông](../reference/dropdown-options-rich.md#dropdown-options-rich).

### 2. Dữ liệu từ API có key khác (`value-key` / `label-key`)

```html
<td-dropdown id="author" name="author_id" label="Tác giả" value-key="id" label-key="name"></td-dropdown>
```

```js
const res = await fetch('/api/authors');
document.getElementById('author').options = await res.json(); // [{ id: 7, name: 'Nguyễn A' }, …]
```

### 3. Giá trị ban đầu (kể cả khi options đến sau)

Đặt attribute `value`. Nếu options chưa có, component **nhớ** giá trị đó và tự chọn khi options tới:

```html
<td-dropdown id="status" name="status" label="Trạng thái" value="2"></td-dropdown>
```

```js
// Tải options bất đồng bộ — "2" vẫn được chọn khi dữ liệu về.
document.getElementById('status').options = await loadStatuses();
```

Tương tự, `setValue(v)` gọi trước khi có options sẽ được giữ lại (pending) và áp dụng khi `options` được gán hoặc
`updateData()` được gọi — trừ `''`: không có option giá trị rỗng thì `''` nghĩa là bỏ chọn ngay, không pending.

Attribute `value` chỉ là **lựa chọn ban đầu**: nó được áp ở lần gán `options` đầu tiên (danh sách đầu rỗng, ví dụ đang
tải, thì chờ danh sách sau). Gán lại `options` về sau **giữ** lựa chọn hiện tại của người dùng nếu giá trị đó vẫn có trong
danh sách mới, không kéo về `value`.

Render phía server (PHP) — cách đơn giản nhất là `td_dropdown()` của [adapter PHP](../guides/php-adapter.md#td_dropdown):
in `<td-dropdown>` bọc `<select>` native (chạy khi chưa có JS, được nâng cấp khi module nạp — xem
[mục 9](#9-nâng-cấp-từ-select-native-ssr--không-js)). Nếu danh sách lớn/động, in `value` và nạp options bằng JS:

```php
<td-dropdown id="category" name="category_id" label="Danh mục"
             value="<?= htmlspecialchars((string) $post['category_id'], ENT_QUOTES) ?>"></td-dropdown>
<script type="module">
  import '@dazzxq/td-components/dropdown'; // cần import map hoặc bundler — xem getting-started/installation.md
  document.getElementById('category').options = <?= json_encode($categories, JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT) ?>;
</script>
```

### 4. Tắt tìm kiếm / tắt lựa chọn "Không chọn"

`searchable` và `allow-clear` **mặc định BẬT**. Chỉ tắt được bằng giá trị `"false"`, `"0"` hoặc `"off"` (không phân
biệt hoa thường), hoặc gán property `false`:

```html
<td-dropdown label="Giới tính" searchable="false" allow-clear="false"></td-dropdown>
```

```js
dd.searchable = false;  // → attribute searchable="false"
dd.allowClear = true;   // → xoá attribute (quay lại mặc định BẬT)
```

Chú ý: `<td-dropdown searchable>` hoặc `searchable=""` vẫn là BẬT (khác boolean attribute thông thường).

### 5. Đổi danh sách khi đang dùng

```js
dd.updateData(newList);      // thay danh sách; giữ lựa chọn nếu còn trong danh sách, không còn thì bỏ chọn;
                             // tự đặt lại vị trí nếu menu đang mở
dd.setValue('dn');           // chọn theo giá trị (không phát event change)
dd.setValue(null);           // bỏ chọn
```

<a id="6-dropdown-phụ-thuộc-nhau-tỉnh--quận"></a>
→ Chuyển sang [6. Dropdown phụ thuộc nhau (Tỉnh → Quận)](../guides/dropdown-forms.md#6-dropdown-phụ-thuộc-nhau-tỉnh--quận).

### 7. Callback thay cho event

```js
dd.onChange = (value) => console.log('giá trị', value);   // chỉ nhận value
dd.onSelect = (item) => console.log('item', item);         // nhận cả object (null khi bỏ chọn)
```

Đặt cả hai thì **cả hai** đều chạy: `onSelect` trước, rồi `onChange`, rồi event `change` (từ 0.16.0; trước đó chỉ
`onChange` chạy). Callback ném lỗi → lỗi được ghi `console.error`, callback còn lại và event `change` vẫn chạy.

<a id="8-báo-lỗi-lỗi-server-lỗi-tự-kiểm"></a>
→ Chuyển sang [8. Báo lỗi (lỗi server, lỗi tự kiểm)](../guides/dropdown-forms.md#8-báo-lỗi-lỗi-server-lỗi-tự-kiểm).

<a id="9-nâng-cấp-từ-select-native-ssr--không-js"></a>
→ Chuyển sang [9. Nâng cấp từ `<select>` native (SSR / không JS)](../guides/dropdown-forms.md#9-nâng-cấp-từ-select-native-ssr--không-js).

<a id="10-dòng--thêm-mới-ở-cuối-menu-create-label-0220"></a>
→ Chuyển sang [10. Dòng "＋ Thêm mới" ở cuối menu (`create-label`, 0.22.0)](../guides/dropdown-create-and-action.md#10-dòng--thêm-mới-ở-cuối-menu-create-label-0220).

<a id="11-chế-độ-chọn-để-thêm-modeaction-0850"></a>
→ Chuyển sang [11. Chế độ "chọn để thêm" (`mode="action"`, 0.85.0)](../guides/dropdown-create-and-action.md#11-chế-độ-chọn-để-thêm-modeaction-0850).

<a id="12-nạp-danh-sách-bất-đồng-bộ-load-0860"></a>
→ Chuyển sang [12. Nạp danh sách bất đồng bộ (`load`, 0.86.0)](../guides/dropdown-async-data.md#12-nạp-danh-sách-bất-đồng-bộ-load-0860).

<a id="12b-tìm-phía-server-search-01080"></a>
→ Chuyển sang [12b. Tìm phía server (`search`, 0.108.0)](../guides/dropdown-async-data.md#12b-tìm-phía-server-search-01080).

<a id="13-tự-vẽ-nhãn-dòng-renderoption-0870"></a>
→ Chuyển sang [13. Tự vẽ nhãn dòng (`renderOption`, 0.87.0)](../guides/dropdown-custom-render.md#13-tự-vẽ-nhãn-dòng-renderoption-0870).

<a id="13b-tự-vẽ-giá-trị-trên-trigger-rendervalue-01340"></a>
→ Chuyển sang [13b. Tự vẽ giá trị trên trigger (`renderValue`, 0.134.0)](../guides/dropdown-custom-render.md#13b-tự-vẽ-giá-trị-trên-trigger-rendervalue-01340).

<a id="14-menu-trong-shadow-root-portallocal--portalroot-01210"></a>
→ Chuyển sang [14. Menu trong shadow root (`portal="local"` / `portalRoot`, 0.121.0)](../guides/dropdown-portal.md#14-menu-trong-shadow-root-portallocal--portalroot-01210).

<a id="td-dropdown-native-select"></a>
## Select gốc có style (td-native-select), 0.116.0

Cần một `<select>` **native** (không menu tự vẽ, không tìm kiếm) nhưng trông như ô chọn của kit? Thêm class
`td-native-select`, không cần `<td-dropdown>` bọc ngoài, không cần JS:

```html
<label for="lang">Ngôn ngữ</label>
<select id="lang" name="lang" class="td-native-select">
  <option value="">Chọn ngôn ngữ</option>
  <option value="vi">Tiếng Việt</option>
  <option value="en">English</option>
</select>
```

- Lấy đúng hộp của trigger dropdown: cao, padding, viền, bo góc, chữ, màu theo token `--td-field-*`, mũi tên vẽ bằng
  CSS (không ảnh, không `data:` URI, CSP `img-src` không đổi).
- Trạng thái: option `value=""` đang chọn hiện màu placeholder; hover (chỉ chuột), `:focus-visible` có vòng focus,
  `disabled`; điện thoại cao tối thiểu `--td-touch-min`; chế độ tương phản cao (forced colors) trả lại mũi tên gốc.
- Rộng 100% khung chứa; đặt rộng bằng CSS của site.
- Đây là chính công thức `select` trần trước khi `td-dropdown` define (mục 9), tách sang
  `src/styles/components/native-select.css` (đã có trong `td.css`). Markup và giao diện của `td-dropdown` không đổi.
- Dùng được cả trong [td embed](../guides/embed.md) (bản embed không có `td-dropdown`).

<a id="td-dropdown-attributes"></a>
## Attribute

| Attribute | Kiểu | Mặc định | Mô tả |
|---|---|---|---|
| `name` | string | — | Tên field khi gửi form. Không có `name` → không gửi. |
| `value` | string | — | Giá trị chọn ban đầu (so theo chuỗi). Đổi attribute sau khi render = gọi `setValue()`. Cũng là giá trị khôi phục khi form reset (trừ khi nâng cấp từ `<select>` — xem mục 9). Attribute **không** sống theo lựa chọn; đọc lựa chọn bằng property `value`. |
| `label` | string | — | Nhãn hiển thị (`<label class="td-field__label">`), đặt tên cho combobox và listbox. |
| `aria-label` | string | — | Tên truy cập khi không có `label` hiển thị (được chép vào nút trigger và listbox). |
| `placeholder` | string | `Chọn một tùy chọn` | Chữ hiện khi chưa chọn gì. |
| `searchable` | cờ mặc định BẬT | bật | Hiện ô tìm kiếm trong menu. Tắt: `"false"` / `"0"` / `"off"`. **0.108.0** Có `search` thì ô tìm luôn hiện. |
| `allow-clear` | cờ mặc định BẬT | bật | Thêm dòng "Không chọn" ở đầu danh sách khi đã có lựa chọn. Tắt như trên. |
| `max-height` | number | `5` | Số option hiển thị trước khi cuộn (mỗi option 40px; tối đa 100; có dòng giàu thông tin / nhóm thì đo thật, 0.84.0). Cũng là bước nhảy của PageUp/PageDown. |
| `search-fields` | string | `label description keywords` | **0.84.0** Trường dùng để tìm (cách nhau bởi dấu cách / dấu phẩy). `label` = hành vi cũ. Đổi tại chỗ. |
| `trigger-icon` | string | — | **0.84.0** `none` / `off` / `false` → trigger không hiện icon của option đã chọn. **0.85.0** Ở `mode="action"`: vắng → `plus`, tên icon khác → icon đó (phải có trong registry), `none` → không icon. |
| `mode` | `select` \| `action` | `select` | **0.85.0** `action` = chế độ "chọn để thêm" ([mục 11](#11-chế-độ-chọn-để-thêm-modeaction-0850)). Đổi sẽ render lại. |
| `keep-open` | cờ | tắt | **0.85.0** Chỉ ở `mode="action"`: chọn xong menu vẫn mở. `"false"` / `"0"` / `"off"` = tắt. Đọc lúc chọn, đổi không render lại. |
| `min-chars` | number | `1` | **0.108.0** Chỉ khi có `search`: số ký tự (đã trim) tối thiểu để gọi server. Số nguyên ≥ 0; giá trị lạ → `1`. `0` = mở menu là tìm chữ rỗng. Đọc lúc dùng ([mục 12b](#12b-tìm-phía-server-search-01080)). |
| `search-delay` | number | `250` | **0.108.0** Chỉ khi có `search`: debounce (ms, ≥ 0; giá trị lạ → `250`). Đọc lúc dùng. |
| `portal` | `"local"` | — | **0.121.0** Host nằm trong ShadowRoot → menu là con của root đó thay vì `<body>` ([mục 14](#14-menu-trong-shadow-root-portallocal--portalroot-01210)). Đổi tại chỗ (menu đang mở thì đóng). |
| `trigger-meta` | string | — | **0.85.0** Chữ phụ mờ ở cuối trigger (ví dụ `4/10`), vào `aria-describedby` của trigger. Cả hai chế độ. Đổi tại chỗ. |
| `value-key` | string | `value` | Key trong object option dùng làm giá trị. |
| `label-key` | string | `label` | Key trong object option dùng làm chữ hiển thị. |
| `required` | boolean | `false` | Bắt buộc chọn: `valueMissing` khi trống, `aria-required`, dấu `*` trang trí trong label. |
| `disabled` | boolean | `false` | Vô hiệu hoá (cũng tự vô hiệu trong `<fieldset disabled>`). Đang mở mà bị disable → đóng. |
| `full-width` | boolean | không | **0.153.0** Host lấp hết phần còn lại của hàng flex / ô grid chứa nó (`flex: 1 1 auto`, `justify-self: stretch`; `display: block` + `min-inline-size: 0` đã là mặc định). Chỉ CSS, đổi tại chỗ được; vắng = như cũ. Từ PHP: `full_width => true`. Xem [Field vừa hàng](input-field.md#field-vừa-hàng-full-width-01530). |
| `error-text` | string | — | Thông báo lỗi hiển thị (error contract). |
| `create-label` | string | — | Bật dòng hành động "Thêm mới" cố định ở đáy menu với chữ này (0.22.0). Rỗng / vắng = tắt. Xem [mục 10](#10-dòng--thêm-mới-ở-cuối-menu-create-label-0220). |
| `label-position` | `inline` | — (nhãn trên trigger) | **0.152.0** Nhãn cùng hàng với trigger, ở phía đầu dòng; trigger giãn hết phần còn lại. Chỉ `inline` có tác dụng, giá trị khác / vắng = bố cục xếp chồng như cũ. Chỉ CSS (không render lại, đổi tại chỗ được); `<label for>` và thứ tự DOM giữ nguyên. Hẹp: hàng tự xuống dòng, xem [Nhãn cùng hàng](#nhãn-cùng-hàng-label-positioninline-01520). Từ PHP: `label_position => 'inline'`. |
| `helper-text` | string | — | **0.54.0** Gợi ý dưới control (chữ, 1–2 câu): ẩn và rời khỏi mô tả khi có lỗi. Nội dung giàu (link, `<code>`): `<td-hint>` con — xem [Hint](hint.md). Property `helperText`, `setHelper(msg)`, `helperMessage`. |

Đổi `value`, `placeholder`, `disabled`, `required`, `name`, `aria-label`, `error-text`, `create-label`, `search-fields`, `trigger-icon`,
`trigger-meta`, `keep-open` được cập nhật **tại chỗ** (giữ focus; menu đang mở vẫn mở). Đổi `label`, `searchable`, `allow-clear`,
`max-height`, `value-key`, `label-key`, `mode` sẽ đóng menu và render lại.

<a id="td-dropdown-properties-methods"></a>
## Property & method

| Thành viên | Chữ ký | Mô tả |
|---|---|---|
| `options` | `Array<Object>` (get/set) | Danh sách option. Lần gán đầu áp attribute `value`; các lần sau giữ lựa chọn hiện tại nếu còn trong danh sách (không còn → bỏ chọn). Luôn áp giá trị pending. Menu đang mở → giữ chữ tìm, dòng active, vị trí cuộn (0.86.0 ở cả hai chế độ). Gán trước khi component được define vẫn nhận. |
| `onChange` | `(value) => void` \| `null` | Callback khi người dùng chọn/bỏ chọn; nhận value (`null` khi bỏ chọn). Chạy sau `onSelect`. |
| `onSelect` | `(item) => void` \| `null` | Callback nhận cả object (`null` khi bỏ chọn). Chạy trước `onChange` (cả hai đều chạy nếu cùng đặt). |
| `renderOption` | `(item, { query, selected }) => Node \| string \| null` \| `null` | **0.87.0** Nội dung nhãn của mỗi dòng option ([mục 13](#13-tự-vẽ-nhãn-dòng-renderoption-0870)). Gán / gỡ → vẽ lại danh sách. Khác hàm → `null`. Gán trước khi define vẫn nhận. |
| `renderValue` | `(item, { label }) => Node \| string \| null` \| `null` | **0.134.0** Nội dung giá trị đang chọn trên trigger ([mục 13b](#13b-tự-vẽ-giá-trị-trên-trigger-rendervalue-01340)); không áp cho placeholder / `mode="action"`. `null` / `''` / ném lỗi (ghi `console.error`) → chữ nhãn. Gán / gỡ → vẽ lại trigger. Khác hàm → `null`. Gán trước khi define vẫn nhận. |
| `onCreate` | `(query) => void` \| `null` | Callback khi kích hoạt dòng "Thêm mới" (0.22.0); nhận `query` (chuỗi). Chạy trước event `create`; ném lỗi → ghi `console.error`, event vẫn phát. |
| `createLabel` | `string` (get/set) | Phản chiếu attribute `create-label` (`''` = tắt). |
| `load` | `() => Promise<Array>` \| `null` | **0.86.0** Hàm nạp danh sách bất đồng bộ ([mục 12](#12-nạp-danh-sách-bất-đồng-bộ-load-0860)). Tự gọi một lần ở lần mở đầu. Gán lại (kể cả `null`) → bỏ lần nạp đang chờ; menu đang mở thì nạp ngay. Gán trước khi define vẫn nhận. |
| `portalRoot` | `Element \| ShadowRoot \| null` | **0.121.0** Node nhận menu, thắng `portal` ([mục 14](#14-menu-trong-shadow-root-portallocal--portalroot-01210)). Phải đang trong DOM; sai → một cảnh báo, bỏ qua. Đổi → menu đang mở thì đóng, cùng node chuyển chỗ. Gán trước khi define vẫn nhận. |
| `search` | `(query, { signal }) => Promise<Array>` \| `null` | **0.108.0** Tìm phía server ([mục 12b](#12b-tìm-phía-server-search-01080)). Gán lại (kể cả `null`) → huỷ lần tìm đang chờ / đang chạy, về danh sách gốc; ô tìm hiện / ẩn theo. Khác hàm → `null`. Gán trước khi define vẫn nhận. |
| `reload()` | `() => Promise<boolean>` | **0.86.0** Gọi `load` ngay (menu mở hay đóng). `true` = đã gán options; `false` = không có `load`, lỗi, hoặc bị lần nạp mới hơn thay. Không bao giờ reject. |
| `onPick` | `(item) => void` \| `null` | **0.85.0** Callback khi chọn một option ở `mode="action"`. Chạy trước event `pick`; ném lỗi thì ghi `console.error`, event vẫn phát. Gán trước khi define vẫn nhận. |
| `mode` / `keepOpen` / `triggerMeta` | get/set | **0.85.0** Phản chiếu `mode` (`'select'` \| `'action'`), `keep-open` (boolean), `trigger-meta` (chuỗi). Gán trước khi define vẫn nhận. |
| `groups` | `Array<{ key, label }>` (get/set) | **0.84.0** Thứ tự và tiêu đề nhóm ([mục 1b](#1b-dòng-giàu-thông-tin-và-nhóm-0840)). Gán lại → lọc lại tại chỗ. Gán trước khi define vẫn nhận. |
| `TdDropdown.labels` | static object | Chữ giao diện, site ghi đè được (xem [dưới](#tddropdownlabels)). |
| `searchable` | `boolean` (get/set) | Trạng thái thật của cờ. `false` → `searchable="false"`; `true` → xoá attribute. |
| `allowClear` | `boolean` (get/set) | Tương tự cho `allow-clear`. |
| `value` | get/set | **Sống** (từ 0.17.0): đọc = `getValue()`, ghi = `setValue()` (không đổi attribute `value`). Trước khi gắn vào DOM, ghi = đặt attribute `value` ban đầu. Trước 0.17.0 property này trả attribute. |
| `getValue()` | `() => any \| null` | Giá trị của mục đang chọn (kiểu gốc trong object, không ép chuỗi), `null` nếu chưa chọn. |
| `setValue(value)` | `(value) => void` | Chọn theo giá trị. `null` / `undefined` → luôn bỏ chọn. `''` → chọn option **có giá trị rỗng thật** nếu có (0.17.0), không có thì bỏ chọn (không pending). Giá trị khác chưa có trong options → bỏ lựa chọn cũ, nhớ lại để áp dụng khi options đến. **Không** phát `change`. |
| `getSelectedItem()` | `() => Object \| null` | Object option đang chọn. |
| `updateData(list)` | `(Array) => void` | Thay danh sách: giữ lựa chọn hiện tại nếu còn trong danh sách, không còn thì bỏ chọn (không phát `change`); áp giá trị pending. Khi menu đang mở (như `options = …`; **0.85.0** ở `mode="action"`, **0.86.0** cả chế độ select): giữ chữ tìm và lọc lại, giữ dòng active theo giá trị, giữ vị trí cuộn. |
| `open()` | `() => void` | Mở menu (không làm gì khi disabled; đang mở thì chỉ đặt lại vị trí). Đóng mọi dropdown khác đang mở. |
| `close()` | `() => void` | Đóng menu, xoá chữ tìm kiếm, trả focus về trigger nếu focus đang trong menu. |
| `toggle()` | `() => void` | Mở/đóng. |
| `destroy()` | `() => void` | Gỡ hẳn: huỷ listener, xoá menu portal và nội dung phần tử. |
| `setError(msg)` / `clearError()` | | Error contract (xem [Form](#form)). `errorMessage` (getter) trả lỗi đang hiện. |
| `name`, `disabled`, `required`, `label`, `placeholder`, `maxHeight`, `valueKey`, `labelKey`, `errorText` | property phản chiếu attribute | Đọc/ghi attribute tương ứng (chuỗi; `disabled`/`required` là boolean). |
| `form`, `validity`, `validationMessage`, `willValidate`, `labels` | read-only | Như control gốc. |
| `checkValidity()`, `reportValidity()`, `setCustomValidity(msg)` | | Như control gốc. |
| `focus()` | | Chuyển focus vào nút trigger. |

### `TdDropdown.labels`

Chữ mặc định cho cả trang (tiếng Việt). Đổi ngay sau import, trước khi dropdown render:

```js
import { TdDropdown } from '@dazzxq/td-components/dropdown';
Object.assign(TdDropdown.labels, {
  search: 'Search', none: 'None', noResults: 'No results', required: 'Please choose an option',
});
```

| Khoá | Mặc định | Dùng ở |
|---|---|---|
| `search` | `Tìm kiếm` | `aria-label` của ô tìm kiếm; placeholder là chữ này + `...` |
| `none` | `Không chọn` | Dòng bỏ chọn (`allow-clear`) |
| `noResults` | `Không tìm thấy kết quả` | Dòng trạng thái khi tìm không ra |
| `required` | `Vui lòng chọn một tùy chọn` | Thông điệp `valueMissing` khi `required` |
| `createWithQuery` | `Thêm “{query}”` | Chữ dòng "Thêm mới" khi đang gõ tìm kiếm; `{query}` = chữ đã gõ (trim). Không gõ gì → dùng `create-label` (0.22.0) |
| `resultCount` | `{count} kết quả` | **0.84.0** Câu trình đọc màn hình đọc khi đang gõ tìm và có kết quả (ẩn với mắt). `''` = tắt |
| `picked` | `Đã chọn {label}` | **0.85.0** Câu thông báo lịch sự sau mỗi lần chọn ở `mode="action"`; `{label}` = nhãn option. `''` = tắt |
| `loading` | `Đang tải…` | **0.86.0** Dòng trạng thái khi `load` đang chạy |
| `loadError` | `Không tải được` | **0.86.0** Dòng trạng thái khi `load` lỗi |
| `retry` | `Thử lại` | **0.86.0** Chữ nút nạp lại khi `load` lỗi (**0.108.0** cả khi `search` lỗi) |
| `searchMinChars` | `Gõ ít nhất {n} ký tự để tìm` | **0.108.0** Gợi ý khi chữ tìm ngắn hơn `min-chars` (có `search`); `{n}` = `min-chars` |
| `searching` | `Đang tìm…` | **0.108.0** Dòng trạng thái khi `search` chạy lâu (> 400 ms) hoặc chưa có kết quả nào |
| `searchError` | `Không tìm được.` | **0.108.0** Dòng trạng thái khi `search` lỗi |

Tất cả được escape / đưa vào bằng `textContent`. Placeholder của trigger ("Chọn một tùy chọn") đổi bằng attribute
`placeholder`.

<a id="td-dropdown-events"></a>
## Event

| Event | detail | Khi nào | bubbles? |
|---|---|---|---|
| `change` | `{ value, item }` — `value` là giá trị gốc (hoặc `null`), `item` là object (hoặc `null`) | Người dùng chọn một mục hoặc chọn "Không chọn". Đúng **một** event mỗi lần chọn. `setValue()`, `updateData()`, form reset **không** phát. | có (`composed: true`) |
| `create` | `{ query }` — chữ trong ô tìm kiếm, trim hai đầu (`''` nếu không có) | Người dùng kích hoạt dòng "Thêm mới" (`create-label`, 0.22.0). Phát **sau** khi menu đã đóng và focus đã về trigger, sau `onCreate`. Không kèm `change`. | có (`composed: true`) |
| `search-error` | `{ query, error }` | **0.108.0** Hàm `search` reject / ném lỗi / trả thứ không phải mảng object. Không phát cho request đã bị huỷ hay bị thay. | có (`composed: true`) |
| `pick` | `{ value, item }` | **0.85.0** Chỉ ở `mode="action"`: người dùng chọn một option (chuột, Enter, Space, Alt+↑). Đúng **một** event mỗi lần. Phát sau `onPick`, sau khi menu đóng và focus về trigger (`keep-open`: menu vẫn mở, focus giữ nguyên). Không kèm `change`. | có (`composed: true`) |

<a id="td-dropdown-form"></a>
## Form

- **Giá trị gửi**: `String(value)` của mục đang chọn dưới `name`. Chưa chọn → không có entry trong `FormData`.
  `mode="action"` (0.85.0) không bao giờ gửi gì và không bao giờ `valueMissing`.
- **`required`**: chưa chọn → `validity.valueMissing`, thông báo `TdDropdown.labels.required` (`Vui lòng chọn một tùy chọn`).
- **Reset** (`form.reset()` / `<button type="reset">`): khôi phục attribute `value` ban đầu (lúc kết nối DOM), xoá lỗi
  `setError`. Nâng cấp từ `<select>`: về mặc định theo luật `<select>` (xem [mục 9](#9-nâng-cấp-từ-select-native-ssr--không-js)).
- **`<fieldset disabled>`**: tự vô hiệu, không đổi attribute `disabled` của bạn, không bị gửi.
- **Khôi phục trạng thái** (bfcache/autofill): chọn lại theo giá trị.
- **Label ngoài**: `<label for="city">` (id của host) hoạt động; bấm label → focus trigger. `<label for>` trỏ vào
  `<select>` con được đổi sang id host khi nâng cấp.
- **Error contract**: `error-text` / `setError(msg)` → `aria-invalid="true"`, `aria-errormessage`, `aria-describedby` trên
  trigger + `<span class="td-field-error">` sau khối dropdown. Lỗi hiển thị **không** thay đổi `validity`; muốn chặn
  submit hãy dùng `setCustomValidity()` hoặc [TdFormValidation](form-validation.md).

Chi tiết chung về form: [Hướng dẫn form](../guides/forms.md).

<a id="td-dropdown-styling"></a>
## Tuỳ biến giao diện

Token riêng của dropdown (khai báo trong `@layer td.tokens`, file `components/dropdown.css`):

| Token | Mặc định | Tác dụng |
|---|---|---|
| `--td-dropdown-option-h` | `40px` | Chiều cao tối thiểu một option. **Lưu ý:** JS tính `max-height` của danh sách theo 40px/option, đổi token không đổi phép tính này. |
| `--td-dropdown-option-hover` | `var(--td-option-hover-bg)` | Nền option khi hover chuột. |
| `--td-dropdown-option-active` | `var(--td-option-active-bg)` | Nền option đang active (bàn phím) + vạch nhấn đầu dòng (0.36.0). |
| `--td-dropdown-option-active-line` | `var(--td-control-border-hover)` | **Hết tác dụng từ 0.36.0** — hàng active có vạch nhấn đầu dòng `--td-option-active-bar` (xem [Tuỳ biến › Hàng option](../customization/theming.md)). |
| `--td-dropdown-option-selected` | `var(--td-option-selected-bg)` | Nền option đã chọn (0.36.0: nhãn in đậm, ✓ ở cuối, hàng tràn mép). |
| `--td-dropdown-swatch-size` | `0.75rem` | Cỡ chấm màu của option (0.82.0). |
| `--td-dropdown-swatch-edge` | `var(--td-color-border-strong)` | Viền 1px quanh chấm để chấm trắng / đen vẫn thấy trên mọi nền (forced-colors: `CanvasText`). |
| `--td-dropdown-icon-size` | `1.75rem` | **0.84.0** Cạnh ô vuông chứa `icon` của option; hình bên trong bằng 60% cạnh ô. Màu ô lấy theo token `--td-badge-{tone}-*`. |
| `--td-dropdown-image-size` | `2rem` | **0.95.0** Cạnh ảnh `image` ở dòng menu (`object-fit: cover`). |
| `--td-dropdown-image-trigger-size` | `1.25rem` | **0.95.0** Cạnh ảnh của option đang chọn trên trigger. |
| `--td-dropdown-image-radius` | `var(--td-radius-sm)` | **0.95.0** Bo góc ảnh (dòng + trigger). |
| `--td-dropdown-inline-gap` | `var(--td-space-xs)` | **0.152.0** Khoảng cách nhãn – trigger (và giữa hai hàng khi xuống dòng) của `label-position="inline"`. |
| `--td-dropdown-inline-label-max` | `50%` | **0.152.0** Nhãn rộng tối đa bao nhiêu (so với host); dài hơn thì chữ nhãn xuống dòng. |
| `--td-dropdown-inline-trigger-min` | `14rem` | **0.152.0** Trigger hẹp nhất còn ở cùng hàng với nhãn; không đủ chỗ thì trigger xuống dưới nhãn. Tăng để xuống dòng sớm hơn. |
| `--td-dropdown-search-bg` | `var(--td-color-hover)` (dark: `rgb(255 255 255 / 6%)`) | Nền ô tìm kiếm. |
| `--td-dropdown-search-border` | `var(--td-control-border-soft)` | Viền ô tìm kiếm. |
| `--td-dropdown-hairline` | `var(--td-color-border)` | Đường kẻ dưới ô tìm kiếm và trên dòng "Thêm mới". |
| `--td-dropdown-create-fg` | accent đậm hơn 18 % (dark: accent pha 45 % trắng) | Màu chữ + icon dòng "Thêm mới" (0.22.0; ≥ 4.7:1 trên nền menu, kể cả khi active). Trình duyệt không có `color-mix()`: màu cố định `--td-dropdown-create-fg-fallback` = `#1d4ed8` (dark `#93c5fd`), cũng đạt ≥ 4.7:1. |

<a id="nhãn-cùng-hàng-label-positioninline-01520"></a>
### Nhãn cùng hàng (`label-position="inline"`, 0.152.0)

Mặc định nhãn nằm trên trigger. Form dạng "nhãn trái – ô phải" (thanh bộ lọc, hàng cài đặt) chỉ cần thêm attribute, không cần CSS của site:

```html
<td-dropdown label="Thành phố" label-position="inline" name="city"></td-dropdown>
```

```php
<?= td_dropdown('city', $cities, $city, ['label' => 'Thành phố', 'label_position' => 'inline']) ?>
```

- Nhãn ở phía đầu dòng (theo `dir`), trigger giãn hết phần còn lại, hai bên căn giữa theo chiều dọc. Dòng lỗi / gợi ý nằm dưới cả hàng.
- **Trợ năng không đổi**: vẫn là `<label for="{id}-trigger">` thật (đặt tên cho combobox), thứ tự DOM nhãn → trigger, thứ tự focus không đổi; chỉ CSS thay đổi.
- **Màn hẹp (dưới 360px)**: không dùng media query (sai trong sidebar / modal) mà dựa trên độ rộng **host**: khi nhãn + khoảng cách + `--td-dropdown-inline-trigger-min` (mặc định `14rem` = 224px) không vừa một hàng, trigger tự xuống dưới nhãn, đúng bố cục mặc định. Nhãn ngắn ("Tỉnh") vẫn cùng hàng ở 340px; nhãn dài ("Địa chỉ giao hàng mặc định") xuống dòng. Muốn xuống dòng sớm hơn trên điện thoại: tăng `--td-dropdown-inline-trigger-min` (ví dụ `20rem`) trên host hoặc `:root`.
- Nhãn rộng tối đa `--td-dropdown-inline-label-max` (50% host), dài hơn thì chữ nhãn xuống dòng.
- Trước khi JS nạp, vỏ SSR của `td_dropdown` (nhãn + `<select>`) đã cùng hàng nên upgrade không xô lệch.
- Các field khác (`td-input-field`, `td-number-input`, `td-datetime-picker`, `td-chip-input`…) chưa có thuộc tính này: mỗi field có cây DOM riêng, chưa có lớp bố cục dùng chung để gắn vào.

Nút trigger dùng chung token field (`field.css`): `--td-field-bg`, `--td-field-fg`, `--td-field-border`,
`--td-field-border-hover`, `--td-field-focus`, `--td-field-error`, `--td-field-placeholder`, `--td-field-radius-md`,
`--td-field-h-md`, `--td-field-bg-disabled`, `--td-field-fg-disabled`, `--td-field-label`, `--td-field-note`. Menu là
popup nhỏ (`.td-glass-surface--strong`: nền 94 % + `blur(12px)` + viền mảnh + một bóng mềm, 0.20.0) dùng `--td-glass-pad`, `--td-glass-radius`, `--td-glass-radius-inner`, và nằm
ở lớp `--td-z-popover` (10450).

```css
/* Trong CSS của site, sau td.css */
:root {
  --td-dropdown-option-selected: #e0ecff;
  --td-dropdown-option-active-line: #2563eb;
}
/* Chỉ một dropdown: đặt biến trên chính host */
#city { --td-field-radius-md: 6px; }
```

Menu được portal ra `<body>` (trừ khi dùng `portal` / `portalRoot`, [mục 14](#14-menu-trong-shadow-root-portallocal--portalroot-01210)), nên biến đặt trên host **không** chảy vào menu. Muốn đổi menu cho riêng một dropdown,
nhắm theo id menu: `#city-menu { --td-dropdown-option-selected: #fef3c7; }`.

Xem thêm: [Theming](../customization/theming.md), [Styling](../customization/styling.md).

<a id="cấu-trúc-dom--class"></a>
<a id="td-dropdown-dom"></a>
→ Chuyển sang [Dropdown: cấu trúc DOM và class](../reference/dropdown-dom.md#td-dropdown-dom).

<a id="td-dropdown-keyboard-a11y"></a>
## Bàn phím & trợ năng

Giá trị bị cắt `…` (ô hẹp, 0.34.0): `.td-dropdown__value` có `title` = nhãn đầy đủ (rê chuột để xem); không có khi vừa chỗ hoặc đang là placeholder.

Mẫu APG **select-only combobox**: option không bao giờ nhận focus; control đang có focus (trigger, hoặc ô tìm kiếm khi
nó có focus) mang `aria-activedescendant` trỏ tới option active.

**Menu đóng (focus ở trigger)**

| Phím | Hành động |
|---|---|
| `ArrowDown` / `ArrowUp` / `Enter` / `Space` | Mở; active = mục đang chọn, không có thì mục đầu. |
| `Home` / `End` | Mở, active = mục đầu / cuối. |
| Ký tự in được | Mở và nhảy tới mục bắt đầu bằng chữ đã gõ (type-ahead). |

**Menu mở**

| Phím | Hành động |
|---|---|
| `ArrowDown` / `ArrowUp` | Di chuyển active (vòng quanh; dòng "Không chọn" và dòng "Thêm mới" nằm trong vòng; option vô hiệu hoá bị bỏ qua — áp cho mọi phím di chuyển và type-ahead). |
| `Home` / `End` | Mục đầu / cuối (chỉ khi focus ở trigger; trong ô tìm kiếm là di con trỏ chữ). |
| `PageDown` / `PageUp` | Nhảy `max-height` mục. |
| `Enter` | Chọn mục active (cả khi đang gõ trong ô tìm kiếm). Active là dòng "Thêm mới" → kích hoạt nó (event `create`). |
| `Alt+ArrowUp` | Chọn mục active (không có thì đóng). |
| `Space` | Trên trigger: chọn mục active (đang type-ahead thì là ký tự). Trong ô tìm kiếm: gõ dấu cách. |
| Ký tự in được (trigger) | Type-ahead: không phân biệt hoa thường và **dấu** ("ha" khớp "Hà Nội"), gõ lặp một chữ để xoay vòng, bộ đệm xoá sau 500 ms. |
| `Escape` | Đóng, focus về trigger. Phím bị "tiêu thụ" — modal phía dưới không bị đóng theo. |
| `Tab` | Từ ô tìm kiếm: đóng và quay về trigger. Từ trigger: đóng và để Tab đi tiếp (bẫy focus của modal vẫn hoạt động). Tab không bao giờ chọn. |

Khác:

- Mở menu có ô tìm kiếm sẽ focus ô tìm kiếm sau 100 ms — **trừ trên máy cảm ứng** (`(hover: none) and (pointer: coarse)`,
  mọi độ rộng kể cả iPad — 0.34.0; trước đó theo bề rộng ≥ 768px) để bàn phím ảo không che danh sách.
- Bấm chuột ra ngoài (`pointerdown`) đóng menu. Cuộn trong danh sách không đóng. Trigger bị cuộn khuất khỏi màn hình →
  menu tự đóng. Mở một dropdown sẽ đóng dropdown khác.
- Menu đăng ký lớp nổi `LAYERS.popover` nên dùng được bên trong [modal](modal.md) (không bị `inert` của modal chặn).
- Tên truy cập theo thứ tự: `label` nội bộ → `aria-label` của host → `<label for="{host-id}">` bên ngoài. Listbox lấy
  cùng tên.
- Ô "Không tìm thấy kết quả" là `role="status"` nằm ngoài listbox (phía trên nó).
- Dòng "Thêm mới" là `role="option"` `aria-selected="false"` (không `aria-disabled`), id `{host}-opt-create`;
  `aria-activedescendant` trỏ tới nó khi active. Chữ của nó bắt đầu bằng hành động ("Thêm …") nên đọc lên đủ nghĩa.
  Type-ahead không bao giờ nhảy vào nó.
- Touch (`pointer: coarse`): trigger, ô tìm kiếm và option cao tối thiểu `--td-touch-min` (44px); ô tìm kiếm ≥ 16px chữ
  để iOS không zoom.
- Menu mở bằng fade (không phóng to, 0.20.0); `prefers-reduced-motion`: fade nhanh tuyến tính. `forced-colors`: có viền/outline hệ thống.

Chi tiết: [Trợ năng](../guides/accessibility.md).

<a id="td-dropdown-security"></a>
## Bảo mật

- `label`, `placeholder`, label và value của mọi option đều được **escape** trước khi render — chuỗi `<img onerror>`
  trong dữ liệu hiển thị thành chữ. Không có đường render HTML tuỳ ý trong option.
- Chữ người dùng gõ vào ô tìm kiếm chỉ đi vào nhãn dòng "Thêm mới" dưới dạng text đã escape, và vào `detail.query`
  dạng chuỗi thô — site **tự** escape khi đưa `query` vào HTML của mình (ví dụ dùng `value` / `textContent`, như ví dụ
  ở [mục 10](#10-dòng--thêm-mới-ở-cuối-menu-create-label-0220)).
- Id nội bộ (`{host}-opt-{i}`) sinh từ chỉ số, không từ dữ liệu.
- `image` (0.95.0) qua cổng `safeMediaUrl` (cùng cổng với `td-choice-group`; PHP `td__media_url`) rồi escape vào
  attribute `src`; không bao giờ vào CSS `url()`. Không `referrerpolicy` (giống choice-group: site chống hotlink vẫn đọc
  được Referer). Ảnh từ CDN khác origin cần CSP của site cho phép trong `img-src`.

Xem [Bảo mật](../guides/security.md).

<a id="td-dropdown-touch"></a>
## Cảm ứng

- Trigger và hàng option có hình nhấn (`--td-option-pressed-bg`); hover chỉ trên con trỏ mịn — không còn hàng "dính" màu sau khi chạm. `<select>` native (chế độ nâng cấp) do trình duyệt vẽ.
- Vuốt danh sách thì danh sách cuộn, không chọn option; chạm (không di ngón) mới chọn. Từ 0.140.0, cuộn bên trong menu
  không đặt lại vị trí menu (trước đó danh sách có nhóm / dòng giàu thông tin / `renderOption` không vuốt được trên iOS).

Chuẩn chung: [Cảm ứng](../guides/touch.md).

<a id="td-dropdown-pitfalls"></a>
## Lưu ý & lỗi thường gặp

- **Menu đi theo "chủ" của nó (0.21.1).** Popup tự đóng khi trigger bị khung cuộn cắt, bị ẩn mà không cần
  cuộn (chuyển tab, accordion đóng, `display: none`), bị gỡ khỏi DOM, hoặc khi một modal / lightbox **mới** mở đè lên
  bằng code (timer, hết phiên…) — focus đi vào lớp mới, popup không còn bấm xuyên được. Modal / lightbox chứa trigger
  đóng → popup đóng ngay (không đợi hiệu ứng thoát). Mở popup lúc modal đang chạy hiệu ứng vào (vd. trong `onShow`)
  → vị trí được đặt lại khi hiệu ứng kết thúc.
- **Escape thuộc về popup, không thuộc tooltip hover (0.21.1).** Đang trỏ chuột lên một nút có tooltip rồi mở popup
  bằng bàn phím: Escape đầu tiên đóng popup, lần sau mới đóng tooltip.
- **Chỉ gán `options` bằng JS.** Viết `<td-dropdown options='[…]'>` không có tác dụng.
- **`el.value` là lựa chọn hiện tại từ 0.17.0** (trước đó là attribute `value` ban đầu). Attribute `value` vẫn chỉ là
  giá trị ban đầu, người dùng chọn không cập nhật attribute; code cũ đọc `el.value` để lấy giá trị ban đầu → dùng
  `getAttribute('value')`.
- **Gán lại `options` / `updateData()` bỏ lựa chọn không còn trong danh sách mới** (từ 0.16.0; trước đó gán lại
  `options` kéo lựa chọn về attribute `value`, còn `updateData()` giữ và vẫn gửi giá trị "ma"). Không phát `change`;
  nếu cần biết, so `getValue()` trước và sau.
- **Tìm kiếm trong menu không phân biệt hoa thường và dấu** ("ha noi" khớp "Hà Nội", "da" khớp "Đà Nẵng"), giống
  type-ahead trên trigger.
- **Menu nằm ở `<body>`** (hoặc chỗ `portal` / `portalRoot` chọn, 0.121.0), không nằm trong host: selector kiểu `#city .td-dropdown__option` sẽ không khớp; dùng
  `#city-menu .td-dropdown__option`.
- Không có sự kiện `open`/`close`; theo dõi `data-state` hoặc `aria-expanded` nếu cần.
- **`image` dùng ảnh thu nhỏ (0.95.0).** Ảnh vẽ 32px; đưa ảnh gốc nhiều MB làm menu tải chậm. Dùng bản thumbnail (vd
  96px cho màn hình mật độ cao).
- **Object có sẵn khoá `image` (0.95.0).** Trước 0.95.0 khoá này bị bỏ qua; từ 0.95.0 nó hiện ảnh. Nếu dữ liệu API có
  `image` mà không muốn hiện, map sang object mới không có khoá đó.

<a id="td-dropdown-see-also"></a>
**Class chỉ dùng làm hook JS (0.150.0):** `td-dropdown__live`, `td-dropdown__value-render`. JS gắn các class này; chúng cố ý không có rule trong `td.css` (phần tử được style bằng class khác, là giá trị mặc định, hoặc không cần style) nên không có trong `td-classes.json`. Xem [Tên class › Hook JS](../guides/class-names.md#class-names-js-hooks).

## Xem thêm

- [Chip input](chip-input.md) — chọn nhiều, tìm từ server
- [Form validation](form-validation.md) — kiểm tra form và lỗi server
- [Hướng dẫn form](../guides/forms.md) · [Hook & callback](../customization/hooks.md) ·
  [Theming](../customization/theming.md) · [Trợ năng](../guides/accessibility.md)
