# ADR 0059 — `density` của `td-button` / `td-action-button`: số đo desktop hoặc cao bằng ô nhập trên con trỏ thô, opt-in từng instance

Trạng thái: Accepted 2026-12-17. Owner uỷ quyền; `/codex-think-about` (Claude + Codex) đồng thuận hình dạng API (yêu cầu dcms2 K-DCMS-04).
Amends: [0019](0019-touch-standard.md), [0051](0051-chip-input-density-compact.md)
Liên quan: [Button](../../components/button.md#mật-độ-nút-theo-từng-instance-density-01590) · [Action button](../../components/action-button.md#cảm-ứng) ·
[Cảm ứng](../../guides/touch.md) · [td_button](../../reference/php-helpers-controls.md#td_button-và-td_link)

## Bối cảnh

ADR 0019 cho mọi control vùng chạm ≥ 44 px khi `(pointer: coarse)`; ADR 0051 mở ngoại lệ đầu tiên (`td-chip-input density="compact"`) và
ghi rõ "khi 2–3 component cùng cần thì viết ADR riêng". dcms2 (trình soạn bài, dùng iPad như máy desktop) nay cần cùng ngoại lệ cho nút:
thanh header / footer giữ nút 32 / 40 / 48 px (hiện đè biến private `--_td-action-size` và `min-height` của `.td-btn`), và nút "Lọc nâng cao"
phải bằng chiều cao ô nhập cạnh nó. Ngoại lệ nay trải trên nhiều component nên cần một ADR chung thay vì lặp theo từng component.

## Quyết định

1. **Thuộc tính `density` phản chiếu** trên **chính host** `td-button` và `td-action-button` (property `density`, đọc ra `''` | `'compact'` | `'field'`;
   giá trị khác chuẩn hoá về `''`). Chỉ CSS (selector `td-button[density] > .td-btn`), không observe, không render lại. Không có scope tổ tiên,
   không có token cỡ-cảm-ứng công khai: một override ở `:root` không tắt được chuẩn chạm của cả site.
2. **Mặc định `''`**: giữ nguyên hành vi 44 px trên con trỏ thô (luật `.td-btn { min-height: var(--td-touch-min) }` và vuông 44 × 44 không đổi).
3. **`compact`** (chỉ có tác dụng trên con trỏ thô): dùng số đo desktop hiện có.
   - `td-button` `sm` / `md` / `lg`: cao tối thiểu 32 / 40 / 48 px; trả lại bo `--td-btn-radius` (không viên thuốc) và chữ `sm` = `--td-text-xs`
     (cùng thứ dcms2 đang đè tay).
   - `td-action-button` `sm` / `md` / `lg`: vuông `--td-action-btn-size-sm|md|lg` = 32 / 36 / 40 px, kẹp `max(token, 2rem)` để token của site
     không đưa nó xuống dưới thang 32 px.
   - **Sàn cứng**: vùng chạm thật chứa một hình vuông 24 × 24 (WCAG 2.5.8). Không giảm dưới thang 32 px hiện có; `td-button` thêm
     `min-inline-size: 24px` (nút `plain` chữ ngắn không hẹp hơn 24 px). Nếu sau này có hình tròn thì đường kính ≥ 34 px.
4. **`field`**: `sm` / `md` / `lg` = `--td-field-h-sm|md|lg` (32 / 40 / 48 px) trên mọi con trỏ, để nút ngang hàng ô nhập kể cả khi site đổi token
   chiều cao ô; trên con trỏ thô giữ sàn 44 px: `max(--td-field-h-*, --td-touch-min)` = 44 / 44 / 48 px. `td-button` chỉ đổi chiều cao
   (bo giữ nguyên); `td-action-button` vẫn vuông với cạnh đó.
5. Trước nâng cấp: host viết tay `:not(:defined):not([data-td-ssr])` với `density="field"` giữ chỗ đúng chiều cao / cạnh trên (kể cả sàn 44 px trên
   cảm ứng) để nâng cấp không xô lệch; `compact` không cần luật riêng (chỗ giữ sẵn đã là số đo desktop).
6. PHP: `td_button` / `td_action_button` (element mode) nhận option `density` đúng `'compact'` | `'field'` → in lên host; giá trị khác và chế độ native
   không in gì; `attrs` không đặt được `density` lên control.

## Hướng đã loại

- **Token cỡ nút cảm ứng công khai** (`--td-action-btn-size-coarse`…): một override ở `:root` tắt chuẩn chạm toàn site (cùng lý do ADR 0051).
- **Scope mật độ toàn kit** (`[data-td-density]` trên tổ tiên): vẫn sớm; mỗi instance tự khai, nhìn thấy ngay ở markup.
- **`compact` = 24 px**: vẫn được WCAG 2.5.8 nhưng dưới thang 32 px hiện có và dưới mọi hướng dẫn nền tảng; chọn số đo desktop đã dùng.
- Gộp `compact` và `field`: hai nhu cầu khác nhau (nút dày đặc vs. nút đi cùng ô nhập) và `field` giữ 44 px trên cảm ứng.

## Hệ quả

- Mặc định không đổi: site không đặt attribute vẫn đủ 44 px (cổng: test CSS khoá luật coarse mặc định, `npm run test:touch`, `npm run test:csp`).
- Site bật `compact` nhận đánh đổi vùng chạm nhỏ hơn 44 px; chuẩn hiển thị khuyến nghị vẫn là Apple 44 pt / Material 48 dp. `compact` không phải mặc định mới.
- Test: src/styles/td-v1590-button-density.test.js (khoá CSS + mặc định), src/form/td-button.test.js (property), src/form/td-v1590-button-density.engines.browser-test.js
  (cascade ba engine), ca "button density" của test/touch/touch.spec.mjs (cảm ứng thật), test/php/td-ssr-button-density.test.js.
