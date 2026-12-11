# ADR 0054 — Icon theo import: mỗi component chỉ kéo icon core nó vẽ, registry đầy đủ tải lười

Trạng thái: Accepted 2026-12-11. Amends [ADR 0010](0010-icon-registry.md) (registry theo tên); liên quan [ADR 0045](0045-td-embed.md) (embed).
Owner (K1, frontsite bundle, 11/12): "icon theo từng import + tự tải lười bản đầy đủ khi thiếu; thêm `./icons/runtime`; mỗi icon một
file, chấp nhận nhiều request cho import map không bundler; tải lỗi → icon trống + một cảnh báo". Plan qua Codex plan review (2 vòng).
Reference: [icons.md](../../components/icons.md#tải-icon-theo-component-01480).

## Bối cảnh

Mọi component import `src/icons/td-icon.js`, file này import tĩnh `registry.js` (241 icon, ~11 KB gzip). Một frontsite chỉ dùng
`./checkbox` vẫn tải cả registry: closure tĩnh của 9 entry frontsite có `registry.js` (baseline 0.147.0: checkbox 26,6 KB, lightbox
41,3 KB gzip). Registry theo tên không tree-shake được vì tên icon đến từ dữ liệu lúc chạy (`td-button icon="…"`).

## Quyết định

1. **Runtime tách khỏi registry.** `src/icons/icon-runtime.js` giữ renderer, map icon core đã cài và map icon site; danh sách tên core
   (`core-names.js`, sinh ra, không có hình học) đủ để `hasIcon` / `resolveIconName` / va chạm `registerIcons` đúng như cũ.
   `td-icon.js` thành facade: import `registry.js` rồi `installCoreIcons()` — API `./icons` và barrel giữ nguyên.
2. **Mỗi icon một module** `src/icons/core/<tên>.js` (chỉ hình học), **mỗi component một module** `src/icons/uses/<basename>.js` cài
   các icon nó tự vẽ; cả hai do `build-icons` sinh từ `src/icons/icon-uses.json` (viết tay, review từng mục). Component import
   `icon-runtime.js` + `uses/<basename>.js`, không import facade. Không có export `./icons/core/*` (nội bộ).
3. **Tên core chưa cài → SVG chờ + tải bù lười.** `tdIcon` trả ngay SVG đúng class / `data-icon` / kích thước / `aria-*`, chưa có hình;
   một `import('./registry.js')` duy nhất (động — ngoài đồ thị tĩnh) cài đủ core rồi điền hình vào đúng các SVG chờ. Lỗi tải →
   một `console.warn`, SVG chờ để trống, không thử lại (không fallback `<i>`: `hasIcon` đã true).
4. **`listIcons()` thứ tự chuẩn**: icon core đã cài theo thứ tự `icons.json`, rồi icon site theo thứ tự đăng ký — dưới facade y hệt
   0.146.0 dù component được import trước.
5. **SSR adoption**: `fillIconSlots` giữ `svg.td-icon` render sẵn khớp tên / class / kích thước, cả cây qua bộ kiểm
   hình học + thuộc tính gốc đúng bản `tdIcon` (security review), không tải bù. Cổng SSR
   chặt (ADR 0012, `td-timeline`, review ISSUE-1) **không nới**: khi so khớp trượt mà cây mong đợi có icon core đang chờ,
   `canHydrate()` trả một Promise (`TdBaseElement._deferHydrate`): chờ `whenCoreIconsLoaded()` rồi chạy lại đúng phép so khớp đó;
   khớp → adopt, không khớp / tải lỗi → render. Markup giữ nguyên, chưa bind trong lúc chờ; render xen giữa (property /
   attribute) thắng. Owner 12/12: site hiện có không phải sửa gì (không chấp nhận mất adoption).
6. **Export cộng thêm `./icons/runtime`** (`src/icons/runtime.js`, re-export tường minh, không side effect) cho site chỉ vẽ icon riêng.
7. **Gate**: bộ dò độc lập `scripts/check-icon-uses.mjs` (trong `check:icons`) quét mọi module shipped: literal trùng tên core phải
   nằm trong `icons` hoặc `notIcons`; module in tên core phải import `uses/` của nó; đúng một cạnh động runtime → registry, không cạnh
   nào khác tới registry / facade (trừ facade, picker, barrel, embed). `test/dist/icon-closure.test.js`: 9 entry frontsite +
   `./icon-element` + `./icons/runtime` không chứa `registry.js` trong closure tĩnh, ngân sách gzip từng entry.
8. **Embed** (ADR 0045) không lazy thật: `core-names.js` và `./registry.js` (cả cạnh động) được thay bằng tập con của
   `embed-manifest.json`; build lỗi khi component đóng gói vẽ icon ngoài tập con.

## Hệ quả

- Frontsite nhẹ hơn 10–11 KB gzip mỗi entry (đo ở `icon-closure.test.js`); `./icons` / barrel không đổi.
- Import map không bundler: nhiều request hơn (+1 `uses/` + k `core/` mỗi module) — owner chấp nhận.
- Tên icon ghép chuỗi lúc chạy không khai → vẽ trễ (lazy), không vỡ. Lưới browser "frontsite no-lazy" bắt bộ quan trọng.
- Thêm icon cho component = sửa `icon-uses.json` + `npm run build:icons` ([icons.md](../../components/icons.md#thêm-icon-vào-core-người-bảo-trì-kit)).

## Phương án đã loại

- Aggregator 241 import thay `registry.js`: không giảm closure của facade, thêm request.
- Gộp icon vào từng component (inline geometry): trùng lặp, `listIcons` / `hasIcon` không còn một nguồn.
- Fallback `<i>` / icon `inbox` khi tải lỗi: `hasIcon` đã true, đổi nghĩa API; owner chọn icon trống + cảnh báo.
