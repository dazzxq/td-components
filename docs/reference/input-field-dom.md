[Tài liệu](../README.md) › [Tham chiếu](README.md) › Input field: cấu trúc DOM, class và hợp đồng SSR

# Input field: cấu trúc DOM, class và hợp đồng SSR

Hợp đồng DOM, class ổn định và hợp đồng SSR `input-field@1` của [`<td-input-field>`](../components/input-field.md). Attribute, property, event, token: [trang `td-input-field`](../components/input-field.md).

<a id="input-field-dom"></a>

## Cấu trúc DOM & class

```html
<td-input-field id="name" label="Họ tên" helper-text="Tên đầy đủ" max-length="50" value="An" required>
  <div class="td-field td-field--md">
    <label class="td-field__label" id="name-label" for="name-control">Họ tên<span class="td-field__required" aria-hidden="true"> *</span></label>
    <input type="text" class="td-field__control" id="name-control" value="An" maxlength="50"
           aria-required="true" aria-describedby="name-note name-counter">
    <div class="td-field__footer">
      <!-- khi có lỗi: <span class="td-field-error" id="name-error" data-for="name">…</span> đứng đầu footer -->
      <div class="td-field__note" id="name-note">Tên đầy đủ</div>
      <div class="td-field__counter" id="name-counter">2/50 ký tự</div>
    </div>
  </div>
</td-input-field>
```

| Class / attribute | Ý nghĩa |
|---|---|
| `.td-field` + `.td-field--{sm\|md\|lg}` | Block và size. |
| `.td-field--textarea` / `.td-field--editable` | Biến thể textarea / contenteditable. |
| `.td-field__label`, `.td-field__required` | Nhãn, dấu `*`. |
| `.td-field__control` | Control (`input` / `textarea` / `div`). |
| `.td-field__control[data-autoresize]` | Textarea tự giãn; biến `--td-field-rows` đặt bằng CSSOM. |
| `.td-field__control[data-placeholder]` | Placeholder của contenteditable (hiện khi `:empty`). |
| `.td-field__footer` | Hàng dưới ô; `hidden` khi không có gì để hiện. |
| `.td-field-error` | Dòng lỗi (dùng chung mọi control), `id="{host-id}-error"`. |
| `.td-field__note` | Gợi ý, `id="{host-id}-note"`, `hidden` khi rỗng. |
| `.td-field__counter` + `[data-state="limit"]` | Bộ đếm, `id="{host-id}-counter"`. Không có khi host đặt `counter="off"` (0.158.0). |
| `.td-field--affix` > `.td-field__box` (0.55.0) | Có affix: hộp mang dáng ô (viền, nền, focus ring qua `:focus-within`, read-only / disabled / lỗi đọc từ control bằng `:has()`), control bên trong trong suốt, không viền. |
| `.td-field__affix.td-field__affix--{prefix\|suffix}` (0.55.0) | Chữ / icon trang trí, `aria-hidden="true"`; `hidden` khi bên đó có slot. Icon: `span.td-field__affix-icon[data-td-icon]` > `svg.td-field__affix-svg`. |
| `.td-field__affix--slot` (0.55.0) | Vỏ chứa phần tử `[slot]` của trang (không `aria-hidden`). |
| `span#{host-id}-unit[hidden]` (0.55.0) | Chữ đơn vị cho mô tả (`unit-label` → `suffix` → `prefix`). |
| `button.td-field__reveal[aria-pressed]` (0.115.0) | Nút hiện / ẩn mật khẩu (`revealable`), sau hậu tố, trước `#{host-id}-unit`: `span.td-field__reveal-icon[data-td-icon="eye\|eye-off"]` > `svg.td-field__reveal-svg`. |
| `.td-field--floating` (0.58.0) | Nhãn nổi: control (hoặc `.td-field__box`) đứng **trước** `<label>`; trạng thái nổi bằng CSS (`:focus`, `:placeholder-shown`, `:autofill`). |
| `.td-field--always-float` (0.58.0) | Nhãn luôn nổi (`date` / `month` / `datetime-local` / `time`, có affix). |
| `.td-field--ph-label` (0.58.0) | Không có `placeholder` thật: placeholder của control = chữ nhãn, luôn ẩn. |
| Trên control: `[aria-invalid="true"]`, `:disabled` / `[aria-disabled]`, `[readonly]` / `[aria-readonly]`, `:focus-visible` | Trạng thái. |

