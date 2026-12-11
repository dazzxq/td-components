# ADR 0055 — CSS theo component: file nguyên tử + đồ thị khai báo tay + profile do kit giữ

Trạng thái: **chấp nhận** — 2026-12-11 (v0.149.0). Owner chốt hướng 11/12; Codex / Claude debate 11/12 đồng thuận
K2(a); plan v0.149.0-css-per-component được Codex duyệt.
Liên quan: [ADR 0008](0008-drop-tailwind-token-css.md) (một file `td.css`, `@layer`), [ADR 0034](0034-minified-dist.md)
(`dist/`), [ADR 0045](0045-td-embed.md) (danh sách file đã review của embed), guide
[CSS theo component](../../guides/css-per-component.md).

## Bối cảnh

dcms2 (trang public) chỉ dùng khoảng mười component nhưng phải tải cả `td.css` (77,5 KB gzip), nên tự cắt subset từ
`src/styles/` bằng script riêng (`td-kit-css-subset.mjs`). Subset tự cắt dễ vỡ: thứ tự file, phụ thuộc chéo (checkbox
→ `.td-field*`, lightbox → menu, dropdown ↔ native-select) và token tính năng nằm lẫn trong `tokens.css`.

Ba hướng đã cân nhắc (K2):
- (a) một file nguyên tử mỗi file nguồn + bản đồ closure đã giải, khử trùng, sắp theo thứ tự tổng;
- (b) một file đóng gói sẵn cho mỗi component (closure đứng riêng);
- (c) CLI để consumer tự sinh subset.

## Quyết định

**Q1. Đơn vị = file nguồn.** Mỗi file của `src/styles/manifest.json` (ngoài base) sinh đúng một
`dist/css/components/<file>.css` đã minify. Không gộp. Closure đứng riêng (b) bị loại: hai closure trên một trang lặp
rule và đảo thứ tự cascade.

**Q2. `base.css` gọn.** `layers.css` + `tokens.css` + `theme-dark.css` + `utilities.css` (chỉ `.td-sr-only`, một
mình trong `td.utilities`). Base không chứa selector `.td-*` nào khác; có ngân sách gzip. Chỉ base mang câu khai
báo `@layer`, nên base phải nạp đầu tiên.

**Q3. Token: giữ tên file, dời token tính năng (K4).** `tokens.css` / `theme-dark.css` chỉ còn token lõi (đọc bởi
≥ 3 file, hoặc cả họ token lõi). Token tính năng (`--td-btn-*`, switch, checkbox border, icon `-l` / stroke, glass
`-bg` / `-shadow-lg` / thanh lightbox / deprecated) dời vào file của tính năng, trong `@layer td.tokens` cùng scope.
`td.css` khác trước chỉ ở vị trí khai báo trong `td.tokens` (multiset khai báo bằng nhau, golden không delta).

**Q4. Đồ thị khai báo tay, máy chỉ kiểm.** `src/styles/css-deps.json` (`base`, `nodes` key = tên export, `profiles`,
`noCss`, `tags`, `tokensOk`, `unstyledOk`) được review như `embed-manifest.json`. Suy đồ thị từ selector bị loại:
ghép chéo có chủ ý và lớp ghép chuỗi động làm suy luận sai. `scripts/css-deps.mjs` kiểm: cấu trúc (mồ côi, vòng, dep
lạ, export không nút), var / keyframes / container name đóng trong closure, lớp `td-*` trong closure JS phải có CSS
trong closure CSS, base không có class component.

**Q5. Thứ tự do kit giải.** Closure = hợp các nút → khử trùng → sắp theo thứ tự `manifest.json`, base đầu.
`dist/css/manifest.json` chứa sẵn closure từng key; helper PHP `Td::cssFiles` / `td_stylesheet_tags` hợp nhiều key.

**Q6. Profile do kit giữ.** `profiles/frontsite.css` = nối byte các file nguyên tử của closure profile (không minify
lại, nên profile ≡ danh sách link). Profile không ghép với file lẻ. (b) chỉ giữ ở dạng profile tiện dụng; (c) CLI để sau
(chưa có nhu cầu ngoài dcms2, profile + manifest đủ).

**Q7. Chỉ bản minify.** `dist/css/` dùng cùng `buildStyles` và `TARGET` của `build-dist`; không có bản nguồn
`css/`. PHP `assets: 'source'` rơi về một link `td.css`.

## Hệ quả

- `td.css`, `dist/td.css`, `td_stylesheet_tag()`, embed, tên class / token: không đổi hành vi.
- Cổng: `check:css-parts` (tươi, không file lạ, tương đương theo layer với `dist/td.css`, đồ thị hợp lệ), test node
  `test/css/` (ngân sách gzip), `test/php/td-v149-css-parts.test.js`, `test/engines/css-split.spec.mjs` (3 engine,
  td.css = closure = profile), `test:csp:split` (mọi trạng thái ma trận CSP chỉ với closure của nó, cùng baseline).
- Tổng các file nguyên tử ≈ 1,5 × gzip `td.css` (header và tiền tố lặp, nén kém hơn một file); không mục tiêu nào yêu
  cầu tải đủ mọi file. Ngân sách chốt theo số đo + 10 %.
- Thêm component CSS = thêm vào `manifest.json` **và** một nút `css-deps.json` (cổng báo file mồ côi).
- Subset tự cắt từ nguồn chỉ lấy `tokens.css` sẽ thiếu token tính năng: báo dwp / dcms2, khuyên `dist/css/`.
