[Tài liệu nội bộ](README.md) › Chiến lược kiểm thử

# Chiến lược kiểm thử

Tài liệu mô tả: kit kiểm cái gì bằng cổng nào, trên engine nào, cái gì còn phải kiểm tay. **Lệnh cụ thể nằm ở `package.json`**
(script `test`, `test:ci`, `test:*`, `check:*`), không chép ở đây. Yêu cầu nào dùng cổng nào: [quality-requirements.md](quality-requirements.md).
Kiểm thử là bằng chứng chạy được; mọi lời "đạt" trong docs phải dẫn tới một cổng hoặc một lần chạy CI.

## Các tầng

| Tầng | Công cụ / nơi | Chứng minh gì | Engine |
|---|---|---|---|
| Tĩnh (`check:*`) | `scripts/build-*.mjs --check`, `check-stories`, `check-icon-uses` | Đầu ra sinh ra (`td.css`, icon, engine + policy rich-text, `dist/`, embed, `dist/css/`) khớp từng byte với nguồn; `check:css-parts`: đồ thị `css-deps.json` hợp lệ + nối các part tương đương `dist/td.css` theo layer; lint CSS hover / nhấn / breakpoint; story hợp lệ; tên icon core mỗi module tự vẽ đã khai trong `icon-uses.json` (0.148.0) | không cần |
| Docs (`check:docs`) | `scripts/check-docs.mjs` + `docs-map.json` + `docs-anchors.json` | Link nội bộ + anchor tồn tại; mọi tag / export công khai có trang docs được catalog link; metadata plan `work/active`; anchor cũ của trang components / guides / customization không mất | không cần |
| Đơn vị (node) | `node --test` + DOM shim: `src/**/*.test.js`, `test/php`, `test/tokens`, `test/dist`, `test/embed`, `test/css` (đồ thị + ngân sách gzip `dist/css/`), `bin/` | Logic thuần, luật CSS tĩnh, PHP helper (chạy PHP thật qua harness), build script | Node, không trình duyệt |
| Trình duyệt | `@web/test-runner` + Playwright: `*.browser-test.js`, `*.engines.browser-test.js` | Hành vi component thật (lifecycle, focus, form, pre-upgrade). File `*.engines.*` chạy ở cả 3 engine; file thường chỉ Chromium | Chromium; `engines` thêm Firefox + WebKit |
| Engine spec | `test/engines/*.spec.mjs` (chạy bởi `test:engines`) | Hành vi khác biệt giữa engine: IME số, a11y cây, SSR không nháy (`ssr-fouc`), tab / menu, `css-split` (td.css = closure `dist/css/` = profile frontsite, sáng / tối) | Chromium, Firefox, WebKit |
| CSP | `test/csp/` (`matrix.json` + baseline) | Kiểu hiển thị y hệt khi CSP cấm inline; bốn hồ sơ: chỉ td, `legacy+td` (host Tailwind), `dist`, `split` (chỉ closure `dist/css/` của component + một lượt `frontsite.css`, cùng baseline) | Chromium (baseline chụp trên macOS; Linux bỏ phần đo chữ) |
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
- Screen reader trên máy (VoiceOver, NVDA): [checklist](#kiem-tay-screen-reader).
- Cảm nhận hoạt ảnh, độ "mượt" của lightbox / sortable.
- Xem Storybook / demo (`npm run demo`, `npm run storybook`) khi đổi visual có chủ đích; sau đó chụp lại baseline (`capture:baseline`) và commit kèm lý do.

Lỗi thấy khi kiểm tay → bản vá kèm test tự động nếu đo được; không hạ yêu cầu thành ghi chú docs.

<a id="kiem-tay-screen-reader"></a>
## Kiểm tay screen reader

Chạy cho bản đụng tên / vai trò / thông báo của control phức tạp. Phần tự động (`test:a11y`, test `*.engines.browser-test.js`)
kiểm cây ARIA; danh sách này chỉ phủ cái một screen reader thật mới cho thấy. Chạy một lần **VoiceOver + Safari (macOS)** và một
lần **NVDA + Firefox (Windows)**; ghi nguyên câu đọc khi khác mong đợi.

**Dropdown dòng giàu thông tin** (v0.84.0; fixture Storybook *Form/Dropdown → Dòng giàu thông tin + nhóm*; phần tự động:
`src/form/td-v084-dropdown-rich.engines.browser-test.js`):

| # | Bước | Mong đợi |
|---|---|---|
| 1 | Tab tới trigger | "Nơi xuất, combobox/pop-up button, Kho Hà Nội" — không đọc tên icon |
| 2 | ↓ mở, vào nhóm đầu | Đọc tên nhóm "Kho hàng" khi vào nhóm |
| 3 | Tại "Kho Hà Nội" | Tên = chỉ nhãn, rồi mô tả "Cầu Giấy Đang mở 128 SP"; không đọc nhãn hai lần |
| 4 | ↓ tới "Kho Đà Nẵng" (disabled) | ↓ bỏ qua; con trỏ VO / chế độ duyệt NVDA đọc "dimmed / unavailable" |
| 5 | ↓ sang nhóm "Cửa hàng" | Đọc tên nhóm mới; header nhóm không bao giờ là điểm dừng |
| 6 | "Bán online" (chỉ icon) | Chỉ "Bán online" |
| 7 | Gõ "saigon" vào ô tìm | Thông báo lịch sự "1 kết quả" |
| 8 | Gõ "zzz" | "Không tìm thấy kết quả" |
| 9 | Xoá tìm, story có `create-label`, bấm End | Hàng tạo tới cuối cùng và được đọc |
| 10 | Enter chọn, rồi Escape trong `td-modal` | Menu đóng trước, focus về trigger, modal còn |

Đã biết: cây a11y của Chromium liệt kê chữ trong dòng sau tên (là nội dung, không phải tên). Screen reader đọc nhãn hai lần
(tên + mô tả) → ghi lại và sửa ở bản sau (do tách `aria-labelledby` + `aria-describedby`).

## Quy tắc khi thêm test

- Bug đã sửa phải có test khoá lại, đặt tầng thấp nhất bắt được nó.
- Public setter mới → thêm vào bảng ca của `src/base/td-v0541-preupgrade-props.engines.browser-test.js`.
- Helper SSR mới có bước nâng cấp → thêm ca vào `test/ssr/fouc.fixtures.json` (ADR 0025).
- Component có CSS tác động CSP → thêm vào `test/csp/matrix.json` và chụp baseline.