- Id đều sinh từ id của host: `{host}-label`, `{host}-control` (hoặc `field-id`), `{host}-note`, `{host}-counter`,
  `{host}-error`.
- `aria-describedby` của control = các id **bạn** tự thêm vào (được giữ lại) + unit (0.55.0, khi có affix) + note (khi có
  gợi ý) + counter + error (khi có lỗi).
- Có affix (0.55.0), control nằm trong hộp:

  ```html
  <div class="td-field td-field--md td-field--affix">
    <label class="td-field__label" id="site-label" for="site-control">Website</label>
    <div class="td-field__box">
      <span class="td-field__affix td-field__affix--prefix" aria-hidden="true">https://</span>
      <input type="text" class="td-field__control" id="site-control" aria-describedby="site-unit">
      <span class="td-field__affix td-field__affix--suffix" aria-hidden="true">.vn<span class="td-field__affix-icon"
            data-td-icon="link" data-td-icon-class="td-field__affix-svg"><svg …></svg></span></span>
      <span id="site-unit" hidden>.vn</span>
    </div>
    <div class="td-field__footer" hidden>…</div>
  </div>
  ```
- Nhãn nổi (0.58.0) — control trước nhãn:

  ```html
  <div class="td-field td-field--md td-field--floating td-field--ph-label">
    <input type="text" class="td-field__control" id="name-control" placeholder="Họ tên" value="">
    <label class="td-field__label" id="name-label" for="name-control">Họ tên</label>
    <div class="td-field__footer" hidden>…</div>
  </div>
  ```
- Render phía server: `td_field('email', '', ['label' => 'Email', 'type' => 'email'])` của
  [adapter PHP](../guides/php-adapter.md#td_field) in đúng khối `.td-field` trên với control native (chạy với chỉ
  `td.css`, password manager nhận được). Không dùng PHP thì in tay khối trên (bên trong `<td-input-field id="…">` hoặc
  đứng riêng). Các file `test/contracts/*.html` trong repo kit chỉ là fixture test (không nằm trong gói npm). Xem
  [WordPress & PHP](../guides/wordpress-php.md) và [bảng class cũ](../upgrading/class-map.md) (đổi `.td-input*` →
  `.td-field*` ở 0.8.0).

### Hợp đồng SSR `input-field@1` — hydrate tại chỗ (0.26.0)

Muốn ô nhập có dáng + chạy được ngay khi chưa có JS **và** đủ tính năng component (bộ đếm, lỗi động, `validate-on`…)
mà không "nháy" lúc module tải (trang đăng nhập): dùng
[`td_field` ở chế độ element](../guides/php-adapter.md#td_field-ở-chế-độ-element-0260) (`'element' => true` hoặc
`Td::configure(…, ['ssr_elements' => true])`). PHP in host `<td-input-field data-td-ssr="input-field@1" …>` + đúng cây
`.td-field` mà component render, với control **native** còn giữ `name`, ràng buộc (`required`, `pattern`,
`minlength`, `min` / `max` / `step`), type native (`email` / `url` / `number`), `autocomplete` — form chạy đủ khi chưa
có JS (submit, validate, trình quản lý mật khẩu).

Khi module nạp, `td-input-field` **nhận** markup đó (`canHydrate()`):

- 0.115.0: với `revealable` + `type="password"`, hộp có thêm đúng một `button.td-field__reveal` (thuộc tính như `render()`,
  trừ `aria-label` / `disabled` là trạng thái — được đặt lại từ `messages` lúc gắn); nút này không bị tính là control thứ
  hai. Trước khi module nạp nút bị ẩn (`visibility: hidden`, giữ chỗ — không nhảy layout).

- **Điều kiện nhận:** dấu `input-field@1`; con duy nhất `.td-field` có đúng cấu trúc `render()` sinh ra với attribute
  **hiện tại** của host: class wrapper (size, textarea), nhãn nội bộ (`id`, `for`, text, dấu `*` tuỳ chọn), control
  (thẻ, `id` = `field-id` hoặc `{host}-control`, `type` — hoặc type native tương ứng: `email`↔`text`+`inputmode=email`,
  `url`↔`text`+`url`, `number`↔`text`+`decimal`, type khác phải trùng —, `maxlength`, `rows`), footer (ghi chú lỗi tuỳ
  chọn, ghi chú gợi ý, bộ đếm khi có `max-length`). Mọi node chỉ mang attribute trong **allowlist** (những gì helper PHP
  / component sinh ra + `aria-*` / `data-*`, không `data-td-*`) — có `on*`, `style`, `form`, `formaction`… → không nhận.
  `type="contenteditable"` không có hợp đồng SSR (luôn render).
