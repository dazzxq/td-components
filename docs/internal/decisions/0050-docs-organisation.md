# ADR 0050 — Tổ chức docs: Diátaxis + ADR + test chạy được + lớp QA gọn

Trạng thái: Accepted 2026-12-03. Owner: "làm hết" (03/12). Kết luận codex-think-about 02/12 (gpt-5.6-sol, đồng thuận vòng 1), plan được Codex plan review APPROVE.
Quy chuẩn chi tiết: [docs-standard.md](../docs-standard.md).

## Bối cảnh

AI agent (Claude Code, Codex) viết và đọc docs là chính, owner làm một mình. Docs cũ: plan mỗi bản phát hành nằm mãi trong cây
(161 file ≈ 49% số dòng Markdown), cùng một sự thật chép ở nhiều trang nên lệch (14 chỗ ở lần soát 02/12), vài trang reference
dài 1100–2100 dòng trộn tra cứu, công thức và giải thích. Owner cân nhắc bộ tài liệu SQA kinh điển (SRS / SDD / test plan /
test case / test report).

## Quyết định

1. Docs người dùng theo vai trò Diátaxis: getting-started (tutorial), guides + customization (how-to), components + reference
   (tra cứu), concepts (giải thích). Trang `docs/components/<x>.md` giữ đường dẫn, là chỗ duy nhất của API.
2. Một sự thật một chỗ, theo bảng chủ sở hữu trong docs-standard.md; nơi khác chỉ link.
3. Lớp QA gọn thay bộ SQA: product-scope.md + quality-requirements.md (QR → ADR → cổng) thay SRS; architecture.md + luật
   thiết kế + ADR thay SDD; test-strategy.md thay test plan; file test thay test case; CI thay test report.
4. Plan chỉ sống trong `work/active/` với metadata máy đọc được; xong thì rút sự thật rồi xoá (git là kho lưu trữ).
   Roadmap chỉ Now / Next / Later; lịch sử là CHANGELOG.
5. `AGENTS.md` là cửa vào chung cho agent; `CLAUDE.md` chỉ import nó.
6. Cổng `npm run check:docs`: link + anchor, tag/export → trang, trang mồ côi, metadata plan, snapshot anchor tương thích.

## Hướng đã loại

- Bộ SRS/SDD/test plan/test case/test report đầy đủ: chép lại điều code, test, ADR và CI đã giữ, lệch nhanh. IEEE 829 đã bị
  ISO/IEC/IEEE 29119 thay; 29119-3 tự nhận là bộ mẫu để điều chỉnh, không bắt đủ năm tài liệu.
- Thư mục archive/plans trong cây: agent vẫn tìm thấy và đọc nhầm.
- llms.txt: chỉ có ích khi có website docs.
- Dịch docs sang tiếng Anh: thêm một bề mặt lệch.

## Hệ quả

- Bề mặt docs nhỏ hơn hẳn; mỗi loại thông tin có một chỗ; cổng tự động bắt link gãy và trang mồ côi.
- Link ngoài vào anchor cũ vẫn chạy nhờ anchor tương thích (`scripts/docs-anchors.json`).
- Comment trong src/ còn nhắc đường dẫn `docs/internal/plans/…` cũ (lịch sử, không phải link); dọn dần khi sửa file đó.
