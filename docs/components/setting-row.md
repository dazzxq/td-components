[Tài liệu](../README.md) › [Components](README.md) › Setting row

# Hàng cài đặt — `.td-setting-row`

Một hàng của trang cài đặt, full-width: **nhãn + gợi ý bên trái, control bên phải**, căn giữa dọc. Màn hẹp (điện thoại) tự xử lý: control
**hẹp** (công tắc, ô tick, ô số) vẫn ở bên phải; control **rộng** (select, ô chữ, textarea, chip…) xuống dưới nhãn, full width.
Dòng **con** phụ thuộc một công tắc cha: cha tắt thì dòng con vẫn hiện nhưng mờ và control bị khoá. **Thuần CSS** cho bố cục
(không custom element), PHP [`td_setting_row()`](#php) in cùng một cây; chỉ phần khoá theo công tắc cần một binder JS nhỏ.

| | |
|---|---|
| Import | bố cục: không có module (chỉ `td.css`); binder: `import { bindSettingRows, syncSettingRows } from '@dazzxq/td-components/setting-row'` |
| Loại | Khối CSS + binder JS tuỳ chọn |
| PHP | `td_setting_row()` |
| Từ phiên bản | 0.145.0 |

## Ví dụ nhanh

```html
<div class="td-setting-row">
  <div class="td-setting-row__text">
    <span class="td-setting-row__label">Lưu nháp tự động</span>
    <span class="td-setting-row__hint">Mỗi 30 giây khi đang soạn</span>
  </div>
  <div class="td-setting-row__control"><td-toggle id="draft" name="draft" aria-label="Lưu nháp tự động"></td-toggle></div>
</div>

<div class="td-setting-row td-setting-row--child" data-td-depends="draft">
  <div class="td-setting-row__text"><span class="td-setting-row__label">Số bản nháp giữ lại</span></div>
  <div class="td-setting-row__control"><td-number-input name="keep" suffix="bản" aria-label="Số bản nháp"></td-number-input></div>
</div>

<script type="module">
  import '@dazzxq/td-components/toggle';
  import '@dazzxq/td-components/number-input';
  import { bindSettingRows } from '@dazzxq/td-components/setting-row';
  bindSettingRows(document);   // khoá / mở dòng con theo công tắc cha
</script>
```

```php
<?= td_setting_row('Lưu nháp tự động', Td::html(td_toggle('draft', true, '', ['id' => 'draft', 'aria_label' => 'Lưu nháp tự động'])), [
  'for' => 'draft', 'hint' => 'Mỗi 30 giây khi đang soạn',
]) ?>
<?= td_setting_row('Số bản nháp giữ lại', Td::html(td_number_input('keep', 5, ['aria_label' => 'Số bản nháp', 'suffix' => 'bản'])), [
  'child' => true, 'depends' => 'draft', 'depends_on' => true,
]) ?>
```

Đặt control **không kèm nhãn nhìn thấy** (`label` rỗng + `aria-label`): nhãn của hàng là nhãn nhìn thấy duy nhất.

## Cách dùng

### Bố cục

- Hàng là lưới hai cột (`1fr auto`) và là **container** (`container: td-setting-row / inline-size`): bố cục theo bề rộng của **chính hàng**, nên đặt trong
  cột hẹp của trang desktop cũng gọn như trên điện thoại (xem [Responsive](../concepts/responsive.md)). Hàng cần bề rộng do cha quyết định:
  đặt ở luồng block bình thường, đừng trong phần tử co theo nội dung.
- Bề rộng hàng **≥ 480px**: control ở cột phải. Control rộng có bề rộng `--td-setting-row-control-w` (18rem); control hẹp giữ bề rộng riêng
  (ô số: `--td-setting-row-narrow-w`, 8rem).
- Bề rộng hàng **< 480px**: control **hẹp** ở lại cột phải; control khác xuống hàng dưới nhãn, full width.
- Kit **tự nhận** loại control bằng `:has(> …)` (luật màn hẹp: mọi control xếp chồng, riêng control hẹp ở lại bên phải nhờ `@supports selector(:has(*))`). Control hẹp = con **trực tiếp** của `.td-setting-row__control` (kể cả khi ô đó là fieldset khoá,
  xem [PHP](#php)) thuộc: `td-toggle`, `td-checkbox`, `td-number-input`, `.td-switch`, `.td-checkbox`, `.td-number` (ô số native của `td_number_input`),
  `input[type=number]`, `input[type=checkbox]`. Mọi thứ khác = rộng. Bọc control trong thêm một thẻ thì mất nhận diện: dùng modifier bên dưới.
  Trình duyệt không có `:has()` (Chrome 102–104) luôn xếp chồng ở màn hẹp (mặc định an toàn).
- Modifier để host ép tay: `.td-setting-row--stack` (control luôn ở hàng riêng, full width), `.td-setting-row--inline` (control luôn cạnh nhãn, tối đa 60% bề rộng).
  `.td-setting-row--child`: dòng con, thụt vào `--td-setting-row-indent`, không có đường kẻ phía trên. Con của con: [nhiều cấp thụt](#nhiều-cấp-thụt).
- Giữa hai hàng liền nhau có một đường kẻ mảnh (`--td-setting-row-divider`); không nền, không bóng ([Minimal surfaces](../internal/design/liquid-glass.md)).

### Dòng con phụ thuộc công tắc cha

Ghi `data-td-depends="<id>"` lên hàng con (`id` của `<td-toggle>`, `<td-checkbox>` hoặc checkbox native) và gọi binder một lần trên vùng chứa:

```js
import { bindSettingRows, syncSettingRows } from '@dazzxq/td-components/setting-row';
const unbind = bindSettingRows(form);   // đồng bộ NGAY, rồi theo mọi sự kiện `change` trong form; trả hàm huỷ
syncSettingRows(form);                  // đồng bộ tay (đổi `checked` bằng JS không phát `change`)
```

- Cha **tắt**: hàng có `aria-disabled="true"` (nhãn / gợi ý đổi sang `--td-setting-row-fg-disabled`, **bằng màu**, không opacity) và mọi control trong
  **ô control** `<fieldset class="td-setting-row__control" data-td-row-lock>` bị `disabled` (fieldset disabled khoá mọi control bên trong: native, và `td-*` qua `formDisabledCallback` / input bên trong; control host thêm vào ô sau này cũng nằm trong vùng khoá, không cần sync). Hàng **vẫn hiện**. Cha **bật**: mở lại.
- **Binder chỉ ghi `fieldset.disabled`**, không bao giờ đọc / ghi `disabled` của control. Host tự do `disabled` control; kết hợp tự nhiên với fieldset (control bị khoá nếu fieldset **hoặc** chính nó disabled): host đặt `disabled=true` rồi `false` lúc cha tắt vẫn không mở được hàng, và control host đã `disabled` vẫn `disabled` khi cha bật. Không có `MutationObserver`, không sổ sở hữu.
- **Ô control là fieldset; legend đầu là của kit**: trình duyệt miễn khoá cho mọi thứ nằm trong `<legend>` là con đầu tiên của fieldset disabled, nên con ĐẦU TIÊN của ô luôn là `<legend class="td-setting-row__lock-legend" hidden></legend>` của kit (rỗng, ẩn). Legend của caller đứng sau nó không bao giờ là legend miễn trừ → control trong đó vẫn bị khoá. `td_setting_row` với `depends` luôn in sẵn cả fieldset lẫn legend (SSR = markup sau bind, binder không di chuyển node). Markup tự viết có `div.td-setting-row__control`: binder **thay div bằng fieldset một lần** (giữ class + attribute, **chuyển** con sang, không clone: node con giữ identity, chỉ phần tử div bị thay), và mỗi lần sync bảo đảm legend kit là con đầu (prepend nếu thiếu / bị chen trước) và gỡ fieldset khoá lồng kiểu cũ nếu gặp.

Khoá dòng con là UX, không phải phân quyền: server vẫn phải tự kiểm quyền và giá trị. Code của site đổi cấu trúc ô control
(chèn / thay con trực tiếp, nhất là một `<legend>`) thì gọi lại `syncSettingRows(root)` để kit đặt lại legend của nó lên đầu.
- **Cascade**: cha mà hàng của nó đang bị khoá thì con cũng khoá. Vòng phụ thuộc không khoá ai.
- Tìm cha **trong chính vùng chứa** truyền vào; id không thấy → hàng giữ nguyên. Gọi lại `bindSettingRows` trên cùng vùng chứa trả về hàm huỷ cũ.
  Huỷ binder chỉ gỡ listener, hàng giữ trạng thái hiện tại.
- Control bị khoá `disabled` nên **không vào `FormData`** (cùng hành vi control native `disabled`): server không dựa vào giá trị của dòng con khi cha tắt.

<a id="php"></a>
### PHP — `td_setting_row()`

```php
td_setting_row(string $label, string|TdTrustedHtml $control, array $o = []): string
```

`$label` là **text** (escape). `$control` là markup tin cậy qua `Td::html(td_toggle(...))` (chuỗi thường bị escape, như `td_hint`). In cây không cần JS.

> **Cảnh báo bảo mật:** `$control` và option `hint` dạng `Td::html(...)` được in **nguyên văn** (raw-HTML hatch, xem [security-model](../internal/security-model.md)). Không bao giờ bọc input người dùng cuối bằng `Td::html()`; để chuỗi thường thì được escape.

| Option | Ý nghĩa |
|---|---|
| `hint` | gợi ý: chuỗi = text; `Td::html(...)` = markup (link, `<code>`) |
| `hint_id` | id của gợi ý (mặc định `{id}-hint` khi hàng có `id`); site tự nối `aria-describedby` vào control |
| `for` | id của control **native** → nhãn là `<label for>` (chạm nhãn bật / focus control; vùng chạm lớn hơn) |
| `id`, `class`, `attrs` | id / class thêm / attribute thêm; `class`, `id`, `aria-disabled`, `data-td-*` trong `attrs` bị bỏ |
| `child` | `true` → `.td-setting-row--child` (cấp 1). Số nguyên `2`..: cấp đó (kẹp tối đa `6`), thêm `data-td-level="N"` ([nhiều cấp thụt](#nhiều-cấp-thụt)); `1` và giá trị truthy khác như `true`, không thêm attribute |
| `layout` | `'stack'` / `'inline'` → modifier tương ứng; giá trị khác = tự nhận |
| `depends` | id công tắc cha → `data-td-depends` |
| `depends_on` | (mặc định `true`) trạng thái ban đầu của cha. `false` → hàng in sẵn `aria-disabled="true"` và fieldset khoá có `disabled`: **khoá được cả khi không có JS**. Binder mở fieldset đó khi cha bật. Có `depends` hợp lệ thì ô control **luôn** là `<fieldset class="td-setting-row__control" data-td-row-lock>` với legend kit đứng đầu (disabled chỉ khi `depends_on` false); không `depends` thì vẫn là `div`. Cần `depends` hợp lệ |

id-like option (`id`, `for`, `depends`, `hint_id`) có khoảng trắng hoặc rỗng bị bỏ. Control **element mode** (`td_toggle` có `element`) có `id` ở host; control
native có `id` ở input: `for` chỉ dùng được với control native.

### Nhiều cấp thụt

Dòng con của dòng con (0.158.0): thêm `data-td-level="N"` cạnh `.td-setting-row--child`; thụt = `--td-setting-row-indent × N`. Không đặt thì như cũ (một cấp, không đổi
gì cho site hiện tại). Kit định nghĩa sẵn `N` = 2..6; `data-td-level` không có tác dụng nếu hàng thiếu `--child`.

```html
<div class="td-setting-row td-setting-row--child" data-td-depends="draft">…</div>
<div class="td-setting-row td-setting-row--child" data-td-level="2" data-td-depends="keep">…</div>
```

```php
<?= td_setting_row('Số bản nháp giữ lại', $control, ['child' => 1, 'depends' => 'draft']) ?>
<?= td_setting_row('Thư mục lưu', $control2, ['child' => 2, 'depends' => 'keep']) ?>   // child: 2 → data-td-level="2"
```

Sâu hơn 6, hoặc site muốn tự tính cấp: đặt chính token trên hàng bằng CSSOM (không dùng `style=""`, hợp CSP):
`row.style.setProperty('--td-setting-row-level', '7')`. Token nhận mọi số không đơn vị, không giới hạn. Tránh đặt `--td-setting-row-level` trên
phần tử cha của nhiều hàng (token kế thừa, mọi hàng `--child` bên trong sẽ lấy cấp đó).

### Hàng đứng sau một khối không phải hàng (ví dụ lưới)

`.td-setting-row` chỉ vẽ đường kẻ giữa **hai hàng liền nhau**. Hàng đứng sau một khối khác (lưới, bảng, form con…) không có đường kẻ phía trên; kit **không**
có modifier cho việc này. Site vẽ bằng chính token của kit trên wrapper của mình, không ghi đè CSS của kit:

```css
/* của site: đường kẻ dùng đúng màu theme của kit, đổi token thì đổi theo */
.my-settings__grid + .td-setting-row {
  border-block-start: 1px solid var(--td-setting-row-divider);
}
```

## Token CSS

| Token | Mặc định | Vai trò |
|---|---|---|
| `--td-setting-row-pad-y` | `--td-space-sm` | đệm trên / dưới |
| `--td-setting-row-gap` | `--td-space-md` | khoảng giữa text và control |
| `--td-setting-row-indent` | `--td-space-lg` | thụt của `--child` (mỗi cấp) |
| `--td-setting-row-level` | không khai báo (dự phòng `1`) | 0.158.0: số **không đơn vị**, bội số của thụt: `padding-inline-start = indent × level`. Thường đặt bằng `data-td-level`; cấp sâu hơn 6 hoặc luật của site thì đặt chính token (CSSOM) |
| `--td-setting-row-control-w` | `18rem` | bề rộng control rộng cạnh nhãn |
| `--td-setting-row-narrow-w` | `8rem` | bề rộng ô số cạnh nhãn |
| `--td-setting-row-label-fg` | `--td-color-text` | màu nhãn |
| `--td-setting-row-hint-fg` | `--td-field-note` | màu gợi ý |
| `--td-setting-row-divider` | `--td-color-border` | đường kẻ giữa hàng |
| `--td-setting-row-fg-disabled` | `--td-color-text-subtle` | nhãn / gợi ý của hàng khoá |
| `--td-inline-link-decoration` / `-hover-decoration` / `-hover-fg` / `-focus-fg` / `-transition` | `underline` / theo token trước / màu gợi ý / theo `-hover-fg` / `0s` | 0.152.0 (+ `-focus-fg`, `-transition` ở 0.154.0: focus bàn phím đổi màu như hover, cả trên cảm ứng): link trong gợi ý của hàng, xem [Link trong dòng chữ](../customization/styling.md#link-trong-dòng-chữ) |

Token màu khai báo ở `:root, [data-td-theme]`: dark theme và `<section data-td-theme="dark">` tự đổi theo token ngữ nghĩa.

## Cấu trúc DOM

```text
div.td-setting-row[.td-setting-row--child|--stack|--inline][data-td-depends][aria-disabled]
├─ div.td-setting-row__text
│  ├─ label|span.td-setting-row__label
│  └─ span.td-setting-row__hint            (tuỳ chọn)
└─ div.td-setting-row__control             (control của site; hàng có depends: fieldset.td-setting-row__control[data-td-row-lock] > legend.td-setting-row__lock-legend[hidden] + control)
```

## Bàn phím & trợ năng

- Hàng không tương tác riêng (không `:hover`, không `cursor: pointer`, không vòng focus); vùng chạm và focus là của control ([touch.md](../internal/design/touch.md)).
  `<label for>` mở rộng vùng chạm tới cả nhãn.
- `aria-disabled="true"` trên hàng là dấu hiệu trạng thái; việc khoá thật là `disabled` trên fieldset khoá. Hàng khoá đổi **màu** (không chỉ màu: control
  cũng hiện kiểu disabled của chính nó).

## Lưu ý

- Không đổi `td-toggle`: `label-position="start"` không tạo hàng full-width, nên hàng này là primitive riêng.
- CSS dùng thuộc tính logical (không có luật RTL riêng).
- Một control hẹp nhưng bọc trong thẻ riêng sẽ bị coi là rộng: dùng `.td-setting-row--inline`.
