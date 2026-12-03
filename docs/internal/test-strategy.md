[Tài liệu nội bộ](README.md) › Chiến lược kiểm thử

# Chiến lược kiểm thử

Tài liệu mô tả: kit kiểm cái gì bằng cổng nào, trên engine nào, cái gì còn phải kiểm tay. **Lệnh cụ thể nằm ở `package.json`**
(script `test`, `test:ci`, `test:*`, `check:*`), không chép ở đây. Yêu cầu nào dùng cổng nào: [quality-requirements.md](quality-requirements.md).
Kiểm thử là bằng chứng chạy được; mọi lời "đạt" trong docs phải dẫn tới một cổng hoặc một lần chạy CI.

## Các tầng

| Tầng | Công cụ / nơi | Chứng minh gì | Engine |
|---|---|---|---|
| Tĩnh (`check:*`) | `scripts/build-*.mjs --check`, `check-stories` | Đầu ra sinh ra (`td.css`, icon, engine + policy rich-text, `dist/`, embed) khớp từng byte với nguồn; lint CSS hover / nhấn / breakpoint; story hợp lệ | không cần |
| Docs (`check:docs`) | `scripts/check-docs.mjs` + `docs-map.json` + `docs-anchors.json` | Link nội bộ + anchor tồn tại; mọi tag / export công khai có trang docs được catalog link; metadata plan `work/active`; anchor cũ của trang components / guides / customization không mất | không cần |
| Đơn vị (node) | `node --test` + DOM shim: `src/**/*.test.js`, `test/php`, `test/tokens`, `test/dist`, `test/embed`, `bin/` | Logic thuần, luật CSS tĩnh, PHP helper (chạy PHP thật qua harness), build script | Node, không trình duyệt |
| Trình duyệt | `@web/test-runner` + Playwright: `*.browser-test.js`, `*.engines.browser-test.js` | Hành vi component thật (lifecycle, focus, form, pre-upgrade). File `*.engines.*` chạy ở cả 3 engine; file thường chỉ Chromium | Chromium; `engines` thêm Firefox + WebKit |
| Engine spec | `test/engines/*.spec.mjs` (chạy bởi `test:engines`) | Hành vi khác biệt giữa engine: IME số, a11y cây, SSR không nháy (`ssr-fouc`), tab / menu | Chromium, Firefox, WebKit |
| CSP | `test/csp/` (`matrix.json` + baseline) | Kiểu hiển thị y hệt khi CSP cấm inline; ba hồ sơ: chỉ td, `legacy+td` (host Tailwind), `dist` | Chromium (baseline chụp trên macOS; Linux bỏ phần đo chữ) |
| Token / golden | `test/tokens/`, `test/theme/` | Token công khai không đổi ngầm (golden), tương phản chữ / nền, đổi theme sáng / tối / palette | Chromium (theme: 3 engine ở CI) |
| Responsive | `test/responsive/` | Hình học ở 8 độ rộng nghiệm thu: không cuộn ngang, không tràn. Ảnh chụp chỉ cho người xem, không so sánh | Cả 3 (Chromium riêng, WebKit + Firefox chung) |
| Cảm ứng | `test/touch/` | Cử chỉ thật qua CDP (lightbox vuốt, sortable, bàn phím ảo); WebKit iPhone 13 smoke | Chromium (390×844) + WebKit; không Firefox |
| A11y | `test/a11y/`, spec `*-a11y` trong `test/engines/` | Vai trò / tên / trạng thái ARIA của control phức tạp | theo spec |
| Ảnh nền (visual) | `test/visual/` | Ảnh pixel của vài bề mặt (dropdown, media picker). Dễ lệch theo OS: không nằm trong `npm test` | Chromium |
| Hợp đồng SSR | `test/ssr/`, `test/contracts/` | Fixture markup PHP / HTML cố định để so với bản nâng cấp | dùng bởi các tầng trên |

### Engine

Ba engine là yêu cầu (QR-04), không phải tuỳ chọn. Khi thêm hành vi chạm vào khác biệt engine (focus, IME, scroll, viewport), đặt test ở
file `*.engines.browser-test.js` hoặc `test/engines/`, không để Chromium-only.

## Nơi chạy

- **Cục bộ**: `npm test` chạy tất cả một lượt (nặng, các cổng trình duyệt chạy nối tiếp, mỗi lúc chỉ một phiên chạy cổng trình duyệt trên máy dev).
- **CI**: `.github/workflows/test.yml`, GitHub Actions, chia job song song (`static`, `browser` theo shard, `csp`, `engines`, `responsive`, `theme`, `visual`, `php80`, `php84-symfony`).
  Script shard là `test:ci:*`; thêm cổng mới vào `npm test` thì thêm cả vào một shard. Chạy trên nhánh chưa merge: `gh workflow run test.yml --ref <nhánh>`.
  Đây là **nơi bằng chứng nằm**: lần chạy xanh của đúng commit phát hành ([release-process.md](release-process.md)).
- Linh kiện CI hay lỗi: bước "Install browsers" (apt mirror), xử lý ở release-process.

## Ranh giới test tay

Chỉ những gì máy không đo được:

- **iPhone thật**: chạm giữ, bàn phím ảo, VoiceOver, back-gesture, pinch ([checklist](release-process.md#checklist-iphone-that)); chạy cho bản đụng hành vi chạm.
- Cảm nhận hoạt ảnh, độ "mượt" của lightbox / sortable.
- Xem Storybook / demo (`npm run demo`, `npm run storybook`) khi đổi visual có chủ đích; sau đó chụp lại baseline (`capture:baseline`) và commit kèm lý do.

Lỗi thấy khi kiểm tay → bản vá kèm test tự động nếu đo được; không hạ yêu cầu thành ghi chú docs.

## Quy tắc khi thêm test

- Bug đã sửa phải có test khoá lại, đặt tầng thấp nhất bắt được nó.
- Public setter mới → thêm vào bảng ca của `src/base/td-v0541-preupgrade-props.engines.browser-test.js`.
- Helper SSR mới có bước nâng cấp → thêm ca vào `test/ssr/fouc.fixtures.json` (ADR 0025).
- Component có CSS tác động CSP → thêm vào `test/csp/matrix.json` và chụp baseline.
