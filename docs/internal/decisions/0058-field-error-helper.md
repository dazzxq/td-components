# ADR 0058 — `setFieldError` / `setFieldNote`: lỗi và ghi chú inline cho field không có host, và `td_field_label()`

Trạng thái: **chấp nhận** — 2026-12-13. Bổ sung [Base element](../../components/base-element.md) (error contract) và [ADR 0057](0057-button-label-helper.md) (cùng kiểu: hàm công khai thay cho với tay vào DOM nội bộ).
Liên quan: [Input field › field không có host](../../components/input-field.md#input-field-hostless-error), [td_field_label](../../reference/php-helpers-controls.md#php-helpers-controls-td-field-label).

## Bối cảnh

Error contract (`setError` / `error-text` / `setHelper`) chỉ có trên **host** (`<td-input-field>`…). `td_field()` chế độ native in
`div.td-field` không host: site (dsuite: 5 chỗ) tự tạo `span.td-field-error` và chèn vào `.td-field__footer`, ghi tay
`aria-*`. `TdFormValidation` chỉ ghi dòng `[data-td-fv]` **sau control** (không vào footer) nên không thay được. Nhãn của control ghép
(ghtk-template) viết tay `class="td-field__label"`. Chủ sở hữu quy định site không chạm DOM nội bộ của kit.

## Quyết định

1. **Module thuần mới** `@dazzxq/td-components/field-error` (+ barrel): `setFieldError(target, message)`, `clearFieldError(target)`,
   `setFieldNote(target, text)`. Không side effect, không CSS / token / attribute mới (footer, `.td-field-error`, `.td-field__note`
   đã có style).
2. **Chỉ text** (`textContent`); `null` / `undefined` → `''` (= xoá), chuẩn hoá một lần trước mọi nhánh.
3. **Dùng lại contract sẵn có**: target là host của kit (**danh sách tag cố định** các field có `errorContract = true`, một test giữ danh sách khớp với `src/`; nhận diện dương, không đoán theo tên method hay marker tự khai — custom element lạ có `setError` / `errorContract` không bao giờ bị gọi, markup bên trong đi đường text an toàn) hoặc nằm trong host → gọi `setError` / `setHelper`; host kit chưa được định nghĩa
   (tag nằm trong danh sách cố định, và là chính target hoặc có `data-td-ssr` do server in; module chưa nạp) → attribute `error-text` / `helper-text` (component đọc khi nâng cấp). Host có `errorContract === false` → `TypeError`.
4. **Field không host**: dựng đúng trạng thái `td_field(..., ['error' => …, 'hint' => …])` in (dòng lỗi đầu footer, `data-for` = id field, note `hidden`,
   `aria-invalid` / `aria-errormessage` / `aria-describedby` trên control). `clearFieldError` gỡ cả lỗi server in sẵn.
5. **Sở hữu ARIA**: `aria-invalid` / `aria-errormessage` chỉ ghi / gỡ khi vắng hoặc đang trỏ tới dòng lỗi của hàm này. **Một nguồn lỗi mỗi
   field** (hoặc `TdFormValidation`, hoặc hàm này); không hứa chung sống đồng thời và không sửa `TdFormValidation` (mặc định giữ nguyên).
6. **`td_field_label()`** (PHP): đúng markup nhãn `td_field()` in; `for` → `label[for]`, không `for` → `span` có id cho `aria-labelledby` (nhóm).

## Hệ quả

- Site bỏ được mọi `querySelector('.td-field__footer')` + tự dựng `span.td-field-error` và nhãn viết tay.
- Mặc định không đổi: hàm mới, không đổi markup / CSS / hành vi sẵn có.
- `TdFormValidation` vẫn đặt dòng lỗi native sau control; đưa nó vào footer của `.td-field` là việc riêng (đổi mặc định), chưa làm.
