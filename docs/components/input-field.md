[Tài liệu](../README.md) › [Components](README.md) › Input field

# Input field — `<td-input-field>`

Ô nhập liệu đa dạng: text, mật khẩu, email, số, URL, ngày, tháng, ngày-giờ, giờ, textarea (có thể tự giãn) và vùng soạn thảo
`contenteditable`, kèm nhãn, dòng gợi ý, thông báo lỗi và bộ đếm ký tự/từ. Nó tham gia `<form>` như một control
native. Dùng [dropdown](dropdown.md) khi người dùng chọn từ danh sách, [datetime-picker](datetime-picker.md) khi cần
chọn ngày giờ theo định dạng Việt Nam, [chip-input](chip-input.md) khi nhập nhiều thẻ (tag).
**Tiền / giá / số lớn** (hiện `12.990.000`, hậu tố `₫` / `%`, dán số có dấu chấm phẩy, gửi số sạch, chính xác tới 30
chữ số) → dùng [number input](number-input.md); `type="number"` ở đây là số trần, không định dạng (0.30.0).

| | |
|---|---|
| Import | `import '@dazzxq/td-components/input-field';` (class: `import { TdInputField } from '@dazzxq/td-components';`) |
| Loại | Custom element |
| Form-associated | có |
| Từ phiên bản | 0.1.0 (form-associated từ 0.2.0, token-native + BEM `.td-field` từ 0.8.0, `autoresize` từ 0.13.0, hydrate SSR tại chỗ từ 0.26.0, tiền tố / hậu tố từ 0.55.0, nhãn nổi `label-mode` từ 0.58.0, nút hiện / ẩn mật khẩu `revealable` từ 0.115.0) |

Cần `td.css` trên trang (xem [Cài đặt](../getting-started/installation.md)).

## Ví dụ nhanh

```html
<form id="signup">
  <td-input-field name="email" type="email" label="Email" required
                  helper-text="Chúng tôi không chia sẻ email của bạn"></td-input-field>
  <td-input-field name="bio" type="textarea" label="Giới thiệu" rows="3" max-length="280"></td-input-field>
</form>

<script type="module">
  import '@dazzxq/td-components/input-field';
</script>
```

## Cách dùng

### Các `type`

```html
<td-input-field label="Họ tên"></td-input-field>                        <!-- text (mặc định) -->
<td-input-field type="password" label="Mật khẩu"></td-input-field>
<td-input-field type="email" label="Email"></td-input-field>
<td-input-field type="tel" label="Số điện thoại"></td-input-field>
<td-input-field type="number" label="Số lượng" min="1" max="10" step="1"></td-input-field>
<td-input-field type="url" label="Website"></td-input-field>
<td-input-field type="search" label="Tìm kiếm"></td-input-field>
<td-input-field type="date" label="Ngày sinh" min="1900-01-01"></td-input-field>
<td-input-field type="month" label="Kỳ báo cáo"></td-input-field>
<td-input-field type="datetime-local" label="Chụp lúc" step="1"></td-input-field>
<td-input-field type="time" label="Giờ mở cửa" min="08:00" max="17:00"></td-input-field>
<td-input-field type="textarea" label="Ghi chú" rows="4"></td-input-field>
<td-input-field type="contenteditable" label="Nội dung" placeholder="Viết gì đó…"></td-input-field>
```

Cách từng `type` được render bên trong (quan trọng khi bạn style hoặc đọc DOM):

