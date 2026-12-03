# ADR 0049 — td-rich-text chạy trên ProseMirror trực tiếp, engine vendor opt-in

Trạng thái: Accepted 2026-10-30 (v0.88.0). Kết luận codex-think-about 30/10 (đồng thuận vòng 1), owner duyệt scope v0.88.0.
Rút từ research rich-text-design-2026-10-30 03/12/2026.
Liên quan: [ADR 0038](0038-rich-text-per-link-target-rel.md), [rich-text](../../components/rich-text.md).

## Bối cảnh

dsuite cần ô soạn văn bản có định dạng (bình luận, ghi chú, mô tả ngắn) xuất HTML đúng một schema, chạy với CSP strict, lọc
lại được phía server.

## Quyết định

1. **ProseMirror trực tiếp, schema tự viết** (không `prosemirror-schema-basic`).
2. Engine đóng gói **một file ESM vendor** (`src/vendor/td-rich-text-engine.js`, cổng byte `check:rich-text-engine`), chỉ tải
   qua subpath opt-in `@dazzxq/td-components/rich-text`, **không** vào barrel gốc.

## Hướng đã loại

- Tiptap: lớp bọc thừa trên ProseMirror.
- Lexical: xuất HTML phải cấu hình thêm, không lợi gì.
- Quill: Delta-first, khó ra HTML đúng schema.
- contenteditable tự viết: IME / undo / clipboard tốn công và dễ vỡ.

## Hệ quả

- Site không cài thêm gì; trang không dùng rich-text không trả giá kích thước engine.
- Nâng ProseMirror = build lại file vendor, cổng byte giữ đồng bộ.
