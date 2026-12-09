# ADR 0051 — td-chip-input `density="compact"`: số đo desktop trên con trỏ thô, opt-in từng instance

Trạng thái: Accepted 2026-12-10 (v0.141.0). Owner chốt 2026-12-10 (yêu cầu dcms2): attribute opt-in, nút xoá 24 × 24.
Kết luận `/codex-think-about` 2026-12-09 (đồng thuận), plan được Codex plan review APPROVE.
Amends: [0019](0019-touch-standard.md)
Liên quan: [Chip input](../../components/chip-input.md#cảm-ứng) · [td_multiselect](../../reference/php-helpers-inputs.md#td_multiselect-0280) ·
[Cảm ứng](../../guides/touch.md)

## Bối cảnh

ADR 0019 (cùng ADR 0014) cho mọi control vùng chạm ≥ 44 px khi `(pointer: coarse)`. Với `td-chip-input` điều đó nghĩa
là khung chip, chip, nút xoá 44 × 44 và ô nhập cao 44 px: một hàng chip cao 56 px thay vì 40 px. dcms2 (trình soạn bài)
dùng iPad / iPhone ngang như máy desktop và muốn ô chip trông như desktop; các site khác vẫn cần chuẩn 44 px.

## Quyết định

1. **Ngoại lệ hẹp, tường minh, theo từng instance**: attribute `density="compact"` trên **chính host**
   `td-chip-input` (property `density`, phản chiếu attribute; giá trị khác = mặc định). Không selector tổ tiên / toàn cục nào
   bật được nó (attribute đặt trên phần tử cha không có tác dụng).
2. Dưới `(pointer: coarse)` khi có `compact`: khung = `--td-field-h-md`, chip và ô nhập = `--td-chip-h` (số đo desktop),
   **nút xoá 24 × 24** (mức tối thiểu WCAG 2.5.8 AA, không phải 22 px của desktop). Chữ ô nhập vẫn ≥ 16 px (iOS không
   phóng to khi focus) trong hàng cao `--td-chip-h`. Option của popup giữ 44 px (danh sách là nơi chọn chính bằng ngón).
3. Vỏ SSR / select trước nâng cấp (`td-chip-input[density="compact"] > .td-chip-input__native`) cũng cao bằng ô desktop,
   chữ ≥ 16 px; nâng cấp một hàng chip không xô lệch.
4. Chỉ CSS (không observe, không render lại). PHP: `td_multiselect(..., ['element' => true, 'density' => 'compact'])` in cùng
   attribute lên host (chế độ native không có host nên không bị ảnh hưởng); `density` là tên giữ chỗ trong `attrs`.

## Hướng đã loại

- **Token coarse công khai** (`--td-chip-coarse-*`): quá rộng, một override ở `:root` tắt chuẩn chạm cho cả site.
- **Scope mật độ toàn kit** (`[data-td-density]` trên tổ tiên): sớm; khi 2–3 component cùng cần thì viết ADR riêng.
- Tên `touch="off"`: nói sai ý (component vẫn chạm được, chỉ đổi số đo).
- Nút xoá 22 px như desktop: dưới mức 24 px của WCAG 2.5.8.

## Hệ quả

- Mặc định không đổi: site không đặt attribute vẫn đủ 44 px (cổng: `npm run test:touch`, `npm run test:csp` không đổi baseline).
- Site bật `compact` nhận đánh đổi: nút xoá 24 × 24 khó chạm hơn 44 × 44; Backspace / bàn phím vẫn xoá được.
- Test: src/form/td-v1410-chip-input-density.engines.browser-test.js (cascade ba engine), ca "chip-input density" của
  test/touch/touch.spec.mjs (Chromium cảm ứng thật + WebKit iPhone), test/php/td-ssr-multiselect.test.js.
