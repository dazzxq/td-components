# Roadmap

Roadmap chỉ nhìn về phía trước: việc đang làm, việc đã xếp hàng, việc chưa có nhu cầu. Việc xong thì rời khỏi đây.
Lịch sử phát hành: [CHANGELOG.md](../../CHANGELOG.md). Quy trình và vòng đời tài liệu: [docs-standard.md](docs-standard.md).
Việc đã xong không ghi lại ở roadmap; tra bằng `git log` hoặc CHANGELOG.

## Now

- garagesale (26/12): 0.164.0 phát hành: skeleton giống hàng thật + giữ chỗ phân trang của td-table, `setInvalid`, `--td-field-note-weight`, `TdModal.setTitle` / action `hidden`, `tdButton` / `tdBadge`, `td_field_label` id / aria_hidden; tooltip bỏ hiện khi focus do chuột (mặc định, `TdTooltip.pointerFocus`).
- Owner (26/12): 0.163.0 phát hành (unslop: mặc định bớt "AI slop" — modal "Đóng", empty chỉ tiêu đề, bỏ gạch dài / mũi tên trong chữ, bỏ vạch màu ghi chú tỉ lệ, shimmer dùng chung, cỡ chữ theo thang; td-table `rowHref` link cả dòng opt-in; doc UI anti-patterns AP-01…AP-20). Báo các site về mặc định đổi + cách trả lại.
- dsuite (23/12): 0.162.0 phát hành (helper PHP `td_form_summary()` — khung tổng hợp lỗi server thuần CSS, link `#field_id` / href tương đối, escape, rỗng → ''; CSS / JS không đổi). Báo dsuite đổi checkout + form bình luận sang helper.
- Owner (23/12): 0.161.1 phát hành (sửa lỗi nhãn media picker: mặc định theo `selection.kinds` — ảnh / video / tệp / "media" khi nhiều loại hoặc không giới hạn — thay vì luôn "ảnh"; ghi đè vẫn thắng; phiên chỉ ảnh không đổi). Báo các site có picker video / tệp; site không đặt `kinds` sẽ thấy "media".
- Owner / dcms2 (23/12): 0.161.0 phát hành (media picker "Sửa ảnh" trước "Chèn": cắt có 1:1, xoay 90°, lật, độ sáng / tương phản / bão hoà, lưu thành ảnh MỚI qua method adapter tuỳ chọn `createDerivative`, kit không tạo pixel, ADR 0060 + guide công thức server; `selection.aspectRatio` + `td-media-field[required-ratio]` / PHP `required_ratio` gợi ý "Cắt thành 1:1" cho ô favicon; bước cắt sau "Chèn" và `createCropDerivative` không đổi). Báo dcms2 thêm `createDerivative` vào adapter và đặt `required-ratio="1"` cho ô favicon.
- dcms2 (22/12): 0.160.2 phát hành (sửa lỗi `td-media-field`: sau "Gỡ" / `setSelection(null)` khung rỗng không còn hiện skeleton shimmer mãi, `PreviewThumbs.sync()` gỡ `data-td-thumb-cell` cùng lúc nhả ảnh; không đổi API). Báo dcms2
- dcms2 (19/12): 0.160.1 phát hành (sửa lỗi media picker một ảnh: `initialIds` không nằm trong lưới hiện ở dải "Đang chọn" phía trên lưới, không tự xem trước thẻ khác, thay chip footer của 0.138.0; mặc định khác không đổi). Báo dcms2 nâng pin lên 0.160.1. dcms2 (17/12): 0.160.0 phát hành (hook opt-in K-DCMS-01 `td-table[tree-lines]` + `--td-table-tree-line`; K-DCMS-04 `density="compact|field"` trên `td-button` / `td-action-button` + PHP `density`, ADR 0059; K-DCMS-13 `td-choice-group[tooltips]` + PHP `tooltips`; K-DCMS-15 event `before-picker-open` + `setSelection(…, { emit })` của `td-media-field`; mặc định không đổi). Báo dcms2 gỡ override tương ứng. dcms2 (17/12): 0.159.0 phát hành (media-picker phát video ở chi tiết qua trường adapter tuỳ chọn `urls.video` + Copy link copy file video; K-DCMS-07 `td-timeline` item `current` + `--td-timeline-current-bg/-border`; K-DCMS-10 `--td-drawer-edge-gap`). Báo dcms2 gỡ override timeline/drawer và trả `urls.video`. dcms2 (15/12): batch K-DCMS 0.158.0 phát hành (K-DCMS-02 `td-media-grid[no-tick]`, 03 `td-input-field[counter="off"]` + `td_field` `counter`, 06 `--td-sortable-handle-w/-h`, 08 `--td-setting-row-level` + `td_setting_row` `child: N`, 11 `td-icon[spin]`, 12 `--td-chip-pad-start`, 15 docs `focus()` của td-media-field). Báo dcms2 gỡ các override tương ứng. dsuite-platform (15/12): K-OVR-C1/C2 phát hành 0.157.0 (`.td-table` là containing block của `.td-sr-only`, token opt-in `--td-table-cell-overflow-wrap`). dcms2 (14/12): batch 0.156.0 phát hành (spinner nút bận, skeleton `--w-*` + `--field`, token `--td-empty-state-inset`, `td_checkbox` `fit`). dsuite K-DSU P3 phát hành 0.155.0 (`td-choice-group` `columns="N"` + `--td-choice-face-white-space`, `td-checkbox` `fit`, token `--td-field-inline-size`; K-DSU-2 và K-DSU-14 không cần đổi kit). dcms2 (13/12): token `--td-safe-area-inset-block-start` (tắt inset trên của lớp phủ trên trang không `viewport-fit=cover`, Safari iOS 26) phát hành 0.154.1. dcms2 frontsite (11/12): K3 + K7 phát hành 0.147.0. K1 icon theo từng import phát hành 0.148.0 (ADR 0054); K4 + K2 CSS theo component + profile `frontsite.css` phát hành 0.149.0 (ADR 0055); K8 guide trang public + khoá cuộn mặc định cách đệm + z-index +10000 phát hành 0.150.0 (ADR 0056). K10 (closure lightbox bỏ button + spinner) + K11 (`check` = dấu tick dùng chung, giữ tên) phát hành 0.151.0. dsuite K-DSU P2 phát hành 0.154.0 (`empty-layout="tile"` + token media-gallery rỗng, toggle `aria-pressed` của action-button, modal `footerLayout: 'fill'` + class từng phần, `td-table` `nowrap-header`, `setFieldError` / `setFieldNote` + `td_field_label()` ADR 0058, token focus / transition của link trong dòng chữ). dsuite K-DSU P1 phát hành 0.153.0 (`setButtonLabel`, `full-width` cho field, `td-tabs` số đếm dạng chấm + `td_tabs()`, modal `getAction` / `setActionState` / `labelledBy`; ADR 0057). dsuite-platform phát hành 0.152.0: token `--td-overlay-inset-block-start`, token link trong dòng chữ / nút action / khung media-field, `td-modal` `shortLabel` + `grow`, `td-table` `stickyMinFrame`, `td-pagination` `layout="bar"`, `td-dropdown` `label-position="inline"`. Còn: báo dcms2 / dwp (bỏ ghi đè z-index +10000 của site); báo dsuite đặt token = `var(--ds-critical-h)` và gỡ các override CSS đã có kit thay.

