# Plan: tổ chức lại docs (docs reorg) + chuẩn docs dùng lại cho project khác

Status: active
Owner-decision: 2026-12-03 "làm hết" (5 bước + một tài liệu quy chuẩn docs dùng lại được cho project sau).
Nguồn quyết định: codex-think-about 02/12 (sol/high, đồng thuận vòng 1): hướng lai — Diátaxis cho docs người dùng,
ADR cho lý do, test chạy được + CI làm bằng chứng, một lớp đảm bảo chất lượng gọn kiểu ISO 29119/29148 thay cho bộ SRS/SDD/test plan/test case/test report.

## Mục tiêu
1. AI và người tìm đúng một chỗ cho mỗi sự thật (một sự thật một chỗ), file nhỏ, anchor cố định.
2. Bề mặt docs "đang sống" không còn plan cũ (161 file ≈ 49% dòng Markdown).
3. Một tài liệu quy chuẩn docs độc lập project: project mới đọc là dựng docs đúng chuẩn.
4. Có cổng kiểm tự động (link/anchor gãy, export thiếu trang docs, plan xong còn nằm trong active).

## Không làm
- Không dịch docs sang tiếng Anh. Không dựng site docs. Không llms.txt.
- Không đổi đường dẫn trang docs/components/<tên>.md (consumer link tới). Không đổi code/API. Không bump version.

## Bước 0 — Quy chuẩn docs (portable)
File `docs/internal/docs-standard.md` (tiếng Việt, không nhắc chi tiết td-components ngoài một mục "áp dụng ở repo này"):
cây thư mục chuẩn + vai trò Diátaxis; bảng "loại thông tin → chỗ duy nhất"; luật trang (≤ ~600 dòng, khung mục chuẩn trang reference, anchor ASCII tường minh, không chép, chỉ link);
AGENTS.md (≤150 dòng, nội dung được/không được); ADR (bất biến sau Accepted, sửa = ADR mới Amends/Supersedes); vòng đời plan (active → xong → rút sự thật → xoá khỏi cây, git giữ);
roadmap Now/Next/Later; CHANGELOG là sổ lịch sử; bảng đối chiếu SQA (SRS/SDD/test plan/test case/test report/RTM → tương đương gọn) có nguồn; quality-requirements + test-strategy; cổng kiểm tự động; checklist bootstrap project mới + checklist mỗi thay đổi.

## Bước 1 — Cửa vào
- `AGENTS.md` ở gốc (≤150 dòng): project, constraint, luật workflow, lệnh kiểm chính, bảng chỗ-duy-nhất (link), định nghĩa xong. Chuyển nội dung CLAUDE.md của project vào đây.
- `CLAUDE.md` của project chỉ còn `@AGENTS.md` (+ ghi chú riêng Claude nếu có). Không symlink.
- `docs/README.md`: thêm bảng chỗ-duy-nhất + ghi vai trò Diátaxis của từng thư mục; hub chỉ chỉ đường, không chép danh sách.
- `docs/internal/README.md`, `conventions.md`, `agent-workflows.md`: cập nhật theo vòng đời plan mới.

## Bước 2 — Dọn lịch sử
- **Kiểm kê + phân loại trước** (không tin dòng Trạng thái cũ, nhiều dòng đã sai): mỗi plan/research được xếp một loại dựa trên code hiện tại, CHANGELOG, ADR, roadmap, quyết định owner mới nhất:
  `implemented` | `superseded` | `abandoned` | `active` (còn được owner định làm). Ba loại đầu → rút sự thật rồi xoá; chỉ `active` chuyển sang work/active/.
  Kết quả kiểm kê ghi vào bảng tạm trong plan này (xoá cùng plan khi xong).
- `roadmap.md` → Now / Next / Later; mục done chuyển hết sang CHANGELOG (kiểm từng bản có trong CHANGELOG chưa, thiếu thì bổ sung vào CHANGELOG trước khi xoá).
- `docs/internal/plans/` → `docs/internal/work/active/` chỉ giữ plan chưa xong. Plan đã xong: agent soát theo lô (song song ≤5, mỗi lô một phạm vi file riêng):
  tìm quyết định của owner / lý do kiến trúc / sự thật API chưa có ở docs/components, ADR, CHANGELOG hay test → đưa vào đúng chỗ (ADR mới nếu là quyết định đáng kể) → git rm plan. Báo cáo danh sách đã rút.
- `research/` + `history/`: cùng cách; research còn được link từ ADR thì giữ.
- Khi cả reorg xong: chính `docs-reorg.md` cũng rút sự thật (quy chuẩn ở docs-standard.md, lý do ở ADR mới "tổ chức docs") rồi xoá.
- Sửa mọi link trỏ vào plans/ (docs, CLAUDE/AGENTS, workflows .claude/, scripts, test) — trỏ sang ADR/trang thay thế hoặc bỏ.

## Hợp đồng metadata plan (máy đọc được)
Mỗi file trong `work/active/` mở đầu bằng đúng một dòng `Status: active` (dòng đầu tiên sau tiêu đề H1), kèm `Owner-decision: <ngày> <tóm tắt>`.
docs-standard.md định nghĩa chuẩn này; check-docs.mjs từ chối file thiếu, sai định dạng, hoặc Status khác `active`. Plan còn giữ được chuẩn hoá theo đó.