- **Thứ tự hydrate:** chụp giá trị **sống** (chữ người dùng gõ trước khi module tải; vùng chọn nếu đang focus; property
  `value` gán trước define thắng) → đổi `type` trên **cùng node** khi cần, chỉ ghi lại `value` khi bắt buộc (rồi trả
  vùng chọn) → ElementInternals (giá trị + validity) **trước** → gỡ `name` + `autofocus` + ràng buộc ngoài tập
  component vẫn giữ trên control → `<label for="{id control}">` nằm **ngoài** host chuyển sang host.
- **Ràng buộc còn trên control sau hydrate** = đúng tập một `<td-input-field>` tạo bằng JS có:

  | `type` | Giữ trên control | Gỡ (host tự kiểm validity) |
  |---|---|---|
  | `date` | `min`, `max` | `step`, `required`, `pattern`, `minlength` |
  | `month`, `datetime-local`, `time` | `min`, `max`, `step` | `required`, `pattern`, `minlength` |
  | `email`, `url`, `number` (thành `text`) | — | `min`, `max`, `step`, `required`, `pattern`, `minlength` |
  | còn lại (`text`, `password`, `search`, `tel`, `textarea`) | — | như trên |

  `maxlength` (bộ đếm ký tự) là cấu trúc: component cũng in nó. `validity` / `form.checkValidity()` sau hydrate khớp
  component thường (có test cho email / url sai, number ngoài khoảng / sai bước, date / time ngoài khoảng, `pattern`,
  `required` rỗng).
- **Giữ nguyên:** node control (tham chiếu, focus, vùng chọn), kích thước (không xô layout), giá trị đang gõ. Không
  phát `input` / `change`. FormData trước = sau, đúng **một** mục mỗi `name`.
- **Reset** (`form.reset()`) → giá trị mặc định **native** (`value` PHP in ra), không về giá trị lúc nâng cấp.
- **Không khớp** — bất kỳ lý do nào: script đổi `label` / `type` / `size`… trước khi module tải; markup bị sửa;
  attribute ngoài allowlist (`oninput`, `style`, `form`…) hay phần tử / node lạ; control thừa; dấu
  `input-field@<schema khác>`; `name` / `required` / `disabled` / `readonly` / `pattern` / `minlength` / `min` / `max` /
  `step` của control khác host → **render an toàn NGAY** rồi trả giá trị, vùng chọn và (nếu control đang focus) focus
  sang control mới, không phát event, bind đúng một lần. Không có cơ chế "hoãn tới blur" (ADR 0012 mục 5, sửa sau
  review v0.26): ca hiếm "markup lệch + đang gõ đúng lúc nâng cấp" đổi node nhưng không mất chữ / con trỏ.
- **Gỡ ra rồi gắn lại** phần tử đã hydrate: gắn lại listener tại chỗ (giữ node) sau khi kiểm lại markup
  (`canRebind()`, chặt: không còn `name` / ràng buộc của bản không-JS); bị sửa lúc tách → render lại giữ giá trị.
  `<td-input-field>` tạo bằng JS / viết tay không dấu: hành vi như trước (render lại khi gắn lại).

- **Affix (0.55.0, `@1` chỉ thêm):** `td_field` có `prefix` / `suffix` / `prefix_icon` / `suffix_icon` / `unit_label` in
  đúng hộp `.td-field__box` trên (icon kèm SVG inline, vẽ lại cùng hộp khi bind) → nhận tại chỗ như mọi ca khác. Không dùng
  option affix → markup giống từng byte 0.54. Phần tử `[slot]` không bao giờ đến từ PHP; markup viết tay có `data-td-ssr` +
  con `[slot]`: con được lấy ra trước khi so, hộp của `render()` khác markup → render an toàn + khôi phục.

- **Nhãn nổi (0.58.0, `@1` chỉ thêm):** `td_field` `label_mode => 'floating'` in host `label-mode="floating"` + cây floating
  (control trước nhãn, class `td-field--floating` …, `placeholder` = placeholder thật hoặc chữ nhãn) → nhận tại chỗ. Trạng
  thái nổi là CSS nên trước / sau nâng cấp giống nhau (≤ 1 px, gate). Không dùng option → markup giống từng byte 0.57.

`data-td-ssr` bị gỡ sau lần kết nối đầu. Hợp đồng `@1` là phiên bản **cấu trúc markup**, không phải phiên bản gói.
