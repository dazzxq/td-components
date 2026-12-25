[Tài liệu](../README.md) › Nội bộ

# Tài liệu nội bộ (người phát triển td-components)

Tài liệu cho người **phát triển kit**, không phải người dùng kit. Người dùng đọc [hub tài liệu](../README.md).
Thông tin nào nằm ở đâu (một sự thật một chỗ): [docs-standard.md › bảng chỗ duy nhất](docs-standard.md#ownership).

| File | Nội dung |
|---|---|
| [docs-standard.md](docs-standard.md) | Chuẩn tài liệu: cây thư mục + vai trò Diátaxis, chỗ duy nhất của từng loại thông tin, luật trang / anchor, ADR, vòng đời plan, lớp QA, cổng kiểm |
| [product-scope.md](product-scope.md) | Đối tượng, phạm vi, giá trị cốt lõi, ràng buộc, những gì không làm |
| [quality-requirements.md](quality-requirements.md) | Yêu cầu chất lượng xuyên suốt QR-xx → ADR / luật sở hữu → cổng test |
| [test-strategy.md](test-strategy.md) | Các tầng test, mỗi cổng chứng minh gì, engine, CI, ranh giới test tay |
| [release-process.md](release-process.md) | Quy trình phát hành + [checklist iPhone thật](release-process.md#checklist-iphone-that) cho bản đụng hành vi chạm |
| [roadmap.md](roadmap.md) | Now / Next / Later. **Cập nhật cùng mọi thay đổi.** Lịch sử ở [CHANGELOG.md](../../CHANGELOG.md) |
| [architecture.md](architecture.md) | Base class, mô hình style CSP, render/cleanup, sơ đồ phụ thuộc |
| [conventions.md](conventions.md) | Cấu trúc file, đặt tên, ô tick chung, cảm ứng, escaping, quyết định bền vững |
| [agent-workflows.md](agent-workflows.md) | Workflow đặt tên của agent (`.claude/workflows/`): `lanes` (việc song song trong worktree), `docs-drift` (docs lệch code + hub-spoke) |
| [security-model.md](security-model.md) | Mô hình XSS theo ngữ cảnh, cam kết CSP, raw-HTML hatch (cam kết của lõi) |
| [design/liquid-glass.md](design/liquid-glass.md) | Bộ luật **Minimal surfaces** (thay Liquid Glass từ 0.20.0, ADR 0011) — **bắt buộc cho UI mới** |
| [design/ui-anti-patterns.md](design/ui-anti-patterns.md) | **Anti-pattern giao diện kiểu AI slop** (20 mục AP-01…AP-20, cách xử lý, checklist) — áp cho UI mới, nhãn mặc định, story |
| [design/touch.md](design/touch.md) | Chuẩn **cảm ứng** (hover gate, hình nhấn, `touch-action`, bàn phím ảo; ADR 0019) — **bắt buộc cho UI mới** |
| [decisions/](decisions/README.md) | ADR: các quyết định kiến trúc (bất biến sau Accepted; đổi = ADR mới Amends / Supersedes) |
| [work/active/](work/active/) | Plan **đang làm**, mỗi file mở đầu bằng `Status: active` + `Owner-decision: …` ([hợp đồng](docs-standard.md#plans)) |

Plan xong → rút sự thật (trang reference / ADR / test / CHANGELOG) rồi xoá file; git history là kho lưu trữ (không còn
`plans/`, `history/`). `research/` chỉ giữ khảo sát được ADR link làm bằng chứng; không thêm file mới vào đó.

Quy trình: một thay đổi = sửa code + test + cập nhật `roadmap.md` + `CHANGELOG.md` (+ ADR nếu là quyết định kiến
trúc) + cập nhật trang tài liệu người dùng liên quan trong `docs/` ([checklist mỗi thay đổi](docs-standard.md#per-change)).