## Bước 3 — Lớp đảm bảo chất lượng (chuyển, không chép)
- `product-scope.md` (từ vision.md: đối tượng, phạm vi, non-goals; vision.md bị thay).
- `quality-requirements.md`: 8–15 yêu cầu QR-xx (CSP, light DOM, không build phía consumer, 3 engine, touch, responsive, a11y, contrast, SSR/PHP parity, tương thích API, bảo mật XSS…), mỗi dòng: phát biểu, ADR/luật sở hữu, cổng test (lệnh npm / file).
- `test-strategy.md`: các tầng test, mỗi cổng chứng minh gì, engine, ranh giới test tay, bằng chứng CI ở đâu; lệnh cụ thể vẫn ở package.json.
- `release-process.md`: quy trình phát hành (bump các file version, build, CI, rerun khi apt lỗi, ff-merge, tag, báo consumer); gộp `release-touch-checklist.md` vào hoặc link.

## Bước 4 — Tách trang dài
**Trước khi tách**: sinh và lưu (scripts/docs-anchors.json, commit) toàn bộ anchor kiểu GitHub hiện có của mọi trang docs/components/*.md, docs/guides/*.md, docs/customization/*.md. Mọi heading bị dời/đổi tên để lại anchor tương thích ở trang gốc (`<a id="anchor-cũ"></a>` + một dòng link sang chỗ chuẩn mới). check-docs kiểm mọi anchor trong file này vẫn tồn tại ở trang gốc.

**Manifest tách** (mỗi trang: trang chuẩn giữ lại → trang đích theo vai trò Diátaxis):
- docs/components/media-picker.md (reference) → guides/media-picker-*.md (how-to), concepts nếu có giải thích.
- docs/components/table.md (reference) → guides/table-*.md (how-to: server data, sticky, cards…).
- docs/components/dropdown.md (reference) → guides/dropdown-*.md.
- docs/guides/php-adapter.md (how-to) → giữ how-to; phần tra cứu helper tách sang docs/reference/php-helpers.md (reference); giải thích → concepts/.
- docs/customization/theming.md (how-to) → giữ how-to; danh sách token tách sang docs/reference/tokens.md (reference); giải thích mô hình theme → concepts/theming-model.md.
Tên file đích thực tế (đã tách, một dòng mỗi trang):
- table.md → guides/table-data.md (client/server/lọc/URL) · guides/table-layout.md (ô, cột, header dính, card, thao tác hàng) · guides/table-selection.md · guides/table-tree.md.
- dropdown.md → guides/dropdown-async-data.md · dropdown-custom-render.md · dropdown-portal.md · dropdown-forms.md · dropdown-create-and-action.md.
- media-picker.md → guides/media-picker-upload.md · -collections.md · -crop-and-gates.md · -card-options.md · -adapter-example.md · -from-dcms2.md; concepts/media-picker-layout.md · concepts/media-picker-boundary.md.
- php-adapter.md → reference/php-helpers.md (+ -controls, -inputs, -display, -media-datetime) · concepts/php-adapter-model.md.
- theming.md → reference/tokens.md · concepts/theming-model.md.
- Mục lục thư mục: guides/README.md, concepts/README.md, reference/README.md. Ngoại lệ độ dài còn lại ghi ở docs-standard (#td-exceptions).
Hoàn tất mỗi trang: mọi trang kết quả được hub phù hợp link; mỗi sự thật một chủ; ≤ ~600 dòng hoặc ghi ngoại lệ có lý do trong docs-standard (mục ngoại lệ).

media-picker.md, php-adapter.md, table.md, theming(customization), dropdown.md: trang component giữ reference theo khung mục chuẩn; công thức → guides/<component>-*.md, giải thích → concepts/. Thêm anchor ASCII tường minh (`<a id="td-table-events"></a>`) cho mục chính; giữ anchor cũ đang được link (kiểm bằng grep link trong repo).
Mỗi trang một agent, phạm vi file không chồng nhau.

## Bước 5 — Cổng tự động
- `scripts/check-docs.mjs` + `npm run check:docs` (chỉ node, không dependency mới): link nội bộ + anchor tồn tại (anchor GitHub-slug từ heading + id tường minh); mỗi tag/export công khai có trong bảng ánh xạ chuẩn tag → trang docs (scripts/docs-map.json; trang gộp nhiều tag được phép, ghi rõ) và trang đích tồn tại + được catalog link; mỗi trang components được hub/catalog link; work/active: mọi file theo hợp đồng metadata (Status: active); anchor tương thích trong docs-anchors.json còn tồn tại.
- Gắn vào CI (workflow test.yml, job nhẹ) và node test hoặc lint script hiện có.
- Cập nhật workflow `docs-drift` (.claude/workflows) theo chỗ-duy-nhất mới (vùng internal/hub).

## Kiểm tra / tiêu chí xong
- `npm run check:docs` pass; `npm test` (node) pass; `node scripts/build-css.mjs --check` pass (không đụng CSS).
- Không còn link gãy tới plans/; `git grep "internal/plans"` chỉ còn trong CHANGELOG lịch sử (nếu có) hoặc không còn.
- Chạy docs-drift since main trước merge, fix.
- Codex impl review sạch. CHANGELOG mục "Docs" (Unreleased) + roadmap cập nhật. Commit theo bước, ff-merge main, push.
- Memory: cập nhật đường dẫn đã đổi (liquid-glass.md, touch.md giữ nguyên chỗ).

## Rủi ro
- Mất quyết định chỉ nằm trong plan → bước rút sự thật bắt buộc trước khi xoá, agent phản biện soát lại danh sách.
- Link ngoài (consumer) tới anchor cũ → giữ path trang component, giữ anchor cũ.
- Agent song song đụng file chung (CHANGELOG, ADR số thứ tự) → agent không sửa file chung, trả về đề xuất; phiên chính gộp và cấp số ADR.