## Next

- `label-position="inline"` cho các field còn lại (input-field, number, datetime, chip-input, tree-select, media-field) — cần lớp bố cục field chung
- Kiểm tay VoiceOver / NVDA: toggle `locked` (v0.52) + menu panel (v0.53) — owner: phát hành trước, kiểm sau
- Kiểm tay VoiceOver / NVDA nhãn nổi (`label-mode="floating"`, v0.58)

## Later

Chỉ làm khi có site cần (owner 2026-10-08), trừ khi ghi khác.

- Trusted Types cho toàn kit (component render bằng chuỗi innerHTML) — owner hoãn (v0.16)
- Đợt 2 td embed: dropdown trong embed (Popover + anchor positioning), khi consumer cần (ADR 0045)
- Kéo thả đổi cha / thứ tự cho bảng cây (`reorderable`, event `move`, `rowDraggable` — tên đã giữ chỗ trong plan v0.57.0); hiện dùng `moveRow` từ nút / menu
- Nhãn nổi cho `td-number-input` / `td-dropdown` / control khác (v0.58.0 chỉ `td-input-field`)
- Toggle có `on-text` + nhãn dài xuống dòng: công tắc không căn giữa khối chữ (có sẵn, phát hiện ở v0.59.1); bố cục "nhãn sát trái, công tắc sát phải cả hàng" là việc của site
- Test WebKit `:focus-visible` nút đóng toast (v0.21 P4) hỏng trên main; test tương phản scan-input lúc qua lúc hỏng — sửa khi làm đỏ CI
- InputField helper `getById`
- Preset Tailwind tuỳ chọn, chỉ khi có site Tailwind yêu cầu
- Component dwp / 135 chưa quyết: chỉ mang khi owner chốt (đã có quyết định 05/11 cho từng component, xem CHANGELOG 0.105.0)
- External: s3 dashboard re-vendor bản CSP-hardened (việc còn lại từ v0.3 CSP strict, xem CHANGELOG 0.3.0)

### Đã quyết không làm (giữ để khỏi hỏi lại)

- `td-breadcrumb`; port dcms2 (notification, action-buttons, post-*, richtext, draft-preview, banner; ADR 0007: dcms2 độc lập, media picker xem [ADR 0013](decisions/0013-media-picker-boundary.md)); bundle Plyr (chỉ adapter); copy token CSS của dwp
- Khúc xạ SVG / `td-refract` (owner 05/11: trái minimal surfaces, ADR 0011); subset `td.css` cho dwp (owner 05/11)
- dsuite 2026-10-08 (owner không làm): chuyển `data-*` của toggle xuống input trong; `td-dropdown` `locked`; component gập / mở (dùng `<details>` gốc); `choice-group` chỉ đọc; thanh hành động nổi kiểu kính
- RTL (owner: không làm test / đo / nghiệm thu RTL; giữ CSS logical)