| `type` | Control bên trong | Ghi chú |
|---|---|---|
| `text`, `password`, `tel`, `search` | `<input type="…">` cùng loại | Giữ nguyên type native (bàn phím điện thoại tự đúng). |
| `email`, `url`, `number` | `<input type="text">` + `inputmode` (`email` / `url` / `decimal`) | Bàn phím điện thoại vẫn đúng loại. Việc kiểm tra định dạng/khoảng do **host** làm (xem [Validation](#validation)). |
| `date` | `<input type="date">` native | Có lịch chọn ngày của trình duyệt; `min`/`max` được chuyển xuống control. Giá trị dạng `YYYY-MM-DD`. |
| `month`, `datetime-local`, `time` | `<input type="…">` native cùng loại | 0.18.0. Bộ chọn của trình duyệt; `min`/`max`/`step` được chuyển xuống control. Giá trị = **đúng `.value` đã chuẩn hoá của control native**, kit không cắt bớt: `YYYY-MM`; `YYYY-MM-DDTHH:mm` (có giây / phần lẻ giây khi `step` cho phép, ví dụ `2024-06-15T10:30:15` hay `…T10:30:15.5`); `HH:mm[:ss[.sss]]`. |
| `textarea` | `<textarea rows="…">` | `rows` mặc định 4. |
| `contenteditable` | `<div contenteditable role="textbox" aria-multiline="true">` | Giá trị là **text thuần** (`innerText`). |

`type` không nằm trong danh sách trên được coi là `text`.

### Nhãn, gợi ý, bắt buộc

```html
<td-input-field label="Mã số thuế" required helper-text="10 hoặc 13 chữ số"></td-input-field>
```

- `label` tạo `<label>` nối với control, nên bấm vào nhãn sẽ focus ô nhập.
- `required` thêm dấu `*` đỏ sau nhãn (có `aria-hidden`, chỉ để nhìn) và `aria-required="true"` trên control.
- `helper-text` hiện dưới ô. **0.54.0:** khi có lỗi, gợi ý **ẩn** và rời khỏi mô tả (lỗi thay chỗ nó); hết lỗi thì
  trở lại — luật chung của mọi form control, xem [Hint](hint.md). Viết chữ lỗi tự đủ nghĩa. Link / `<code>` trong gợi ý:
  đặt `<td-hint>` làm con của `<td-input-field>`.

Không muốn nhãn hiện ra? Dùng `aria-label`, hoặc một `<label for>` ở ngoài trỏ vào `id` của host:

```html
<label for="q">Tìm sản phẩm</label>
<td-input-field id="q" type="search"></td-input-field>

<td-input-field type="search" aria-label="Tìm sản phẩm"></td-input-field>
```

### Nhãn nổi — `label-mode="floating"` (0.58.0)

Nhãn nằm **trong** ô như một chữ gợi ý; khi ô được focus hoặc có giá trị, nhãn nổi lên mép trên và thu nhỏ (12 px). Thiết
kế lấy từ ô nhập "label_mode floating" của dwp.

```html
<td-input-field label="Họ tên" label-mode="floating" required helper-text="Như trên CCCD"></td-input-field>
<td-input-field label="Điện thoại" label-mode="floating" type="tel" placeholder="vd: 0901 234 567"></td-input-field>
<td-input-field label="Website" label-mode="floating" prefix="https://" suffix=".vn"></td-input-field>
<td-input-field label="Ghi chú" label-mode="floating" type="textarea" max-length="200"></td-input-field>
```

- **Cần `label`.** Không có `label` → ô như kiểu thường (`top`). `type="contenteditable"` không hỗ trợ (giữ nhãn trên +
  một cảnh báo). Property: `el.labelMode = 'floating'` / `'top'` (đổi lúc chạy giữ focus, con trỏ, giá trị).
- **Nhãn nổi khi:** ô đang focus; ô có giá trị — **bất kể giá trị đến từ đâu** (người dùng gõ, `value` từ server, `setValue()`
  / `el.value =`, trình duyệt khôi phục form khi Back, tự điền / autofill); và **luôn nổi** với `date` / `month` /
  `datetime-local` / `time` (trình duyệt luôn hiện `dd/mm/yyyy`) hoặc khi ô có tiền tố / hậu tố. Toàn bộ là CSS: chạy cả
  khi chưa có JS và giống hệt trước / sau khi module nạp.
- **`placeholder`** chỉ hiện khi nhãn đã nổi: thường là lúc focus; ô **luôn nổi** (có tiền tố / hậu tố) thì hiện bình thường
  mỗi khi ô rỗng (với `date` / `month` / `datetime-local` / `time` trình duyệt tự bỏ `placeholder`). Dùng làm ví dụ định
  dạng, đừng lặp lại nhãn. Không có
  `placeholder`: kit đặt chữ của nhãn làm placeholder (luôn ẩn) để CSS biết ô rỗng; trình đọc màn hình không đọc thêm gì.
- **Cỡ:** `sm` / `md` / `lg` cao 48 / 56 / 64 px (cao hơn kiểu thường 32 / 40 / 48 — chỗ cho nhãn nổi); textarea tối thiểu
  86 / 98 / 108 px. Từ 0.80.0 nhãn nổi cách viền trên khoảng 6 / 8 / 9 px (trước đó 3 / 5 / 5 px) và không chạm dòng giá trị;
  chỉ CSS, markup không đổi. Trên màn hình cảm ứng ô `sm` cao 49 px (chữ giá trị 16 px).
- **Nhãn dài** chỉ một dòng, cắt bằng `…` (tên truy cập vẫn đủ). Viết nhãn ngắn, phần giải thích để ở `helper-text`.
- **Textarea:** chữ cuộn sau nhãn nổi (nhãn có nền của ô).
- Gợi ý / lỗi / bộ đếm / `<td-hint>` / dấu `*` như kiểu thường. Lỗi: viền đỏ + dòng lỗi, nhãn **không** đổi màu.
- Bấm / chạm vào nhãn (nằm nghỉ hay đã nổi) focus ô như mọi `<label>`; bấm vào chữ giá trị đặt con trỏ đúng chỗ (nhãn nổi
  nằm hẳn trên dòng giá trị).
- PHP: `td_field('name', '', ['label' => 'Họ tên', 'label_mode' => 'floating'])` (native và `element`) — xem
  [adapter PHP](../guides/php-adapter.md#td_field).

### Giới hạn ký tự hoặc số từ (bộ đếm)

```html
<td-input-field label="Tiêu đề" max-length="60"></td-input-field>
<td-input-field type="textarea" label="Tóm tắt" max-length="50" limit-type="word"></td-input-field>
```

- Có `max-length` thì hiện bộ đếm `n/max ký tự` (hoặc `n/max từ`) ở góc phải dưới ô. **0.158.0**: `counter="off"` giữ giới hạn nhưng không vẽ bộ đếm, chân ô tự ẩn khi trống (thay luật CSS ẩn `.td-field__counter` của site; đổi lúc chạy được; chi tiết ở bảng thuộc tính).
- `limit-type="char"` (mặc định): control có `maxlength` native, trình duyệt chặn gõ quá.
- `limit-type="word"`: đếm theo từ (tách bằng khoảng trắng). Gõ hoặc dán vượt số từ thì phần thừa bị cắt, con trỏ giữ
  đúng vị trí sau phần chữ còn lại.
- Khi đạt giới hạn, bộ đếm chuyển màu lỗi (`data-state="limit"`) nhưng **viền ô không đỏ** (chưa phải lỗi).
- `setValue()` cũng cắt theo giới hạn. Riêng giá trị ban đầu từ attribute `value` dài hơn giới hạn thì **không** bị
  cắt; khi đó field ở trạng thái `tooLong` (không hợp lệ) cho tới khi sửa.

### Textarea tự giãn (`autoresize`)

```html
<td-input-field type="textarea" label="Bình luận" rows="2" autoresize></td-input-field>
```

- Ô cao tối thiểu bằng `rows` dòng, giãn theo nội dung, tối đa khoảng 16 dòng rồi hiện thanh cuộn.
- Đổi chiều cao tối đa bằng token `--td-field-autoresize-max`:

  ```css
  td-input-field.comment { --td-field-autoresize-max: 10lh; }
  ```

- Dựa vào CSS `field-sizing: content`. Trình duyệt chưa hỗ trợ thì giữ chiều cao cố định theo `rows` (vẫn dùng được,
  chỉ không tự giãn). Kéo tay để đổi cỡ (`resize`) bị tắt khi bật `autoresize`.
- Chỉ áp dụng cho `type="textarea"`.

### Đọc và ghi giá trị

```js
const field = document.querySelector('td-input-field[name="email"]');

field.value;                   // giá trị hiện tại (người dùng đang gõ gì thì trả về đó) — như input native
field.getValue();              // như trên
field.value = 'an@vd.com';     // = setValue(): đặt giá trị, KHÔNG phát input/change
field.setAttribute('value', 'an@vd.com'); // cũng cập nhật ô nhập (attribute = giá trị ban đầu / khi reset)
```

> Từ 0.16.0 property `field.value` là **giá trị sống** (get = `getValue()`, set = `setValue()`), giống `<input>`
> native. Trước 0.16.0 nó trả về attribute `value` (giá trị cũ). Gán `field.value` **không** đổi attribute `value`.

`getValue()` / `setValue()` là method trên prototype nên gọi được cả trước khi phần tử gắn vào trang: `setValue()` lúc
đó lưu vào attribute `value` và được render khi gắn vào.

### Nghe sự kiện

```js
field.addEventListener('input', (e) => {
  console.log('đang gõ:', e.detail.value);
});
field.addEventListener('change', (e) => {
  console.log('đã sửa xong:', e.detail.value); // phát khi rời ô, chỉ khi giá trị khác lúc vào ô
});
```

### Validation

Host tự tính trạng thái hợp lệ như control native, dựa trên giá trị của component (không dựa vào control bên trong):

| Điều kiện | Cờ `validity` | Thông báo (mặc định, tiếng Việt) |
|---|---|---|
| `required` và giá trị rỗng (hoặc chỉ khoảng trắng) | `valueMissing` | `Trường này là bắt buộc` |
| Vượt `max-length` | `tooLong` | `Vượt quá giới hạn {maxLength} ký tự` / `… {maxLength} từ` |
| Ngắn hơn `minlength` (chỉ sau khi **người dùng** sửa, như native; rỗng thì không tính) | `tooShort` | `Tối thiểu {minLength} ký tự` |
| Không khớp `pattern` (khớp **cả** giá trị; `text`/`search`/`tel`/`url`/`email`/`password`; rỗng thì không tính) | `patternMismatch` | `Giá trị không đúng định dạng` |
| `number`: không phải số | `badInput` | `Giá trị không hợp lệ` |
| `email` / `url` sai định dạng | `typeMismatch` | `Email không hợp lệ` / `URL không hợp lệ` |
| `number` < `min` / > `max` | `rangeUnderflow` / `rangeOverflow` | `Giá trị tối thiểu là {min}` / `Giá trị tối đa là {max}` |
| `number` không khớp `step` | `stepMismatch` | `Giá trị không đúng bước nhảy` |
| `date` không phải ngày hợp lệ | `typeMismatch` | `Ngày không hợp lệ` |
| `date` < `min` / > `max` | `rangeUnderflow` / `rangeOverflow` | `Ngày tối thiểu là {min}` / `Ngày tối đa là {max}` |
| `month` / `datetime-local` / `time` < `min` / > `max` | `rangeUnderflow` / `rangeOverflow` | `Giá trị tối thiểu là {min}` / `Giá trị tối đa là {max}` |
| `month` / `datetime-local` / `time` không khớp `step` (mặc định `time`/`datetime-local` bước 60 giây → giá trị có giây là lệch bước; đặt `step="1"` để cho phép giây) | `stepMismatch` | `Giá trị không đúng bước nhảy` |

Mọi thông báo ở bảng trên (và đơn vị `ký tự` / `từ` của bộ đếm) nằm trong `TdInputField.messages` — đổi cho cả
trang, ví dụ `TdInputField.messages.valueMissing = 'This field is required'` (khoá và placeholder: xem
[Dịch nhãn](../customization/extending.md#dịch-nhãn-sang-ngôn-ngữ-khác)).

Field không hợp lệ sẽ chặn submit form (trình duyệt hiện bong bóng thông báo gắn vào ô nhập), giống control native.
`checkValidity()`, `reportValidity()`, `validity`, `validationMessage` dùng được như bình thường.

Mặc định lỗi validation **không** hiện thành dòng chữ đỏ dưới ô. Có hai cách để hiện:

1. `validate-on` — tự hiện thông báo trên thành lỗi:

   ```html
   <td-input-field type="email" label="Email" required validate-on="blur"></td-input-field>
   ```

   `blur` và `change`: kiểm tra khi rời ô. `input`: kiểm tra mỗi lần gõ. Khi hợp lệ trở lại, lỗi tự xoá.

2. Dùng [TdFormValidation](form-validation.md) để kiểm tra cả form khi submit.

### Hiện lỗi từ server (error contract)

```js
// Hiện lỗi (viền đỏ + aria-invalid + dòng chữ lỗi dưới ô)
field.setError('Email này đã được đăng ký');
// Xoá lỗi
field.clearError();           // hoặc field.setError('')
// Đọc lỗi đang hiện
field.errorMessage;           // '' nếu không có
```

```html
<!-- Render sẵn lỗi từ server (PHP…) -->
<td-input-field name="email" type="email" label="Email" value="x" error-text="Email không hợp lệ"></td-input-field>
```

- `setError()` và attribute `error-text` cùng điều khiển một dòng lỗi. Cái nào được đặt **sau cùng** thì thắng: đổi
  `error-text` sau `setError()` sẽ thay lỗi runtime, và ngược lại.
- Error contract chỉ là **hiển thị + trợ năng**, **không chặn submit**. Muốn chặn submit bằng lỗi của bạn, gọi thêm
  `setCustomValidity(msg)` (và `setCustomValidity('')` để gỡ). Xem [Forms](../guides/forms.md).
- Form reset xoá lỗi đang hiện.
- Nếu field có `validate-on`, lần kiểm tra kế tiếp sẽ ghi đè lỗi bạn đặt (ví dụ lỗi server bị xoá khi người dùng rời
  ô và giá trị hợp lệ về mặt định dạng).

<a id="input-field-hostless-error"></a>
### Field in bằng PHP (không có host): `setFieldError` / `setFieldNote` (K-DSU-21)

`td_field()` ở chế độ native in `div.td-field` **không có** `<td-input-field>`, nên không có `setError()`. Đừng tự chèn
`span.td-field-error` vào `.td-field__footer`: dùng hàm công khai (không cần host, chỉ chạm text):

```js
import { setFieldError, clearFieldError, setFieldNote } from '@dazzxq/td-components/field-error';

const field = document.querySelector('#email');            // div.td-field, hoặc control / nhãn bên trong nó
setFieldError(field, 'Email này đã được đăng ký');          // dòng lỗi trong footer, viền / aria như lỗi server in sẵn
setFieldNote(field, 'Dùng email công ty');                  // ghi chú (bị ẩn khi đang có lỗi, tự hiện lại khi hết lỗi)
clearFieldError(field);                                     // hoặc setFieldError(field, '')
```

- `target` là `.td-field`, hoặc **bất kỳ phần tử nào bên trong** nó (control, nhãn, footer). Muốn gắn `aria-invalid` lên
  đúng một control của field có nhiều control (ví dụ ô số điện thoại = select + input), truyền chính control đó.
- Trạng thái ghi vào DOM **giống hệt** cái `td_field(..., ['error' => …])` in: `span.td-field-error#{id}-error[data-for]` đầu
  footer, ghi chú `hidden`, `aria-invalid="true"` + `aria-errormessage` + `aria-describedby` trên control. Thiếu footer / id
  (markup viết tay) thì hàm tự tạo. `clearFieldError` cũng gỡ được lỗi server đã in sẵn.
- **Chỉ text**: message / ghi chú đi qua `textContent`; `null` / `undefined` / `''` = xoá. Không có HTML, không `style`.
- Target là **host của kit** (`<td-input-field>`, `<td-number-input>`…, hoặc phần tử bên trong; chỉ các tag field của kit; custom element lạ có method `setError` không được gọi): hàm gọi đúng
  `setError()` / `setHelper()` của host (một dòng lỗi duy nhất, như [mục trên](#hiện-lỗi-từ-server-error-contract)).
  Host kit mà trang **chưa** nạp module (markup server in có `data-td-ssr`, hoặc chính host là target; `customElements.get()` rỗng): hàm đặt attribute
  `error-text` / `helper-text`, component đọc khi nâng cấp. Target không phải field → `TypeError`.
- Như error contract, lỗi này **chỉ là hiển thị + trợ năng**, không chặn submit; cần chặn thì gọi thêm
  `input.setCustomValidity(msg)`.
- **Mỗi field một nguồn lỗi**: đừng bật cùng lúc `TdFormValidation` (nó chèn dòng `[data-td-fv]` sau control) và hàm này
  cho **cùng** một control — hai bên không biết nhau. Hàm này không ghi đè `aria-invalid` / `aria-errormessage` đang trỏ
  tới một dòng lỗi khác và cũng không gỡ chúng.
- Mặc định không đổi: không gọi thì markup, CSS, hành vi y nguyên; nhãn riêng cho control tự dựng (nhóm / widget):
  [`td_field_label()`](../reference/php-helpers-controls.md#php-helpers-controls-td-field-label).

### Gợi ý runtime, disabled, read-only

```js
field.setHelper('Đang kiểm tra…');  // thay helper-text; setHelper('') để ẩn
field.setDisabled(true);            // = setAttribute('disabled', '')
field.setReadOnly(true);            // = setAttribute('readonly', '')
```

Như lỗi, `setHelper()` và attribute `helper-text` theo luật "đặt sau cùng thắng".

### Thuộc tính native: autocomplete, bàn phím điện thoại, autofocus (0.17.0)

```html
<td-input-field type="text" name="username" label="Tài khoản" autocomplete="username" autocapitalize="off"
                spellcheck="false" autofocus></td-input-field>
<td-input-field type="password" name="password" label="Mật khẩu" autocomplete="current-password"
                enterkeyhint="go"></td-input-field>
<td-input-field name="otp" label="Mã OTP" inputmode="numeric" autocomplete="one-time-code"></td-input-field>
```

`autocomplete`, `inputmode`, `enterkeyhint`, `autocapitalize`, `spellcheck` đặt trên host được chuyển xuống control
bên trong (`.td-field__control`), nên trình quản lý mật khẩu và bàn phím điện thoại nhận đúng như với `<input>` thường.

- Giá trị theo danh sách trắng của HTML (xem bảng [Attribute](#attribute)); giá trị lạ bị **bỏ** (không chuyển xuống),
  không báo lỗi. Giá trị được chuyển sang chữ thường.
- Đổi / xoá attribute trên host cập nhật control **tại chỗ** (giữ focus, con trỏ); vẫn giữ sau khi render lại.
- `inputmode` tường minh thắng `inputmode` tự suy từ `type` (`email`/`url`/`number` → `email`/`url`/`decimal`); bỏ
  nó thì quay về giá trị tự suy.
- `type="contenteditable"`: nhận `inputmode`, `enterkeyhint`, `autocapitalize`, `spellcheck`; **không** nhận
  `autocomplete` (không phải ô tự điền).
- `autofocus` chỉ chạy **một lần** khi field gắn vào trang lần đầu; không cướp focus nếu đã có phần tử khác (ngoài
  `<body>`) đang được focus, không focus field disabled. Thêm `autofocus` sau đó hoặc render lại không focus lần nữa.

<a id="hiện--ẩn-mật-khẩu-revealable-01150"></a>
<a id="tiền-tố--hậu-tố-chữ-icon-phần-tử-của-trang-0550"></a>
→ Chuyển sang [Input field: hiện mật khẩu, tiền tố / hậu tố](../guides/input-field-reveal-affixes.md#input-field-guide-reveal-affixes).

### Trong form

```html
<form id="f">
  <fieldset id="fs">
    <td-input-field name="city" label="Thành phố" value="Hà Nội"></td-input-field>
  </fieldset>
  <td-button type="submit">Gửi</td-button>
  <td-button type="reset" variant="secondary">Nhập lại</td-button>
</form>
```

```js
new FormData(document.getElementById('f')).get('city'); // 'Hà Nội'
document.getElementById('fs').disabled = true;          // field bị disabled, không gửi trong FormData
```

- Giá trị được gửi qua `name` của **host**. Control bên trong **không có `name`** (từ 0.2.0), nên không bị gửi hai lần.
- Reset form: trả về giá trị của attribute `value` lúc ban đầu (không có attribute thì về rỗng) và xoá lỗi.
- `<fieldset disabled>` bao ngoài làm field disabled mà không đổi attribute `disabled` của nó.
- Khôi phục trạng thái (autofill, back/forward cache): giá trị được đặt lại qua `setValue()`.

<a id="field-vừa-hàng-full-width-01530"></a>
### Field vừa hàng — `full-width` (0.153.0)

Field nằm trong hàng flex (ô tìm kiếm + nút, thanh bộ lọc) mặc định giữ bề rộng theo nội dung: host là `display: block` nhưng `flex: 0 1 auto`. Thêm attribute `full-width` để host lấp hết phần còn lại của hàng — site không cần CSS cho host:

```html
<div class="site-row"><!-- display: flex; gap: .5rem -->
  <td-input-field full-width label="Tìm sản phẩm" name="q"></td-input-field>
  <td-button>Tìm</td-button>
</div>
```

```php
<?= td_field('q', '', ['label' => 'Tìm sản phẩm', 'full_width' => true]) ?>
<?= td_dropdown('city', $cities, $city, ['label' => 'Thành phố', 'full_width' => true]) ?>
```

- **Một tên cho mọi field**: boolean `full-width` (cùng tên với `<td-button full-width>`), trên `td-input-field`, `td-number-input`, `td-dropdown`, `td-datetime-picker`, `td-datetime-range`, `td-chip-input`, `td-tree-select`, `td-color-picker`, `td-scan-input`, `td-icon-picker`, `td-slider`, `td-rich-text`, `td-otp-input`, `td-dropzone`, `td-check-matrix`.
- **Tác dụng**: `flex: 1 1 auto` + `justify-self: stretch` — trong hàng flex host giãn vào chỗ anh em để lại (anh em `flex: none` giữ nguyên bề rộng); trong grid có `justify-items: start` host phủ hết ô. `display: block` và `min-inline-size: 0` (co được trong track) vốn đã là mặc định nên không đổi.
- **Mặc định không đổi**: không có attribute thì không rule nào khớp. Chỉ CSS (không render lại, đổi tại chỗ được, có tác dụng cả trước khi JS nạp vì SSR in sẵn attribute trên host).
- **Không phải bề rộng cố định**: muốn field rộng đúng 16rem, đặt token [`--td-field-inline-size`](#bề-rộng-cố-định---td-field-inline-size-01550) lên host. `full-width` chỉ nói "lấp hàng".
- **Từ PHP**: option `full_width` (truthy) → host `full-width` ở `td_field`, `td_number_input`, `td_dropdown`, `td_multiselect`, `td_tree_select`, `td_datetime_picker` / `td_date`, `td_datetime_range`, `td_scan_input`, `td_color_picker`, `td_icon_picker`, `td_otp_input`, `td_dropzone`, `td_check_matrix` (chế độ element). Không truyền / falsy → markup y hệt cũ; `attrs` không đặt được attribute này. Bản native không có host (`td_field` / `td_number_input` không element): class `td-field--full` lên gốc `.td-field` (cùng tác dụng); `td_multiselect` / `td_scan_input` / `td_color_picker` / `td_otp_input` native là `<div>` không phải host của kit nên bỏ qua option.
- **Không áp dụng** cho: `td-button` (đã có `full-width` riêng, nghĩa khác: nút rộng 100%), `td-choice-group` (có `stretch` cho thanh segmented), `td-media-field` (bề rộng theo `--td-media-field-w`), `td-checkbox` / `td-toggle` / `td-hint` / `td-action-button`.
- Hàng flex xếp **cột** với `align-items` khác `stretch`: đặt `align-self: stretch` (hoặc `align-items: stretch`) cho host, `full-width` chỉ lo trục chính.

<a id="bề-rộng-cố-định---td-field-inline-size-01550"></a>
### Bề rộng cố định — `--td-field-inline-size` (0.155.0)

Ô số lượng, mã… chỉ cần vài rem: đặt token lên **chính field** (host `td-input-field` / `td-number-input`, hoặc gốc `.td-field` của `td_field` / `td_number_input` native), không cần `inline-size` đè CSS kit. Ví dụ `.site-qty { --td-field-inline-size: 7rem; }` rồi `<td-number-input class="site-qty">` hoặc `td_number_input('qty', 1, ['class' => 'site-qty'])`.

- **Giá trị**: độ dài / phần trăm (`7rem`, `50%`), kẹp ở 100 % cha (không tràn màn hẹp); từ khoá (`auto`) không hợp lệ (field về `auto`), muốn bỏ token đặt `initial`. Chưa đặt: bề rộng y hệt trước (host `auto`, gốc native `100%`, stepper `--td-number-stepper-w`).
- **Không kế thừa** (`@property`, `inherits: false`): đặt lên khung bao **không** thu field bên trong. `full-width` / `td-field--full` thắng token (stepper + `full-width` giữ 9rem như cũ). `td-number-input[stepper]`: token thay `--td-number-stepper-w`.
- **PHP element mode**: `class` nằm trên host `<td-input-field>` / `<td-number-input>`, nên đặt token thẳng lên class đó (hoặc nhắm host qua `#{id}-host`).

## Attribute

| Attribute | Kiểu | Mặc định | Mô tả |
|---|---|---|---|
| `type` | string | `text` | `text` \| `password` \| `email` \| `tel` \| `number` \| `url` \| `search` \| `date` \| `month` \| `datetime-local` \| `time` \| `textarea` \| `contenteditable` (`month`/`datetime-local`/`time` từ 0.18.0). Khác → `text`. Đổi `type` = render lại. |
| `size` | string | `md` | `sm` \| `md` \| `lg` (cao 32 / 40 / 48 px). |
| `value` | string | `''` | Giá trị ban đầu (property `value` là giá trị sống). Đổi attribute cập nhật tại chỗ (giữ focus, con trỏ). Giá trị lúc gắn vào là mặc định khi reset. |
| `placeholder` | string | — | Chữ gợi ý trong ô. Với `contenteditable` hiện bằng CSS (`data-placeholder`), không bao giờ nằm trong giá trị. |
| `label` | string | — | Nhãn hiển thị. |
| `label-mode` | string | `top` | `top` \| `floating` — [nhãn nổi](#nhãn-nổi--label-modefloating-0580) trong ô (cần `label`; không cho `contenteditable`). Giá trị khác → `top`. Đổi = render lại (giữ focus, con trỏ). 0.58.0. |
| `helper-text` | string | — | Dòng gợi ý dưới ô (0.54.0: ẩn khi có lỗi). Nội dung giàu: `<td-hint>` con — [Hint](hint.md). |
| `error-text` | string | — | Dòng lỗi (error contract). |
| `required` | boolean | không | Bắt buộc: dấu `*`, `aria-required`, `valueMissing` khi rỗng. |
| `disabled` | boolean | không | Tắt ô (cũng có tác dụng qua `<fieldset disabled>`). Không gửi trong form. |
| `full-width` | boolean | không | **0.153.0** Host lấp hết phần còn lại của hàng flex / ô grid chứa nó (`flex: 1 1 auto`, `justify-self: stretch`; `display: block` + `min-inline-size: 0` đã là mặc định). Chỉ CSS, đổi tại chỗ được; vắng = như cũ. Từ PHP: `full_width => true`. Xem [Field vừa hàng](#field-vừa-hàng-full-width-01530). |
| `readonly` | boolean | không | Chỉ đọc (vẫn focus được, vẫn gửi trong form). |
| `max-length` | number | — | Giới hạn ký tự/từ, hiện bộ đếm. Phải là số nguyên dương, khác thì bỏ qua. |
| `limit-type` | string | `char` | `char` \| `word`. |
| `counter` | string | — | **0.158.0** `off` = giữ giới hạn `max-length` nhưng không vẽ bộ đếm (bỏ khỏi `aria-describedby`, chân ô ẩn khi trống). Vắng / giá trị khác = bộ đếm hiện như cũ. Đổi tại chỗ được. Từ PHP: `counter => 'off'`. |
| `minlength` | number | — | Số ký tự tối thiểu → `tooShort` (chỉ sau khi người dùng sửa). Không áp cho `number` / `date` / `month` / `datetime-local` / `time`. 0.16.0. |
| `pattern` | string | — | Biểu thức chính quy cho **cả** giá trị → `patternMismatch` (luật của trình duyệt; pattern sai cú pháp thì bỏ qua). Chỉ `text`/`search`/`tel`/`url`/`email`/`password`. 0.16.0. **Pattern do dev viết là code tin cậy**: tránh lượng từ lồng nhau kiểu `(a+)+` — như `<input pattern>` gốc, regex tệ + chuỗi dài do người dùng nhập có thể làm treo trang (ReDoS). Đặt thêm `max-length` cho ô có pattern. |
| `min` / `max` | string | — | Khoảng giá trị cho `number`, `date`, `month`, `datetime-local`, `time` (cùng định dạng với giá trị: `YYYY-MM-DD`, `YYYY-MM`, `YYYY-MM-DDTHH:mm`, `HH:mm`). |
| `step` | string | — | Bước nhảy cho `number`, `month` (tháng), `datetime-local` / `time` (giây: `1` = cho phép giây, `0.001` = phần nghìn giây). |
| `rows` | number | `4` | Số dòng của `textarea` (tối thiểu khi `autoresize`). |
| `autoresize` | boolean | không | `textarea` giãn theo nội dung (0.13.0). |
| `validate-on` | string | — | `blur` \| `change` \| `input`: tự hiện thông báo validation thành lỗi. |
| `field-id` | string | `{host-id}-control` | `id` của control bên trong, dùng nguyên văn. Tự đảm bảo không trùng. |
| `name` | string | — | Tên trường gửi trong form (trên host). |
| `aria-label` | string | — | Tên truy cập khi không có `label`. |
| `autocomplete` | string | — | Chuyển xuống `<input>`/`<textarea>` (ví dụ `current-password`, `new-password`, `email`, `username`, `off`). Danh sách token `[a-z0-9 -]`; khác thì bỏ. 0.17.0. |
| `inputmode` | string | theo `type` | `none` \| `text` \| `decimal` \| `numeric` \| `tel` \| `search` \| `email` \| `url` → control; ghi đè `inputmode` tự suy từ `type`. 0.17.0. |
| `enterkeyhint` | string | — | `enter` \| `done` \| `go` \| `next` \| `previous` \| `search` \| `send` → control. 0.17.0. |
| `autocapitalize` | string | — | `off` \| `none` \| `on` \| `sentences` \| `words` \| `characters` → control. 0.17.0. |
| `spellcheck` | string | — | `true` \| `false` → control. 0.17.0. |
| `autofocus` | boolean | không | Focus control **một lần** khi field gắn vào trang lần đầu, trừ khi đã có phần tử khác đang giữ focus, hoặc field disabled. 0.17.0. |
| `prefix` / `suffix` | string | — | Chữ trang trí trước / sau giá trị (`https://`, `mAh`, `đ`). Chỉ type `text` / `search` / `email` / `url` / `tel` / `password` / `number`. Đổi = render lại hộp (giữ focus, con trỏ). 0.55.0. |
| `prefix-icon` / `suffix-icon` | string | — | Tên icon registry ở mép ngoài của bên đó (trang trí). 0.55.0. |
| `unit-label` | string | `suffix`, rồi `prefix` | Đơn vị **đọc to** (mô tả), ví dụ `đồng` cho `đ`. 0.55.0. |
| `revealable` | boolean | không | Chỉ `type="password"`: nút hiện / ẩn mật khẩu ở cuối ô ([chi tiết](#hiện--ẩn-mật-khẩu-revealable-01150)). Đổi = render lại (giữ focus, con trỏ). 0.115.0. |
| `id` | string | tự sinh `td-td-input-field-{n}` | Nếu không đặt, kit tự gán để `<label for>` và các id con hoạt động. |

## Property & method

Property phản chiếu attribute (tên camelCase): `type`, `size`, `placeholder`, `label`, `helperText`,
`errorText`, `required`, `disabled`, `readonly` (chú ý: `readonly`, không phải `readOnly`), `maxLength`, `limitType`,
`min`, `max`, `step`, `minlength`, `pattern`, `rows`, `autoresize`, `validateOn`, `fieldId`, `name`, `ariaLabel`,
`revealable` (0.115.0), `labelMode` (0.58.0), `autocomplete`, `inputmode`, `enterkeyhint`, `autocapitalize`, `spellcheck` (0.17.0), `prefix`, `suffix`, `prefixIcon`, `suffixIcon`, `unitLabel` (0.55.0).
Property chuỗi trả `''` khi không có attribute; boolean trả `true/false`. Riêng `value` **không** phản chiếu attribute: nó
là giá trị sống (xem trên). Gán property trước khi phần tử vào trang (hoặc trước khi module được import) vẫn có tác
dụng từ 0.16.0.

| Method / property | Trả về | Mô tả |
|---|---|---|
| `value` | `string` | Giá trị sống (get = `getValue()`, set = `setValue()`). Đổi hành vi 0.16.0: trước đây là attribute. |
| `getValue()` | `string` | Giá trị hiện tại (live). Trước lần render đầu: attribute `value` (hoặc `''`). |
| `TdInputField.messages` (static) | `object` | Thông báo validation + đơn vị bộ đếm, tiếng Việt mặc định; ghi đè cho cả trang. 0.16.0. |
| `setValue(val)` | `void` | Đặt giá trị (cắt theo `max-length`), cập nhật bộ đếm + form. **Không** phát `input`/`change`. `null` → rỗng. |
| `setError(message: string)` / `clearError()` | `void` | Hiện lỗi (`''` để xoá) / xoá lỗi (từ `setError` hoặc `error-text`). |
| `setInvalid(invalid: boolean, { describedBy? })` | `void` | 0.164.0: đánh dấu sai mà **không** in dòng lỗi (lỗi liên trường: một dòng lỗi của trang cho nhiều field) — `aria-invalid` + viền lỗi, id `describedBy` vào `aria-describedby`, `customError`. Độc lập với `setError`; reset form gỡ. Chung cho mọi form control có error contract: [Lỗi liên trường](form-validation.md#form-validation-cross-field). |
| `errorMessage` | `string` (chỉ đọc) | Lỗi đang hiện, `''` nếu không có. |
| `setHelper(msg: string)` | `void` | Đặt dòng gợi ý runtime. `''` để ẩn. (0.54.0: chung cho mọi form control) |
| `helperMessage` | `string` (chỉ đọc) | 0.54.0: chữ gợi ý đang áp (`''` = không có). |
| `setDisabled(bool)` / `setReadOnly(bool)` | `void` | Bật/tắt `disabled` / `readonly`. |
| `revealed` | `boolean` (chỉ đọc) | 0.115.0: mật khẩu đang hiện. |
| `reveal()` / `conceal()` / `toggleReveal()` | `void` | 0.115.0: hiện / ẩn / đổi mật khẩu (`revealable` + `type="password"`; `reveal()` không làm gì khi disabled). Gọi `conceal()` trước `form.submit()` / AJAX. |
| `focus(options?)` | `void` | Focus control bên trong. |
| `setCustomValidity(message)` | `void` | Như native: chuỗi khác rỗng thêm `customError` (chặn submit); `''` chỉ gỡ lỗi custom, không xoá các cờ khác như `valueMissing`. |
| `checkValidity()` / `reportValidity()` | `boolean` | Như native. |
| `form` | `HTMLFormElement \| null` | Form chứa field. |
| `validity` / `validationMessage` / `willValidate` / `labels` | — | Như native (chỉ đọc). |

## Event

| Event | detail | Khi nào | bubbles? |
|---|---|---|---|
| `input` | `{ value: string }` | Mỗi lần người dùng sửa nội dung (gõ, dán, xoá). Đúng **một** event mỗi lần. | có (composed) |
| `change` | `{ value: string }` | Khi rời ô (blur), **chỉ khi** giá trị khác lúc vào ô. | có (composed) |
| `td-reveal` | `{ revealed: boolean }` | 0.115.0: mỗi lần mật khẩu đổi hiện ↔ ẩn (nút, method, tự ẩn). Không huỷ được. | có (composed) |

`input`/`change` native của control bên trong bị chặn tại host, nên bạn chỉ nhận CustomEvent ở trên. `setValue()` và
đổi attribute `value` không phát event. Nếu đổi giá trị bằng code **trong lúc** ô đang focus, mốc so sánh cho `change`
cũng được cập nhật (thay đổi bằng code không bị tính là người dùng sửa).

- 0.122.0: `f.onInput = (value) => …` / `f.onChange = (value) => …` được gọi ngay **trước** `input` / `change` (mọi `type`); script khác của trang không chặn được. Xem [Callback gọi trước event](../guides/security.md#callback-gọi-trước-event-trang-chặn-event-của-kit).

## Tuỳ biến giao diện

| Token | Mặc định (sáng) | Tác dụng |
|---|---|---|
| `--td-field-bg` | `var(--td-control-bg)` (= `--td-color-surface-raised`, mặc định #fff; 0.41.0) | Nền ô. |
| `--td-field-bg-focus` | `var(--td-control-bg)` | Nền khi focus. |
| `--td-field-bg-disabled` | `var(--td-color-fill)` (gray-100) | Nền khi disabled. |
| `--td-field-bg-readonly` | `var(--td-color-surface-muted)` | Nền khi read-only. |
| `--td-field-fg` | `var(--td-control-fg)` | Màu chữ. |
| `--td-field-fg-disabled` | `var(--td-color-text-muted)` | Màu chữ khi disabled. |
| `--td-field-border` | `var(--td-control-border-soft)` (#d1d1d6; dark `#76767c` ≥ 3:1, 0.41.0) | Viền lúc nghỉ (mềm, v0.14.1). |
| `--td-field-border-hover` | `var(--td-control-border-hover)` (#aeaeb2; dark `#8e8e93`) | Viền khi hover (v0.14.2). |
| `--td-field-focus` | `color-mix(in srgb, var(--td-accent) 85%, #fff)` (≈ #467aee; không có `color-mix()`: `#3b82f6`) | Màu viền khi focus (0.21.0: nhạt hơn, kiểu dcms; vẫn ≥ 3:1 với nền ô và nền trang — cổng tương phản đo). |
| `--td-field-focus-ring` | `0 0 0 3px color-mix(in srgb, var(--td-accent) 12%, transparent)` (dark 22 %; fallback `rgb(59 130 246 / 12%)`) | Quầng mờ quanh ô khi focus bàn phím (0.21.0: nhạt, trước là `--td-focus-ring` 35 %). Dùng chung cho ô nhập, nút mở dropdown, ô tìm của dropdown, chip-input. |
| `--td-field-placeholder` | `var(--td-color-text-muted)` (gray-600) | Màu placeholder (5.28:1 trên trắng; 0.41.0: theo chữ phụ của theme). |
| `--td-field-note` | `var(--td-color-text-muted)` | Màu dòng gợi ý và bộ đếm. |
| `--td-field-label` | `var(--td-color-text-label)` (gray-700) | Màu nhãn (0.41.0: token hợp đồng theme). |
| `--td-field-error` | `var(--td-color-error)` | Màu lỗi (viền, chữ lỗi, dấu `*`, bộ đếm khi đạt giới hạn). Dùng chung cho mọi control. |
| `--td-field-radius-sm` / `-md` / `-lg` | `10px` / `12px` / `14px` | Bo góc theo size. |
| `--td-field-h-sm` / `-md` / `-lg` | `32px` / `40px` / `48px` | Chiều cao theo size. |
| `--td-field-inline-size` | không khai báo → `auto` (gốc `.td-field` native: `100%`) | Bề rộng cố định của **một** field (độ dài / %, kẹp ở 100 % cha; không kế thừa; `full-width` thắng). Đặt trên host / gốc `.td-field`: [Bề rộng cố định](#bề-rộng-cố-định---td-field-inline-size-01550). 0.155.0. |
| `--td-field-autoresize-max` | khoảng 16 dòng | Chiều cao tối đa khi `autoresize` (không khai báo sẵn, đặt khi cần). |
| `--td-field-affix-fg` | `var(--td-color-text-muted)` | Màu chữ / icon tiền tố / hậu tố (≥ 4.7:1 trên nền ô thường / focus / read-only / disabled — gate). Dùng chung với number-input (`--td-number-affix-fg` mặc định theo nó). 0.55.0. |
| `--td-field-affix-gap` | `var(--td-space-2xs)` | Khoảng giữa affix và giá trị trong hộp. 0.55.0. |
| `--td-field-affix-icon` | `1.125em` | Cỡ icon affix (theo cỡ chữ ô). 0.55.0. |
| `--td-field-note-size` | `var(--td-text-xs)` (cảm ứng `var(--td-text-sm)`) | Cỡ chữ gợi ý — xem [Hint](hint.md#tuỳ-biến-giao-diện). 0.55.0. 0.57.1: chữ lỗi cũng theo nó (khi chưa đặt `--td-field-error-size`). |
| `--td-field-note-weight` | không khai báo → `inherit` | Độ đậm chữ gợi ý (`.td-field__note`, `<td-hint>`); mặc định theo phần tử cha như trước. 0.164.0. |
| `--td-field-error-size` | không khai báo → `var(--td-field-note-size)` | Cỡ chữ lỗi (`.td-field-error`, mọi control). Đặt khi muốn lỗi khác cỡ gợi ý. 0.57.1. |
| `--td-field-float-h-sm` / `-md` / `-lg` | `48px` / `56px` / `64px` | Chiều cao ô nhãn nổi theo size. 0.58.0. |
| `--td-field-float-scale` | `0.857` | Tỉ lệ nhãn khi nổi (14 px → 12 px; lg 16 → 13.7 px). 0.58.0. |
| `--td-field-float-label` | `var(--td-field-placeholder)` | Màu nhãn nổi lúc nghỉ và lúc đã nổi (không focus). 0.58.0. |
| `--td-field-float-label-focus` | `var(--td-accent)` | Màu nhãn nổi khi focus (chữ ≥ 4.7:1 — gate; viền focus `--td-field-focus` chỉ ≥ 3:1 nên không dùng cho chữ). 0.58.0. |

Theme tối đổi `--td-field-bg-disabled`, `--td-field-bg-readonly` (surface-muted) và quầng focus (22 % accent, vì 12 %
không thấy trên nền tối); placeholder / nhãn / viền theo token chung (`--td-color-text-muted` `#acacb4`,
`--td-color-text-label` `#d4d4d8`, viền mềm `#76767c` ≥ 3:1 — 0.41.0). Site đổi nền bằng
[hợp đồng theme](../customization/theming.md#hợp-đồng-theme-và-công-thức-nền-giấy-0410): ô nhập theo
`--td-color-surface-raised`.

**Focus nhạt (0.21.0):** viền focus là accent pha 15 % trắng + quầng 3px rất nhạt, giống ô nhập của dcms. Cả hai theo
`--td-accent` của site. Muốn focus đậm như trước 0.21.0:

```css
:root {
  --td-field-focus: var(--td-focus);
  --td-field-focus-ring: var(--td-focus-ring);
}
```

Focus của nút, checkbox, switch **không đổi** (vẫn `--td-focus-ring`).

Ví dụ: ô nhập bo nhiều hơn và viền đậm hơn trên một trang:

```css
.checkout td-input-field {
  --td-field-radius-md: 20px;
  --td-field-border: var(--td-control-border-strong);
}
```

**Viền mềm và WCAG:** viền lúc nghỉ ~1.5:1 và viền hover ~2.2:1 thấp hơn mức 3:1 của WCAG 1.4.11 (lựa chọn có chủ
đích cho giao diện nhẹ). Site cần tuân thủ nghiêm đặt:

```css
:root {
  --td-control-border-soft: var(--td-control-border-strong);
  --td-control-border-hover: var(--td-control-border-strong);
}
```

Input field là tầng nội dung: luôn nền đặc, không bao giờ là kính. Xem [Theming](../customization/theming.md).

<a id="cấu-trúc-dom--class"></a>
<a id="hợp-đồng-ssr-input-field1--hydrate-tại-chỗ-0260"></a>
<a id="{host-id}-counter"></a>
<a id="{host-id}-error"></a>
<a id="{host-id}-note"></a>
<a id="…"></a>
→ Chuyển sang [Input field: cấu trúc DOM, class và SSR](../reference/input-field-dom.md#input-field-dom).

## Bàn phím & trợ năng

- Control là phần tử native (hoặc `div role="textbox" aria-multiline="true"` cho `contenteditable`), nên bàn phím là
  hành vi chuẩn của trình duyệt. Với `contenteditable`, Enter xuống dòng.
- Tên truy cập, theo thứ tự ưu tiên: `label` → `aria-label` trên host (được chép xuống control) → các `<label for="host-id">`
  ở ngoài (thành `aria-labelledby` của control).
- Lỗi: `aria-invalid="true"` + `aria-errormessage` + id lỗi trong `aria-describedby` (vì hỗ trợ `aria-errormessage`
  còn chưa đều).
- `contenteditable` disabled: `contenteditable="false"` + `aria-disabled`, ra khỏi thứ tự Tab; read-only:
  `aria-readonly`, vẫn focus được.
- Thay đổi attribute (giá trị, placeholder, gợi ý, lỗi, disabled, readonly, required, min/max/step) cập nhật **tại
  chỗ**: không mất focus, không nhảy con trỏ. Chỉ `type`, `size`, `label`, `max-length`, `limit-type`, `rows`,
  `field-id`, `autoresize`, (0.55.0) các attribute affix và (0.115.0) `revealable` gây render lại (giá trị đang gõ được giữ; affix: cả focus +
  con trỏ).
- Nút hiện / ẩn mật khẩu (0.115.0): `button` thật có tên, `aria-pressed`, `aria-controls`; một điểm dừng Tab sau ô; bấm
  chuột / chạm không lấy focus khỏi ô (xem [Hiện / ẩn mật khẩu](#hiện--ẩn-mật-khẩu-revealable-01150)).
- Tiền tố / hậu tố (0.55.0): trang trí cho mắt, đơn vị đọc qua mô tả (xem
  [Tiền tố / hậu tố](#tiền-tố--hậu-tố-chữ-icon-phần-tử-của-trang-0550)); phần tử `[slot]` giữ nguyên ngữ nghĩa của trang.
- Nhãn nổi (0.58.0): nhãn vẫn là `<label for>` thật, tên / mô tả **giống hệt** kiểu thường (gate 3 trình duyệt). Trong
  DOM nhãn đứng **sau** ô: đọc bằng con trỏ ảo sẽ nghe "ô nhập Họ tên" rồi chữ "Họ tên" (kiểu thường: ngược lại) — giống
  `.form-floating` của Bootstrap. Chuyển động nổi tắt khi `prefers-reduced-motion`.
- Trên màn cảm ứng: ô cao tối thiểu 44 px và chữ ≥ 16 px (iOS không tự zoom khi focus).
- Chế độ tương phản cưỡng bức (`forced-colors`): viền lỗi thành nét đứt 2 px.

## Bảo mật

- `label`, `helper-text`, `error-text`, `placeholder`, `value`, `prefix`, `suffix`, `unit-label` luôn là **text** (được
  escape / gán bằng `textContent`). Không đưa HTML vào được. `prefix-icon` / `suffix-icon` là **tên** tra trong registry
  icon (không phải SVG / HTML).
- Con `[slot="prefix"|"suffix"]` là **node của chính trang** (tin cậy như mọi markup trang viết) — kit chỉ chuyển chỗ, không
  bao giờ nhận chuỗi HTML cho affix.
- Giá trị của `contenteditable` là text thuần (`innerText`). Đừng đọc `innerHTML` của control để lấy nội dung.
- Vẫn phải escape khi **bạn** in lại giá trị người dùng ra trang. Xem [Bảo mật](../guides/security.md).

## Lưu ý & lỗi thường gặp

- **Đọc `el.getAttribute('value')` để lấy giá trị đang gõ**: attribute là giá trị ban đầu; dùng `el.value` /
  `getValue()`.
- **Đặt `setError()` nhưng form vẫn submit**: error contract không chặn submit; thêm `setCustomValidity()`.
- **Lỗi validation không hiện dưới ô**: thêm `validate-on` hoặc dùng [TdFormValidation](form-validation.md).
- **Kiểm tra định dạng email/url/number bằng CSS `:invalid` trên control bên trong không chạy**: control bên trong là
  `type="text"`, không có ràng buộc; dùng `validity` của host.
- **Nghe `change` để bắt từng lần gõ**: `change` chỉ phát khi rời ô; dùng `input`.
- **Hai field dùng cùng `field-id`**: id trùng làm nhãn trỏ sai; để mặc định nếu không có lý do đặc biệt.
- **`el.prefix = 'https://'` không có tác dụng** (0.55.0): `prefix` là property native của DOM (namespace) — dùng
  `setAttribute('prefix', …)`. `suffix` / `prefixIcon` / `suffixIcon` / `unitLabel` là property bình thường.
- **Nút trong `slot` submit form** (0.55.0): `<button>` mặc định là `type="submit"` — đặt `type="button"`.
- **Thêm con `[slot]` sau khi field đã hiện** không có tác dụng (0.55.0) — chỉ đọc ở lần render đầu.
- **`prefix="https://"` nhưng giá trị gửi đi thiếu `https://`**: affix không bao giờ nằm trong giá trị; ghép ở server nếu cần.
- **Nhãn nổi nhưng nhãn vẫn nằm trên ô** (0.58.0): thiếu `label` hoặc `type="contenteditable"` — xem cảnh báo console.
- **CSS của site kiểu `label + input` / `.td-field__label + .td-field__control` không ăn với nhãn nổi** (0.58.0): ở chế độ
  floating control đứng **trước** nhãn (`.td-field__control + .td-field__label`).
- **Thấy chữ nhãn trong `placeholder` của control** (0.58.0): đúng thiết kế khi không có `placeholder` thật (luôn ẩn) — đừng
  đọc `placeholder` của control để lấy dữ liệu.

**Class chỉ dùng làm hook JS (0.150.0):** `td-field--affix`, `td-field--md`. JS gắn các class này; chúng cố ý không có rule trong `td.css` (phần tử được style bằng class khác, là giá trị mặc định, hoặc không cần style) nên không có trong `td-classes.json`. Xem [Tên class › Hook JS](../guides/class-names.md#class-names-js-hooks).

## Xem thêm

- [Forms](../guides/forms.md) — FormData, validation, lỗi server, reset, fieldset disabled
- [Form validation](form-validation.md) — kiểm tra cả form
- [Lỗi / ghi chú cho field không có host](#input-field-hostless-error) — `setFieldError` / `setFieldNote` / `clearFieldError`
- [Theming](../customization/theming.md) — token, viền mềm, override WCAG
- [Styling](../customization/styling.md)
- [Base element](base-element.md) — `TdFormElement` và error contract
- [Trợ năng](../guides/accessibility.md)
