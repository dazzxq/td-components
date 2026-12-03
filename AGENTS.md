# AGENTS.md — td-components

Cửa vào cho mọi agent (Claude, Codex, …). Chỉ routing + luật cứng + lệnh kiểm. API, kiến trúc, lịch sử **không** chép ở
đây — đọc ở chỗ sở hữu ([bảng chỗ duy nhất](docs/internal/docs-standard.md#ownership)).

## Project

**td-components**: UI kit duy nhất (single source of truth) cho mọi site: dwp (WordPress), 135 (PHP thuần) và site sau này.
Web Components (Custom Elements v1) không Shadow DOM, CSP-strict, vanilla JS. Triết lý: **lõi nhỏ + hook/param**,
site tuỳ biến qua token `--td-*`, hook và attribute/property, không sửa lõi. dcms2 đứng độc lập (không sync).

**Core Value:** Drop vào bất kỳ project nào, import component cần dùng, chạy ngay — không cần config, không cần copy
code, không global namespace pollution. Phạm vi + non-goals: [product-scope.md](docs/internal/product-scope.md).

## Ràng buộc (không thương lượng)

- **No Shadow DOM**: CSS của host (token CSS `--td-*`) phải chạm được component.
- **CSP strict**: không `style="…"`, không chèn `<style>`; chỉ file CSS ship kèm + CSSOM.
- **No build step phía consumer**: Vite import source; PHP dùng `<link>` tới `td.css`.
- **Backward compatible concept**: cover cùng functionality như DCMS gốc.
- **Solo dev**: không over-engineer, giữ simple.
- UI mới bắt buộc theo [Minimal surfaces](docs/internal/design/liquid-glass.md) (ADR 0011) và
  [chuẩn cảm ứng](docs/internal/design/touch.md) (ADR 0019).
- Bảo đảm xuyên suốt + cổng giữ chúng: [quality-requirements.md](docs/internal/quality-requirements.md).

## Technology Stack

| Layer | Choice | Ghi chú |
|-------|--------|---------|
| Components | Web Components (Custom Elements v1) + ElementInternals | Browser native |
| Styling | CSS token `--td-*` + `@layer td.tokens, td.component, td.utilities`, một file `td.css`; CSSOM cho giá trị per-instance | [ADR 0008](docs/internal/decisions/0008-drop-tailwind-token-css.md) |
| Module system | ES Modules, ship source (+ `dist/` minify, [ADR 0034](docs/internal/decisions/0034-minified-dist.md)) | Không bundle |
| Dev | Vite, Storybook 10 (`@storybook/web-components-vite`, Vite 8, story bằng chuỗi HTML thường) | |
| Test | `node --test` + DOM shim, `@web/test-runner` + Playwright, CSP gate Playwright | [test-strategy.md](docs/internal/test-strategy.md) |

**Không dùng:** Lit, Shadow DOM, SASS/LESS, TypeScript, bundle output.

## Routing: muốn biết X → đọc Y

| Cần | Đọc |
|---|---|
| Docs người dùng (cài đặt, component, tuỳ biến, hook, nâng cấp) | [docs/README.md](docs/README.md) → catalog [docs/components/README.md](docs/components/README.md) |
| Thông tin nào đặt ở đâu, luật trang / anchor, ADR, vòng đời plan | [docs/internal/docs-standard.md](docs/internal/docs-standard.md) |
| Hub nội bộ | [docs/internal/README.md](docs/internal/README.md) |
| Cấu trúc hiện thực, base class, mô hình style | [architecture.md](docs/internal/architecture.md) |
| Cấu trúc file, đặt tên, escaping, quyết định bền vững | [conventions.md](docs/internal/conventions.md) |
| XSS theo ngữ cảnh, CSP | [security-model.md](docs/internal/security-model.md) |
| Vì sao (quyết định kiến trúc) | [decisions/](docs/internal/decisions/README.md) |
| Tầng test, cổng, CI | [test-strategy.md](docs/internal/test-strategy.md) |
| Phát hành | [release-process.md](docs/internal/release-process.md) |
| Việc đang làm / sắp làm | [work/active/](docs/internal/work/active/), [roadmap.md](docs/internal/roadmap.md) |
| Đã phát hành gì | [CHANGELOG.md](CHANGELOG.md) |
| Workflow đặt tên (`lanes`, `docs-drift`) | [agent-workflows.md](docs/internal/agent-workflows.md) |

## Lệnh kiểm chính

Danh sách chính xác ở `package.json` (`scripts`); chi tiết từng cổng: [test-strategy.md](docs/internal/test-strategy.md).

| Lệnh | Khi nào |
|---|---|
| `npm run test:node` | mọi thay đổi JS (nhanh, không trình duyệt) |
| `npm run check:docs` | sau khi sửa `docs/` (link + anchor, bảng tag → trang, metadata `work/active`, anchor tương thích; `npm run docs:anchors` ghi lại `docs-anchors.json` khi chủ ý đổi anchor) |
| `npm run check:css` | sau khi sửa `src/styles/` (`td.css` sinh ra khớp từng byte + lint hover / nhấn / breakpoint) |
| `npm run build` | sinh lại `td.css`, icon, rich-text engine + policy, `dist/`, embed; commit đầu ra |
| `npm run test:ci:static` | mọi cổng tĩnh (`check:*`) + node + golden |
| `npm run test:browser` | hành vi component trong trình duyệt thật |
| `npm run test:csp` (+ `test:csp:combined`) | sau khi sửa CSS của element trong ma trận CSP |
| `npm run test:engines` / `test:responsive` / `test:touch` / `test:theme` / `test:a11y` | khi đụng vùng tương ứng |
| `npm test` | đủ mọi cổng một lượt (nặng) |
| `gh workflow run test.yml --ref <nhánh>` | chạy CI trên nhánh đã push, không chiếm trình duyệt máy dev |

Chỉ **một** bộ Playwright chạy một lúc trên một máy (hai bộ song song cho đỏ giả).

## Workflow

- Roadmap: [roadmap.md](docs/internal/roadmap.md) (Now / Next / Later) — cập nhật cùng mọi thay đổi + `CHANGELOG.md`. Không dùng GSD.
- Quyết định kiến trúc mới → ADR mới trong `docs/internal/decisions/` (ADR đã Accepted bất biến; đổi = ADR mới Amends / Supersedes).
- Plan chỉ ở `docs/internal/work/active/` (chỉ plan đang làm), mở đầu bằng `Status: active` + `Owner-decision: <YYYY-MM-DD> <tóm tắt>`.
  Xong → rút sự thật (trang reference / ADR / test / CHANGELOG) rồi xoá file ([vòng đời plan](docs/internal/docs-standard.md#plans)).
- Đổi API / hành vi → cập nhật trang `docs/components/*.md` liên quan. Không đổi đường dẫn trang component, không đổi tên anchor đã công bố.
- Docs: link, không chép ([luật trang](docs/internal/docs-standard.md#page-rules)).

## Định nghĩa xong

- [ ] Test liên quan pass (cổng đụng tới chạy cục bộ hoặc CI xanh trên đúng commit); bug sửa có test khoá lại.
- [ ] Đầu ra build (`npm run build`) đã sinh lại và commit nếu nguồn đổi.
- [ ] Trang reference `docs/components/*.md` (và guide liên quan) khớp code.
- [ ] `CHANGELOG.md` + `roadmap.md` cập nhật.
- [ ] ADR cho quyết định kiến trúc; dòng QR + cổng nếu thêm bảo đảm xuyên suốt.
- [ ] Plan xong đã rút sự thật và xoá khỏi `work/active/`.
- [ ] Review Codex (impl-review; thêm security-review nếu đụng input / CSP) trước commit.
- Đầy đủ: [checklist mỗi thay đổi](docs/internal/docs-standard.md#per-change), phát hành: [release-process.md](docs/internal/release-process.md).
