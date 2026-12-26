# Changelog

All notable changes to **td-components** are documented here.

## Unreleased

### Docs
- Docs: tổ chức lại docs (AGENTS.md, docs-standard.md, lớp QA, roadmap Now/Next/Later, dọn plans).

## 0.164.0

aetv-garagesale: 8 chỗ site đang phải ghi đè kit, làm thành API chung opt-in cho mọi site (mặc định không đổi, trừ tooltip, owner duyệt).

### Added
- **td-table: skeleton giống hàng thật.** Token `--td-table-skeleton-row-size` (không khai báo = `auto`, như cũ) cho chiều cao hàng skeleton; ColumnDef `skeleton: { lead: 'circle' | 'square', width }` (ô tròn / vuông trước thanh, cỡ `--td-table-skeleton-lead-size`, mặc định 2rem; `width` là độ dài / % CSS qua CSSOM, sai → bỏ qua + một cảnh báo). Thuộc tính `loading-reserve-pagination` / `loadingReservePagination`: khi `loading` giữ chỗ thanh phân trang (ẩn + `inert`) để chân bảng không nhảy lúc dữ liệu về; chưa có tổng (lần tải đầu, server-mode thiếu `total-items`) → khung một trang. Docs: [Skeleton giống hàng thật](docs/guides/table-layout.md#td-table-skeleton-shape).
- **Form: `setInvalid(invalid, { describedBy })`** trên mọi control có error contract (trừ td-check-matrix): đánh dấu sai mà dòng lỗi nằm chỗ khác (lỗi liên trường, một dòng dưới hai ô giá). `aria-invalid` + viền lỗi, id trong `describedBy` vào `aria-describedby`, validity `customError`; `validationMessage` = lỗi `setError()` nếu có, rồi chữ của phần tử `describedBy` đầu tiên (≤ 300 ký tự), rồi `TdFormElement.labels.invalid` "Giá trị không hợp lệ". Độc lập với `setError()`; reset form xoá cả hai. Docs: [Lỗi liên trường](docs/components/form-validation.md#form-validation-cross-field).
- **Token `--td-field-note-weight`** (không khai báo, fallback `inherit`): độ đậm chung cho ghi chú / hint của field.
- **TdModal:** `setActionState(id, ref, { hidden })` ẩn / hiện một nút action (nút đang focus bị ẩn → focus về dialog); `TdModal.setTitle(id, text, { pending })` đổi tiêu đề hộp đang mở (chỉ chữ), `pending: true` hiện thanh skeleton + tên đọc "Đang tải" (`labels.loading`). Docs: [Modal](docs/components/modal.md).
- **`tdButton(label, opts)`** (export `./button-markup`) và **`tdBadge(text, opts)`** (export `./badge`): bản JS của `td_button()` native và `td_badge()` PHP, trả phần tử DOM cùng class (không innerHTML, không custom element). Docs: [Button](docs/components/button.md), [Badge](docs/components/badge.md).
- **PHP `td_field_label`:** option `id => false` (không in id) và `aria_hidden => true`. Docs: [PHP helpers](docs/reference/php-helpers-controls.md).

### Changed (mặc định đổi, trả lại được)
- **Tooltip không hiện khi focus do chuột / bút.** Focus không `:focus-visible` trong 1000ms sau một lần nhấn chuột / bút (ví dụ TdMenu trả focus về nút sau khi chọn bằng chuột) không còn bật tooltip. Bàn phím, hover, cảm ứng không đổi. Muốn hành vi cũ: `TdTooltip.pointerFocus = 'show'`. Docs: [Tooltip › Hành vi theo con trỏ](docs/components/tooltip.md).

## 0.163.0

Owner (26/12): soát kit theo danh sách "AI slop" (hai clip "How to unslop your UI"), sửa mặc định nào kit tránh được; td-table thêm link cả dòng opt-in. Danh sách lỗi + cách xử lý: [UI anti-patterns](docs/internal/design/ui-anti-patterns.md).

### Added
- **td-table: link cả dòng opt-in (AP-09).** Property `rowHref: (row, rowIndex) => string | null` + ColumnDef `rowLink: true` (cột mang link; không có → cột đầu tiên đang hiện, bỏ cột `actions`). Mỗi dòng có href nhận một `<a class="td-table__row-link">` rỗng phủ cả dòng (con đầu của ô link, tên lấy từ nội dung ô qua `aria-labelledby`; ô rỗng → `labels.rowLink` "Mở dòng {n}"), dòng có thêm class `td-table__row--link`. Click chuột trái không phím bổ trợ phát event huỷ được `row-link` `{ id, row, rowIndex, href }` (`preventDefault()` → site tự điều hướng, ví dụ router SPA); Ctrl / Cmd / Shift / chuột giữa để trình duyệt mở tab mới như link thường. URL qua bộ lọc như menu (http(s), tương đối, `#…`; `javascript:` / `data:` bị từ chối, dòng không có link + một cảnh báo); trả `null` / `''` → dòng đó không có link, không cảnh báo. Nút chọn dòng, action, nút mở cây và control trong `render` vẫn bấm được. Không đặt `rowHref` → markup không đổi. Giới hạn: bảng `tree-lines` có link ở cột cây chỉ ô đó bấm được. Docs: [Link cả dòng](docs/guides/table-layout.md#td-table-row-link).

### Changed (mặc định đổi, đều trả lại được)
- `TdModal` nút đóng hộp báo: `labels.ok` "OK" → "Đóng". Muốn chữ cũ: `TdModal.labels.ok = 'OK'`.
- Hộp `TdModal` success / error / info với `message` rỗng (mặc định success / error giờ là `''`) không in `<p>` rỗng và không gắn `aria-describedby`. Muốn câu cũ: truyền `message`.
- `td-table` `labels.emptyText` mặc định `''`: khung rỗng chỉ còn tiêu đề, không in đoạn mô tả. `media-picker` `emptyLibraryHint` / `detailEmptyHint` mặc định `''` (không in nút chữ phụ). Muốn câu phụ: đặt nhãn tương ứng.
- Chữ hiển thị bỏ gạch dài (—), mũi tên (→) và chấm tròn (•): `typeToConfirmMismatch`, ghi chú không an toàn của `td-diff` (JS + PHP), gợi ý `thumbGate` của media-picker rút gọn. Site so chuỗi trong test phải cập nhật.
- media-picker ghi chú tỉ lệ bỏ vạch màu cạnh trái; skeleton của `td-table` dùng chung hiệu ứng shimmer với `td-skeleton`; cỡ chữ lớp loading / menu / lightbox về thang `--td-text-*` (15px → base / sm, 13px → sm).

### Docs
- [UI anti-patterns (AI slop)](docs/internal/design/ui-anti-patterns.md): AP-01…AP-20, tên ngành, dấu hiệu, cách sửa, luật của kit + checklist (modal lồng chấp nhận có điều kiện, tối đa hai lớp). Docs bỏ emoji, story card tối đa hai badge, nền story phẳng.

## 0.162.0

dsuite: storefront render lỗi form từ server mà không nạp JS kit, luật kiến trúc cấm viết tay class `td-*`.

### Added
- **PHP `td_form_summary(array $errors, array $o = [])`**: khung tổng hợp lỗi server `div.td-form-summary[role=alert][tabindex=-1]` (tiêu đề + danh sách), cùng class với khung của `TdFormValidation` nên `td.css` tạo dáng sẵn, không cần JS. Mỗi lỗi là chữ hoặc `['text', 'field_id'?, 'href'?]`: `field_id` → link `#id` (percent-encode như fragment, trình duyệt cuộn + focus ô), `href` → `Td::safeUrl()` rồi chỉ URL tương đối / `#…`; bị từ chối → mục chữ. Chữ escape, bỏ ký tự điều khiển, tối đa 500 ký tự; tối đa 100 mục. Không còn mục hợp lệ → `''`. Option `title` (mặc định "Vui lòng kiểm tra lại các trường sau:", `''` → không tiêu đề), `id`, `class`, `attrs` (`aria-*` / `data-*`; `id` `class` `role` `tabindex` `data-td-*` giữ chỗ). CSS và JS không đổi. Docs: [Form validation › PHP](docs/components/form-validation.md#php-td-form-summary).

## 0.161.1

Owner: mở media picker ở chế độ video khi chưa có video vẫn hiện "Không tìm thấy ảnh phù hợp" / "Chọn một ảnh để xem chi tiết".

### Sửa lỗi / Fixed
- Nhãn mặc định của `td-media-picker` không còn cứng chữ "ảnh" khi picker phục vụ video / tệp: theo `selection.kinds` của lần mở, đúng một loại → "ảnh" / "video" / "tệp", nhiều loại hoặc không giới hạn → "media" (ví dụ "Không tìm thấy video phù hợp", "Chọn một media để xem chi tiết"). Áp cho `emptyFiltered`, `emptyLibrary`, `emptyLibraryHint`, `emptyLibraryHintNoUpload`, `uploadAction`, `detailEmpty`, `detailEmptyHint`, `collectionCount`, `collectionName`, `itemsHeading` (nhiều loại → "Media"), `reused`, `urlDescription`, `urlDescriptionAny`, `urlLabel`, `urlPlaceholder`. Phiên chỉ ảnh giữ nguyên từng byte; `messages` của lần mở hoặc `TdMediaPicker.labels` đã đổi vẫn thắng ở mọi loại; không thêm key public. Lưu ý: site không đặt `selection.kinds` (không giới hạn) giờ thấy "media" thay vì "ảnh" — muốn giữ chữ cũ đặt `kinds: ['image']` hoặc ghi đè nhãn. Nhãn chỉ dành cho ảnh (cắt, sửa ảnh, kích thước tối thiểu, tỉ lệ) không đổi. Docs: [Nhãn theo loại media](docs/reference/media-picker-labels-dom.md#nhãn-theo-loại-media).

## 0.161.0

Owner (dcms2, ô favicon): sửa ảnh ngay trong media picker trước khi chèn + gợi ý tỉ lệ bắt buộc.

### Added
- **media-picker: "Sửa ảnh" trước "Chèn" (ADR 0060).** Nút "Sửa ảnh" ở chi tiết ảnh mở hộp thoại lồng (vỏ của hộp cắt, full-sheet dưới 720px) với ba công cụ: **Cắt** (tỉ lệ của chỗ dùng đứng đầu nếu có, rồi Tự do, 1:1, 4:3, 3:2, 16:9), **Xoay/Lật** (xoay 90° trái / phải, lật ngang / dọc) và **Điều chỉnh** (Độ sáng, Tương phản, Độ bão hoà −100…+100, đặt lại từng thanh / tất cả, giữ "Ảnh gốc" để so sánh). "Lưu thành ảnh mới" gọi method adapter **tuỳ chọn** `createDerivative({ sourceAssetId, edits, signal, context })` với công thức `ImageEditsV1` (`rotate` tuyệt đối, `flip`, `crop` chuẩn hoá trên ảnh đã xoay + lật, `adjustments` là hệ số [0, 2], trung tính 1); server tạo pixel và trả về **asset mới** (`id` khác ảnh nguồn, `kind: 'image'`, `width` / `height` nguyên dương, sai → lỗi, không đổi gì), asset mới vào đầu lưới và được chọn thay ảnh nguồn; `usage.derivedFromAssetId` = id ảnh nguồn. Ảnh gốc không bao giờ bị ghi đè. Kit không tạo pixel (ADR 0015 giữ nguyên): xem trước chỉ là CSS `transform` + `filter` qua CSSOM, CSP strict. Capability `editImage` (suy ra từ method, `capabilities.editImage: false` tắt; per-asset chỉ thu hẹp); ẩn cho video / file / SVG / GIF. `<td-cropper>` công khai không đổi.
- **media-picker: `selection.aspectRatio` + td-media-field `required-ratio` / `requiredRatio`.** Tỉ lệ server cần (số 0.01–100, sai → `TypeError` lúc `open()`, không lấy từ defaults): ảnh lệch quá 1 % hiện "Ảnh chưa đúng tỉ lệ 1:1" + nút "Cắt thành 1:1" mở thẳng trình sửa ảnh với tỉ lệ đó; ảnh thiếu kích thước → "Chưa kiểm được tỉ lệ". Chỉ là gợi ý, **không** chặn chọn và không ép bước cắt sau "Chèn". td-media-field: thuộc tính riêng `required-ratio` (độc lập với `aspect-ratio` của khung; sai → bỏ qua + một cảnh báo); PHP `td_media_field` option `required_ratio`.
- Docs: [ADR 0060](docs/internal/decisions/0060-media-picker-image-edit.md), hướng dẫn [Sửa ảnh trước khi chèn + công thức server](docs/guides/media-picker-image-edit.md) (thứ tự thao tác, công thức Filter Effects, sharp / Imagick, GD không tương đương, việc server phải làm) + fixture `test/fixtures/image-edits-v1.json` cho test phía server.

### Không đổi
- Bước cắt sau "Chèn" (`crop`) và `createCropDerivative` (`crop.output: 'new-asset'`) giữ nguyên hành vi; hai method không thay thế nhau. Adapter không có `createDerivative` → không có nút, picker như cũ.

## 0.160.2

dcms2: sửa khung rỗng của td-media-field hiện skeleton nhấp nháy mãi sau khi gỡ ảnh.

### Sửa lỗi / Fixed
- **td-media-field: sau "Gỡ" hoặc `setSelection(null)` khung rỗng không còn hiện skeleton shimmer mãi (dcms2).** Khi một ảnh xem trước rời khỏi field (đã tải xong hoặc đang chờ tải), `PreviewThumbs.sync()` nhả ảnh và gỡ class `is-thumb-loaded` / `is-thumb-failed` khỏi ô nhưng giữ `data-td-thumb-cell`; nút `.td-media-field__open` được dùng lại nên thành "ô chưa tải" và khớp luật skeleton của `thumb.css` vĩnh viễn. Giờ `sync()` gỡ luôn `data-td-thumb-cell` cùng lúc nhả ảnh; ô nào còn ảnh hiện tại vẫn được đánh dấu lại ngay sau đó, nên giá trị / `preview-src` mới sau khi gỡ vẫn được loader nhận và tải bình thường. `td-media-gallery` dùng chung đường code (bỏ item không đổi hành vi). Test mới `src/form/td-v1602-media-field-remove-shimmer.engines.browser-test.js`.

## 0.160.1

dcms2: sửa media picker một ảnh khi `initialIds` không nằm trong lưới đang hiện.

### Sửa lỗi / Fixed
- **media-picker (một ảnh): ảnh đang chọn không có trong lưới giờ hiện ở dải "Đang chọn" phía trên lưới (dcms2).** `td-media-field` mở picker với `initialIds = [value]`; khi asset đó không có trong lưới (ảnh của người khác lúc bật "Của tôi", bị bộ lọc loại, hoặc ở trang sau) thì không thẻ nào được đánh dấu đã chọn, picker tự xem trước một thẻ KHÁC như thể đó là ảnh hiện tại, còn "Chèn" lại trả ảnh cũ nên người dùng tưởng nút chèn hỏng. Giờ asset đó hiện ở dải `.td-media-picker__current` ngay trước lưới (thumbnail, viền chọn, "Đang chọn: {tên}", nút × 44px có tên truy cập "Bỏ chọn {tên}"; đứng trước lưới trong thứ tự focus; không chèn vào danh sách kết quả), picker không tự xem trước thẻ nào trong lúc lựa chọn nằm ngoài lưới (xem trước tự động đã hiện trước khi `get` của `initialIds` xong cũng bị bỏ), bấm × thì "Chèn" tắt, chọn một thẻ thì thay lựa chọn. Dải này thay chip "Đang chọn" ở footer của 0.138.0 (chế độ một ảnh); `initialIds` nằm trong lưới và chế độ nhiều không đổi. Dữ liệu là asset mà `adapter.get(id)` đã trả, hợp đồng adapter không đổi.

## 0.160.0

dcms2: hook opt-in K-DCMS-01/04/13/15 (quyết định chuẩn hoá theo WCAG 2.2 / APG, ADR 0059).

### Added
- **td-table: `tree-lines` (K-DCMS-01).** Opt-in, chỉ với `tree` ở dạng bảng: vẽ đường nối cha – con (│ ├ └ và nhánh dưới nút mở) trong ô cây, thay CSS tự vẽ của site. Màu theo token mới `--td-table-tree-line` (mặc định `var(--td-table-tree-guide)`), bề rộng cố định 1px; trang trí (`aria-hidden`, không nhận chuột), đảo theo RTL, `CanvasText` ở `forced-colors`, dạng card bỏ qua. Kit không có kéo thả: guide `table-tree` ghi rõ host tự làm kéo thả phải gọi `canDrop`/`moveRow` và giữ action "Chuyển vào…" làm lối thay thế một con trỏ (WCAG 2.5.7). Mặc định không đổi: không có attribute thì không có thêm phần tử DOM nào.
- **`td-button` / `td-action-button`: `density="compact" | "field"` (K-DCMS-04, ADR 0059).** Opt-in từng instance, đặt trên chính host (ancestor / token ở `:root` không bật được), property `density`; giá trị khác = mặc định, mặc định không đổi (44 px trên con trỏ thô). `compact` (chỉ có tác dụng trên cảm ứng): giữ số đo desktop — `td-button` cao 32 / 40 / 48 px (bo desktop, chữ `sm` `--td-text-xs`, bề ngang ≥ 24 px), `td-action-button` vuông 32 / 36 / 40 px (kẹp không dưới 32 px); vùng chạm luôn ≥ 24 × 24 (WCAG 2.5.8). `field`: cao / vuông = `--td-field-h-sm|md|lg` trên mọi con trỏ, trên cảm ứng `max(…, 44px)` = 44 / 44 / 48 px; `td-button` chỉ đổi chiều cao. Host viết tay `density="field"` giữ chỗ đúng cỡ trước khi nâng cấp. PHP: `td_button` / `td_action_button` / `td_link` option `density` (element mode, chỉ `compact` | `field`). Thay các luật `@media (pointer: coarse)` đè `--_td-action-size` / `min-height` ở frame.css và posts.css của dcms2. ADR 0059 (bổ sung 0019, 0051).
- **td-choice-group: `tooltips` (K-DCMS-13).** Thuộc tính boolean (mặc định tắt) cho `variant="segmented"` + `icon-only`: ô có icon hợp lệ hiện nhãn thành tooltip kit (rê chuột / focus bàn phím, Escape tắt, không mở bằng chạm); tooltip gắn vào `<label>` của ô nên tên truy cập của radio giữ nguyên, trình đọc màn hình không đọc trùng. PHP `td_choice_group` thêm option `'tooltips' => true` (in `tooltips` + `data-tooltip` từng ô, hydrate tại chỗ). Không bật thì markup y hệt. Module choice-group tự nạp runtime tooltip.
- **td-media-field: event `before-picker-open` + `setSelection(selection, { emit })` (K-DCMS-15).** Event cancelable (`bubbles` + `composed`, `detail` đông cứng `{ value, selection }`), phát một lần khi người dùng mở picker, trước khi tìm adapter; `preventDefault()` → kit không tìm adapter / không cảnh báo / không khoá bận / không mở picker, site tự mở picker của mình. `emit: true` áp như kết quả picker kit (cùng so sánh, phát `input` rồi `change`; xoá chỉ phát khi đang có giá trị); mặc định vẫn im lặng.

## 0.159.0

dcms2: sửa xem trước video của media picker + hook opt-in (K-DCMS-07/10).

### Added
- **td-timeline: mục hiện tại `current` (K-DCMS-07).** Item nhận `current: true` → `li` có `aria-current="true"`, thân mục được tô nền nhạt (`--td-timeline-current-bg`, mặc định 8% `--td-accent` trên `--td-color-surface`, dự phòng `--td-color-hover`) kèm cạnh 2px ở đầu dòng (`--td-timeline-current-border`, mặc định `--td-accent`); chế độ tương phản cao bỏ nền và dùng cạnh `Highlight`. Chỉ mục `current` đầu tiên (theo thứ tự đưa vào) được giữ, mục sau về `false` + một cảnh báo; `append()` / "Xem thêm" không thay được mục hiện tại đang có. PHP `td_timeline` in cùng markup (`'current' => true`), hydrate đọc `aria-current`. Không đặt `current` thì không đổi gì.
- **td-drawer: `--td-drawer-edge-gap` (K-DCMS-10).** Dải trang chừa lại cạnh panel dưới 720px, mặc định `3rem` (không đổi), kẹp tối thiểu `0px`, đặt được trên `:root`, host hoặc `.td-drawer-root` (giá trị trên host được chép sang root lúc mở như `--td-drawer-w`). Muốn toàn màn hình trên điện thoại: `--td-drawer-edge-gap: 0px; --td-drawer-w: 100%`. Docs drawer bỏ câu "không có chế độ toàn màn hình".

### Sửa lỗi / Fixed
- **media-picker: xem video trong cột chi tiết + Copy link copy file video (dcms2).** Hợp đồng adapter có thêm trường tuỳ chọn `urls.video` (URL file video, chỉ dùng cho `kind: 'video'`, qua cùng cổng `safeMediaUrl` như `urls.preview`; URL bị từ chối thì bỏ trường và quay về poster `<img>`). Có `urls.video` → khung xem trước ở cột chi tiết là `<video controls preload="metadata" playsinline poster="…">` (vừa khung như ảnh, không `style`), thay cho poster `<img>` và icon góc; đổi mục / đóng / gỡ picker thì video `pause()` + bỏ `src` + `load()` để nhả media. Nút Copy link của video copy `urls.video` (không có thì `urls.preview` như trước). Adapter chưa trả `urls.video`, ảnh và file: không đổi. Docs: `media-picker.md`, `media-picker-adapter.md`, `media-picker-selection-actions.md`, `security-model-media-picker.md`; CSP matrix thêm state `td-media-picker.video-detail`.

## 0.158.0

dcms2: hook công khai (opt-in) thay bản vá của site (K-DCMS).

### Added
- **td-media-grid: `no-tick` (K-DCMS-02).** Attribute boolean (CSS thuần, không có property): ẩn tick từng ô (tick của kit lẫn `[data-td-media-tick]` do site in) cho UI chọn một ảnh; Space / Shift + Space / Enter không đổi; grid lồng bên trong giữ tick riêng (grid gần nhất quyết định). Không đặt attribute thì không đổi gì.
- **td-input-field: `counter="off"` (K-DCMS-03).** Giữ nguyên giới hạn `max-length` (`maxlength` native, cắt theo từ, `tooLong`) nhưng không vẽ bộ đếm `.td-field__counter`, bỏ id bộ đếm khỏi `aria-describedby`, và chân ô tự ẩn khi không còn gợi ý / lỗi, nên ô không bị đẩy cao hơn. Vắng hoặc giá trị khác `off` = như cũ. Đổi lúc chạy được (vẽ lại tại chỗ, giữ giá trị). Từ PHP: `td_field` chế độ element nhận `'counter' => 'off'` (đúng chuỗi `off`). Site không còn cần luật CSS ẩn `.td-field__counter` / `.td-field__footer`.
- **td-sortable / td-repeater[sortable]: `--td-sortable-handle-w` và `--td-sortable-handle-h` (K-DCMS-06).** Đổi kích thước hộp tay nắm kéo (không khai báo ở `:root`, fallback `2rem` nên mặc định y hệt trước). Trên cảm ứng (`pointer: coarse`) hộp là `max(--td-touch-min, token)`, sàn 44px luôn giữ. Ô giữ chỗ `[data-td-sort-handle]` rỗng theo cùng token.
- **td-icon: `spin` (K-DCMS-11).** Attribute boolean (và class `.td-icon--spin` cho SSR / `data-td-icon-class`) cho icon xoay liên tục; thuần CSS, bật/tắt lúc chạy không vẽ lại. Token `--td-icon-spin-duration` (mặc định `1s`), `@keyframes td-icon-spin`. Không animation khi `prefers-reduced-motion: reduce`. Mặc định tắt.
- **td-setting-row: nhiều cấp thụt cho dòng con (K-DCMS-08).** Token `--td-setting-row-level` (số không đơn vị, dự phòng 1: `.td-setting-row--child` thụt `--td-setting-row-indent × level`, mặc định không đổi). `data-td-level="2".."6"` đặt cấp bằng CSS thuần (không `style=""`); sâu hơn thì đặt token bằng CSSOM. PHP `td_setting_row(['child' => N])` nhận số nguyên ≥ 2 → `data-td-level="N"` (kẹp tối đa 6); `true` / `1` như cũ. Docs: công thức đường kẻ cho hàng đứng sau một khối không phải hàng (lưới) bằng `--td-setting-row-divider` trên wrapper của site, không thêm modifier.
- **td-chip-input: `--td-chip-pad-start` (K-DCMS-12).** Đệm đầu của chip (mặc định `10px`, giữ đúng `padding: 0 3px 0 10px` như cũ), vd chip bắt đầu bằng avatar đặt `td-chip-input { --td-chip-pad-start: 3px }`.

### Docs
- **td-media-field: `focus()` (K-DCMS-15).** Ghi tài liệu `focus()` (focus nút mở, có sẵn từ trước) và khoá bằng test trình duyệt.

## 0.157.0

dsuite-platform: sửa lỗi + hook công khai thay bản vá page.css của site.

### Sửa lỗi / Fixed
- **td-table: nội dung ẩn `.td-sr-only` nằm gọn trong khung bảng (K-OVR-C1)** — `.td-table` giờ là `position: relative` (containing block), nên các span ẩn (nhãn nút, `role=status`…) ở cột bên phải không còn thoát khỏi khung `overflow` và làm cả trang cuộn ngang khi bảng rộng nằm trong trang hẹp. Giao diện mặc định không đổi (không offset, không `z-index`, không tạo stacking context). Trang host có thể xoá patch `td-table { position: relative }`.

### Added
- **td-table: `--td-table-cell-overflow-wrap` (K-OVR-C2, opt-in).** Chữ dài liền không dấu cách (mã đơn, URL) trong ô dữ liệu làm cột rộng ra và bảng cuộn ngang. Đặt `--td-table-cell-overflow-wrap: anywhere` (trên `:root` hoặc từng bảng) để ô và mọi phần tử con không tự đặt `overflow-wrap` xuống dòng thay vì đẩy cột. Không đặt token = không đổi gì (khai báo tự rút khỏi cascade bằng `revert-layer`, rule của site ở layer thấp hơn vẫn thắng như cũ). `td-button` giữ `break-word` riêng, dạng card giữ `anywhere`, ô tiêu đề không bị đổi. Site không cần override CSS của kit nữa. Docs: table.md#td-table-cell-wrap + tokens.md.

## 0.156.0

dcms2: sửa lỗi + hook công khai thay bản vá của site.

### Fixed
- **fix(button): nút `.td-btn` đang bận luôn hiện spinner.** Trước đây chữ mờ đi khi `aria-busy="true"` nhưng spinner chỉ hiện khi bỏ `hidden` (chỉ `setButtonBusy()` / `td-button` / `run()` làm việc đó), nên site tự đặt `aria-busy` (hoặc server in sẵn) thì nút trống trơn, cả sáng lẫn tối. Nay `.td-btn[aria-busy="true"] > .td-btn__spinner` luôn `display:flex`, thắng `[hidden]`; nút không bận không đổi, kích thước giữ nguyên, màu spinner theo màu chữ của từng variant. Cách hỗ trợ vẫn là `setButtonBusy()` / `runWithButton()` / `loading`; markup viết tay không có sẵn `.td-btn__spinner` thì vẫn cần `setButtonBusy()` (tự dựng spinner). Không token / thuộc tính mới.

### Added
- **Skeleton: độ rộng + ô nhập giả.** `.td-skeleton` thêm modifier `--w-25` / `--w-50` / `--w-75` (thanh / dòng ngắn hơn, không cần CSS của site, không `style="…"`) và `--field` (ô nhập giả cao `--td-skeleton-field-h` = `40px`, bo `--td-skeleton-field-radius` = `12px`, khớp `td-input-field` md). Hai token mới, chỉ dùng cho `--field`. Docs `loading.md` có công thức form cài đặt / card / khối hàng bảng kèm `aria-busy` + trạng thái ẩn; CSP matrix thêm state `td-skeleton.sizes`. Mặc định không đổi: các class và token cũ giữ nguyên.
- **`td-empty-state`: token `--td-empty-state-inset` cho thân thẻ không đệm.** Mặc định `0px` (không đổi gì ở nơi khác), là padding của host `<td-empty-state>` (`box-sizing: border-box`): đặt một lần lên thân flush (`--td-empty-state-inset: var(--td-space-md)`) thì khung nét đứt lùi vào đúng độ đệm, không tràn và không dính viền thẻ. Token kế thừa; ô rỗng của `td-table` tự đặt lại về `0px` nên không bị lùi hai lần. Site bỏ được đoạn CSS đè ở `page.css`. Xem [empty-state.md](docs/components/empty-state.md#trong-thân-không-đệm-01560).
- **`td_checkbox` có option `fit`.** `td_checkbox('pick[]', false, '', ['fit' => true, 'aria_label' => '…'])` in hook của `fit` (CSS từ 0.155.0): chế độ native thêm class `td-checkbox--fit` vào `<label class="td-checkbox …">`, chế độ element thêm attribute `fit` vào host `<td-checkbox>`. Không truyền hoặc giá trị falsy: markup giống hệt bản cũ. `td_toggle` bỏ qua option. Chỉ dành cho checkbox không nhãn.

### Notes
- dcms2 mục 3 (ô số chỉ nhận chữ số) và mục 5 (field media) đã có sẵn, không đổi kit: dùng `td-number-input` / `td_number_input` và `td-media-field`.

## 0.155.0

dsuite: hook công khai thay override kit (đợt P3).

### Added
- **`td-choice-group`: `columns="N"` + `--td-choice-face-white-space` (K-DSU-8, K-DSU-5).** `variant="segmented"` nhận attribute `columns` (số nguyên 2–12; property `el.columns`; PHP `'columns' => N`): các ô xếp thành lưới N cột bằng nhau, tự xuống hàng, không còn một hàng cuộn ngang. Thuần CSS (selector attribute, CSP strict, chạy cả trước khi JS tải), nhãn dài tự ngắt trong ô, bàn phím vẫn theo thứ tự DOM + một điểm dừng Tab, cảm ứng: cột ≥ 44 px (container quá hẹp thì lưới cuộn bên trong, trang không tràn). Token mới `--td-choice-seg-grid-radius` (bo rãnh khi dùng `columns`). Token `--td-choice-face-white-space` (mặc định `inherit` = không đổi) cho mặt ô button / swatch / tiles một dòng (`nowrap`). Không đổi mặc định: không có `columns` / token thì bố cục và markup PHP giống từng byte.
- **`td-checkbox`: attribute `fit` (K-DSU-11).** Class `.td-checkbox--fit` cho markup native. Dành cho checkbox không nhãn nằm trong hộp do site đặt kích thước (ví dụ huy hiệu chọn ảnh): ô tick lấp đầy và nằm giữa hộp, bỏ `min-width/min-height` 24px của layout nhưng vẫn giữ vùng bấm ≥ 24px (≥ `--td-touch-min` trên cảm ứng) bằng một vùng trong suốt trên `<label>`. Mặc định không đổi; chỉ CSS, không có token hay property mới.
- **Token `--td-field-inline-size` (K-DSU-7).** Bề rộng cố định cho một `td-input-field` / `td-number-input` / gốc `.td-field` của `td_field` và `td_number_input` native (độ dài hoặc %, kẹp ở 100 % phần tử cha). Site đặt token lên chính field thay cho việc viết `inline-size` đè CSS kit. Chưa đặt token: bề rộng y hệt cũ (host `auto`, gốc native `100%`, stepper `--td-number-stepper-w`). Token không kế thừa (`@property`, `inherits: false`); `full-width` / `td-field--full` thắng token; `td-number-input[stepper]`: token thay `--td-number-stepper-w`. Không đổi markup, PHP hay API.

### Docs
- **`td-button` (K-DSU-14).** Kit không có token padding ngang cho nút (`--td-btn-padding-x` không tồn tại, khai báo trên site không có tác dụng); nút dạng link không padding dùng `variant="plain"` (0.69.0). Thêm test khoá: token không bao giờ được khai báo hay đọc trong CSS ship, padding mặc định theo cỡ không đổi, `plain` đặt `padding-inline: 0` sau `sm` / `lg`.

### Notes
- K-DSU-2 không cần đổi kit: `button.css` cố ý không có transform / scale (ADR 0011); dsuite bỏ luật riêng `catalog.css:1602`.
- K-DSU-14 không cần token mới: `--td-btn-padding-x` chưa từng tồn tại, dùng `variant="plain"`.
- `td_checkbox` (PHP) chưa có option `fit`: dùng class `td-checkbox--fit` (option PHP có từ 0.156.0).
- Phím mũi tên của `td-choice-group` `columns` đi theo thứ tự DOM, không theo hàng của lưới 2 chiều.

## 0.154.1

dcms2: dải trống phía trên header lớp phủ trên Safari iOS 26.

### Added
- **Token `--td-safe-area-inset-block-start`** (mặc định `env(safe-area-inset-top, 0px)`): vùng an toàn phía trên mà lớp phủ của kit cộng thêm. Áp cho header modal `fullViewport`, header cropper toàn màn hình, header drawer, toast neo trên, popover lịch và thanh lightbox. Mặc định giống hệt bản trước. Trang không khai báo `viewport-fit=cover` mà vẫn bị Safari iOS 26 báo inset trên khi thanh công cụ thu nhỏ (header có dải trống) đặt `:root { --td-safe-area-inset-block-start: 0px; }`. Inset đáy và hai bên không đổi. Xem [Token](docs/reference/tokens.md#safe-area-inset-block-start).

## 0.154.0

dsuite: hook công khai thay override kit (đợt P2) + dsuite-platform K-OVR-1b.

### Added
- **`td-media-gallery`: `empty-layout="tile"` (K-DSU-12).** Attribute `empty-layout="tile"` (PHP `'empty_layout' => 'tile'`) cho gallery rỗng hiện **một ô vuông** đúng một cột lưới thay vì dải gạch đứt trọn hàng. Không có attribute thì giao diện cũ không đổi; màn cảm ứng vẫn giữ vùng chạm `--td-touch-min`. Token mới `--td-media-gallery-empty-prompt-size` (cỡ chữ lời nhắc khi rỗng) và `--td-media-gallery-empty-icon-size` (cỡ biểu tượng khi rỗng): chỉ có giá trị dự phòng, mặc định bằng giao diện cũ (`1em` / `1.75rem`; với `empty-layout="tile"`: `--td-text-xs` / `1.5rem`).
- **Ô ảnh vuông góc (K-DSU-1):** công thức docs cho slot có cả `td-media-field` và `td-media-gallery` (`--td-media-field-frame-radius: 0` + `--td-media-gallery-radius: 0`; ảnh bị cắt theo góc nên không cần đè `.td-media-*` img), kèm test khoá. Không cần token mới vì hai token bo góc có sẵn đã cắt ảnh. Site đã đặt hai token này thì đã có hành vi đó từ trước, có thể bỏ override `catalog.css:1537`.
- **`td-action-button`: hình "đang bật" cho `aria-pressed="true"` (K-DSU-3).** Opt-in qua token `--td-action-btn-on-bg` (nền, giữ khi hover, mọi tone) và `--td-action-btn-on-radius` (bo góc). Không đặt token thì nút bật trông y như nút tắt (mặc định không đổi). `td-toolbar` / `td-rich-text` giữ nền "bật" riêng (`--td-toolbar-on-bg`, `--td-rich-text-tool-on-bg`); `-on-radius` áp cho cả chúng. Công thức + bảng token ở [action-button.md](docs/components/action-button.md).
- **`td-modal`: `footerLayout: 'fill'` và class cho từng phần (K-DSU-6).** Hai tuỳ chọn mới của `TdModal.show()`, đều không bắt buộc, site không cần ghi đè `.td-modal__*` nữa. `footerLayout: 'fill'` (class `td-modal--footer-fill`): các nút footer chia đều bề rộng hàng (`flex: 1 1 auto`) và chữ không xuống dòng (`white-space: nowrap`) ở mọi bề rộng; đã gồm hiệu ứng của `actions[].grow`, còn `shortLabel` vẫn đổi chữ dưới 720px. `class` / `dialogClass` / `titleClass` / `bodyClass`: class của site (cách nhau bằng khoảng trắng) thêm vào `.td-modal`, `.td-modal__dialog`, `.td-modal__title`, `.td-modal__body`; class phải là tên class thường và không bắt đầu bằng `td-`, class sai bị bỏ kèm `console.warn`. Hộp thoại Promise (`confirm`, `success`, ...) bỏ qua các tuỳ chọn này. Không đặt gì thì modal giữ nguyên như cũ. Công thức: [guides/modal-confirm-recipes.md 3f](docs/guides/modal-confirm-recipes.md#3f-footer-chia-đều-và-class-cho-từng-phần-footerlayout-class). Ngân sách kích thước `./modal` nâng 27.5 → 27.75 KiB gz.
- **`td-table`: tiêu đề cột một dòng, tuỳ chọn (K-DSU-10).** Attribute `nowrap-header` (property `nowrapHeader`) trên `<td-table>` giữ mọi tiêu đề cột trên một dòng (`white-space: nowrap`); nhãn dài làm cột rộng ra và bảng cuộn ngang trong khung. `ColumnDef.nowrapHeader`: `true` = một dòng cho cột đó (class `td-table__th--nowrap`), `false` = vẫn xuống dòng dù bảng có `nowrap-header` (class `td-table__th--wrap`). Với `table-layout: fixed` nhãn dài hơn `width` bị cắt (trừ tiêu đề cột ghim cuối); cột ghim cuối có nhãn một dòng rộng hơn `stickyMax` thì tự bỏ ghim như mọi cột rộng. Chế độ card không đổi. Mặc định không đổi: không đặt attribute / option thì không có CSS hay markup mới nào áp dụng. Site không cần override `.td-table__th { white-space: nowrap }` nữa.
- **`setFieldError` / `clearFieldError` / `setFieldNote`** (module mới `@dazzxq/td-components/field-error`, K-DSU-21, [ADR 0058](docs/internal/decisions/0058-field-error-helper.md)): hiện dòng lỗi và ghi chú inline trên field không có host (`td_field()` native, markup viết tay) mà không phải tự chèn `span.td-field-error` vào `.td-field__footer`. Chỉ text (`textContent`), trạng thái DOM/ARIA giống hệt cái PHP in cho `error` / `hint`; target là host của kit thì gọi `setError` / `setHelper`, host chưa được nạp module thì đặt `error-text` / `helper-text`. Host chỉ được nhận diện theo danh sách cố định các tag field của kit; custom element lạ không bao giờ bị gọi. Mỗi field một nguồn lỗi (không dùng cùng `TdFormValidation`). Mặc định không đổi.
- **PHP `td_field_label()` (K-DSU-25):** nhãn `.td-field__label` đứng riêng cho control ghép / nhóm ô nhập (`for` → `label`, không `for` → `span` có id cho `aria-labelledby`), cùng markup nhãn của `td_field()`.
- **Link trong dòng chữ: màu focus bàn phím + hiệu ứng chuyển (K-OVR-1b).** Hai token tuỳ chọn cho mọi link nằm giữa chữ của kit (td-hint, gợi ý hàng cài đặt, tổng hợp lỗi form, hovercard, timeline, usage của media-picker): `--td-inline-link-focus-fg` (màu chữ khi focus bàn phím `:focus-visible`, áp cả trên cảm ứng; mặc định theo `--td-inline-link-hover-fg`, không đặt cả hai thì giữ màu lúc nghỉ như trước) và `--td-inline-link-transition` (giá trị `transition` của link, mặc định `0s` = không hiệu ứng, không chạy khi `prefers-reduced-motion: reduce`). Không đặt token nào thì giao diện y như trước; vòng focus của kit giữ nguyên. Xem [Link trong dòng chữ](docs/customization/styling.md#link-trong-dòng-chữ).

### Notes
- **K-DSU-4 không cần thay đổi trong kit:** kit không đặt position / transform / hover-reveal cho `td-action-button`. Các rule đó nằm trong CSS riêng của dsuite (`avatar-editor.css:25-76`: `position:absolute`, `opacity:0` + hover reveal, `transform: scale(0.78)`); dsuite nên giới hạn rule đó vào markup của chính mình thay vì đè lại ở `profile.css` / `users.css`.
- **K-DSU-1 không cần token mới:** hai token bo góc có sẵn (`--td-media-field-frame-radius`, `--td-media-gallery-radius`) đã cắt ảnh theo góc.

## 0.153.0

dsuite: hook công khai thay override kit (đợt P1).

### Added
- **button:** thêm `setButtonLabel(target, text)` (module `button-busy` + barrel, K-DSU-16): đổi chữ nút `.td-btn` thường (PHP `td_button()`, markup viết tay) hoặc host `<td-button>` / `<td-action-button>` mà site không phải chạm `.td-btn__label`. Chỉ ghi text (`textContent`, không HTML); nút / icon / spinner / focus giữ nguyên; host thì đặt attribute `label`. Không đổi mặc định. Tài liệu: Button › "Đổi chữ bằng code", guide button-async; thay `.td-btn__spinner.hidden` bằng `setButtonBusy` / `loading`. [ADR 0057](docs/internal/decisions/0057-button-label-helper.md) (Amends 0043).
- **Thuộc tính `full-width` cho field (K-DSU-13):** boolean, cùng tên với `td-button`, trên `td-input-field`, `td-number-input`, `td-dropdown`, `td-datetime-picker`, `td-datetime-range`, `td-chip-input`, `td-tree-select`, `td-color-picker`, `td-scan-input`, `td-icon-picker`, `td-slider`, `td-rich-text`, `td-otp-input`, `td-dropzone`, `td-check-matrix`: host lấp hết phần còn lại của hàng flex / ô grid chứa nó (`flex: 1 1 auto`, `justify-self: stretch`). Chỉ CSS, không thêm token, đổi tại chỗ được, có tác dụng cả trước khi JS nạp; không có attribute thì không rule nào khớp nên mặc định không đổi. PHP: option `full_width` → host `full-width` (chế độ element); bản native của `td_field` / `td_number_input` thêm class `td-field--full` lên `.td-field`; markup mặc định giống hệt cũ. Công thức + danh sách: [input-field › full-width](docs/components/input-field.md#field-vừa-hàng-full-width-01530).
- **td-tabs: số đếm dạng chấm (K-DSU-9):** thẻ có `countStyle: 'dot'` (dữ liệu `tabs`, tham số thứ 5 của `setTabCount(tabId, count, tone, countLabel, countStyle)`, `data-count-style="dot"` trên `<a>` server in sẵn) vẽ số đếm thành một chấm đặc 8px, không hiện chữ số; tên truy cập vẫn đọc số hoặc `countLabel`. Màu theo `tone` từ token có sẵn (`--td-badge-{tone}-ink`, neutral `--td-badge-neutral-fg`), không có token mới. Không có `countStyle` thì viên thuốc y như cũ.
- **PHP `td_tabs()` (K-DSU-24):** in sẵn `<td-tabs>` + hàng thẻ `.td-tabs` đúng như td-tabs dựng (viên chỉ báo, nút thẻ, icon, nhãn, viên số đếm / chấm, thẻ khoá), để trang đúng cao, đúng chỗ trước khi JS tới. Escape bằng `Td::e`, allowlist `tone` / `size` / `layout` / `count_style`, `icon` chỉ nhận tên registry, tối đa 50 thẻ. Chỉ chế độ tablist; td-tabs không đọc hàng này, site vẫn gán `tabs`. [Tabs › PHP](docs/components/tabs.md#php-td_tabs).
- **Modal: tay cầm tới nút action + `labelledBy` (K-DSU-15):** site không còn phải query `.td-modal__footer button` hay vá `aria-*` của dialog. `actions[].id` đặt tên cho action; `TdModal.getAction(id, ref)` trả nút đã dựng (`ref` = id hoặc chỉ số); `TdModal.setActionState(id, ref, { busy, disabled, label })` đổi trạng thái nút lúc modal đang mở (`disabled` = trạng thái gốc như `setActionDisabled`, `busy` khoá các action khác + X + Escape như `onClick` trả Promise, hai nguồn bận độc lập, `label` là text và tương thích `shortLabel`). Tuỳ chọn `labelledBy` (id phần tử trong body) đặt `aria-labelledby` thay `aria-label`; id không thuộc body → `console.warn`, giữ tên mặc định. Mọi thứ đều opt-in, mặc định không đổi; `setActionDisabled` giữ nguyên. Budget kích thước `./modal` nâng 27.0 → 27.5 KiB gz.

## 0.152.0

dsuite-platform: kit thay cho override CSS của site/gói.

### Added
- Token host `--td-overlay-inset-block-start` (mặc định `0px`, dsuite Critical Bar): lớp phủ toàn viewport (modal, drawer, lightbox, loading, gốc toast, hộp thoại cắt ảnh) bắt đầu dưới thanh cố định ở đầu trang và thấp đi tương ứng; mọi chiều cao tối đa theo `100dvh`/`100vh` trong lightbox / cropper trừ cùng giá trị. Mặc định không đổi gì. Dropdown / popover neo phần tử và phần tử neo đáy không đổi. [Token](docs/reference/tokens.md#overlay-inset-block-start), [guide](docs/guides/public-site.md#public-site-top-bar). Test engines khoá.
- `td-modal`: `actions[].shortLabel` và `actions[].grow` (K-OVR-2). Hai tuỳ chọn mới, không bắt buộc, cho từng nút footer của `TdModal.show({ actions })`. `shortLabel: 'Lưu'`: khi viewport < 720px (breakpoint `md`) nút hiện nhãn ngắn trên một dòng (không xuống dòng); nhãn đầy đủ là tên truy cập (`aria-label`) và hiện thành tooltip (`data-tooltip`, nạp lười `td-tooltip`), đổi theo ngay khi đổi cỡ cửa sổ. `grow: true`: khi < 720px nút chiếm phần bề rộng còn trống của hàng nút ở footer (`flex-grow: 1`). Không đặt thì footer giữ nguyên, từ 720px trở lên không có gì đổi. CSS theo từng component: closure của `modal` nay kèm `tooltip.css`. Xem [Modal › Action](docs/components/modal.md#action-nút-footer) và công thức 3d trong [modal-confirm-recipes](docs/guides/modal-confirm-recipes.md).
- `td-table`: `stickyMinFrame` trên cột ghim (K-OVR-3). Cột `sticky: 'end'` nhận thêm tuỳ chọn `stickyMinFrame` (px, số > 0): khi khung cuộn **hẹp hơn** giá trị này, cột không ghim, đi cùng đường bỏ ghim của 0.124.0 (không nền / đường ngăn / bóng, `scroll-padding` 0, không `data-sticky-covered`), tự cập nhật khi khung đổi khổ. Bổ sung cho `stickyMax` (tỉ lệ) vì tỉ lệ không diễn đạt được "chỉ ghim khi khung ≥ 720px". Không đặt = hành vi cũ, không đổi markup; giá trị sai → bỏ qua + một cảnh báo. Dùng chung với `stickyMax`: bỏ ghim khi bất kỳ điều kiện nào đúng. Xem [Table](docs/components/table.md) + recipe trong [table-layout](docs/guides/table-layout.md).
- `td-pagination`: `layout="bar"` (K-OVR-4, opt-in, chỉ CSS, không dựng lại; property `layout` đọc `'bar'` / `'default'`). Thanh luôn một hàng, không xuống dòng; dưới 720px dòng "Hiển thị x–y / z" được ẩn khỏi mắt nhưng vẫn là vùng `aria-live` (trình đọc màn hình vẫn đọc); dưới 360px giữ dạng số trang gọn `‹ 1 … 7 … 516 ›` thay cho dạng trạng thái "57 / 200". Với `hide-single-page` và một trang, dòng thông tin vẫn hiện ở mọi bề rộng. Không có `layout` thì bố cục mặc định không đổi. Xem [Pagination › 7](docs/components/pagination.md).
- `td-dropdown`: `label-position="inline"` (K-OVR-5): nhãn nằm cùng hàng với trigger, ở phía đầu dòng, trigger giãn hết phần còn lại. Mặc định không đổi (không attribute hoặc giá trị khác = nhãn trên trigger). Chỉ CSS (đổi attribute tại chỗ được), `<label for>` và thứ tự DOM giữ nguyên. Màn hẹp: hàng tự xuống dòng khi nhãn + khoảng cách + `--td-dropdown-inline-trigger-min` không vừa; không dùng media query. Vỏ SSR trước khi upgrade cũng cùng hàng nên không xô lệch. Token mới: `--td-dropdown-inline-gap`, `--td-dropdown-inline-label-max`, `--td-dropdown-inline-trigger-min`. PHP: `td_dropdown(..., ['label_position' => 'inline'])`. Các field còn lại chưa có (cần lớp bố cục field chung).
- Link trong dòng chữ: token tuỳ chọn (K-OVR-1): `--td-inline-link-decoration`, `--td-inline-link-hover-decoration`, `--td-inline-link-hover-fg` cho link trong `td-hint`, gợi ý của `td-setting-row`, `.td-form-summary__link`, link trong `td-hovercard`, `a.td-timeline__title` / `__actor`, `a.td-media-picker__usage` (không áp cho vùng soạn của rich-text). Không đặt token thì giao diện y như trước; hover chỉ áp trên con trỏ mịn. Công thức: [styling › Link trong dòng chữ](docs/customization/styling.md#link-trong-dòng-chữ).
- `td-action-button`: nền / viền / bóng tuỳ chọn (K-OVR-6): `--td-action-btn-bg`, `--td-action-btn-border`, `--td-action-btn-shadow` (mặc định `transparent` / `transparent` / `none`) cho nút nổi trên ảnh; nút bị khoá giữ nền + viền.
- `td-media-field`: `--td-media-field-frame-bg` (K-OVR-7): nền khung xem trước cho cả khung trống và khung có ảnh; mặc định giữ surface / surface-muted.
- `td-button` `full-width` (PHP `full_width`) đã có sẵn từ trước nên không thêm thuộc tính mới (khối `block` của K-OVR-7 không thêm).

### Changed
- Test `active-exempt` của chuẩn cảm ứng: 20 → 24 (4 link trong dòng chữ chỉ có hover opt-in).

## 0.151.0

### Fixed
- CSS theo component (K10, dcms2): closure của key `lightbox` bỏ `button.css` + `spinner.css` (lightbox chỉ in
  `.td-lightbox__btn` / `.td-lightbox__spinner`, không in `.td-btn` / `.td-spinner`; nạp `button.css` làm `.td-btn--lg`
  của trang đổi 45 → 48px). Profile `frontsite.css` không đổi (vẫn có `button`). Test node khoá.
- K11 (dcms2): `check` vốn là dấu tick dùng chung, không phải td-checkbox (key `checkbox` đã có và kèm `check`); giữ
  tên + đường dẫn `dist/css/components/check.css`, ghi rõ trong [guide](docs/guides/css-per-component.md#css-per-component-rules). Test node khoá.

### Docs
- Guide [public-site](docs/guides/public-site.md#public-site-z-index): dropdown của site đặt cứng z-index lấy theo token `--td-z-tooltip` (ghi chú từ dcms2).

## 0.150.0

dcms2 frontsite (K8 + audit khoá cuộn + z-index). [ADR 0056](docs/internal/decisions/0056-scroll-lock-padding-default.md).

### Fixed
- `package.json#sideEffects` liệt kê thêm đường `./dist/src/…` cho mọi mục `./src/…`: host import `dist/` không còn bị
  bundler bỏ `dist/src/icons/uses/*.js` (lỗi từ 0.148.0: nút toolbar lightbox trống tới khi registry tải xong). Test
  node khoá: mỗi pattern src có bản dist, mọi file `dist/src/icons/uses` và mọi module dist gọi `customElements.define`
  khớp một pattern.

### Changed
- **Khoá cuộn mặc định = cách đệm** (modal, lightbox, drawer, loading): với thanh cuộn cổ điển, `<html>` nhận
  `overflow: hidden` + `padding-inline-end` cộng bề rộng thanh cuộn + `--td-scroll-lock-gap`; không còn
  `scrollbar-gutter: stable` inline, lớp phủ phủ kín tới mép phải. Host đặt `html { scrollbar-gutter: stable }` thì kit
  tôn trọng (không đệm). **Nâng cấp:** site muốn cách giữ rãnh của ≤ 0.149 đặt `:root { --td-scroll-lock-strategy: gutter; }`
  ([Modal › khoá cuộn](docs/components/modal.md#tuỳ-biến-giao-diện)).
- `.td-modal` luôn `inset: 0` (bỏ `inset-inline-end: var(--td-scroll-lock-gap)`). `holdGutterColor` chỉ tô khi rãnh
  thật sự được giữ (host hoặc opt-in). `.td-toast-root` (+ `contain: layout`) và `.td-scroll-top` cộng
  `--td-scroll-lock-gap` nên toast / nút lên đầu trang đang hiện không nhích khi khoá. Đánh đổi: dialog đang đóng dịch tối
  đa nửa bề rộng thanh cuộn trong lúc fade.
- **z-index lớp nổi +10000, thứ tự giữ nguyên**: `--td-z-overlay` 10300, `-lightbox` 10350, `-modal` 10400, `-popover`
  10450, `-loading` 10480, `-toast` 10500, `-tooltip` 10510 (`LAYERS`, `TdToast.TOAST_Z_INDEX_BASE` theo).
  `--td-z-dropdown` / `--td-z-sticky` không đổi. **Nâng cấp:** site đã tự cộng bộ token (ví dụ `bridge.css` +10000 của
  dcms2) nên bỏ ghi đè đó. Golden token + baseline CSP cập nhật có chủ đích (chỉ `z-index`).

### Added
- Token opt-in `--td-scroll-lock-strategy: gutter` ([Token](docs/reference/tokens.md#scroll-lock-strategy)).
- Guide [Dùng kit trên trang public](docs/guides/public-site.md) (K8): ngân sách, nạp CSS / JS, không JS, CSP, va chạm
  class, khoá cuộn, z-index.
- Docs: bảng class chỉ dùng làm hook JS ([Tên class › Hook JS](docs/guides/class-names.md#class-names-js-hooks)) + dòng
  tương ứng ở trang component. Không thiếu style nào.

## 0.149.0

### Added
- CSS theo component (K2, dcms2; [ADR 0055](docs/internal/decisions/0055-css-per-component.md), guide
  [CSS theo component](docs/guides/css-per-component.md)): `dist/css/base.css` (layer + token lõi + `.td-sr-only`, ~2,3 KB
  gzip), một file minify mỗi file CSS nguồn (`dist/css/components/*.css`), profile `dist/css/profiles/frontsite.css`
  (lightbox, glass, icon, menu, input-field, checkbox, toggle, button, dropdown, native-select, modal; ~20 KB gzip) và
  `dist/css/manifest.json` (closure đã giải từng key, `base.css` đầu, sắp theo thứ tự tổng). Export `./css/*`.
  `td.css` không đổi.
- PHP: `td_stylesheet_tags(array $keys, ?string $nonce = null)` / `Td::stylesheetTags()` và `Td::cssFiles(array $keys)`
  (hợp + khử trùng closure; key lạ → `InvalidArgumentException`, manifest hỏng → `RuntimeException`; `assets: 'source'`
  → một link `td.css`). `td_stylesheet_tag()` không đổi.
- Cổng: `check:css-parts` (trong `test:ci:static`: đồ thị `src/styles/css-deps.json` hợp lệ, `dist/css/` tươi, nối các
  part tương đương `dist/td.css` theo layer), `test/css/` (ngân sách gzip), `test/engines/css-split.spec.mjs` (3 engine,
  sáng / tối: td.css = closure = profile), `npm run test:csp:split` (ma trận CSP chỉ với closure từng component +
  `frontsite.css`, cùng baseline; job CI `csp`).

### Changed
- CSS nguồn (K4, ADR 0055): `tokens.css` / `theme-dark.css` chỉ còn token lõi (được ≥ 3 component đọc). Token chỉ một
  tính năng dùng dời vào đầu file của tính năng, cùng giá trị, cùng scope: `--td-btn-*` (trừ primary bg / fg, danger /
  info pressed, disabled, lift) + giá trị dark → `components/button.css`; `--td-switch-*` → `switch.css`;
  `--td-checkbox-border` (và `--td-checkbox-radius` từ `checkbox.css`: mọi ô tick `.td-check` đọc nó) → `check.css`; `--td-icon-l` / `--td-icon-stroke` → `icon.css`; `--td-glass-bg`,
  `--td-glass-shadow-lg` (+ dark), thanh lightbox `--td-glass-clear-*`, `--td-glass-capsule`, `--td-glass-blur-lg`,
  `--td-scroll-edge-*` và token glass deprecated → `glass.css`. `td.css` khai báo đúng cùng tập khai báo (chỉ đổi vị
  trí trong `@layer td.tokens`; golden + CSP baseline không đổi). Tên file và `src/styles/manifest.json` giữ nguyên. **Tool
  cắt subset từ `src/styles/` (dwp)**: lấy `tokens.css` mà bỏ file component vẫn dùng các token trên sẽ thiếu chúng.

## 0.148.0

### Added
- Export `@dazzxq/td-components/icons/runtime` (`src/icons/runtime.js`): `tdIcon`, `registerIcons`, `hasIcon`, `listIcons`, `resolveIconName`, `fillIconSlots` không kèm registry icon đầy đủ, không side effect ([Icon](docs/components/icons.md#iconsruntime--api-icon-không-kèm-registry), [ADR 0054](docs/internal/decisions/0054-icons-per-import.md)). Có trong `td_import_map()`.

### Changed
- Icon theo import (K1, dcms2 frontsite): mỗi component chỉ import tĩnh các icon core nó tự vẽ (`src/icons/uses/` + `src/icons/core/`, sinh từ `src/icons/icon-uses.json`), không còn kéo `registry.js` 241 icon. gzip closure: checkbox 26,6 → 15,1 KB, button 27,3 → 15,7, toggle 28,1 → 16,7, toast 28,0 → 16,5, input-field 33,2 → 22,0, modal 37,1 → 25,7, menu 36,5 → 25,0, dropdown 48,4 → 36,9, lightbox 41,3 → 30,1. Tên icon core do host truyền mà component không tự vẽ: SVG đúng class / kích thước / `aria-*` hiện ngay, hình điền sau **một** lần tải lười `registry.js`; lỗi tải → icon trống + một `console.warn`. `./icons` và entry gốc giữ nguyên hành vi (cài đủ core, `listIcons()` cùng phần tử, cùng thứ tự với 0.146.0). `hasIcon` = đã cài hoặc là tên core.
- `fillIconSlots` / `<td-icon>` giữ SVG render sẵn (SSR `td_icon()`) khớp tên, class, kích thước và cả cây đúng hợp đồng markup (hình qua bộ kiểm hình học, thuộc tính gốc đúng bản `tdIcon`; thừa thuộc tính / `foreignObject` / `use` / node lồng → thay) — không vẽ lại, không tải registry.
- SSR `td-timeline` với icon core do host truyền, trang không có `./icons`: cổng SSR chặt chờ registry tải lười rồi so khớp lại y hệt → vẫn adopt tại chỗ (giữ `<details>` người dùng đã mở); tải lỗi / không khớp → render như cũ. `canHydrate()` (hook nội bộ của `TdBaseElement`) được phép trả Promise.
- `./icons` (`src/icons/td-icon.js`) vào `sideEffects` (cài icon core khi import), cùng `src/icons/uses/*.js`.
- Embed: tập icon con vẫn nằm sẵn trong bundle (không lazy); build lỗi nếu component đóng gói vẽ icon ngoài `embed-manifest.json`. gzip 34 942 → 36 137 byte (mã lazy của runtime), budget giữ nguyên.

### Tests
- `test/dist/icon-closure.test.js` (closure tĩnh + ngân sách gzip từng entry), `scripts/check-icon-uses.mjs` trong `check:icons` (+ `test/dist/check-icon-uses.test.js`), `src/icons/icon-runtime.test.js`, browser: lazy / SSR / thứ tự `listIcons` / `./icon-element` / `./icons/runtime` / lưới frontsite no-lazy / clone SVG chờ (page-actions, lightbox "Thêm"), case CSP `td-icons-lazy`, parity PHP `core-names.js`.

## 0.147.0

### Added
- `td-classes.json` (import `@dazzxq/td-components/classes.json`): danh sách tên class `td.css` định nghĩa, sinh bởi `npm run build:classes`, cổng `check:classes`; hướng dẫn [class-names](docs/guides/class-names.md) (dcms2 K7).

### Changed
- Lightbox (K3, dcms2): `td-lightbox.js` không còn import tĩnh `td-menu.js` — menu tải về (≥ 2 biến thể) và menu
  "Thêm" nạp `td-menu.js` bằng `import()` lần đầu được mở (ARIA nút + cách mở giữ nguyên; lỗi tải → một
  `console.warn`, lightbox vẫn chạy). `sanitizeDownloadName` chuyển sang `src/utils/download-name.js`, `td-menu.js`
  vẫn re-export (API không đổi).

### Tests
- `td-media-field`: test khoá hành vi 0.146.0 — `focal-previews` có mặt mà JSON hỏng / rỗng thắng `pickerOptions.focalPreviews` (không dải); vắng attribute thì `pickerOptions.focalPreviews` áp dụng.

## 0.146.0

### Added
- `td-media-picker`: option `focalPreviews: [{ label, ratio }]` (0–4 entries) on `open()` / `configureDefaults()`. It is forwarded to the picker's own focal step (`crop.mode: 'focal'`), which now shows the same ratio preview strip as the media-field dialog (v0.144.0). Invalid entries are dropped with one warning. `td-media-field` with `crop-mode="focal"` forwards its `focal-previews` attribute to the picker, and the attribute wins over `pickerOptions.focalPreviews`. Without the option, nothing changes. (dcms2)

## 0.145.0

### Added
- **Settings row** (`.td-setting-row`, ADR 0053): a full-width row with the label and hint on the left and the control on the right.
  - Structure: `__text`, `__label`, `__hint`, `__control`, plus modifiers `--child` (indented), `--stack` and `--inline`.
  - Below 480px of row width (a container query), narrow controls stay on the right: toggle, checkbox, number. Wider controls drop under the label at full width.
  - The control is detected with `:has()`. A control wrapped in an extra element counts as wide, so use `--inline` for it.
  - Child rows: `data-td-depends="<id of the parent toggle>"` together with `bindSettingRows(root)` from `@dazzxq/td-components/setting-row`. A row whose parent is off stays visible but is dimmed and its control is disabled. It cascades, and dependency cycles are detected.
  - PHP: `td_setting_row($label, Td::html($control), [...])`. With `depends_on => false` the control is locked even without JS, through a `<fieldset disabled>`: with `depends` the control cell itself is the lock `<fieldset class="td-setting-row__control" data-td-row-lock>`, led by the kit's hidden `<legend>`, so a caller's own `<legend>` or a control appended later cannot escape the lock. (dcms2)
- `td-lightbox`: per-item `srcset` / `sizes`, or `data-td-lightbox-srcset` / `-sizes` on a thumbnail. They apply to the displayed image and to the preload.
  - Every `srcset` URL goes through the same URL policy as `src` (`isAllowedUrl`, cross-origin gate). If one URL is rejected, the whole `srcset` is dropped and the image opens with `src`.
  - Without the fields, the DOM is unchanged. (dcms2 K5)
- `td-tabs`: per-tab `countLabel` (or `data-count-label`, or the 4th argument of `setTabCount`). Screen readers read it in place of the bare number, for example "Cắt ảnh, 2 lỗi"; the visible badge and its tone are unchanged. (dcms2)
- PHP:
  - `td_field` takes `wrap_attrs`, attributes for the wrapper or host (dcms2 K6).
  - `td_dropdown` takes `error` (`error-text`, `aria-invalid`, `aria-errormessage`, error note) and `select_attrs` for the native `<select>` (dcms2 K9).
  - All three use the existing allowlist and escaping.

## 0.144.0

### Added
- Crop dialog, focal mode: `openCropDialog({ mode: 'focal', focalPreviews: [{ label, ratio }] })` (0–4 entries) shows a strip of ratio previews UNDER the image. The frames are equal height and wrap when narrow. Each frame shows the image as `object-fit: cover` at the current point; an unset point shows the centre. The frames follow the drag and the arrow keys live, and "Dùng giữa ảnh" goes back to the centre.
  - Each frame is a `<canvas>` drawn from the cropper's own image, so it makes no extra request.
  - Accessibility: `role="group"` named "Xem trước theo khung" (`TdCropper.labels.focalPreviews`); each frame is a figure with a visible caption and nothing in the strip takes focus.
  - Without the option, the DOM is unchanged.
  - `td-media-field` passes the new attribute `focal-previews` (JSON) through with `crop-mode="focal"`. Invalid JSON warns once. (dcms2 KG-1)
- `td-cropper` event `focal-input { focalPoint, source }`: fires whenever the displayed focal point changes. That is every frame of a drag, right before each `focal-change`, and `source: 'cancel'` when Escape restores the old point. It never fires on programmatic sets, and `focal-change` is unchanged.

### Changed
- `td-media-field` with `crop-mode="focal"`: the edit button uses the `crosshair` icon instead of `crop` (JS and the PHP SSR markup). The label and contract are unchanged; the other modes keep `crop`. (dcms2 KG-2)

## 0.143.0

### Added
- `td-media-picker`: `loadMore.maxItems` accepts `0` or `Infinity` = auto load with no cap (it stopped at 60–2000, default 600, and the "Tải thêm" button had to take over). Host opt-in. The default 600, the 60–2000 range and the other stops (error, 3 empty appends in a row, last page) are unchanged. The grid is real DOM (no virtualisation): the pagination guide warns about phones / slow devices. (dcms2 10/12)

## 0.142.0

### Added
- `TdMenu`: the menu height cap can be set by the host (it was a fixed 448px). Option `maxHeight` (px) on `open()` / `bind()` / `button()`, or the token `--td-menu-max-h` (px / rem / vh / `calc()`, or `none` = only the viewport bounds it). The token is read on the trigger, so it works on `:root` or on any wrapper around the trigger, even though the menu sits in `body`. Order: `maxHeight` › token › 448px. The viewport still bounds the menu. Submenus (flyout and drill-down) use the same cap. A `%`, zero or invalid token falls back to 448px. An invalid `maxHeight` is ignored with one `console.warn`. Without either, nothing changes. (dcms2 10/12)

## 0.141.0

### Added
- `td-chip-input` attribute `density="compact"` (property `density`): opt-in per instance. On a touch screen (`pointer: coarse`), it keeps the desktop sizes: the field-height box, 28px chips and input, and a 24 × 24 remove button. Text in the input stays ≥ 16px (no iOS zoom). Suggestions keep 44px. The SSR shell keeps the desktop height before upgrade. Only the attribute on the host itself turns it on, never an ancestor. Without it, the 44px touch standard is unchanged. PHP: `td_multiselect(..., ['element' => true, 'density' => 'compact'])`. ADR 0051 (narrow amendment of ADR 0019). (dcms2 09/12)
- `createSortable(container, opts)` from `@dazzxq/td-components/sortable`: drag-reorder for any container, tables included, with the same mouse / touch / keyboard / tap-to-move behaviour as `td-repeater sortable`. The options are `item`, `handle` (a button rendered by the site), `attached`, `onOrderChange`, `enabled`, `nameOf`, `labels` and `live`, and the facade returns `{ destroy, cancel, refresh }`.
  - `attached` names the rows that follow an item, such as an error row; they move with it and are not counted in positions.
  - `onOrderChange` fires once on drop.
  - Table placeholder: a valid `tr > td[colspan]`.
  - An outside change to the list during a drag cancels it with no callback.
  - `SortableController` stays internal. ADR 0052. (dsuite 09/12)

## 0.140.0

### Fixed
- `td-dropdown` trên iOS / iPadOS Safari: danh sách có nhóm, dòng giàu thông tin, phông xem trước hoặc `renderOption` vuốt cuộn được trở lại. Trình nghe `scroll` (capture trên `window` / ShadowRoot) bắt cả cuộn của chính danh sách, rồi đặt lại vị trí menu mỗi khung hình: gỡ / ghi lại `max-height` của vùng cuộn và gán lại `scrollTop`, chính lần gán đó lại sinh `scroll` → vòng lặp ~60 lần/giây, cắt ngang cú vuốt và quán tính. Giờ cuộn bên trong menu không đặt lại vị trí (không làm trigger di chuyển); cuộn trang vẫn đặt lại như cũ; `scrollTop` chỉ được gán khi khác. Vuốt không chọn option, chạm mới chọn (không đổi). Chưa kiểm trên iPhone thật trong kit (Playwright không vuốt được WebKit): dcms2 kiểm trên máy sau khi nâng. (dcms2 09/12)

### Changed
- Tiêu đề nhóm của `td-dropdown` không còn lẫn với option: chữ in hoa, giãn chữ 0.06em, đệm trên 10px, đường kẻ mảnh `--td-color-border` phía trên mọi nhóm không đứng đầu danh sách. Vẫn cỡ `--td-text-xs` đậm vừa, màu `--td-color-text-muted` (`--td-color-text-subtle` dưới 4.5:1 cho chữ nên không dùng). Không chọn được, phím điều hướng bỏ qua như trước. `td-chip-input` không đổi. (dcms2 09/12)

## 0.139.0

### Added
- `td-chip-input` attribute `backspace-arm` (opt-in, property `backspaceArm`): xoá chip bằng Backspace hai bước. Ô rỗng, Backspace lần đầu đánh dấu chip cuối (`data-td-armed` trên `li.td-chip-input__chip`, nút xoá màu đỏ, vùng thông báo đọc `labels.armed` mới: "Nhấn Backspace lần nữa để xóa {label}"); lần hai xoá chip đó qua đường xoá của người dùng (một `change` với `removed`, đọc `labels.removed`). Focus luôn ở ô nhập. Phím khác (kể cả `ArrowLeft`, vẫn vào các chip như D11), IME, gõ chữ, bấm chuột trong component, focus rời ô, chip vẽ lại, thêm / xoá mục, `disabled` hay bỏ attribute → bỏ đánh dấu. Ô còn chữ: Backspace ở đầu ô không làm gì. Không đặt attribute: hành vi cũ không đổi (Backspace / ← ở đầu ô chuyển focus tới nút xoá, không xoá). Token mới `--td-chip-remove-armed-fg` / `--td-chip-remove-armed-bg` (alias của cặp danger `--td-action-btn-danger-fg` / `--td-action-btn-danger-hover-bg`; forced colors: `Highlight` / `HighlightText`). (dcms2 09/12: mọi ô chip trong editor; thay bản vá capture-listener phía dcms2)

## 0.138.2

### Fixed
- Hộp cắt ảnh (`td-cropper` crop dialog, bước cắt của `td-media-picker` / `td-media-field`) trên máy có thanh cuộn cổ điển: dải ~15px bên phải không còn giữ màu nền trang (vệt sáng cạnh lớp mờ). Dải mang màu scrim khi hộp nằm giữa, màu bề mặt khi hộp tràn màn hình (< 720px hoặc cao ≤ 500px), đổi theo khi đổi cỡ cửa sổ.
- Nhiều overlay chồng nhau: dải giờ hoà màu mọi lớp đang mở từ dưới lên (đúng như trình duyệt vẽ các scrim chồng nhau). Trước đó chỉ lớp trên cùng hoà lên màu nền trang, nên modal căn giữa mở trên một modal `fullViewport` tối (hay hộp cắt mở từ media picker) để lại dải sáng hơn hẳn phần bên cạnh. Một overlay: màu không đổi. Không đổi API.

## 0.138.1

### Fixed
- Modal `fullViewport` (`TdModal.show({ fullViewport: true })`) và `td-media-picker` trên máy có thanh cuộn cổ điển (Windows, macOS "luôn hiện thanh cuộn"): dải ~15px bên phải không còn mang màu scrim (xám cạnh panel trắng, gần đen cạnh panel tối) hay màu nền trang (picker). Dải giữ chỗ thanh cuộn giờ lấy màu bề mặt của dialog; modal căn giữa mở chồng lên vẫn tô màu scrim của nó, đóng thì trở lại màu bề mặt. Không đổi API. Site đã vá phía host (tô nền `<html>` khi có `.td-modal--viewport`) có thể bỏ bản vá. (aetv-garagesale 06/12)

## 0.138.0

### Fixed
- `td-media-picker` chọn MỘT ảnh: không còn chèn một ảnh đã bị ẩn khỏi lưới. Trước đây ảnh do `autoSelectFirst` chọn sẵn vẫn là lựa chọn sau khi tìm / lọc đẩy nó ra khỏi kết quả, "Chèn" vẫn bật và trả ảnh người dùng không thấy. (dsuite 04/12)

### Changed
- Hành vi cho consumer, chỉ picker một ảnh (`multiple` không đổi): lựa chọn do `autoSelectFirst` là **tạm** tới khi người dùng tự đổi lựa chọn. Trong lúc đó mỗi lần đổi bộ lọc (tìm, facet, sheet "Bộ lọc", "Xoá bộ lọc", vào / ra album, kể cả "Thử lại" sau lượt lỗi của chúng) picker chọn lại asset chọn được đầu tiên của kết quả mới; không có thì bỏ chọn ("Chèn" tắt). Lập trình: không `selection-change`; live region đọc "{n} kết quả. Đã chọn sẵn: {tên}". Sang trang / tải thêm / nạp lại sau tải lên hoặc xoá: không đổi.
- Chế độ một ảnh: khi asset đang chọn không có thẻ trong lưới đang hiện (người dùng tự chọn rồi tìm / sang trang, hoặc `initialIds` không nằm trong kết quả), footer hiện chip "Đang chọn: {tên} ×" (`labels.selectedSingle`, `labels.clearSelectedSingle`; tên cắt 40 ký tự). Bấm = bỏ chọn (có `selection-change`), "Chèn" tắt, focus về ô tìm. Site đã đè `TdMediaPicker.labels` có thể dịch / đổi hai nhãn mới.
- `td-cropper`: nút "Điểm trọng tâm" đang bật (`aria-pressed="true"`) mang màu variant info (token `--td-btn-info-*`). Chỉ CSS, không đổi API.

## 0.137.2

### Fixed
- `td-table` header on touch (`pointer: coarse`): the row is no longer much taller than with a mouse (65px → 45px in the
  consumer repro). The real 44px sort box now fills the header instead of stacking on the full padding: under a coarse
  pointer the th padding-block is `max(2px, var(--td-table-head-py) - 10px)` (still follows the public token) and every
  header label is centred (plain, sortable, select-all). The sort control stays a REAL 44 × 44 box (no `::before` hit
  area, kit touch rule). Mouse layout unchanged (bottom line, 0.137.1); card layout unchanged. Wrapped labels grow the row
  as before. Touch-lane check `table header (v0.137.2)`. (aetv-garagesale; option chosen by a Codex think-about debate)

## 0.137.1

### Fixed
- `td-table` header: sortable and plain header labels share one bottom line at every pointer type. The th is
  `vertical-align: bottom`; the sort button centred its label in its min-height box, so on a coarse pointer (44px touch
  box) a sortable label sat ~11px above the plain ones (1px with a mouse). The button now puts its label at its bottom
  (`align-items: flex-end`, the icon box one label line tall so the icon stays centred on the label); the 44px touch
  target is unchanged; the card-layout sort chips stay centred. Engines gate `td-v1371-table-th-baseline`.
  (aetv-garagesale)

## 0.137.0

### Added
- `td-slider` `range`: two thumbs (start / end) — `start` / `end` (default min / max), thumbs cannot
  cross (pushing one into the other stops it), the fill between them; clicking the track moves the nearest thumb (and
  drags it). Each thumb is a native range (keyboard native) named "Từ" / "Đến" (`TdSlider.labels`), with
  `aria-valuemin` / `aria-valuemax` following the other thumb. Form: TWO entries — `start-name` / `end-name`
  (fallback `{name}[start]` / `{name}[end]`); reset / restore both; `TdSlider.messages.rangeOrder`.
  `getValue()` → `{ start, end }`, `setValue({ start, end })`; `input` / `change` / `onInput` / `onChange` get
  `{ start, end, thumb }`. Single mode unchanged. (aetv-garagesale price filter)
- `td-slider` `format` hook `(value) => string` for every value text (aria-valuetext, show-label, step labels, marks);
  docs recipe for VND (`Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' })`).

## 0.136.0

### Added
- `<td-color-panel>` (`@dazzxq/td-components/color-panel`, `TdColorPanel`) — a panel-only colour palette for a
  site's own popover (dcms2 rich-text toolbar / selection bubble): no field, trigger, popup or positioning. `presets`
  attribute (codes) or property (`string | { value, label, id }`, wins; `id` = site token id, kept as given; same
  parse / bounds / 16 defaults as td-color-picker), `value` marks the selected swatch (`aria-pressed` + tick), `label`
  names the group, "Xoá màu" (`allow-clear="false"` hides it). `pick` event on every activation, detail
  `{ value, id, label }` (`value` = `#rrggbb`, `''` for clear). One Tab stop, 2-D arrows by the real column count,
  Home / End, Enter / Space; Escape is left to the host popover. Presets only (no free editor in this release).
  CSP baseline `td-color-panel.default`.

### Changed
- Internal: td-color-picker's swatch grid (build / paint / arrow keys) moved to `src/utils/color-swatches.js`, shared
  with td-color-panel (no behaviour change); `parsePresets()` items carry `id` (null unless an object preset has a
  string `id`).

## 0.135.0

### Fixed
- **Base: no retained nodes across re-renders** — `TdBaseElement.listen()` entries for inner nodes a re-render
  discarded are dropped right after the render (they kept every old subtree + handler alive until disconnect), and a
  `this.setTimeout()` that ran drops its cleanup entry. No behaviour change.
- td-menu: `TdMenu.bindAll()` no longer keeps a root alive after it leaves the page without `unbind()` (the registry is now
  a WeakMap).
- td-page-actions: moving / re-attaching a host no longer stacks one pending `customElements.whenDefined()` wait per
  connect (and per instance) when `td-action-button` is never loaded — one wait per tag per page, holding no removed host.
- `td-otp-input`: re-rendering while connected (attribute changes) no longer adds one `document` `selectionchange`
  listener per render (each holding the replaced input until the element left the page); one listener per connection.
- A render while DETACHED (an attribute changed after the element was removed) no longer binds page-level things that
  nothing would release: `td-otp-input` / `td-scan-input` document listeners, `td-choice-group` layout observers,
  `td-dropdown` / `td-chip-input` menu portals in the page, the `td-dropdown` open-registry entry and font listener, the
  value-title ResizeObserver of `td-dropdown` / `td-datetime-picker` / `td-datetime-range` / `td-tree-select`, the
  `matchMedia` (coarse pointer) listener of an `editable` `td-datetime-picker` / `td-datetime-range`. The reconnect binds
  them again.
- `td-button`: the set of unknown icon names already warned about is capped (100), like td-dropdown's / td-action-button's.
- New engines leak gates `td-v1350-leaks-base` / `td-v1350-leaks-feedback` / `td-v1350-leaks-form`: listeners on
  window / document / body / host, observers, pending timers / frames / intervals and orphan body portals back to
  baseline after removal while open, repeated moves and re-renders (connected and detached).

## 0.134.0

### Added
- **td-dropdown `renderValue`** (aetv-garagesale): `renderValue(item, { label }) => Node | string | null` draws the
  selected value inside the trigger (e.g. the same coloured status badge as the rows). A string is text, never HTML;
  null / '' / a throw (logged) → the default text. The lead image / dot / icon stay; the site content is
  `aria-hidden` and a visually hidden copy of the label keeps the value read aloud and the clipped-value `title`
  = the label. Not used for the placeholder or `mode="action"` (the dropdown has no multi-value trigger). Assigning /
  removing re-draws; may be set before the element is defined.

## 0.133.0

### Added
- **`<td-toolbar>`** (`@dazzxq/td-components/toolbar`, `TdToolbar`; dcms2 rich-text toolbar): wraps the site's
  buttons in place — `role="toolbar"` + name (`label`, default `TdToolbar.labels.toolbar`), ONE Tab stop with
  ←/→ (wrap around) / Home / End between the items (roving tabindex; disabled / `hidden` skipped, `aria-disabled`
  kept, text inputs keep their arrows, ↑/↓ left to menu buttons), items added / removed later followed
  (MutationObserver; `refresh()` re-reads at once), original `tabindex` restored on disconnect.
  Layout wraps onto more lines when narrow (no overflow menu in this version); `.td-toolbar__group` wraps as one unit,
  `.td-toolbar__sep` (kit sets `role="separator"` vertical). A `.td-btn--action[aria-pressed="true"]` inside gets
  the "on" fill — the site owns `aria-pressed`. No surface of its own. Tokens `--td-toolbar-gap` (4px),
  `--td-toolbar-gap-coarse` (8px), `--td-toolbar-sep-color`, `--td-toolbar-on-bg`, `--td-toolbar-on-fg`.

## 0.132.0

### Thêm
- td-media-picker: hai hook đồng bộ, chỉ trả dữ liệu, để site quyết badge và dòng thông tin (khung picker giữ nguyên):
  - `badges(asset, { defaults, place })`: badge của thẻ lưới (`place: 'card'`) và panel chi tiết (`'detail'`). `undefined` → badge của asset, `[]` → không có badge. Chip "Đã có trong thư viện", nhãn trạng thái, lý do khoá kích thước, dấu video không đổi.
  - `detailFacts(asset, { defaults, formatSize, formatDate, now })`: các dòng thông tin của panel chi tiết (`defaults` = các dòng có sẵn `size` / `dimensions` / `type` / `date` / `uploadedBy` / `status`). Tối đa 20 dòng, nhãn / giá trị 500 code point, vẽ bằng `textContent`.
  - Hook ném lỗi, trả Promise, trả thứ không phải mảng, trùng `key` hoặc quá giới hạn → kit vẽ mặc định + `console.error` một lần mỗi hook mỗi lần mở. Nhận ở `configureDefaults()` và `open()` (`open()` thay, không ghép). Không dùng hook thì DOM như cũ.
- `MediaAsset.extra`: object phẳng của site (≤ 50 key, giá trị chuỗi / số / boolean), kit sao chép, đóng băng và chỉ chuyển cho hook. Docs: [media-picker.md › Badge và dòng thông tin](docs/components/media-picker.md#badge-và-dòng-thông-tin-do-site-quyết--badges--detailfacts-01320).

## 0.131.0

### Thêm
- td-color-picker: attribute / property `placement` gồm `auto` (mặc định, như cũ), `bottom` và `top`. Với `bottom` / `top`, popup luôn mở ở phía đó, không lật sang phía kia, không đè lên ô. Thiếu chỗ thì popup thu chiều cao lại và cuộn bên trong (phím Tab vẫn đưa control đang focus vào tầm nhìn, trang không cuộn). Nếu phía đó còn dưới 160px thì quay về `auto`. PHP: `td_color_picker(…, ['element' => true, 'placement' => 'bottom'])`. Theo yêu cầu của aetv-garagesale: khối xem trước nằm dưới ô màu bị popup lật lên che mất.
- `placeFloating` (src/utils/floating.js, nội bộ) nhận thêm hai tuỳ chọn `force` và `maxHeight`. Các chỗ đang gọi hàm này không đổi hành vi.

## 0.130.2

### Sửa
- td-media-gallery: ô **Thêm ảnh** cuối lưới giờ có đúng cỡ của ô ảnh. Trước đây nó thấp hơn 8px, vì padding ngang (`--td-space-2xs` mỗi bên) làm khung tỉ lệ hẹp lại. Ô Thêm không còn padding, chữ "Thêm ảnh" tự lùi vào trong. Ô cũng bỏ `min-block-size`, nên không cao hơn ô ảnh tỉ lệ rộng. Đúng với 1:1, 4/3, 16/9 và 2/1. Riêng tỉ lệ rất rộng (khoảng ≥ 2.3:1 ở bề rộng ô nhỏ nhất) thì ô Thêm vẫn cao bằng biểu tượng cộng chữ. Theo báo lỗi của aetv-garagesale.

### Thêm
- Token `--td-media-gallery-radius` (mặc định `var(--td-radius-md)`, tức 8px; giao diện cũ không đổi) bo góc ô ảnh, phần ảnh và ô Thêm. Đặt `0` thì mọi ô vuông.

## 0.130.1

### Sửa
- td-table: cột ghim (`sticky: 'end'`, thường là cột thao tác) đổi màu khi hover / focus / chọn dòng **cùng nhịp** với các cột còn lại. Trước đây cột ghim đổi ngay lập tức, các cột khác chuyển dần trong `--td-dur-fast`. Giờ mọi trạng thái của dòng tô nền qua hai màu `@property` (`--_td-table-tint`, `--_td-table-tint-2`, nội bộ) và chỉ hai màu này chuyển dần, nên cả dòng lẫn ô ghim cùng đi theo một giá trị. Màu lúc đứng yên không đổi.
  - Computed style của dòng có thay đổi: `background-image` luôn có một lớp gradient (trong suốt khi không có lớp phủ), và `transition` của dòng là hai biến màu thay cho `background`.
  - Site đặt `background` thẳng lên `.td-table__row` vẫn thắng như cũ. Ghi đè token `--td-table-row-hover` / `-zebra` / `-row-selected` / `--td-table-card-bg` vẫn chạy.
  - Trình duyệt chưa có `@property` (Firefox < 128, Safari < 16.4) đổi màu ngay cả dòng, nhưng vẫn khớp nhau.

## 0.130.0

### Thêm
- Subpath `@dazzxq/td-components/theme-bridge`: `bridgeTheme`, `BRIDGE_TOKENS`, `BRIDGE_TOKENS_VERSION`. Đây là cầu nối theme mà popup của kit vẫn dùng (ADR 0020), giờ công khai để phần tử site / package tự gắn vào `<body>` (thanh công cụ nổi, popup riêng) theo `data-td-theme` của vùng mở ra nó. Import subpath không đăng ký custom element nào; barrel cũng re-export `bridgeTheme`. Hợp đồng không đổi (ảnh chụp lúc gọi, `unbridge()`). Theo yêu cầu của dcms2 (dcms-richtext). Docs: [Theming § Phần tử tự gắn vào `<body>`](docs/customization/theming.md#phần-tử-tự-gắn-vào-body-01300).

## 0.129.0

### Thay đổi
- Bước cắt của td-media-picker / td-media-field: ảnh **đã đúng** tỉ lệ khoá (`aspectRatio` / `crop-ratio`, lệch ≤ 1px theo `asset.width` / `height`) thì "Chèn" dùng luôn nguyên ảnh, không mở hộp cắt (`usage.crop = null`; `beforeApply`, `minSize` như cũ). Theo yêu cầu của aetv-garagesale, owner chốt làm mặc định. Vẫn mở hộp cắt khi cắt tự do, có điểm trọng tâm (`allowFocalPoint` / `focal-point`, chế độ focal), mở lại crop đã lưu, hoặc asset thiếu kích thước. Tắt: `crop.skipWhenMatching: false` (picker) / attribute `crop-always` (field). Nút "Cắt ảnh" của field không đổi.

## 0.128.0

### Sửa
- Cắt ảnh với `crop-output="new-asset"` (td-media-field) / `crop.output: 'new-asset'` (td-media-picker): khung phủ toàn ảnh và không có điểm trọng tâm thì **không gọi** `adapter.createCropDerivative`, giữ ảnh gốc như chế độ `metadata` (crop `null`, không `derivedFromAssetId`). Ví dụ: ảnh đã vuông, khoá 1:1, bấm "Áp dụng" không chỉnh gì thì server không còn tạo bản sao giống hệt (aetv-garagesale). Có điểm trọng tâm thì vẫn gọi như cũ.
- Hộp cắt: khung lệch toàn ảnh không quá 1 pixel mỗi trục cũng tính là toàn ảnh (`crop: null`), để làm tròn của khung lớn nhất đúng tỉ lệ không làm hỏng quy tắc trên.
- Dòng trạng thái "Đang tạo ảnh đã cắt…" ở footer hộp cắt dùng màu trung tính (`--td-color-text-muted`, class `td-crop-dialog__message--busy`) thay cho màu lỗi; thông báo lỗi vẫn đỏ.

## 0.127.0

### Thêm
- `td-chip-input` attribute `create-empty-label` (property `createEmptyLabel`): chế độ thường (không `selection-only`), khi danh sách mở với ô chưa gõ gì (vd `show-on-focus`) thì có một dòng hành động ghim cuối danh sách (vd "Tạo bút danh mới"; dcms2). Chọn dòng → event `create` `{ query: '' }`, đóng danh sách, không thêm chip, không `change`; host tự mở form. Hiện cả khi không có gợi ý nào; ẩn khi đủ `max-items`, khi đang tải / lỗi và khi đã gõ chữ (lúc đó dòng "Thêm …" / dòng `create-label` như cũ). Không cần `allow-create`. Không đặt attribute → không đổi gì.

### Sửa
- Code JS không còn URL tuyệt đối giả `https://localhost/` (base dự phòng của `safeMenuHref` trong td-menu khi không có `location`, lọt vào bundle như piece lightbox): công cụ kiểm tra gói eMagazine của dcms2 không còn báo "địa chỉ mạng ngoài". Hành vi lọc link menu không đổi.

### Gỡ
- Token `--td-dtp-preview-bg` (datetime-picker): khai báo nhưng không quy tắc nào dùng, đặt giá trị cũng không có tác dụng. Đã xoá khỏi `datetime-picker.css` và golden; site đang đặt token này không cần sửa gì.

### Docs
- Soát docs lệch code toàn bộ (docs-drift, 22 lô, 25/11): mọi trang `docs/components/*.md` + theming / hooks / utilities / PHP / cài đặt / hub. Sửa chữ ký, attribute, token, mặc định, nhãn, event và hook thiếu hoặc sai; bản chép ở `hooks.md`, `php-adapter.md`, `security-model.md`, `theming.md` rút về một câu + link tới trang component (một sự thật một chỗ). Không đổi code.

## 0.126.0

### Sửa
- `.td-modal__body` và `.td-drawer__body` giữ chỗ thanh cuộn cổ điển (`scrollbar-gutter: stable`): nội dung không còn nhích ~15px khi thân dài ra và bắt đầu cuộn (Windows, macOS "luôn hiện thanh cuộn"; dsuite). Thanh cuộn overlay không đổi. Thân không cuộn không chừa rãnh: modal `fullViewport`, `bodyOverflow` `visible` / `hidden` / `clip`, lịch sheet của datetime-picker / datetime-range (giữ ô ngày ≥ 44px), bước cắt ảnh, thân media-picker. Tắt: `--td-modal-body-gutter: auto` / `--td-drawer-body-gutter: auto`.

## 0.125.0

### Thêm
- `td-table` option cột `stickyMax` (trên cột `sticky: 'end'`): số trong `(0, 1]`, phần tối đa của khung cuộn mà cột ghim được chiếm khi vẫn ghim. Mặc định `0.5` (như 0.124.0), `1` = gần như luôn ghim. Giá trị sai → 0.5 + một cảnh báo.

## 0.124.0

### Sửa
- `td-empty-state` không còn co về ~0 bề ngang (chữ rớt từng từ) khi khung cha căn giữa hoặc co theo nội dung: host `inline-size: 100%` (grid `justify-items: center`, flex cột `align-items: center` → rộng bằng khung; flex hàng → chia chỗ, vẫn co được) và `contain-intrinsic-inline-size` = token mới `--td-empty-state-intrinsic-w` (`16rem`) cho khung `fit-content` / `inline-block` / ô bảng auto (`0px` = hành vi cũ). Site đặt `margin-inline` lên host: thêm `inline-size: auto` (dsuite K-EMPTY-1).
- `td-table` cột `sticky: 'end'` rộng hơn một nửa khung cuộn (điện thoại) tự bỏ ghim, khung đủ rộng thì ghim lại; `.td-table--sticky-end` chỉ có khi đang ghim. Bề ngang cột không đổi giữa hai trạng thái.
- Test Firefox `td-v057-tree-table` "slow load" chờ mốc 400 ms theo thời gian thật thay vì đếm frame.

## 0.123.0

### Thêm
- `td-table` ghim cột cuối khi bảng cuộn ngang: cột khai `sticky: 'end'` (chỉ có tác dụng ở phần tử cuối của `columns`; `'start'`, giá trị khác hoặc cột không cuối bị bỏ qua + một cảnh báo). Ô tiêu đề + ô thân dính ở mép cuối khung cuộn, nền đặc (token mới `--td-table-sticky-col-bg`, phủ đúng màu dòng zebra / hover / focus / dòng chọn), ô tiêu đề luôn `--td-table-head-sticky-bg`. Đường ngăn + bóng nhẹ chỉ khi còn nội dung bị che (`data-sticky-covered` trên `.td-table`). Có `max-height`: ô góc nằm trên cả tiêu đề dính lẫn cột ghim. Ô đang focus không bị cột ghim che (`scroll-padding-inline-end` + chỉnh cuộn khi focus). Chế độ thẻ không ghim. Không khai: markup như cũ. Không có helper PHP cho td-table nên không có gì để in phía server (dsuite K-TABLE-1).

## 0.122.0

### Thêm
- Property callback gọi đồng bộ ngay **trước** event của kit, nên capture listener ở `document` của script khác trên trang không chặn được việc app nhận giá trị: `td-slider` `onInput` / `onChange` (number), `td-choice-group` `onChange` (một lần trước cặp `input` + `change`), `td-input-field` `onInput` / `onChange` (mọi `type`), `td-toggle` / `td-checkbox` `onChange(checked)` (`controlled`: trạng thái được yêu cầu). Mặc định `null`; không phải function → `null`; callback ném lỗi → `console.error`, event vẫn phát; thay đổi bằng code không gọi. Event không đổi. Helper chung `src/utils/safe-call.js` (td-dropdown dùng chung). Giới hạn (event gốc của trình duyệt vẫn chặn được, script cùng realm vá được kit): [docs/guides/security.md](docs/guides/security.md#callback-gọi-trước-event-trang-chặn-event-của-kit) (afamily-prj).

## 0.121.0

### Thêm
- `td-dropdown` chọn nơi gắn menu: attribute `portal="local"` (menu vào shadow root chứa dropdown; không ở trong shadow root thì vẫn `<body>`) và property `portalRoot` (Element hoặc ShadowRoot đang gắn vào trang, ưu tiên hơn attribute; giá trị khác thì cảnh báo một lần rồi bỏ qua). Click / chạm ngoài, bàn phím, focus chạy được cả với closed shadow root; host và menu có thể ở hai root khác nhau. Vị trí bù cho tổ tiên có transform / scale (cả animation scale của modal); theme theo scope. Đây là cô lập DOM, không phải ranh giới bảo mật: cần cô lập thật thì chạy trong isolated world. Helper chung `src/utils/portal.js` (`resolvePortalRoot`) để các popup khác dùng sau. Không có attribute / property: như cũ (afamily-prj).

## 0.120.0

### Thêm
- `focal-optional` / `focalPointOptional` giờ dùng được ở chế độ focal (`crop-mode="focal"`, `mode="focal"`): không tự đặt điểm giữa, điểm trọng tâm có thể để trống (null, dấu giữa mờ), đặt bằng chuột / chạm hoặc phím, "Dùng giữa ảnh" xoá điểm (`focal-change` source `'clear'`, giữ focus), "Đặt lại" về giá trị ban đầu; kết quả luôn `crop: null`. Field `crop-mode="focal"` + `focal-optional` không cần `focal-point`. Bật / tắt cờ lúc chạy chỉ đổi điểm giữa tự đặt, không đụng điểm người dùng hoặc site đặt. Không có cờ: chế độ focal giữ nguyên như cũ (dcms2 K1).

## 0.119.0

### Thêm
- Crop mở lại khung đã lưu: `TdMediaPicker.open({ crop: { initial } })` nhận `{normalized}` hoặc `{x, y, width, height}` (0..1); `crop.focalPoint` giờ cũng gieo điểm trọng tâm ở chế độ box / pan (cần `allowFocalPoint`). Chỉ áp cho đúng ảnh được chọn sẵn; chọn ảnh khác thì khung về mặc định. `td-media-field` chuyển `crop` / `focal` của nó sang picker; mở lại mà không đổi thì không phát sự kiện.
- Điểm trọng tâm tuỳ chọn: `crop.focalPointOptional`, option dialog `focalPointOptional`, attribute `focal-optional` trên `td-cropper` và `td-media-field` (box / pan + công cụ trọng tâm; chế độ focal bỏ qua). Chưa đặt thì hiện dấu mờ ở giữa, `focalPoint` vẫn là null; phím trọng tâm đầu tiên bắt đầu từ giữa; nút "Dùng giữa ảnh" (`TdCropper.labels.focalClear`) thay nút bật / tắt, phát `focal-change {focalPoint: null, source: 'clear'}`; "Đặt lại" trả về giá trị ban đầu.
- Tỉ lệ theo từng lần mở: `crop.presets: [{label, ratio}]` + `crop.ratioLabel` (cũng là option dialog), attribute field `crop-presets` (JSON) và `crop-ratio-label`. Tỉ lệ khoá cực đoan (14:1, 28:2, 64:9, 9:16) chạy đúng.
- `crop.output: 'new-asset'` (attribute field `crop-output`): "Áp dụng" gọi `adapter.createCropDerivative({ sourceAssetId, crop: { normalized }, focalPoint, signal })` trong cổng áp dụng (bận, Esc / × huỷ signal, lỗi giữ hộp và cho thử lại với `err.userMessage` hoặc `cropDerivativeError`). Ảnh mới chỉ thay ảnh gốc khi cả bước tạo lẫn `beforeApply` đều qua; `usage = { altText, crop: null, focalPoint: null, derivedFromAssetId }`. Thiếu method hoặc chế độ focal → cảnh báo một lần, dùng `'metadata'`. Nhãn mới `cropDerivativeBusy`, `cropDerivativeError`.

## 0.118.1

### Sửa
- Media picker `cardMeta: 'relative'` mặc định dùng chữ tiếng Việt: "174 KB · 5 phút trước", "3 ngày trước", "2 năm trước". `relativeTime` là `'{n} {unit} trước'`, `relativeUnits` là giây / phút / giờ / ngày / tuần / tháng / năm (helper `relativeTime` trong `media-picker-core` cùng mặc định). Site vẫn ghi đè được bằng `messages` hoặc `TdMediaPicker.labels`.

## 0.118.0

### Thêm
- `TdMenu` menu con một tầng: item có `items: [...]` thành mục cha (mũi tên `›` cuối dòng, `aria-haspopup="menu"` +
  `aria-expanded`). Máy tính: rê chuột mở sau 120ms bên cạnh mục cha (bên phải nếu đủ chỗ, không thì bên trái, mục đầu
  thẳng hàng mục cha), có tam giác an toàn khi kéo chéo; click cũng mở. Phím: ArrowRight / Enter / Space mở và vào mục
  con đầu, ArrowLeft / Escape về mục cha, Escape lần nữa đóng hết; focus bàn phím sang mục gốc khác thì menu con đóng.
  Cảm ứng hoặc màn dưới 480px: danh sách con thay tại chỗ, dòng đầu "‹ {tên mục cha}" để quay lại. Chọn mục con chạy
  handler và đóng cả cây (`'select'`), click ra ngoài đóng mọi tầng. Mục con lồng thêm `items` bị bỏ qua kèm cảnh báo
  (một tầng theo Apple HIG / Windows UX). Nhãn mới `TdMenu.labels.back`. ADR 0046.
- `TdMediaPicker` `cardMeta`: `'absolute'` (mặc định, như cũ) | `'relative'` (`174 KB · 5m trước`, một dòng) | hàm
  `(asset, ctx) => string` (ctx có `formatSize`, `formatShortSize`, `formatDate`, `formatRelative`, `now`). Nhãn mới
  `relativeTime`, `relativeUnits`. `nameLines: 1 | 2 | 3` kẹp tên file. Khung chi tiết giữ ngày tuyệt đối.

## 0.117.0

### Thêm
- `td-chip-input` `allow-create` + `create-label`: gõ tự do + Enter vẫn ra chip chữ như cũ, kèm một dòng hành động ghim
  cuối danh sách (sau dòng "Thêm “…”"). Chọn dòng đó (click, hoặc mũi tên tới rồi Enter) chỉ phát event `create`
  `{ query }` (cùng event 0.87.0): không thêm chip, không gọi hook `create(text)`, không phát `change`. App tạo bản ghi
  rồi `addItem({ value, label })`. Mọi `{text}` trong `create-label` được thay bằng chữ đang gõ (cũng áp cho
  `selection-only` khi nhãn có `{text}`). Dòng ẩn khi ô trống, chữ trùng (không phân biệt dấu / hoa thường) label hoặc
  value của một option / chip đã chọn, hoặc ô đã đầy.
- `TdMediaPicker` `selection.minSize: { width?, height? }` (theo từng lần `open()`): ảnh nhỏ hơn vẫn hiện, vẫn mở xem
  chi tiết, nhưng không chọn được, có dòng lý do (`labels.sizeTooSmall`, `sizeTooSmallWidth`, `sizeTooSmallHeight`);
  ảnh không rõ kích thước cũng bị khoá (`labels.sizeUnknown`). Bước cắt: nút Áp dụng tắt khi vùng cắt nhỏ hơn mức tối
  thiểu. Ảnh đã chọn mà dữ liệu mới không còn đạt thì bị bỏ chọn. Server vẫn phải tự kiểm lại.
- `TdMediaPicker` `beforeApply(selection, { signal })` (open / configureDefaults): cửa kiểm tra bất đồng bộ trước khi
  picker trả kết quả, chạy sau bước cắt. `false` → giữ picker, hiện `labels.applyRejected`; throw `{ userMessage }` →
  hiện câu đó; lỗi khác → `labels.applyFailed`; `AbortError` → im lặng. Trong lúc chờ nút bận, picker khoá, Đóng / Quay
  lại huỷ `signal`; `confirm` chỉ phát khi qua cửa.

### Sửa
- `td-datetime-picker` `clearable` (không `editable`): lúc nút xoá đang ẩn, icon lịch về lề chuẩn 14px thay vì chừa chỗ
  cho nút xoá (trình duyệt không có `:has()` giữ như cũ).

## 0.116.0

### Thêm
- **td embed** (ADR 0045, [guide](docs/guides/embed.md)): `@dazzxq/td-components/embed` → `dist/embed/td-embed.js`, một
  module ES tự chứa (CSS + icon subset bên trong, không fetch gì) cho panel chèn vào trang của bên thứ ba (userscript).
  `mountTdEmbed(host, { theme })` mở shadow root open với scoped custom element registry riêng (giữ tên `td-button`,
  `td-input-field`, `td-alert`, không đụng registry của trang), trả về `{ root, shadowRoot, registry, create(tag),
  setTheme, unmount }`. Lỗi là `TdEmbedError` có `code` (`bad-host`, `unsupported`, `host-has-shadow`,
  `already-mounted`, `bad-theme`), kiểm tra hết trước khi đụng host. CSS cô lập khỏi CSS tác giả của trang: `:root` →
  wrapper nội bộ, `rem` theo `--td-embed-rem` (16px), custom property không khai báo bị đặt `initial`. Kèm
  `registerIcons()`, `TD_EMBED_BUILD`. Mức sàn của embed: Chrome/Edge 146, Safari 26.4, Firefox 159 (thấp hơn thì
  `unsupported`). Mức sàn light DOM không đổi.
- `<select class="td-native-select">`: select gốc có style kit, dùng độc lập (lúc disabled không bị trình duyệt làm mờ, màu theo token disabled) (CSS tách sang `native-select.css`, dùng
  chung với `td-dropdown`).

### Đổi (nội bộ, light DOM giữ hành vi)
- Component đăng ký qua `defineElement()`; bundle embed tắt auto-define toàn cục.
- Focus đọc theo root (`getRootNode().activeElement`), trạng thái nhấn tìm control qua `composedPath()`, `submit` nghe
  trên root node, để kit chạy đúng trong shadow root.

## 0.115.0

### Thêm
- `<td-input-field type="password" revealable>`: nút con mắt ở cuối ô hiện / ẩn mật khẩu (đổi `type` của input tại
  chỗ, giữ focus + con trỏ khi bấm bằng chuột / chạm; nút là một điểm dừng Tab). `aria-pressed`, nhãn "Hiện mật khẩu" /
  "Ẩn mật khẩu" (`messages.reveal` / `conceal`), icon `eye` / `eye-off`. Property `revealable`, getter `revealed`,
  `reveal()` / `conceal()` / `toggleReveal()`, sự kiện `td-reveal` (`detail.revealed`). Tự ẩn lại khi form gửi bằng sự
  kiện `submit` (nút submit, Enter, `requestSubmit()`), reset, `pagehide`, gỡ khỏi trang, disabled, hoặc khi bỏ
  `revealable` / đổi khỏi `type="password"`. `form.submit()` và gửi AJAX không có sự kiện `submit`: gọi `conceal()` trước.
  PHP `td_field(…, ['revealable' => true])` (element mode, SSR được nhận nguyên). Không có `revealable` thì markup không
  đổi. Yêu cầu của dsuite (15/11), dcms2 dùng cho đăng nhập / OTP / 2FA.

## 0.114.1

### Sửa
- Modal / bottom sheet dưới 720px (không `fullViewport`): nút footer dồn về cuối như trên màn rộng thay vì chia đều bề rộng
  (`flex: 1 1 0`, từ 0.36.0). Nút ghost không có nền và viên nút không giãn theo phần chia, nên footer kiểu "Xoá lọc" +
  "Áp dụng" của sheet Bộ lọc media picker (và các sheet khác) trông lệch. Owner báo 15/11.

## 0.114.0

dsuite 14/11 (album lightbox toàn màn hình + panel thông tin ảnh). Plan v0.114.0-lightbox-fill-sheet.md (đã xoá; xem git history).

### Thêm
- `TdLightbox.open(items, { fit: 'fill' })` (mặc định `'contain'`, không đổi): ảnh (cả ảnh nhỏ) phóng tới lớn nhất trong vùng
  ảnh còn lại (trừ toolbar / filmstrip / rail / cột panel / sheet), giữ tỉ lệ; hộp ảnh = nội dung ảnh nên zoom / kéo /
  bấm nền để đóng giữ nguyên. Chỉ áp cho slide ảnh (video / provider / lỗi như contain). Ảnh độ phân giải thấp sẽ mờ khi
  phóng. `bind()` nhận `fit` như option.
- `item.width` / `item.height` (và `data-*-lightbox-width/height` cho `bind()`): đặt khung trước khi ảnh tải xong ở fill.
- `sheet: 'stack'` (mặc định `'overlay'`): dưới 1024px, có panel → panel nằm dưới ảnh trong dòng chảy, ảnh co lại, panel
  cuộn riêng, không che ảnh; mở thì ảnh còn ít nhất `--td-lb-stack-image-min` (mặc định `40dvh`).
- Handle `setSheet(open)` + getter `sheetOpen` (cả overlay lẫn stack), ví dụ nút toolbar "Thông tin ảnh" trên điện thoại.
- Token `--td-lb-stack-image-min`. Story `FillAlbum`.

## 0.113.0

**Chế độ chỉ chọn điểm trọng tâm: `crop.mode = 'focal'` / `crop-mode="focal"`** (dcms2 13/11, owner dcms2 bỏ cắt tay).
Người dùng chỉ đặt một điểm, kết quả luôn `crop = null` + `focalPoint`; site tự cắt ở server theo điểm đó. Plan:
plan v0.113.0-focal-only-mode.md (đã xoá; xem git history).

- `<td-cropper mode="focal">`: không khung, không tỉ lệ, không zoom, không nút bật / tắt điểm; điểm luôn bật (mặc định
  giữa ảnh, không phát `focal-change` cho giá trị mặc định); nhấn / chạm bất kỳ đâu trên ảnh đặt điểm và kéo tiếp trong
  cùng cử chỉ; phím mũi tên trên marker; "Đặt lại" về điểm vào. `crop` / `aspect-ratio` / `shape` bị bỏ qua,
  `getResult().crop` luôn `null`. Con lăn cuộn trang (không có gì để zoom); nhấn ngoài ảnh kẹp điểm về mép gần nhất.
- `openCropDialog({ mode: 'focal', focalPoint })`: tiêu đề nhãn `focalTitle` "Chọn điểm trọng tâm", "Áp dụng" chỉ cần
  ảnh sẵn sàng, kết quả `{ status: 'applied', crop: null, focalPoint, changed }`.
- Picker `crop: { mode: 'focal', focalPoint? }`: tự bật bước chọn điểm (không cần `enabled`; `enabled: false` vẫn tắt),
  ép `allowFocalPoint`, bỏ tỉ lệ / hình; `focalPoint` là điểm bắt đầu (mở lại từ giá trị hiện có); `usage.crop` luôn
  `null`. Luật `multiple` ⇒ bỏ bước cắt giữ nguyên.
- `<td-media-field>` / `<td-media-gallery>` `crop-mode="focal"` (+ PHP `crop_mode => 'focal'`): nút "Điểm trọng tâm"
  (`focalEdit`), hộp chọn điểm `focalTitle`, `[focal]` tự bật (không cần `focal-point`), `[crop]` luôn `null`, xem
  trước không áp crop. Attribute `crop` / `items[].crop` bị bỏ qua nhưng không bị xoá (đổi về `box` thấy lại).
- `box` / `pan` không đổi (baseline CSP cũ giữ nguyên từng byte). Ma trận CSP thêm `td-cropper.focal`,
  `td-media-field.focal`. Bảng parity JS = PHP `CROP_MODE_CASES` thêm `focal`.
- Sửa flake WebKit "ResizeObserver loop completed with undelivered notifications" (td-v110 loadMore): callback RO của
  `value-title.js` (dropdown trong thanh công cụ picker) đọc `scrollWidth` ngay trong lượt giao, ép layout làm lưới ảnh
  đổi cỡ; giờ kiểm ở frame sau.

## 0.112.0

**`td-media-field` / `td-media-gallery`: ảnh xem trước đi qua thumb loader (ngân sách WAF chung, không còn ảnh vỡ)**
(owner + dsuite + dcms2 + dwp 13/11). Nối tiếp 0.111: picker đã chạy theo nhịp, nhưng field và gallery vẫn tải ảnh thẳng
nên một form nhiều gallery vẫn có thể chạm luật WAF của CDN ảnh.

- Ảnh xem trước của field (nút mở `__open`) và gallery (`__media`) được nhận quản lý sau bước kiểm SSR: markup và helper
  PHP giữ nguyên (`src` + `loading="lazy"`), JS gắn `data-td-managed-img` / `data-td-thumb-cell`, rồi broker của host ảnh
  xếp lượt, thử lại khi lỗi, ô lỗi hiện khung thay cho icon vỡ. Mỗi instance một loader; ảnh bị thay (đổi ảnh, chọn từ
  picker, xoá, sắp xếp, gán `items`) được trả slot ngay.
- Property mới `thumbLoader` trên cả hai: mặc định bật; `false` → như 0.111; object → `configureThumbBudget` (vd
  `{ budgetKey: 'cdn', wafBudget: { limit: 2000 } }`). Gán được trước khi định nghĩa element; đổi khi đang chạy thì áp ngay.
- Tháo khỏi DOM / tắt loader: loader dừng trước (huỷ ảnh đang tải), rồi ảnh trở lại đúng markup gốc, nên gắn lại vẫn bind
  tại chỗ (không vẽ lại).
- Crop preview đọc kích thước ảnh từ sự kiện `load` của chính ảnh được quản lý, ảnh ở xa tải xong vẫn ra đúng khung crop.
- `thumb-loader`: ảnh không có layout box (`display: none` ở chính nó hoặc tổ tiên: tab, thẻ ẩn) tính là ở xa, hiện ra
  mới tải (dsuite).
- CSS trạng thái thumb (hiện dần, shimmer, khung lỗi, reduced motion) tách thành `components/thumb.css` dùng chung cho
  picker / field / gallery. Baseline CSP field / gallery chụp lại (chỉ thêm `transition: opacity` của ảnh).
- Test site đọc `img.src` của field / gallery: ảnh ở xa giữ URL trong `data-td-src` tới khi tới lượt.

## 0.111.0

**`td-media-picker`: bộ tải thumbnail có ngân sách theo luật WAF, không còn ảnh vỡ; skeleton lấp kín khung** (owner +
dsuite + dcms2 + dwp 13/11). Cuộn picker một lúc là chạm rate limit Cloudflare của CDN ảnh (đếm cả HIT, theo IP), rồi
storefront cũng bị chặn 10 s; ảnh lỗi để lại icon vỡ.

- Module mới `@dazzxq/td-components/thumb-loader` (`createThumbLoader`, `configureThumbBudget`, `getThumbBudget`, cũng có
  ở barrel): port cơ chế đang chạy ở dwp rồi cải tiến. Một broker chung cả trang cho mỗi host ảnh; mỗi lưới một loader.
  - Chỉ tải quanh khung nhìn (vùng đệm 300–600 px theo chiều cao khung), chờ 120 ms chỉ khi cuộn nhanh.
  - Ưu tiên: đang thấy > người dùng mở > phía trước theo hướng cuộn > còn lại; giữ 2 luồng cho ảnh đang thấy.
  - Nhịp từ `wafBudget { limit, windowSeconds }`: 40 % ngưỡng, tối đa `maxRate` 30/s, burst 6, 6 luồng; Save-Data / 2g
    chậm hơn.
  - Lỗi: gỡ `src` ngay (không icon vỡ), tự thử lại, tối đa 3 lần mỗi ảnh mỗi phiên trang; nhiều ảnh lỗi cùng lúc → dừng
    12 s, thử 2 ảnh canary, lỗi tiếp thì 24 / 48 / 60 s; mỗi lần chặn nhịp giảm một nửa rồi hồi dần. Cổng chặn chia sẻ
    giữa các tab cùng origin.
  - Ảnh SSR: giữ ảnh LCP / eager, nhận quản lý ảnh có sẵn (`data-td-managed-img`), cứu cả ảnh đã lỗi trước khi JS chạy;
    `observe(root)` cho phần "Xem thêm", `swap()` cho ảnh đổi theo màu. Không đụng `el.style`.
  - Giới hạn an toàn: ảnh chờ quá 20 s tính là lỗi (host treo không giữ hết luồng); `srcset` quá 16 384 ký tự hoặc 16
    candidate bị bỏ; ảnh thử của `swap()` giữ `referrerpolicy` / `crossorigin` của ảnh đích.
  - `sharedWindow` (cộng sổ giữa các tab và trang trước) mặc định **tắt**: harness `test/perf/thumb-loader-sim.mjs` không
    thấy lợi ở 750 / 2000 và thấy tải chậm hơn với 2 tab.
- Picker dùng bộ tải mặc định: thumbnail, ảnh bìa collection, ảnh xem trước ở panel chi tiết. Ô chờ có shimmer, ảnh hiện
  dần 150 ms, ảnh hỏng hẳn để icon mờ; giảm chuyển động thì tắt hiệu ứng. `thumbLoader: false` quay về `src` +
  `loading=lazy` như cũ; `thumbLoader: { wafBudget, maxRate, sharedWindow }` cấu hình broker. Bị chặn thì toast
  `labels.thumbGate` ("Bạn thao tác quá nhanh, chờ một chút nhé"); hook `onThumbGate(info)` trả `false` để tắt toast.
  "Thử lại" và mở lại picker thử lại các ảnh đã hỏng.
- Skeleton lúc tải lấp kín khung (số cột × số hàng thấy + 1, tối đa bằng page size); trước là 30 thẻ cố định hoặc 2 hàng.
- **Lưu ý cho test của site:** thumbnail trong picker không còn `src` ngay khi render; chờ class `is-thumb-loaded` trên ô
  (`[data-td-thumb-cell]`) hoặc tắt bằng `thumbLoader: false`.

## 0.110.0

**`td-media-picker`: cuộn để tải thêm, `pageSize: 'auto'`, đếm theo bộ lọc, nút icon ở panel chi tiết** (owner + dsuite 13/11).
Trên màn to lưới chỉ có vài hàng rồi trống phía dưới; giờ có thể cuộn liên tục.

- `loadMore` (opt-in, mặc định `false` = như cũ): `true` hoặc `{ trigger: 'auto' | 'button', maxItems }`. Trang kế nối vào
  lưới, lưới tự cuộn; gần đáy tự tải (một IntersectionObserver), luôn có nút "Tải thêm" cho bàn phím. Quá `maxItems`
  (mặc định 600) thì ngừng tự tải, chỉ còn nút. Lỗi khi nối giữ thẻ cũ + "Thử lại". Đổi tìm kiếm / bộ lọc hủy request đang
  nối và về đầu. Xoá / lưu không tải lại danh sách (giữ vị trí cuộn). `pagination` vẫn là transport của adapter.
- Số đếm gọn ở header thay ‹ ›: `48/312` (tên truy cập "Đã tải 48 trên 312 media"); `total` là con số adapter trả cho
  chính request đó, nên **theo bộ lọc**. Adapter nên trả `total` đã lọc ở cả transport cursor.
- `pageSize: 'auto'` + `maxPageSize` (mặc định 72): số cột × số hàng vừa khung + 1, bội số của số cột, tính một lần mỗi
  lần reset; `maxPageSize` luôn thắng.
- Hiệu năng: thẻ `content-visibility: auto` (thẻ ngoài khung không layout / paint), nối bằng một fragment, ảnh lazy.
- Panel chi tiết: "Tải về" và "Xoá" thành `td-action-button` chỉ icon (nhãn = tooltip + tên truy cập, Xoá tone danger),
  Copy vốn chỉ icon, "Lưu" giữ chữ ở cuối hàng. Bỏ menu "Thêm" (key `detailMore` giữ, không dùng).
- **Breaking (giao diện):** test / CSS của site bám `.td-media-picker__detail-more` hoặc bấm nút Tải về / Xoá theo chữ cần
  đổi sang `.td-media-picker__download button` / `.td-media-picker__delete button`.

## 0.109.1

**`td-media-picker`: nút ‹ › phân trang cursor giống hệt nút ‹ › của `td-pagination`** (dsuite 13/11). Trước là nút
secondary vuông bo góc, lệch với điều khiển trang của bảng. Giờ tròn, cỡ `--td-pagination-item-size`, viền
`--td-control-border`, nền trong, hover / nhấn / focus / disabled (mờ 0.45) như `.td-pagination__nav`; forced colours
như pagination. Vẫn là `<td-button>` (giữ `loading` single-flight, `disabled` native, `aria-label` "Trang trước" / "Trang
sau"); chỉ CSS, không đổi API. Chế độ `pages` đã dùng `td-pagination` thật nên vốn tròn. Test so computed style với
`td-pagination` thật trên 3 engine.

- Tooling: Storybook 8.6 → 10.6 (`addon-essentials` bỏ, đã vào core; giữ `addon-a11y`), Vite 6.4 → 8.3. Chỉ dev deps, không đổi gì cho consumer.

- Test: `td-v082` swatch value-title test polls for the ellipsis title instead of a fixed 80 ms wait (WebKit CI flake). No product change.

## 0.109.0

- **td-otp-input: tự gửi khi nhập đủ mã, mặc định bật** (yêu cầu dsuite). Sau `complete` (gõ / dán / tự điền), không bị
  chặn: ô trong form → `form.requestSubmit()`; trong TdModal → bấm nút footer `[data-td-default]`, không có thì nút
  `.td-btn--primary` duy nhất (disabled / `aria-busy` → bỏ qua; không có / nhiều primary → không bấm); ngoài ra không làm
  gì. Tắt: attribute `no-auto-submit` (property `noAutoSubmit`), hoặc `e.preventDefault()` trong listener `complete` (event
  giờ cancelable), hoặc ô disabled / readonly. Gán `value` bằng code không bao giờ gửi. Docs: otp-input.md mục 2b.
- **Breaking (hành vi):** site đang tự `requestSubmit()` / bấm nút trong listener `complete` sẽ gửi hai lần → bỏ listener
  đó, hoặc thêm `no-auto-submit`. Chỉ dsuite đang dùng td-otp-input.

## 0.108.0

- **td-dropdown: tìm phía server** (yêu cầu dsuite). Property `search(query, { signal }) => Promise<option[]>` (bật
  tuỳ chọn; không gán = y như cũ) + attribute `min-chars` (mặc định 1) và `search-delay` (mặc định 250 ms): debounce,
  huỷ request cũ (AbortSignal), bỏ kết quả về muộn. Có `search` thì không lọc cục bộ: danh sách = kết quả server đúng
  thứ tự trả về (không nhóm). Trạng thái dưới ngưỡng (gợi ý gõ thêm, danh sách gốc của site nếu có), đang tìm (sau
  400 ms), rỗng, lỗi + thử lại (nút / Enter) qua dòng `role=status` có sẵn; event `search-error` { query, error }. Chạy
  với action mode + keep-open (chọn không đóng, giữ query + kết quả; đặt `item.disabled = true` trong `onPick` thì dòng
  mờ ngay). Chuỗi mới `searchMinChars`, `searching`, `searchError`. `search` luôn hiện ô tìm (kể cả
  `searchable="false"`).

## 0.107.0

- **td-tooltip: xuống dòng chủ động** (yêu cầu dsuite). `&#10;` trong `data-tooltip` / `data-dwp-tooltip` (`\n` trong
  JS) giờ xuống dòng thật: token mới `--td-tooltip-white-space` (mặc định `pre-line`; `normal` = như cũ). Chữ không có
  xuống dòng hiện y như trước. Khoảng trắng đầu/cuối chữ bị bỏ. Chữ nhiều dòng căn đầu dòng (chip có `data-multiline`,
  token `--td-tooltip-multiline-align: start`); `data-tooltip-align` trên trigger vẫn thắng. Vẫn chỉ nhận chữ
  (`textContent`), tên truy cập không đổi.

## 0.106.0

**Media picker: lưới đủ hàng + toast báo tệp trùng** (yêu cầu dsuite 10/11; plan v0.106.0-media-picker-grid-dedupe.md (đã xoá; xem git history)). Mặc định không đổi.

- Option `columns: 'fixed'` (mặc định `'auto'`): số cột trong 8/6/4/3/2/1 theo bề rộng vùng kết quả, thẻ ≥
  `--td-media-picker-fixed-card-min` (token mới, `135px`), cột đều; `pageSize: 24` → mọi trang trừ trang cuối đủ hàng.
  Skeleton = số cột × 2 (cũ: 30). `data-cols` + `--td-media-picker-cols` trên `.td-media-picker`.
- Toast cuối lô tải lên (thả vào lưới, picker đóng, hộp thoại) đếm riêng tệp mới / tệp trùng (`exact-reused`) / trùng
  trong cùng lô và kê ≤ 5 tên trùng. Chuỗi mới: `uploadDoneReused`, `uploadAllReused`, `uploadReusedInBatch`,
  `uploadReusedNames`, `uploadReusedMore`. Không có trùng → `uploadDone` cũ.

## 0.105.0

**Avatar `.td-avatar` thuần CSS + helper** (owner 08/11; plan v0.105.0-avatar.md (đã xoá; xem git history)). Thêm mới.

- `.td-avatar` (ảnh tròn 40px, vòng kép), `--xs` 22 / `--sm` 32 / `--lg` 96, `--empty` (chữ cái đầu hoặc `.td-icon`,
  căn giữa sẵn). Hình mặc định = `.td-avatar` của 135 (135 xoá khối riêng trong `base.css` là xong).
- Token `--td-avatar-size` (+ `-xs/-sm/-lg`), `--td-avatar-font-size` (+ cỡ), `-font-family`, `-font-weight`, `-bg`,
  `-fg`, `-ring-width`, `-ring-gap-width`, `-ring-gap`, `-ring-color`; `--td-avatar-ring: none` bỏ vòng (dwp).
- Cỡ không bị reset `img { max-width: 100%; height: auto }` của site bóp / kéo méo (`!important` trong layer cho
  `inline-size`, `block-size`, `max-inline-size`).
- PHP `td_avatar($src, $name, $size)` + JS `tdAvatar(src, name, size)` (`@dazzxq/td-components/avatar`, có trong entry
  gốc): ảnh qua bộ lọc URL của card, không có ảnh → chữ cái đầu viết hoa (`?` khi rỗng); PHP không cần `mbstring` /
  `intl` (tiếng Việt vẫn đúng).
- Docs `docs/components/avatar.md` (công thức chuyển cho 135 + dwp).

## 0.104.0

**Icon tô đặc (filled) song song icon nét** (yêu cầu owner 08/11). Thêm mới, icon cũ không đổi.

- 15 icon tô đặc `<tên>-filled` do kit tự tô từ hình Lucide (owner duyệt hình): `chart-no-axes-column`, `eye`, `clock`,
  `circle-check`, `circle-pause`, `save`, `corner-right-down`, `trash`, `home`, `flame`, `calendar-days`, `phone`,
  `phone-off`, `user-plus`, `user-minus`. Mỗi bản là một `<path>` tô đặc (không mask, không đổi bộ lọc SVG / CSP).
- 4 icon nét mới: `chart-no-axes-column`, `circle-check`, `calendar-days`, `phone-off`. Kit có **241** icon.
- `variant: 'filled'`: `tdIcon(name, { variant })`, `<td-icon variant="filled">`, slot `data-td-icon-variant`, PHP
  `td_icon($name, $size, $label, 'filled')` / `Td::icon(..., $class, 'filled')`. Không có bản tô đặc → bản nét.
- Công cụ dev `scripts/filled-icons/` (`design.json` + `flatten.py`, cần picosvg, không vào package).

## 0.103.0

**Chuẩn hoá icon giữa các app: +30 icon chung** (yêu cầu dcms2 owner 08/11). Thêm mới, không đổi icon cũ.

- Kit sở hữu mọi icon nét chung mà dsuite / dcms2 từng tự đăng ký (`ds-*`): `battery-full`, `calculator`, `chart-pie`,
  `circle-small`, `clipboard-list`, `code-xml`, `corner-right-down`, `cpu`, `credit-card`, `gift`, `hard-drive`,
  `heading-2`, `heading-3`, `layout-grid`, `map-pin`, `move`, `package-check`, `package-x`, `pause`, `percent`, `plug`,
  `printer`, `redo-2`, `remove-formatting`, `settings-2`, `shield-check`, `shopping-cart`, `ticket-percent`, `truck`,
  `wallet`. Hình Lucide 1.70.0 (tên kit = tên Lucide), có nhãn + từ khoá cho `td-icon-picker`. Kit giờ có 222 icon.
- 31 icon `ds-*` khác của dsuite đã trùng icon có sẵn (vd `ds-chart-column` → `chart`, `ds-home` → `home`,
  `ds-square-pen` → `edit`). Bảng đầy đủ `tên app → id kit`: plan v0.103.0-icon-standardization.md (đã xoá; xem git history).
- Glyph tô đặc gốc Font Awesome (`ds-fa-*`, `ds-flame`) giữ ở app: kit chỉ có icon nét.

## 0.102.0

**Modal toàn màn hình có chuyển động như modal thường** (yêu cầu dcms2 08/11). Đổi hành vi mặc định + thêm option.

- `TdModal.show({ fullViewport: true })` trước chỉ mờ dần (`--td-modal-enter-from: none` cứng trong modal.css), lệch
  với mọi modal khác. Giờ từ 720px dialog phóng từ `scale(0.95)` + mờ dần với cùng token thời gian và lò xo
  (`--td-modal-enter-*`, `--td-modal-fade-*`, `--td-modal-exit-*`); dưới 720px trượt từ dưới lên như sheet (không vượt),
  đúng kiểu media picker đã có từ 0.62.0. `prefers-reduced-motion: reduce` vẫn chỉ mờ dần. Site đặt
  `:root { --td-modal-enter-from: none }` thì modal toàn màn hình cũng theo (từ 720px).
- Option mới `motion: 'fade'` (class `td-modal--fade`): một modal chỉ mờ dần ở mọi bề rộng, kể cả sheet điện thoại.
  Giá trị khác = chuyển động mặc định; hộp thoại Promise bỏ qua. Giữ kiểu cũ cho cả site:
  `.td-modal--viewport .td-modal__dialog { --td-modal-enter-from: none; }`.
- Media picker không đổi (luật riêng `--td-media-picker-enter-from` / `-sheet-from` vẫn thắng); cropper không đổi.

## 0.101.0

**4 icon phím bổ trợ** (yêu cầu dcms2 08/11, danh sách phím tắt của trình soạn bài). Thêm mới.

- `key-command` (⌘), `key-control` (⌃), `key-shift` (⇧), `key-option` (⌥ Option / Alt): hình Lucide
  (`lucide-static` 1.70.0), cùng lưới 24 và nét như các icon khác; dùng qua `tdIcon()`, `<td-icon>`, slot icon và
  `td_icon()` PHP; có nhãn + từ khoá tìm kiếm cho `td-icon-picker`. Alias theo tên Lucide: `command`, `option`,
  `arrow-big-up` (`chevron-up` đã là `up`). Kit giờ có 192 icon.

## 0.100.0

**Bản dọn việc tồn: dropzone SSR, kiểm thử "Bây giờ" ngoài min–max, nâng dev deps** (plan v0.100.0-batch.md (đã xoá; xem git history)).
Thêm mới, không đổi hành vi cũ.

- **Dropzone SSR (ADR 0012, contract `dropzone@1`):** helper PHP mới `td_dropzone($name, $o)`. Mặc định in
  `<input type="file">` native có label / hint, chạy được không cần JS. `['element' => true]` hoặc
  `Td::configure(..., ['ssr_elements' => true])` in `<td-dropzone>` với đúng markup của component. Trước khi JS nạp, ô
  file native hiện ra, bấm và dùng bàn phím được, gửi form và `required` chạy bình thường. Khi component nâng cấp:
  giữ nguyên node input, file người dùng đã chọn vào hàng đợi lặng lẽ (không phát `input` / `change` / `files-change`),
  mỗi file đúng một mục trong FormData, giữ focus. Markup lệch thì render an toàn và vẫn giữ file. Tuỳ chọn: `id`,
  `label`, `hint`, `accept`, `accept_label`, `multiple`, `max_size`, `max_files`, `prompt_title`, `prompt_text`,
  `hint_style`, `disabled`, `required`, `aria_label`, `preview`. Kiểm tra file phía trình duyệt chỉ là UX, server vẫn
  phải kiểm.
- **"Bây giờ" khi hôm nay nằm ngoài min–max** (`td-datetime-picker`, `td-datetime-range`): đã đúng sẵn (báo lỗi ngay,
  "Chọn" bị chặn, không phát `change`); thêm test 3 engine, đóng mục theo dõi từ v0.61.
- **Kiểm thử:** sửa fixture responsive bị tràn ngang ở 393px trên WebKit macOS (lỗi của fixture, không phải component).
- **Dev deps:** `@web/test-runner` 1.0 (cần Node 22 khi chạy test), `@web/test-runner-playwright` 1.0 (playwright giữ 1.60, bản runner này ghim), `esbuild` 0.28 (engine
  rich-text build lại), `@tailwindcss/cli` 4.3.5, `prosemirror-transform` 1.12.5 / `prosemirror-view` 1.42.9 (vào
  engine rich-text), `npm audit fix`. Giữ Storybook 8.x và Vite 6 (Storybook 8.6 chưa hỗ trợ Vite mới hơn).

## 0.99.0

**`<td-tabs>` khoá từng thẻ + sửa dải thanh cuộn khi site tự đặt `scrollbar-gutter: stable`** (yêu cầu + báo lỗi của
dsuite 07/11; plan v0.99.0-tabs-disabled.md (đã xoá; xem git history)). Thêm mới, thẻ không khoá giữ nguyên hành vi cũ.

- Thẻ `{ disabled: true, disabledReason: '…' }` (chỉ `=== true` mới khoá; lý do là text, cắt gọn, tối đa 200 ký tự,
  thành `title` native). Thẻ khoá có `aria-disabled="true"` (không dùng `disabled` native), vẫn focus được và phím mũi
  tên vẫn tới. Click / Enter / Space không chọn thẻ, không hiện panel, mà phát `tab-blocked` `{ tabId, reason }`
  (bubbles, không cancelable) để site tự báo (toast, gợi ý). `activation="auto"`: mũi tên tới thẻ khoá chỉ focus.
- `active-tab` / `setActiveTab()` trỏ vào thẻ khoá bị bỏ qua; không có thẻ hợp lệ thì chọn thẻ mở đầu tiên, khoá hết
  thì không chọn thẻ nào. Thẻ đang mở bị khoá lúc chạy → lặng lẽ chuyển sang thẻ mở đầu tiên (không phát `tab-change`).
- Chế độ link: thẻ khoá là `<a>` không `href` (`role="link"`, `tabindex="0"`), không phát `tab-click`; markup server
  `<a href aria-disabled="true">` / `data-disabled` + `data-disabled-reason`. URL khớp thẻ khoá: giữ thẻ hiện tại cũ,
  lần đầu thì chưa có thẻ hiện tại.
- Giao diện: token mới `--td-tabs-fg-disabled` (đủ 2.2:1 trên nền máng tab, sáng + tối), `cursor: not-allowed`, không
  hover / nhấn, số đếm trung tính bỏ qua `tone`, forced colors `GrayText`.
- Khoá cuộn (modal, drawer, loading, lightbox): site đặt `html { scrollbar-gutter: stable }` thì dải giữ chỗ được tô màu
  scrim kể cả trên trang ngắn không cuộn (trước đây còn vệt sáng ~15px), và trang dài không bị cộng thêm padding (hết
  hai dải chồng nhau). Kit đo dải bằng một phần tử `position: fixed` tạm thời, chỉ ghi qua CSSOM.

## 0.98.0

**`TdModal.confirm({ initialFocus })`** (yêu cầu dsuite 07/11; plan v0.98.0-confirm-initial-focus.md (đã xoá; xem git history)).
Thêm mới, mặc định giữ nguyên hành vi cũ.

- `initialFocus: 'cancel' | 'confirm'`, mặc định `'cancel'`. `'confirm'`: focus ban đầu ở nút xác nhận (thao tác lặp
  lại nhiều lần, không nguy hiểm). Giá trị khác → `'cancel'`. Có `typeToConfirm` thì ô gõ luôn nhận focus đầu.
- Phím mở hộp thoại không "lọt" sang nút xác nhận: Enter giữ từ trước (auto-repeat) và Space nhả ra sau khi mở bị bỏ
  qua; nhấn phím mới, chuột, cảm ứng vẫn xác nhận bình thường. Enter / Esc, focus trap, trạng thái bận, trả focus về
  nút mở: không đổi.

## 0.97.0

**`<td-scroll-top>` vòng tiến độ đọc + `<td-dropdown>` xem trước phông chữ** (yêu cầu owner 05/11, mang từ dwp;
plan v0.97.0-scroll-progress-dropdown-font.md (đã xoá; xem git history)). Thêm mới, không đổi hành vi cũ.

- `<td-scroll-top progress-target="…">` (CSS selector, phần tử đầu tiên đang hiển thị) hoặc `el.progressTarget = el`:
  vòng quanh nút đầy dần theo phần bài đã đọc (công thức của dwp). Hết bài: mũi tên thành dấu tích 3 giây và phát
  `reading-progress-complete` `{ target }`, mỗi phần tử một lần. Tự tính lại khi cuộn, đổi cỡ cửa sổ và khi phần tử đổi
  chiều cao; nội dung đổi mà không cuộn thì gọi `update()`. Phần tử cao 0 (nội dung chưa nạp) tính là 0, không bị coi là
  đã đọc. Selector lỗi: cảnh báo một lần, không vẽ vòng. Không có `progress-target` → nút như cũ.
- Token `--td-scroll-top-progress-arc` / `-track` (không khai báo: theo màu icon, nên `color` / `text-color` tự áp),
  `--td-scroll-top-progress-width` (`3px`). Vòng chỉ để nhìn (`aria-hidden`).
- `<td-dropdown>` option `font` (giá trị `font-family`): nhãn dòng và trigger hiện bằng phông đó, ghi qua CSSOM. SSR
  `data-font`, PHP `'font' => …`. Kit không tải phông (site tự `@font-face`). Giá trị không hợp lệ bị bỏ qua.
- Ảnh trong option (kể cả ảnh + chữ cùng dòng) đã có từ 0.95.0 (`image`), không đổi.
- dwp chuyển sang: `<td-scroll-top threshold="200" progress-target="[data-dwp-reading-progress]">` và gọi `update()` trong
  `dwp:article:mounted` / `dwp:view:changed`.

## 0.96.3

**`<td-datetime-range>`: dải khoảng trên lịch gọn và liền** (yêu cầu dsuite 05/11;
plan v0.96.3-range-calendar.md (đã xoá; xem git history)). Chỉ đổi CSS trong hộp range, picker đơn không đổi.

- Mỗi tuần là một dải liền (nền ô), vuông trong hàng, chỉ bo ở đầu / cuối khoảng và đầu / cuối hàng. Bỏ hai đường kẻ
  trên / dưới của phần xem trước: xem trước chỉ còn màu nhạt hơn, ô cuối xem trước bo phía cuối, không có khung riêng.
- Các tuần cách nhau 2px (`border-spacing: 0 2px` trên `.td-dtr-panel .td-cal__grid`), lưới cao thêm 12px.
- Trạng thái ô (ngày đầu / cuối tô đặc, hover, nhấn, vòng hôm nay, vòng focus) chuyển sang viên `::before` lùi 2px trong ô:
  ngày đầu / cuối thành "nắp" của dải, vòng focus không chạm ô kế bên, không gì vẽ ra ngoài ô nên không bị cắt ở mép lưới.
- Ngày ngoài tháng trong khoảng: cùng dải, chữ đậm như ngày trong tháng (giữ quy tắc cũ).
- Tương phản cao: viền trên ô như trước (đầu / cuối `Highlight`, dải kẻ `Highlight`, xem trước gạch đứt, focus `Highlight`).

## 0.96.2

**`<td-selection-bar fold="count">`: thanh hẹp không còn để khay nút đè lên số đếm** (báo lỗi dwp 05/11: thanh ~327px, một
nút primary nhãn dài "Thêm vào album" + "…", nút "…" nằm chồng lên "Đã chọn N").

- Khi thanh hẹp (< 480px) mà × + số đếm đầy đủ + "…" + primary không vừa: chữ của số đếm rời màn hình, giữ **số**
  ("Đã chọn 12" → "12"; chữ vẫn còn cho trình đọc màn hình). Vẫn thiếu thì nhãn primary bị cắt "…" (giữ tối thiểu 2em).
  Quyết định từ bề rộng tự nhiên đo được nên không nhấp nháy; thêm chữ số thì tính lại.
- Số đếm giờ là hai span: `.td-selection-bar__count-text` + `.td-selection-bar__count-n` (`textContent` giữ nguyên).
  Host có thêm `[data-td-narrow]` và `[data-td-count-short]` (trạng thái do JS đặt, chỉ với `fold="count"`).
- `fold="width"` (mặc định) và thanh rộng không đổi gì.

## 0.96.1

**`<td-icon-picker>`: nhãn tiếng Việt trên ô, nhóm + hàng lọc, ô "Không icon", nạp lười icon của site** (yêu cầu dsuite 04/11;
plan v0.96.0-icon-picker.md (đã xoá; xem git history)). Mọi thứ đều **opt-in**: không bật thì popup và markup SSR giống 0.94.0.

- `trigger-text="label"` + `value-label`: ô hiện nhãn VI (`value-label` → nhãn trong dữ liệu tìm kiếm → tên). PHP
  `td_icon_picker()` nhận `trigger_text`, `value_label` và in sẵn nhãn nên JS nhận tại chỗ.
- `groups` (property; static `TdIconPicker.groups`, instance thắng) + hàng nút lọc nhóm (từ 2 nhóm; toolbar, ←/→/Home/End).
  Validator mới `validateIconGroups()`: ≤ 50 nhóm, ≤ 2000 tên, `key` / `label` kiểm chặt, sai thì bỏ cả danh sách + một cảnh báo.
- `none-option` (ô "Không icon" đầu popup) + `none-value` (giá trị riêng thay cho `''`); PHP `none_option`, `none_value`,
  `td_icon_value($v, ['none_value' => …])`, trạng thái SSR `none`.
- Nạp lười qua hook `loadSearchData` có sẵn: kit tính lại danh sách / nhóm / chữ trên ô sau khi hook xong, hoãn cảnh báo
  "chưa đăng ký" trong lúc tải.
- CSS: hàng lọc (chạm ≥ 44, forced-colors, hover chỉ khi có chuột); không token mới. Docs: Icon picker, Icons, PHP adapter, security-model.

## 0.96.0

**Thanh nút đầu trang tự gấp, nút "đang chờ" cho mọi `.td-btn`, nút bật/tắt trong lightbox, modal chạy chung wp.media**
(yêu cầu dwp K10–K12, dsuite; một lô song song, 2026-11-05). Plan lô v0.96.0-batch.md (đã xoá; xem git history),
[ADR 0042](docs/internal/decisions/0042-modal-external-overlays-wp.md),
[ADR 0043](docs/internal/decisions/0043-button-busy-helper.md),
[ADR 0044](docs/internal/decisions/0044-glass-selection-bar.md).

### Added

- **`<td-page-actions>`** (`@dazzxq/td-components/page-actions`, class `TdPageActions`, PHP `td_page_actions()`): nhóm nút
  cạnh tiêu đề trang. Chật thì nút phụ tự vào menu "…" từ cuối lên (đo bề rộng thật, tính lại khi khung đổi cỡ), **nút
  chính không bao giờ bị gấp và giữ chữ**; dưới 480px gom hết nút phụ. Mục trong "…" là bản sao an toàn của nút gốc (danh
  sách thuộc tính cho phép, không id / data-* / on* / style, href lọc qua `safeButtonHref`, SVG lọc theo allowlist icon),
  bấm vào chạy đúng nút gốc. Token `--td-page-actions-gap` / `-justify`. [Docs](docs/components/page-actions.md).
- **`td-selection-bar`**: `fold="count"` (opt-in, gấp theo số nút; mặc định `width` giữ y hệt 0.95.0), nút chính
  `data-td-tone="primary"` (không vào "…", giữ chữ khi hẹp), `data-td-in-menu`, nền kính `surface="glass"` (token
  `--td-selection-bar-glass-bg` / `-glass-action-fg` / `-glass-radius` / `-glass-gap`). Gấp chung qua `src/utils/action-fold.js`.
- **`setButtonBusy(btn, busy)` / `runWithButton(btn, fn)`** (`@dazzxq/td-components/button-busy`, ADR 0043): trạng thái
  "đang chờ" cho `button.td-btn` / `a.td-btn` server in sẵn, không cần `<td-button>`. Bận = `aria-busy` +
  `aria-disabled`, **không bao giờ** `disabled` (giữ focus, nút submit vẫn gửi `name=value`), chặn click lặp, một promise
  cho mỗi nút. `<td-button>` dùng chung một nguồn trạng thái. Nút server in sẵn `aria-busy="true"` rồi được helper nhả:
  gỡ cả `aria-disabled`.
- **`td-lightbox` nút bật/tắt** (K10): `pressed(ctx)`, `pressedIcon`, `busy` trên nút `toolbar`; kit đặt `aria-pressed`,
  nút mờ (bận) tới khi promise `onClick` xong, tính lại khi đổi ảnh; `refreshToolbar()`; nhãn `pressedOn` / `busy`;
  token `--td-lb-pressed`.
- **`registerExternalOverlay(matcher)`** + attribute `data-td-external-overlay` (ADR 0042): UI ngoài gắn vào `<body>`
  (wp.media `.media-modal`…) mở chồng lên `td-modal` / `td-drawer` thì không bị khoá focus / `inert`; Escape đóng UI ngoài
  trước. Matcher dạng hàm cho wp.media.
- **Modal / drawer `surface: 'glass'`** (opt-in, mặc định vẫn đục): token `--td-modal-glass-bg` / `-glass-blur`,
  `--td-drawer-glass-bg` / `-glass-blur`.
- **`compat/td-wp-admin.css`** (`@dazzxq/td-components/compat/td-wp-admin.css`): nạp sau `td.css` trên trang quản trị
  WordPress để CSS của wp-admin (không layer) không đè control của kit; chỉ `revert-layer`, chỉ selector `.td-*`.

### Changed

- `td-button` / `.td-btn` đang chờ: nhãn **mờ đi** (giữ kích thước, trình đọc màn hình vẫn đọc tên) thay vì
  `visibility: hidden`.
- `td-dropdown` / `td-chip-input`: đo chiều cao dòng thật thay hằng 40px, nên `max-height=5` thấy đủ 5 dòng 44px trên
  màn cảm ứng.
- Storybook 8.6.19 + Vite 6.4.5 (dev only).

## 0.95.0

**Thanh thao tác hàng loạt, ma trận quyền ba trạng thái, upload nền của media picker, `.td-card` và ba nâng cấp nhỏ**
(yêu cầu dwp K5–K9, dcms2, dsuite; một lô song song, 2026-11-04). Plan lô v0.95.0-batch.md (đã xoá; xem git history),
[ADR 0040](docs/internal/decisions/0040-check-matrix-override-mode.md),
[ADR 0041](docs/internal/decisions/0041-media-picker-background-uploads.md).

### Added

- **`<td-selection-bar>`** (`@dazzxq/td-components/selection-bar`, class `TdSelectionBar`): thanh dính đáy cho lựa chọn
  của một hoặc nhiều `td-media-grid` (`group="…"` hoặc `for="id1 id2"`): nút × bỏ chọn tất cả, số **tổng** ("Đã chọn
  n"), các nút thao tác của site (`data-td-action`, `data-td-action-icon`, `data-td-tone="danger"` = ghost đỏ). Dưới 36rem
  chỉ còn icon (nhãn giữ làm tên nút), tràn từ cuối vào menu "…"; safe-area; chiều cao thanh lộ qua biến runtime
  `--td-selection-bar-offset` trên `<html>` (CSSOM, CSP-strict). Sự kiện `selection-change` `{ count, ids }`,
  `selection-action` `{ action, ids, count, button }` — **sau một thao tác thanh tự bỏ chọn**, trừ khi handler
  `selection-action` gọi `preventDefault()`. API `count`, `selectedIds` / `getSelected()`, `grids`, `clear({ emit })`,
  `disabled`; `TdSelectionBar.labels`. Kit không tự hỏi xác nhận thao tác nguy hiểm. [Docs](docs/components/selection-bar.md).
- **`td-media-grid` `selection-group`** (property `selectionGroup`): nhiều lưới chọn chung — Shift chọn dải xuyên lưới theo
  thứ tự DOM, Escape bỏ chọn cả nhóm, một thông báo tổng, lưới thêm / gỡ tại chỗ giữ lựa chọn. **Event `item-remove`**
  `{ ids, items, containers }` (một lần mỗi đợt, sau `select-change`).
- **`td-check-matrix` `mode="override"`** (ADR 0040, bổ sung ADR 0022; yêu cầu dcms2): mỗi ô ba trạng thái **kế thừa →
  cấp → từ chối** (chạm / Space / Enter = bậc kế, Shift+Space = lùi, `+` `=` `-` Delete Backspace `0`), cờ ô `inherited`
  (✓ mờ = vai trò đang cho quyền; chỉ là gợi ý hiển thị), ô khoá không bao giờ đổi và luôn gửi, ô hàng loạt (đồng nhất →
  bậc kế, lẫn lộn → kế thừa), nút **"Đặt lại về kế thừa"** (lưới = cả bảng, hẹp = cột đang hiện, không hỏi).
  `value` = `{ cột: { hàng: 'inherit' | 'grant' | 'deny' } }`; FormData `name[col]=''` đầu, `name[col][row]=state` mỗi ô áp
  dụng được, `name[_v]=2` cuối; `change` `{ changes: [[hàng, cột, từ, thành]…], trigger }` (+ trigger `inherit`). Dữ liệu
  sai → fail closed (lý do mới `value-shape` / `value-state` / `value-na`). Nhãn mới `inherit` / `inheritOn` /
  `inheritOff`, `grant` / `deny` / `mixed`, `cycleAll` / `cycleRow` / `cycleColumn` / `cycleGroup` / `cycleGroupColumn`,
  `resetAll` / `resetColumn`, `keys`. Chế độ check **không đổi một byte**.
- **PHP `td_check_matrix(…, ['mode' => 'override'])`**: hợp đồng SSR mới **`check-matrix@2`** (hằng
  `Td::SSR_CHECK_MATRIX_OVERRIDE`), một `<select>` gốc mỗi ô (form không JS gửi đủ), FormData giống JS từng byte; không
  nhận tại chỗ (giá trị chọn trước JS được đọc rồi render một lần). Recipe server (Laravel + PHP thuần, kiểm `_v === '2'`,
  `max_input_vars` tính theo số ô) trong [check-matrix.md](docs/components/check-matrix.md#chế-độ-kế-thừa--cấp--từ-chối-modeoverride).
- **`td-media-picker` tải hàng loạt** (ADR 0041; yêu cầu dsuite): **upload nền** — đóng picker (×, "Đóng", Escape, "Chèn",
  `close()`) hoặc gỡ host khi file thả vào lưới còn đang tải → không hỏi, file **tải tiếp ở nền**; mở lại với cùng object
  adapter + cùng `context` thấy lại thẻ đang tải / lỗi; lô xong khi không picker nào hiện nó → một toast. **Dải lỗi** từ 2
  thẻ lỗi: "{n} tệp tải lên lỗi" + "Thử lại tất cả" + "Gỡ tất cả lỗi". Kết quả adapter `deduplication.outcome:
  'exact-reused'` → chip "Đã có trong thư viện" + thẻ ghim đầu lưới khi asset không nằm trên trang. Trần mỗi adapter **100
  file chưa xong / 256 MiB ước tính** (vượt → `rejectCount`). API trang `TdMediaPicker.uploads` (`{ running, waiting,
  failed }`) + `TdMediaPicker.cancelUploads()` (gọi khi đăng xuất). Nhãn mới `uploadFailedStrip`, `retryAll`,
  `removeAllFailed`, `retryAllStarted`, `removedFailed`, `reusedBadge`, `uploadsResumed`, `uploadFailedClosed`.
- **`UploadQueue.release(item)`** (`src/utils/upload-queue.js`, chỉ thêm): nhả item đã `done` khỏi sổ lô (byte của
  `original` được thả); `td-dropzone` không gọi → không đổi hành vi.
- **`td-dropdown` option `image`** (K6): ảnh vuông 32px đầu dòng (thắng icon + chấm màu; cổng `safeMediaUrl` như
  `td-choice-group`, `loading="lazy"`, `alt=""`) và 20px trên trigger khi đã chọn (tắt bằng `trigger-icon="none"`, không
  có ở action mode); `<option data-image>` khi nâng cấp `<select>`. Token `--td-dropdown-image-size`,
  `--td-dropdown-image-trigger-size`, `--td-dropdown-image-radius`. **PHP `td_dropdown`** option `image` → `data-image`
  (qua `td__media_url`).
- **`TdModal.setActionDisabled(id, index, disabled)`** (K7): đổi trạng thái `disabled` gốc của một nút action lúc modal
  đang mở, bền qua vòng bận của action khác; nút đang focus bị khoá → focus về dialog.
- **`td-lightbox` `preload: { ahead, behind, allowCrossOrigin }`**: tải sẵn tới 5 ảnh mỗi phía (xen kẽ +1, −1, +2…), huỷ
  request cũ mỗi lần chuyển ảnh, ảnh tải sẵn dở được lần tải chính tiếp nhận; hook `allowCrossOrigin(url)` mở cho CDN khác
  origin (chỉ thu hẹp so với `'all'`, chạy sau `isAllowedUrl`); Save-Data vẫn tắt preload.
- **`.td-card`** (K9, thuần CSS — không JS, không custom element): ảnh bìa theo tỉ lệ token (mặc định 4/3; `.td-card--ratio-1x1` / `-4x3` / `-3x2` / `-16x9` / `-3x4`),
  ô giữ chỗ icon `image`, tiêu đề kẹp 2 dòng, dòng meta, badge đè góc ảnh, **cả card là một link**, mặc định không khung
  (`.td-card--surface` = có khung), hover chỉ đổi viền ảnh (không zoom), viền focus; lưới `.td-card-grid`. **PHP
  `td_card($title, $o)`** in `a.td-card` hoặc `div.td-card` tĩnh (href qua `Td::safeUrl`, srcset hỏng bỏ cả srcset).
  [Docs](docs/components/card.md).
- Token mới: `--td-selection-bar-*` (bg / fg / border / shadow / radius / gap / pad-block / pad-inline / position / z /
  enter / danger-fg / danger-hover-bg / danger-pressed-bg), `--td-check-matrix-grant-bg` / `-deny-bg` / `-deny-fg` /
  `-inherit-mark` / `-inherit-edge` (viền ô kế thừa = `--td-control-border-strong`, ≥ 3:1), `--td-dropdown-image-*`,
  `--td-card-*` (danh sách ở [theming.md](docs/customization/theming.md)).
- Story `td-selection-bar`, `td-card`, check-matrix Override / OverrideNarrow, dropdown Images, modal ActionState; CSP cases
  mới (card, check-matrix override, dropdown image, media-grid group, media-picker drop, selection-bar); ca FOUC
  `cm-override`.

### Changed

- `td-media-picker`: tối đa **3 `adapter.upload` cùng lúc trên cả trang** (trước: trên mỗi picker) — lưới, dialog và
  upload nền dùng chung một pool. File thả vào lưới không còn tính vào hộp xác nhận "Bỏ thay đổi" khi đóng (chúng tải nền);
  dialog tải lên giữ hành vi cũ (đóng picker = bỏ file của dialog, có hỏi).
- `td-dropdown`: object option có sẵn khoá `image` trước đây bị bỏ qua, nay hiện ảnh — dữ liệu API mang `image` không phải
  thumbnail thì đổi khoá hoặc map trước khi gán.
- `press.js` `PRESS_TARGETS` thêm nút danger của selection-bar, `a.td-card` và `a.td-card.td-card--surface` (hình nhấn
  kit-wide, ADR 0019). `.td-check-matrix__tri` `touch-action: manipulation` (hai chạm nhanh = hai bậc, không phóng to).

### Internal

- `src/utils/media-selection-group.js` (điều phối nhóm chọn), `src/utils/preload-window.js`, `media-picker-uploads.js`
  (kho upload theo object adapter); test node + browser 3 engine + PHP + SSR fixture `override-*`, `card`; responsive
  (selection-bar 390, card, check-matrix override bar), touch (selection-bar, card, check-matrix override hai chạm),
  contrast (check-matrix override, card); 18 baseline CSP mới; security-model §6p–6s.

### Site upgrade notes

- **dwp:** `<td-selection-bar>` tự bỏ chọn sau mỗi thao tác — thao tác cần giữ lựa chọn (vd. mở hộp hỏi xác nhận rồi mới
  xoá) gọi `e.preventDefault()` trong `selection-action` rồi tự `clear()` khi xong. Nội dung / nút nổi cuối trang chừa chỗ
  bằng `var(--td-selection-bar-offset, 0px)` (vd. `--td-scroll-top-bottom`, xem docs §5).
- **dcms2:** override là opt-in (`mode="override"`), server đọc `$_POST[name]` với `_v === '2'`, enum chặt
  `inherit|grant|deny`, 422 khi thiếu `_v` (cắt bởi `max_input_vars`); ô khoá: server tự bỏ qua giá trị gửi lên.
- **dsuite:** server dedup trả `deduplication.outcome: 'exact-reused'` (không có alias `reused: true`); gọi
  `TdMediaPicker.cancelUploads()` khi đăng xuất; kit không gắn `beforeunload` (recipe trong docs). Upload nền mất khi tải
  lại / rời trang.
- Không breaking change; không migrate dữ liệu; chế độ check của check-matrix và form không có `mode` không đổi.

## 0.94.0

**+113 icon, dữ liệu tìm kiếm EN + VI cho mọi icon, và `<td-icon-picker>`** (yêu cầu dcms2 02–03/11/2026, 2026-11-03).
Plan v0.94.0-icons-picker.md (đã xoá; xem git history), [ADR 0039](docs/internal/decisions/0039-owner-drawn-icons.md).

### Added

- **`<td-icon-picker>`** (`@dazzxq/td-components/icon-picker`, form-associated): ô chọn một icon đã đăng ký (core + site).
  Ô hiện icon + tên canonical; popup có ô tìm (không dấu; tên, alias, nhãn VI, từ khoá EN + VI), nhóm "Gợi ý" theo từng
  instance (`suggestions`, tối đa 24), lưới ô vuông A–Z (WAI-ARIA grid, một điểm Tab, mũi tên / Home / End / Ctrl+Home /
  Ctrl+End / PageUp / PageDown), dòng chú thích "{nhãn} · {tên}", nút xoá, `icons` giới hạn tập lưới. Sự kiện `input` /
  `change` `{ value }`; `value` lưu dạng canonical (alias `x` → `close`); tên chưa đăng ký được giữ
  (`data-state="unknown"`). Cảm ứng: mở vào ô đang chọn, không bật bàn phím ảo. Token `--td-icon-picker-cell`,
  `--td-icon-picker-columns`, `--td-icon-picker-max-height`. [Docs](docs/components/icon-picker.md).
- **Registry 75 → 188 icon** (+104 Lucide đối chiếu lucide-static 1.66.0, +9 hình owner tự vẽ): mũi tên, người dùng,
  thư mục / tệp, thiết bị, trình soạn thảo (`align-left/center/right/justify`, `indent-*`, `paint-bucket`, `wrap-text`…),
  `unpublish`, `pencil-line`…; danh sách ở [icons.md](docs/components/icons.md#113-icon-mới-của-0940).
- **Icon owner tự vẽ** (`align-none`, `align-wide`, `align-full`, `float-left`, `float-right`, `float-wide-left`,
  `float-wide-right`, `photostory-left`, `photostory-right`; ADR 0039): mục `icons.json` ghi `"source": "td"` thay
  `lucide`, tô đặc (`paint: "fill"`, `--td-icon-stroke` không tác dụng). Build kiểm: đúng một trong `lucide` / `source`.
- **Dữ liệu tìm kiếm** cho cả 188 icon: nhãn VI + từ khoá EN + VI trong `src/icons/icons-search.json` → sinh
  `src/icons/icons-search.js` (`build:icons` / `check:icons`), **nạp lười ở lần mở popup đầu** (hook
  `TdIconPicker.loadSearchData`; lỗi → tìm theo tên + nút "Thử lại"). Trang chỉ dùng `tdIcon()` không tải nó.
- **`registerIconSearchData(defs)`** (export của `icon-picker` và entry gốc): nhãn + từ khoá cho icon site; một validator
  dùng chung (NFC, 1–48 ký tự, 1–12 từ khoá mỗi ngôn ngữ, ≤ 2000 mục; trùng tên core → ném, cả lô hoặc không gì).
- **PHP:** `td_icon_picker()` (luôn element, hợp đồng `icon-picker@1`, nhận tại chỗ, không trùng FormData),
  **`td_icon_value()`** (chuẩn hoá giá trị POST: tên đã đăng ký / alias → canonical, `''` → `''`, còn lại `null`; server
  **luôn** gọi), `Td::iconName()`, `Td::iconSearchData()` (đọc lười, `Td::icon()` / `td_icon_picker()` không đọc),
  `Td::registerIconSearchData()`, hằng `Td::SSR_ICON_PICKER`, `Td::ICON_PICKER_LABELS`.
- Story `td-icon-picker`; CSP cases `td-icon-picker.*`; ca FOUC; fixture SSR `icon-picker`.

### Changed

- Dung lượng (đo trên nhánh): `icons.json` 37 → 96 KB, `registry.js` 30,8 → 81 KB raw, **3,9 → 10 KB gzip** (≈ +6 KB trên
  **mọi** trang dùng icon; một registry, không tách, để SSR parity đúng). PHP giải mã ~96 KB JSON mỗi request có `Td::icon`.
  Dữ liệu tìm kiếm (`icons-search.js` ~26 KB raw, ~8 KB gzip) chỉ tải khi mở picker.
- `box` trước đây cố ý **không** có (v0.56.0 không alias sang `product`); nay `box` là icon thật (khối lập phương), nên
  `hasIcon('box')` là `true`.
- Mọi chỗ trước đây gọi một tên icon **chưa có** rồi rơi về chữ (vd. hành động `td-table` với `icon: 'edit'` hiện nút chữ
  "Sửa") nay thấy icon thật: tên đó nằm trong 113 icon mới → nút đổi sang kiểu có icon (nhãn vẫn nằm trong nút). Site
  muốn giữ nút chữ thì bỏ `icon` của hành động đó.
- `press.js` `PRESS_TARGETS` thêm ô, nút xoá, ô lưới và nút "Thử lại" của icon picker (hình nhấn kit-wide).

### Internal

- `src/utils/icon-search-model.js` (không DOM; chuẩn hoá VI, xếp hạng 0–4), `src/icons/icon-search-schema.js`,
  `scripts/build-icons.mjs` mở rộng (kiểm nguồn icon, khoá metadata, sinh `icons-search.js`, `--check` báo từng file cũ),
  test Node + browser (3 engine) + PHP + SSR fixture; CSS `src/styles/components/icon-picker.css` vào manifest.

### Site upgrade notes

- **Tên icon mới có thể trùng `registerIcons()` không tiền tố của site** → `registerIcons()` **ném lỗi lúc khởi động**
  (đã quét 135 / dsuite / dcms2: không trùng). Đổi icon site sang tiền tố (`site-…`, `ds-…`); docs khuyên mọi icon site
  đặt tiền tố.
- **dcms2:** đổi tên Font Awesome → tên kit là việc phía dcms2 (kit **không** có alias hay bảng FA; bảng đề xuất ở
  plan v0.94.0-icon-list.md (đã xoá; xem git history), không ship). Bỏ `registerIcons` riêng cho 9 glyph bố
  cục sau khi nâng. Ghi chú: level-down-alt → `unpublish`, users-slash → `user-x`, stream → `activity`, rectangle-ad →
  `megaphone`, pdf / word → `file-text`, spinner → `td-loading`.
- **Server:** dùng `td_icon_value()` trên mọi giá trị icon nhận từ client; picker không phải ranh giới an toàn.
- Không đổi API `tdIcon` / `registerIcons` / `Td::icon`; không migrate dữ liệu; không breaking change nếu site đã dùng tiền tố.

## 0.93.1

### Fixed

- `td-media-picker` thả file vào lưới: ảnh xem trước lúc đang tải giờ là **ô vuông kiểu cover** (phần giữa ảnh, đúng tỉ
  lệ) thay vì cả ảnh bị ép méo vào 320×320 (owner 02/11/2026). Kích thước đọc từ 256 KiB đầu file (PNG / GIF / WebP /
  JPEG, JPEG xoay theo EXIF như trình duyệt), rồi giải mã **một lần** với cả hai chiều ≤ 320 (giữ giới hạn bảo mật của
  0.93.0). Không đọc được kích thước, định dạng khác, hoặc PNG có EXIF xoay / WebP có EXIF (hướng xoay không chắc giữa
  các trình duyệt) → giữ icon loại, không giải mã. Không đổi CSS / token / CSP.
  Plan v0.93.1-preview-cover.md (đã xoá; xem git history).

### Internal

- `src/utils/image-size.js` (không DOM): `parseImageSize(bytes)` / `readImageSize(file)`; test node.

## 0.93.0

**Thả file thẳng vào lưới `td-media-picker` đang mở** (owner chốt 31/10 + 02/11/2026). Plan v0.93.0-media-picker-grid-drop.md (đã xoá; xem git history).

- **Added (`td-media-picker`): thả file vào picker.** Kéo file từ máy vào picker đang mở (khi adapter có `upload`):
  - Site **không** khai báo `uploadFields` → tải ngay tại chỗ: mỗi file thành một card giữ chỗ đầu lưới, ảnh xem trước
    xám + lớp phủ + thanh tiến trình; xong thì thành card ảnh bình thường và được chọn như luồng tải lên cũ. Lỗi → card
    có "Thử lại" / "Gỡ"; đang tải → × huỷ. File sai `accept` / quá dung lượng không thành card, báo một toast.
    Ảnh trùng (`exact-reused`) nhập vào asset có sẵn. Đang ở trang khác thì về trang 1 (giữ tìm kiếm / bộ lọc / album);
    ảnh không khớp bộ lọc thì card biến mất sau khi tải lại, có thông báo, ảnh vẫn được chọn.
  - Site **có bất kỳ** `uploadFields` (kể cả không bắt buộc) → mở dialog tải lên với khối "Tệp đã thả", chỉ tải khi bấm
    nút tải lên.
  - Ảnh xem trước vẽ bằng canvas, **không cần** `img-src blob:` trong CSP. File không phải ảnh → icon.
  - Không thả vào ô album trong dải album (tải vào chỗ đang mở). Không có opt-out.
- **Changed (`td-media-picker`): tối đa 3 file tải song song** trong cả picker (lưới + dialog dùng chung). Trước đây
  dialog tải không giới hạn. `td-dropzone` dùng riêng **không đổi** (vẫn không giới hạn).
- **Internal:** logic hàng đợi tải lên của `td-dropzone` tách thành `src/utils/upload-queue.js` (không đổi hành vi);
  `createAdapterUpload()` dùng chung giữa dialog và lưới. Token mới `--td-media-picker-upload-veil` (lớp phủ card đang tải).
  CSP case mới: `td-media-picker.dragover`, `.drop-uploading`, `.drop-error`, `.upload-held`.
- **Nhãn mới** (tiếng Việt mặc định, đổi qua `TdMediaPicker.labels`): xem bảng nhãn trong docs media-picker.

## 0.92.0

Hai yêu cầu từ dsuite (01–02/11/2026). Plan v0.92.0-tabs-fit-layout.md (đã xoá; xem git history).

- **Added (`td-tabs`): `layout="equal|fit"`** (owner dsuite: "hỗ trợ 2 mode là tận dụng full width của tabs hoặc adapt
  theo width của text"). `equal` (mặc định, giá trị lạ / vắng) = hành vi cũ từng byte. `fit`: mỗi tab rộng theo chữ,
  trough ôm sát các tab (`fit-content`, đầu dòng; căn giữa: `td-tabs[layout="fit"] > .td-tabs { margin-inline: auto }`),
  không vừa thì trough dừng ở bề rộng host và tab cuộn ngang như cũ (`data-overflow`). Quyết định tràn ở fit đo trên
  host. Đổi `layout` lúc chạy không render lại (focus giữ). Cả tab lẫn link mode. Class trough `td-tabs--fit`.
  Token mới `--td-tabs-tab-px` (padding ngang tab, mặc định `12px` = giá trị cũ, cả `md` / `sm`). CSP case `td-tabs.fit`.
- **Fix (PHP): helper in `name` lên host** — `td_dropdown`, `td_tree_select`, `td_multiselect` (element mode,
  `<td-chip-input>`) trước chỉ in `name` trên `<select>` bên trong, JS chép lên host khi upgrade → trên form tách rời /
  clone (template, modal chưa gắn) `form.querySelector('td-dropdown[name="x"]')` không thấy gì. Nay host có `name` ngay
  trong markup (như `td_choice_group`); sau upgrade DOM không đổi, `FormData` không trùng. Fixture SSR cập nhật.

## 0.91.0

**Hộp thoại chèn link bằng td-modal + `target` / `noreferrer` theo từng link** (owner 2026-11-01: "phải là mở modal ra để
chèn link… xử lý open new tab hay không, thêm cả no referer"), và **dải thanh cuộn sáng khi mở overlay** (dsuite báo).
Plan v0.91.0-link-modal-gutter.md (đã xoá; xem git history), [ADR 0038](docs/internal/decisions/0038-rich-text-per-link-target-rel.md).

### Cho site đang dùng `td-rich-text` (đọc trước khi nâng)

1. **Policy file đổi gì** (`src/form/rich-text/rich-text-policy.json`, `version` vẫn `1`):
   `features.link.attrs.a`: `["href"]` → `["href","rel","target"]`; `link.targets`: `["_self","_blank"]` (giá trị hợp lệ của `link-target`) → `["_blank"]` (target duy nhất một link được giữ);
   thêm `link.relOptional = ["noreferrer"]`; `link.rel` vẫn `"nofollow noopener"`. Hợp đồng: mỗi `<a>` ra
   `href`, `rel="nofollow noopener"` (+ ` noreferrer` nếu link đó chọn), `target="_blank"` chỉ khi link đó chọn tab mới.
   PHP: dùng `RichTextPolicy::sanitize($html, $policy, $features, $allowHttp)` để có hợp đồng per-link (cùng output với
   client). `symfonyConfig(..., $linkTarget)` **vẫn chạy, output y như 0.88–0.90** (ép rel + target theo ô, bỏ
   `noreferrer`); nâng JS + `php/td-rich-text-policy.php` cùng lúc.
2. **HTML đã lưu không cần migrate.** Link `target="_blank"` cũ đi vòng nguyên vẹn (client và `sanitize()`); `_self`
   bị bỏ (trùng mặc định trình duyệt). Thay đổi hành vi duy nhất: `target="_blank"` đầu vào (kể cả HTML dán) nay được
   giữ theo từng link thay vì bị thay bằng `link-target` của ô.
3. **Nhãn mới / event:** thêm `TdRichText.labels.linkTitle` ("Chèn liên kết"), `linkEditTitle` ("Sửa liên kết"),
   `linkText` ("Văn bản hiển thị"), `newTab` ("Mở trong tab mới"), `noReferrer` ("Không gửi thông tin trang nguồn
   (noreferrer)"); có mặc định tiếng Việt, ghi đè như nhãn cũ. **Không có event mới**, không attribute mới;
   `link-target` giờ chỉ là giá trị tick sẵn của "Mở trong tab mới" cho link mới (đổi lúc chạy không còn xoá undo).
   Gutter: zero-config, không có gì phải nối.

### Thay đổi

- **td-rich-text: hộp thoại link = `TdModal`** (import động khi mở): URL, văn bản hiển thị, "Mở trong tab mới", "noreferrer", Áp dụng / Gỡ liên kết (chỉ khi sửa) / Huỷ; chọn chồng lên link sẵn có = sửa cả link đó; áp dụng là một bước undo; Enter = Áp dụng (không submit form); vào modal không phát `change` sớm, `change` phát một lần ở blur thật; disabled / readonly / đổi `value` / gỡ khỏi trang khi đang mở hoặc đang tải → đóng / huỷ, không đụng nội dung. Panel inline `.td-rich-text__link*` bị bỏ (nút link giữ `aria-haspopup="dialog"`, `aria-expanded`). CSP case mới `td-rich-text.link-dialog`.
- **Changed (td-rich-text link contract)**: each link keeps its own `target` (only `_blank` survives) and `noreferrer` (a `rel` token); `rel` is always `nofollow noopener` plus ` noreferrer` when chosen, attribute order href, rel, target. Before, the incoming `target` (also when pasting) was always replaced by the field's `link-target`; now an incoming `target="_blank"` is kept per link. Stored HTML needs no migration (links with `target="_blank"` round-trip unchanged; `_self` is dropped, same as browser default). `link-target` is now only the default for new links and no longer rebuilds the schema / clears undo when changed. Policy JSON (version 1): `features.link.attrs.a = ["href","rel","target"]`, `link.targets = ["_blank"]`, new `link.relOptional = ["noreferrer"]`; `policyFor()` returns `targets` + `relOptional` (no `linkTarget`).
- PHP: new `RichTextPolicy::sanitize($html, $policy, $features, $allowHttp = false)` — per-link contract, same output as the client for the shared fixtures. `symfonyConfig()` keeps its v0.88.0 output (href-only allowlist, rel + target forced from `$linkTarget`); a site that wants per-link new tab / noreferrer must switch to `sanitize()`.
- Fix: the reserved scrollbar strip (classic scrollbars) no longer stays light while `td-modal`, `td-drawer`, `td-loading` or `td-lightbox` holds the scroll lock. `<html>` is painted with the topmost overlay scrim composited over the page background (one colour lease per overlay, any CSS colour incl. `oklch()` / `display-p3` normalised through a 1×1 canvas), and the previous inline `background-color` comes back exactly on the last release. Zero-config; only when a strip was reserved before the lock; instant (no fade). New `holdGutterColor(scrimEl)` in `utils/scroll-lock.js`.
- Docs: docs-drift pass after 0.90.0 — `imageResize` exception to "the kit does not read file content" (security, dropzone), `td-dropzone` preview needs `img-src blob:` (csp), `--td-dropzone-bg-pressed` token, removed an unimplemented viewport fallback claim (dropzone), full form-associated control table incl. `td-table` (forms), event details for chip-input / datetime-picker, broken anchors + breadcrumb, duplicated tables replaced by links (hub-spoke), `php/README.md` mentions `td-rich-text-policy.php`.

## 0.90.0

**Resize / tối ưu ảnh ngay trong trình duyệt trước khi upload** (owner 2026-10-31: "mỗi site một chất lượng, ảnh Sony 30 MB về trần";
plan v0.90.0-image-resize.md (đã xoá; xem git history), [ADR 0037](docs/internal/decisions/0037-client-image-resize.md),
[hướng dẫn](docs/guides/image-upload-limits.md)). **Opt-in và không phá vỡ**: không đặt policy = hành vi 0.89 từng byte
(kit không đọc file, hook upload nhận đúng `{ onProgress, signal }`, không đổi DOM / event).

### Added
- **`TdDropzone#imageResize`** (property, mặc định `null`) và **`upload.imageResize`** của `<td-media-picker>`
  (`configureDefaults` hoặc từng lần `open()`): policy `maxBytes`, `maxPixels`, `maxWidth`, `maxHeight`, `quality` (0,9),
  `minQuality` (0,65), `maxEncodes` (8), `metadata`, trần đầu vào `maxInputBytes` (64 MiB) / `maxInputPixels` (64 MP) /
  `maxInputSide` (16384) / `maxHeaderBytes` (1 MiB), hook `processor`. Kit **không đặt trần mặc định**. Policy được chuẩn
  hoá + đóng băng; sai → `TypeError` đồng bộ (policy cũ giữ nguyên); key lạ bị bỏ qua + warn một lần.
- Engine (`src/utils/image-resize.js`, `image-bytes.js`, `image-metadata.js`; không dependency, không Worker, không `<img>`):
  nhận diện định dạng bằng magic bytes; ảnh đã đạt trần + `keep` → gửi nguyên; JPEG vượt trần → thu nhỏ + encode lại (hạ quality
  trước, thu kích thước sau, giữ bản nhỏ nhất đạt trần); PNG 8-bit → thu nhỏ giữ alpha; không bao giờ đổi định dạng. Từ chối
  (không lén gửi) JPEG đặc biệt (MPF / gain map / C2PA / dữ liệu đuôi), APNG, PNG 16-bit, định dạng khác vượt trần, ảnh
  vượt trần đầu vào.
- **Metadata** `keep` (mặc định, **giữ cả GPS**) | `keep-no-gps` | `copyright` | `none`, xử lý ở mức byte (EXIF vá tại chỗ,
  GPS xoá tại chỗ, IPTC dựng lại, XMP chép nguyên văn chỉ ở `keep`); chế độ khác `keep` mà ảnh đã đạt trần → viết lại không
  mất dữ liệu (điểm ảnh giữ nguyên).
- **Hàng đợi tối ưu** FIFO dùng chung toàn trang (một ảnh một lúc). `data-status` thêm `queued` ("Đang chờ tối ưu…") và
  `optimizing` ("Đang tối ưu ảnh…"); dòng dung lượng `30 MB → 4,2 MB`; live region "Đã giảm {name} từ … xuống …".
- **Nút "Thử lại"** (`.td-dropzone__retry`) cho dòng lỗi **upload** khi có policy + hook: gửi lại chính file đã tối ưu, không
  tối ưu lại.
- Hook upload (chỉ khi có policy) nhận thêm `optimization` (`null` với file không phải ảnh) và `originalFile`;
  `adapter.upload` của picker nhận `optimization` (key chỉ có khi có policy; không có `originalFile`).
- `files-change` có thêm `detail.added` (các `File` gốc được nhận ở lần thêm đó, phát trước khi tối ưu; `[]` khi xoá).
- Nhãn mới `TdDropzone.labels`: `queued`, `optimizing`, `sizeChange`, `optimized`, `retry`, `retryLabel`, `pendingInvalid`,
  `failedInvalid`, `optimizeError` (object theo mã lỗi: 5 thông điệp gom nhóm + `default`).
- Docs: mục 7 của [dropzone](docs/components/dropzone.md), [media picker](docs/components/media-picker.md), hướng dẫn
  [Giới hạn khi upload ảnh](docs/guides/image-upload-limits.md); ADR 0037.

### Behaviour notes (chỉ khi có policy)
- `files` / `FormData` chỉ chứa dòng đã sẵn sàng (bản đã tối ưu, giữ tên gốc). `uploading` cũng `true` khi còn dòng
  chờ / đang tối ưu. Còn dòng đang tối ưu → `customError` (`pendingInvalid`); còn dòng lỗi tối ưu → `customError`
  (`failedInvalid`) tới khi xoá dòng đó.
- `max-size` / `upload.maxSize`: không còn chặn đồng bộ lúc nhận file; với ảnh là trần **đầu ra** (gộp vào `maxBytes`), file
  không phải ảnh vẫn kiểm trên file gốc (dòng lỗi `rejectSize`). `accept` và `max-files` vẫn chặn đồng bộ. `addFiles()` /
  `accepted` gồm cả file sẽ lỗi trong job.
- Hộp tải lên của picker chỉ coi lô là xong (toast, tự đóng) khi không còn dòng chờ / đang tối ưu; đóng dialog lúc đó hỏi xác
  nhận như khi đang tải; `uploadFields` được chụp lúc file được nhận (dùng lại khi "Thử lại").
- Hộp tải lên của picker, **có hoặc không có policy** (sửa so với 0.89): tự đóng (sau lô file **và** sau khi tải từ URL
  thành công) giờ còn đòi **không còn dòng `data-status="error"`** trong dropzone — trước đây một lần thành công sau đó có thể
  đóng dialog đè lên dòng lỗi cũ. Toast `{ok}/{total}` đếm một kết quả cho mỗi file gốc: "Thử lại" thay thế kết quả lỗi của
  file đó, không tính thêm file.
- `removeFile(file)` nhận `File` gốc hoặc bản đã tối ưu. Ảnh vượt `max-size` mà engine không nén lại được (GIF / WebP / SVG /
  nội dung đặc biệt) → lỗi nhóm "Không giảm được xuống trần" (`cannot-satisfy-limits`).
- `open({ upload })` thay nguyên `upload` của defaults (như `accept` / `maxSize`): nhớ lặp lại `imageResize`.
- Ảnh nén lại đi qua canvas sRGB (Display-P3 → sRGB; ICC gốc không chép) và đổi hash. Server vẫn là ranh giới tin cậy.

### Tests
- Node: 67 test byte layer + 65 test engine (encoder giả, fuzz seed cố định). Trình duyệt (3 engine): 20 test engine thật +
  27 test tích hợp dropzone / picker (`src/form/td-v090-dropzone-resize.engines.browser-test.js`).
- CSP: thêm `td-dropzone.optimizing`, `td-dropzone.retry` (451 → 453 case); baseline td-dropzone cũ không đổi.

### Upgrade
- Không cần làm gì nếu không dùng `imageResize`. Bật thì đọc [Giới hạn khi upload ảnh](docs/guides/image-upload-limits.md)
  trước (đặc biệt `metadata: 'keep'` giữ GPS, và trần phía server).

## 0.89.0

**`<td-media-picker>`: trạng thái rỗng mới, căn giữa, có nút hành động** (owner nhờ dsuite chuyển lời). Không thêm
attribute / event. Giao diện trạng thái rỗng đổi (hết viền đứt, khối nằm giữa pane).

### Changed
- Cả hai pane (lưới, chi tiết): trạng thái rỗng căn giữa ngang + dọc, cùng một kiểu: icon 40px trong vòng tròn nền nhạt,
  tiêu đề, một dòng gợi ý; không viền đứt, không nền khối. Forced-colors: vòng tròn viền `CanvasText`.
- Lưới rỗng có 2 biến thể: (a) có tìm kiếm / bộ lọc mà không ra kết quả: `Không tìm thấy ảnh phù hợp`, gợi ý liệt kê
  bộ lọc đang bật (tối đa 3 mục + "và N bộ lọc khác", từ khoá cắt 40 ký tự), nút **Xoá bộ lọc** (xoá ô tìm + mọi bộ lọc,
  tải lại đúng một lần, focus về ô tìm); (b) thư viện trống: `Chưa có ảnh nào` + nút **Tải ảnh lên** (như nút Tải lên
  trên toolbar); picker không cho tải lên thì không có nút, gợi ý đổi theo. Đang tải vẫn là skeleton.

### Added
- Khoá nhãn mới: `emptyFiltered`, `emptyFilteredHint` (`{filters}`), `emptyFilterKeyword` (`{q}`), `emptyFilterMore`
  (`{n}`), `clearFilters`, `emptyLibrary`, `emptyLibraryHint`, `emptyLibraryHintNoUpload`, `uploadAction`.

### Compatibility
- Ghi đè cũ vẫn có hiệu lực: `empty` (qua `messages` hoặc `TdMediaPicker.labels`) làm tiêu đề cho (b), `emptyHint` làm
  gợi ý cho (a); khoá mới thắng khoá cũ, `messages` thắng `labels`.

## 0.88.1

**Sửa `<td-color-picker>`: popup che đúng vùng cần hút màu** (dsuite báo). Không phá vỡ.

### Fixed
- Bấm nút lấy màu (`EyeDropper`): popup ẩn tạm (`data-picking` → `visibility: hidden`) trong lúc trình duyệt cho hút
  màu, hiện lại khi xong (màu vào ô, `input` + `change` như cũ) hoặc khi Escape / bị từ chối (giữ giá trị cũ); focus
  về lại nút lấy màu. Đóng popup giữa chừng vẫn huỷ lượt hút như trước. Test 3 engine với `EyeDropper` giả.

## 0.88.0

**`<td-rich-text>` — trình soạn thảo bình luận (ProseMirror), cho dsuite** (plan v0.88.0-rich-text.md (đã xoá; xem git history),
Codex plan APPROVE r2; [thiết kế](docs/internal/research/rich-text-design-2026-10-30.md)). Không phá vỡ: component mới,
subpath opt-in, KHÔNG vào barrel gốc.

### Added
- `<td-rich-text>` (`@dazzxq/td-components/rich-text`): form control, preset `comment` = đậm, nghiêng, gạch chân, gạch
  ngang, liên kết; `features` ghi đè preset; `link-target="none|_self|_blank"`, `allow-http`, `name`, `value`,
  `required`, `maxlength` (đếm ký tự hiển thị), `disabled`, `readonly`, `label`, `placeholder`, helper/error. `value` =
  HTML chuẩn đã sanitize (`''` khi rỗng); `input` mỗi lần sửa, `change` khi focus rời cả component. Toolbar
  `role=toolbar` (roving tabindex, `aria-pressed`), phím Mod-b/i/u, Mod-Shift-x, Mod-k (hộp liên kết), Shift-Enter.
  Sanitize phía client: parse trong document tách rời, chỉ giữ p/br/strong/em/u/s/a[href]; href qua `isSafeUrl`
  (https/mailto/tel/tương đối/#, http khi `allow-http`); `rel="nofollow noopener"` luôn ép. Docs:
  [rich-text.md](docs/components/rich-text.md).
- Engine ProseMirror đóng gói sẵn `src/vendor/td-rich-text-engine.js` (model 1.25.12, state 1.4.4, view 1.42.8,
  transform 1.12.4, commands 1.7.2, keymap 1.2.3, history 1.5.1; MIT) — ~68 KiB gzip ở `dist/`, chỉ tải khi import
  `./rich-text`. `npm run build:rich-text-engine` / `check:rich-text-engine`.
- Policy dùng chung client/server: `RICH_TEXT_POLICY` + `@dazzxq/td-components/rich-text-policy.json` (version 1) và
  helper PHP `php/td-rich-text-policy.php` (`TdComponents\RichTextPolicy::load()` + `::symfonyConfig($policy,
  $features, $allowHttp, $linkTarget)` → `HtmlSanitizerConfig` của `symfony/html-sanitizer ^8.1`; PHP 8.0, không
  composer). Server PHẢI sanitize lại khi ghi. Fixture độc/chuẩn dùng chung `test/fixtures/rich-text/`.
- Trusted Types: `value` đi qua policy có tên `td-rich-text` (site cho phép `trusted-types td-rich-text
  ProseMirrorClipboard`); HTML quá 1.000.000 ký tự (value / dán / kéo thả) bị bỏ qua trước khi parse
  (`RICH_TEXT_MAX_HTML`). Test 3 engine: parse `value` không phát request nào (img, iframe, media, link, srcset).
- Icon lõi `bold`, `italic`, `underline`, `strikethrough` (Lucide).
- CI: job `php84-symfony` chạy toàn bộ fixture qua Symfony thật (`composer.lock` được commit, cài `--no-scripts --no-plugins`); `check:rich-text-policy` trong `test:ci:static`.

## 0.87.0

**P3 của yêu cầu dsuite: ô icon lớn, dòng tạo trong multi-select, tự vẽ nhãn dòng dropdown**
(plan v0.87.0-p3-tiles-chip-create-render-option.md (đã xoá; xem git history), Codex plan APPROVE r2). Không phá vỡ: không
dùng ba tính năng mới → DOM và hành vi y như 0.86.0.

### Added

- `td-choice-group variant="tiles"` (R7): lưới ô vuông (`aspect-ratio: 1`), icon trên, nhãn dưới (tối đa 2 dòng, cắt
  `…`); số cột tự tính theo `--td-choice-tile-min` (5.5rem), icon `--td-choice-tile-icon` (1.75rem). Radio / bàn phím /
  form / `unavailable` / `disabled` dùng chung code; viền, nền chọn, nhấn, focus, forced colors dùng lại rule của
  variant `button` (`:is(.td-choice--button, .td-choice--tiles)`, cùng specificity). `hint` + ghi chú unavailable chỉ cho
  trình đọc. Cảnh báo swatch / image / icon viết lại cho cả segmented và tiles. Adapter PHP chưa hỗ trợ (rơi về `button`).
- `td-chip-input selection-only` + attribute `create-label` (property `createLabel`) (R8): dòng tạo cuối danh sách, ghim
  đáy khi cuộn (`position: sticky` + `scroll-padding-bottom`, dòng active cuối không bị che), icon `plus`; chữ là
  `create-label` khi ô gõ rỗng, `labels.create` (`Thêm “{text}”`) khi có chữ. Kích hoạt → đóng popup, xoá chữ lọc, focus ở
  ô gõ, event `create` `{ query }`; không `change`, không đổi giá trị. Hiện cả khi 0 kết quả / chưa có option, bấm được
  khi đầy `max-items`; ↑ từ dòng đầu vòng về nó. Không có `selection-only` → cảnh báo một lần. Màu chữ dùng lại
  `--td-dropdown-create-fg`.
- `td-dropdown` property `renderOption(item, { query, selected }) => Node | string | null`: nội dung nhãn mỗi dòng option
  (thường + giàu thông tin), chèn bằng DOM API sau khi dựng chuỗi (chuỗi là text, không HTML); `null` / `''` / ném lỗi →
  nhãn chữ (`console.error`). Không áp cho trigger / dòng clear / dòng tạo; tìm kiếm vẫn theo `label`. Có hook → chiều
  cao menu luôn đo thật. Gán trước khi define vẫn nhận.

### Tests

- 3 file WTR mới (Chromium / Firefox / WebKit): `td-v087-choice-tiles` (6), `td-v087-chip-create` (7),
  `td-v087-dropdown-render-option` (4); `td-v0541-preupgrade-props` thêm `renderOption` + `createLabel`; CSP matrix thêm
  `td-choice-group` `tiles` + `td-chip-input` `selection-create`; story Tiles / MultiSelectCreate / RenderOption.

## 0.86.0

**`td-dropdown` nạp danh sách bất đồng bộ, danh sách lớn** (yêu cầu dsuite-40 R5;
plan v0.86.0-dropdown-load.md (đã xoá; xem git history), Codex plan APPROVE r3). Không phá vỡ: không gán `load` và danh
sách ≤ 200 dòng → DOM và hành vi y như 0.85.0, trừ một sửa lỗi lệch ở mục Changed.

### Added

- Property `load: () => Promise<options[]>`: tự gọi **một lần** ở lần mở menu đầu tiên. Method `reload()` (trả
  `Promise<boolean>`, không reject) nạp lại bất cứ lúc nào.
  - Đang tải: dòng trạng thái `role="status"` của menu hiện "Đang tải…", listbox `aria-busy="true"`, menu `data-load="loading"`.
  - Lỗi (reject, ném lỗi, kết quả không phải mảng object): "Không tải được" + nút "Thử lại" (`.td-dropdown__retry`, không nhận
    focus); bấm nút hoặc Enter để nạp lại, focus không rời trigger / ô tìm; `console.warn('td-dropdown: load failed', err)`.
    Mở lại sau lỗi không tự gọi.
  - Chỉ lần nạp mới nhất có hiệu lực (`reload()` chồng nhau, gán `load` mới / `null`, `destroy()` bỏ kết quả cũ).
  - Nhãn mới `TdDropdown.labels.loading`, `loadError`, `retry`.
- Danh sách hơn 200 option đang hiện: scroller mang `data-many`, mỗi dòng `content-visibility: auto` (mọi dòng vẫn trong
  DOM: bàn phím, `aria-activedescendant`, type-ahead không đổi). 2000 option có icon + mô tả + trạng thái + chữ phụ + 5
  nhóm, Chromium headless trên máy dev: mở menu ~16 ms (trước: ~77 ms), mỗi lần gõ lọc ~20–30 ms tính tới frame kế
  (trước: 55–72 ms). Test `td-v086-dropdown-perf` (Chromium): CI ngưỡng rộng 250 / 150 ms, `TD_PERF_STRICT=1` ngưỡng thật
  100 / 50 ms. 1 + max-height dòng đầu luôn được dàn trang (chiều cao menu đo đúng N dòng).

### Changed

- **Gán `options` / `updateData()` khi menu đang mở ở chế độ select** giờ giữ chữ tìm **và lọc theo nó**, giữ dòng active
  theo giá trị (dòng "Không chọn" / "Thêm mới" theo loại) và giữ vị trí cuộn — như chế độ action từ 0.85.0. Trước 0.86.0
  ô tìm giữ chữ nhưng danh sách hiện đủ, không lọc.

## 0.85.0

**`td-dropdown` chế độ "chọn để thêm"** (yêu cầu dsuite-40: ô "+ Thêm mẫu khuyến mãi" chọn từ danh mục;
plan v0.85.0-dropdown-action.md (đã xoá; xem git history), Codex plan APPROVE r3). Không phá vỡ: không có `mode="action"` và
`trigger-meta` → DOM, event và form y như 0.84.0.

### Added

- Attribute `mode="action"` (property `mode`): chọn một option thì phát event **`pick`** `{ value, item }` (callback `onPick(item)` chạy trước), đóng menu và đưa focus về trigger. Ở chế độ này:
  - không giữ lựa chọn, không phát `change`, không vào `FormData`;
  - `required`, `allow-clear`, `value` / `setValue()` / reset đều bị bỏ qua;
  - không có dấu tích;
  - dòng "Thêm mới" chạy như cũ.
- Trigger ở mode action: chữ `placeholder` màu thường (`data-action`), icon đầu mặc định `plus` (`trigger-icon="tên"` đổi icon, `"none"` tắt).
- Attribute `trigger-meta` (cả hai chế độ): chữ phụ mờ ở cuối trigger (`4/10`), vào `aria-describedby`, đổi tại chỗ.
- Attribute `keep-open` (property `keepOpen`, chỉ mode action): chọn xong menu vẫn mở; ô tìm giữ chữ; dòng active sang dòng kế còn chọn được. Gán lại `options` / `updateData()` khi menu đang mở cũng giữ chữ tìm và dòng active.
- Vùng `aria-live="polite"` ẩn với mắt đọc "Đã chọn {nhãn}" sau mỗi lần chọn: nhãn mới `TdDropdown.labels.picked` (`''` = tắt).
- Nâng cấp `<select>` dưới `mode="action"`: đọc option / nhóm như thường nhưng không chọn gì.

## 0.84.0

**`td-dropdown` dòng giàu thông tin, nhóm có tiêu đề, tìm rộng hơn** (yêu cầu dsuite-40: các ô "+ Thêm …" chọn từ danh mục;
plan v0.84.0-dropdown-rich.md (đã xoá; xem git history), Codex plan APPROVE r3). Không phá vỡ: option không dùng trường mới → DOM, hành vi
và chiều cao menu y như 0.83.0.

### Added

- Trường option mới (đều tuỳ chọn, tên cố định):
  - `icon` (tên trong registry, vẽ trong ô vuông; tên lạ → không vẽ + `console.warn` một lần mỗi tên) và `iconTone`;
  - `description` (dòng thứ hai) và `status` `{ tone, text }` (chấm màu + chữ ở cuối dòng mô tả);
  - `meta` (chữ phụ căn phải) và `keywords` (chỉ để tìm).
  - Chữ đều escape; màu từ token `td-badge` qua class, không `style`.
  - Tên truy cập của option = nhãn (`aria-labelledby`); mô tả, trạng thái và chữ phụ → `aria-describedby`.
  - Token mới `--td-dropdown-icon-size`.
- Nhóm:
  - property `groups: [{ key, label }]` quyết định thứ tự và tiêu đề; option `group` lạ hoặc thiếu → nhóm cuối không tiêu đề;
  - nhóm rỗng sau khi lọc bị ẩn; tiêu đề không nằm trong điều hướng;
  - `role="group"` + `aria-labelledby` trong listbox.
- Trigger hiện icon của option đã chọn; `trigger-icon="none"` tắt.
- `max-height` đo thật khi có dòng giàu thông tin hoặc nhóm: đúng N dòng option.
- Nâng cấp từ `<select>`: `<optgroup label>` → nhóm; `<option data-icon / data-icon-tone / data-description / data-status / data-status-tone / data-meta / data-keywords>`.
- PHP `td_dropdown` in được nhóm (`['label', 'disabled', 'options' => […]]` → `<optgroup>`) và các `data-*` trên (có cổng kiểm; cũ in y hệt).
- Attribute `search-fields` (`label description keywords`, đổi tại chỗ); nhãn `TdDropdown.labels.resultCount` (`{count} kết quả`, chỉ trình đọc màn hình nghe).

### Changed

- **Tìm kiếm mặc định** giờ tìm cả trên `description` và `keywords` của option (trước chỉ `label`). Site muốn giữ hành vi cũ: `search-fields="label"`.
- Nâng cấp `<select>` có `<optgroup>`: nhóm được **giữ** (trước 0.84.0 bị làm phẳng); option nằm ngoài mọi optgroup xếp cuối.

## 0.83.0

**`td-tabs` chế độ link — điều hướng giữa trang** (yêu cầu dsuite-40: thay thanh điều hướng phụ tự viết; plan v0.83.0-tabs-links.md (đã xoá; xem git history), Codex plan APPROVE r3).
Không phá vỡ: không thẻ nào có `href` → tablist y như 0.82.0.

### Added

- Thẻ có `href` (ít nhất một) → `td-tabs` render `<nav>` gồm `<a class="td-tabs__tab" href>` thật, cùng giao diện (rãnh + viên thuốc,
  icon, số đếm, cuộn ngang, dark mode); trang hiện tại mang `aria-current="page"`. `href` qua cổng `safeLinkUrl` và được in nguyên chuỗi
  đã viết (escape); thẻ không có `href` hợp lệ bị bỏ ở chế độ link (`console.warn`). Tên `<nav>`: `aria-labelledby` → `aria-label` →
  "Điều hướng phụ". Không role tab, không roving tabindex: mỗi link một điểm dừng Tab, mũi tên không làm gì; `panel` bị bỏ qua.
- Thẻ hiện tại: tường minh (`active-tab`, `setActiveTab(id)` — bền tới lần chọn kế tiếp) → khớp URL (cùng origin + pathname chính xác,
  bỏ một `/` cuối và query; không khớp tiền tố) → không có (không `aria-current`, viên thuốc ẩn). Attribute boolean mới **`match-hash`**:
  link `#section` khớp theo `location.hash` (mặc định tắt). Khớp lại im lặng khi `popstate` và (với `match-hash`) `hashchange`.
- Event **`tab-click`** (`{ tabId, href, event }`, cancelable): huỷ → kit chặn điều hướng gốc; method **`syncFromLocation()`** cho SPA /
  PJAX (sau `pushState`); `setActiveTab(null)` cũng về khớp URL.
- Nâng cấp `<a href>` con do server in sẵn (Blade / PHP) khi chưa gán `tabs`: `data-tab-id`, `data-icon`, `data-count`, `data-tone`,
  `aria-current="page"` → `active-tab` ban đầu. CSS `td-tabs:not(:defined) > a` cho trước khi định nghĩa. Không token mới.

### Fixed

- **Viền chấm màu (0.82.0) bị cắt mép trái** (báo bởi dsuite-40): trên trigger `td-dropdown` (`.td-dropdown__value` có `overflow: hidden`) và trong nhãn chip / dòng gợi ý `td-chip-input`, vòng viền 1px của chấm đứng sát mép đầu bị cắt. Chấm lùi vào 1px (`margin-inline-start: 1px`). Site đang tự vá bằng margin có thể bỏ bản vá.

## 0.82.0

**`swatch` cho option `td-dropdown` và `td-chip-input`** (yêu cầu dsuite-40: chọn màu sản phẩm; plan v0.82.0-option-swatch.md (đã xoá; xem git history), Codex plan APPROVE r3).
Không phá vỡ: option không có `swatch` cho DOM y như 0.81.0; marker SSR `dropdown@1` / `chip-input@1` giữ nguyên.

### Added

- Option có `swatch` (màu CSS) hiện **chấm tròn 12px** trước nhãn: `td-dropdown` ở dòng trong menu + trigger khi đang chọn
  (placeholder không có chấm); `td-chip-input` ở dòng gợi ý (cả dòng multi-select có tick) + chip. Cổng màu **giống `td-choice-group`**
  (`safeColor`: hex, `rgb()` / `hsl()`, tên màu, ≤ 64 ký tự; sai → không chấm). Màu chỉ vào `fill` của `<circle>` bằng `setAttribute`
  (không `style`, không `<style>`, hợp CSP); chấm `aria-hidden`, tên truy cập vẫn là nhãn (nhãn nên nói tên màu).
- Khai báo bằng `<option data-swatch="#ff0000">` (nâng cấp `<select>` của cả hai component) và PHP `swatch` trong mảng option của
  `td_dropdown` / `td_multiselect` (cổng `Td::safeColor`, in `data-swatch` đã escape).
- `td-chip-input`: `renderOption` / `renderChip` đặt thì chấm built-in không hiện (chủ hook tự vẽ, đọc `item.swatch`).
- Token `--td-dropdown-swatch-size` / `--td-dropdown-swatch-edge`, `--td-chip-swatch-size` / `--td-chip-swatch-edge`.

## 0.81.0

**`td-media-gallery` lưới gọn kiểu dcms2** (owner 2026-10-20; plan v0.81.0-media-gallery-dcms2-grid.md (đã xoá; xem git history), Codex plan APPROVE r2).
**Phá vỡ DOM**: marker SSR `media-gallery@2`. FormData, event, `value`, `items`, `selection`, API công khai giữ nguyên.

### Breaking

- DOM của ô ảnh đổi: **bỏ** `div.td-media-gallery__bar`. X đỏ gỡ ảnh (`button.td-media-gallery__remove`, icon `close`, không còn class `__btn`)
  và các nút `__cover-btn` / `__crop-btn` / `__edit` (trong `div.td-media-gallery__actions`) nằm **trong** `div.__media`, đè lên ảnh.
  Trường alt / chú thích vẫn là con trực tiếp của `li`.
- Nút **Thêm** chuyển vào lưới: `ul.__list > li.td-media-gallery__add-cell > button.__add` là phần tử **cuối** của `ul` (trước: anh em sau `ul`).
  Ô `li` và nút đều `hidden` khi đủ `max`; nút Thêm dạng `filled` có `svg.__sizer` để vuông như ô. Input ẩn no-JS của gallery rỗng vẫn nằm ngay sau `</ul>`.
- Marker SSR `media-gallery@1` → **`media-gallery@2`** (PHP `Td::SSR_MEDIA_GALLERY`). HTML PHP đã cache với `@1` bị cổng SSR từ chối và gallery
  **render lại an toàn** (giữ giá trị); nâng kit và HTML PHP cùng lúc để không nháy.
- Giữ nguyên cho site (dsuite): `.td-media-gallery__item` có `img` bên trong; tên truy cập của nút Thêm ("Thêm ảnh" / "Chọn ảnh").
  CSS / test nhắm `.td-media-gallery__bar` hoặc nút Gỡ dạng thùng rác phải viết lại.

### Added

- Chuột kéo **cả ô ảnh** để sắp lại (ngưỡng 4 px; nhấn nút / ô nhập không kéo; click đuôi của cú kéo bị nuốt). Cảm ứng / bút vẫn dùng tay nắm
  (luôn hiện) + chạm-để-chuyển + bàn phím; không thêm `touch-action`.
- Ô **"+"** là ô cuối lưới (gallery rỗng: chiếm cả hàng, cao `--td-media-gallery-empty-h`).
- Alt / chú thích **thu gọn** (chế độ `usage`): nút **Mô tả** (`.td-media-gallery__edit`, `aria-expanded`) hoặc bấm vào ảnh mở trường của ô đó, mỗi lần một ô;
  ô có trường lỗi luôn mở; không có JS thì các trường vẫn hiện và sửa được (ẩn chỉ bằng CSS `@media (scripting: enabled)`).
- Nút **Đặt làm ảnh bìa** (`.td-media-gallery__cover-btn`, chỉ với `cover`, ẩn ở ô đầu) — yêu cầu dsuite K3: đưa ảnh lên đầu, `input` + `change` (`reason: 'reorder'`).
- Công cụ trên ảnh (tay nắm, X, hàng nút) chỉ hiện khi rê / focus với chuột tinh; luôn hiện trên cảm ứng.
- Token `--td-media-gallery-tool-size`, `-tool-bg`, `-tool-fg`, `-remove-bg`, `-remove-fg`.
- Nhãn `edit` ("Mô tả {name}"), `makeCover` ("Đặt {name} làm ảnh bìa") — JS `TdMediaGallery.labels` và PHP `Td::MEDIA_GALLERY_LABELS`; `madeCover` (chỉ JS).
- Nội bộ: `sortable-controller` nhận option `surfaceOf` (+ `surfacePointers`, mặc định `['mouse']`); `td-sortable` / `td-repeater` không truyền nên giữ nguyên hành vi.

### Changed

- Nút trong ô là nút tròn nổi trên ảnh thay cho hàng nút dưới ảnh; vùng chạm vẫn ≥ 44 px trên cảm ứng.
- Tab trong ô: tay nắm → Gỡ → Đặt bìa → Cắt → Mô tả → alt / chú thích.
- Fixture SSR (`test/ssr`) và baseline `hint.baseline.json` (mục `mg`) sinh lại theo `@2`.

### Fixed

- Ghi chú còn thiếu của 0.80.0: `td-choice-group` ô đang chọn có nền tint — chữ `hint` / `note` (và chữ gạch của tuỳ chọn `unavailable`)
  dùng `--td-color-text-label` thay vì muted, tương phản ≥ 4.7 (cổng tương phản; `:where()` giữ luật nhấn thắng). Đã vào commit `b4db21dc`, chưa có trong mục 0.80.0.

## 0.80.0

**`td-choice-group` ô đang chọn nổi bật theo accent + floating label có khoảng thở** (owner 2026-10-16, chọn mẫu C;
plan v0.80.0-choice-selected-floating-spacing.md (đã xoá; xem git history)). Chỉ CSS: DOM, SSR, JS, PHP, API không đổi.

### Changed (visual)

- `td-choice-group` `variant="button"`: ô đang chọn có nền tint `--td-choice-selected-bg`
  (`color-mix(in srgb, var(--td-accent) 10%, var(--td-choice-bg))`), vòng 2px `--td-choice-selected` (= `--td-accent`, trước:
  `--td-color-text`) và tick ở góc dưới-cuối (tam giác `--td-choice-mark-size` 18px, dấu ✓ `--td-choice-mark-fg`). Tick là tín
  hiệu hình dạng (không chỉ dựa vào màu); ô `unavailable` đang chọn cũng có tick, ô disabled thì không. Swatch dùng cùng
  `--td-choice-selected`. Forced colors: Highlight / HighlightText.
- `td-input-field` `label-mode="floating"`: nhãn nổi có khoảng thở. Chữ nhãn cách viền trên khoảng 6 / 8 / 9 px (sm / md / lg;
  trước 3 / 5 / 5 px) và cách dòng giá trị ≥ 4px; textarea cũng vậy. Chiều cao 48 / 56 / 64 px giữ nguyên; textarea tối thiểu
  86 / 98 / 108 px (trước 84 / 96 / 108); trên cảm ứng ô `sm` cao 49 px.

### Fixed

- `td-input-field` / affix: chữ tiền tố / hậu tố ngắn (`prefix="https://"`) không còn bị bóp thành `http…` khi ô còn chỗ
  (`flex-shrink: 0`). Trần `max-inline-size: 50%` + `…` giữ nguyên: affix dài hơn nửa ô vẫn bị cắt, vùng nhập không về 0.

### Added

- Token `--td-choice-selected`, `--td-choice-selected-bg`, `--td-choice-selected-fg`, `--td-choice-mark-fg` (màu, theo theme),
  `--td-choice-mark-size`, `--td-choice-mark` (`block`; `none` = tắt tick). Đổi `--td-accent` phải đặt ở `:root` hoặc vùng
  `data-td-theme` (ADR 0020) thì ô chọn mới đổi màu theo. Giữ kiểu cũ: `--td-choice-selected: var(--td-color-text);
  --td-choice-selected-bg: var(--td-choice-bg); --td-choice-mark: none`.

## 0.79.2

**`td-media-field` `hide-alt`** (yêu cầu dsuite K-A5-5; hướng chốt qua Codex think-about; plan v0.79.2-media-field-hide-alt.md (đã xoá; xem git history)). Không phá vỡ.

### Added

- Attribute boolean `hide-alt` (PHP `'hide_alt' => true`): ở chế độ `usage`, ẩn ô "Mô tả ảnh (alt)" bằng CSS. DOM, marker `media-field@2`, FormData không đổi:
  vẫn gửi `name[alt]` (alt hiện có), `selection[0].usage.altText` = chuỗi đã gửi; nút cắt / crop / focal giữ nguyên. Site in alt đã lưu vào `alt` để lưu lại không mất.

## 0.79.1

**`td-media-field` y hệt dcms2** (owner 2026-10-18: "làm giống như bên dcms2 đi"; plan v0.79.1-media-field-dcms2-exact.md (đã xoá; xem git history)). Chỉ CSS: DOM, marker `media-field@2`, PHP, JS, API không đổi.

### Changed (visual)

- Khung nét đứt `--td-color-text-muted` ở **cả hai** trạng thái (trước: có ảnh nét liền `--td-color-border`); rê chuột tinh lên ô có ảnh: viền `--td-color-text`.
- Khung rỗng chỉ có icon: chữ gợi ý mặc định ("Chọn ảnh"…) `display: none`; đặt `prompt="…"` (PHP `prompt`) thì chữ hiện lại, `hide-hints` vẫn ẩn nó. Chữ gợi ý không nằm trong tên trợ năng nên trình đọc màn hình không đổi.

## 0.79.0

**`td-media-field` kiểu placeholder dcms2: bỏ nút "Đổi ảnh" / "Gỡ", X đỏ ở góc khung, nút cắt dạng icon; thêm `hide-label` / `hide-hints` / `--td-media-field-frame-radius`**
(yêu cầu dsuite K-A5-4, owner duyệt 2026-10-17; plan v0.79.0-media-field-placeholder.md (đã xoá; xem git history)). Mặc định mới của cả kit (không opt-in).
Form (FormData, event, `value`, picker) không đổi.

### Breaking

- **DOM đổi, marker SSR `media-field@1` → `media-field@2`** ([ADR 0012](docs/internal/decisions/0012-ssr-hydration.md)). Bỏ `div.td-media-field__actions` và `button.td-media-field__replace`.
  `.td-media-field__crop-btn` / `.td-media-field__remove` là nút icon tròn (`.td-media-field__tool`) trong `.td-media-field__frame > .td-media-field__tools`
  (anh em của `__open`, không lồng nút trong nút). `span.td-media-field__ratio` chuyển ra **dưới khung** (cả trống lẫn có ảnh). Markup PHP `@1` còn cache bị cổng SSR
  từ chối → render lại an toàn (giữ value / alt đang gõ / focus). CSS site đè `__actions` / `__replace` phải xoá; xem [nâng cấp 0.79.0](docs/upgrading/breaking-changes.md#0790).
- `TdMediaField.labels.replace` **deprecated**: giữ key (ghi đè không vỡ), không còn render; bỏ ở 1.0.

### Changed (visual)

- Cả khung bấm được để chọn / đổi ảnh. Trống: nét đứt + vòng tròn xám (`--td-media-field-empty-icon-size` 4rem) có icon `{kind}` + `prompt` nhỏ; có ảnh: nét liền, hover tinh viền đậm hơn.
- X tròn đỏ (28px) ở góc trên-cuối khung đè lên ảnh; con trỏ tinh `opacity: 0` → hiện khi `:hover` / `:focus-within` của khung; con trỏ thô / không hover: luôn hiện.
  Vùng chạm cảm ứng ≥ 44 × 44 (`::before`, hai vùng chỉ chạm mép nhau), trạng thái nhấn `data-td-pressed` (ADR 0019; `.td-media-field__tool` thêm vào `PRESS_TARGETS`).
  Field `disabled` ẩn nút. Forced colors: `ButtonFace` / `ButtonText` + viền.
- Tên trợ năng nút công cụ: "Gỡ {nhãn}" / "Cắt ảnh {nhãn}"; Tab: ô → Cắt → Gỡ.

### Added

- Attribute boolean `hide-label` (nhãn ẩn khỏi mắt kiểu `td-sr-only`, vẫn là tên trợ năng) và `hide-hints` (ẩn `prompt` + chữ tỉ lệ); PHP `td_media_field(…, ['hide_label' => true, 'hide_hints' => true])`. Thuần CSS.
- Token (đều dùng `var(--x, mặc định)`, **không** khai báo trên `:root` để mặc định theo theme): `--td-media-field-frame-radius` (`var(--td-radius-md)`), `-tool-size` (1.75rem), `-remove-bg` / `-remove-fg`,
  `-tool-bg` (`rgb(0 0 0 / 60%)`) / `-tool-fg`, `-tool-shadow`, `-empty-icon-size` (4rem), `-empty-icon-bg`.

### Tests

- `src/form/td-v079-media-field-placeholder.engines.browser-test.js` (Chromium / Firefox / WebKit, chuột thật); các test media-field / narrow / SSR / PHP / fixture cập nhật sang DOM mới.
- CSP matrix: baseline `td-media-field.*` chụp lại có chủ đích (DOM mới), thêm state `tools` (touch, X luôn hiện) và `hide`. Touch lane: X hiện không cần hover, vùng chạm ≥ 44 không chồng,
  chạm mép trong mỗi vùng ra đúng hành động, trạng thái nhấn của X và nút cắt.

### Demo

- `demo.html`: ô media-field `hide-label hide-hints` + `--td-media-field-frame-radius: 0` (class trong `demo.css`).

## 0.78.0

**`TdModal.show({ backdropCloses: true })`: bấm nền mờ đóng modal — opt-in, mặc định tắt** (yêu cầu của dwp khi port sang td,
2026-10-17; plan v0.78.0-modal-backdrop-closes.md (đã xoá; xem git history); [ADR 0006](docs/internal/decisions/0006-modal-no-backdrop-close.md) § Addendum v0.78.0).
Mặc định không đổi: không có option thì bấm nền vẫn không bao giờ đóng.

### Added

- `backdropCloses` (boolean, mặc định `false`) của `TdModal.show()`. Chỉ cú bấm (chuột / chạm) **bắt đầu và kết thúc trên nền** của
  chính dialog mới đóng: bôi chữ trong dialog rồi kéo ra nền, hay nhấn trên nền rồi nhả trong dialog, không đóng.
- Đi chung đường với Escape (`escapeCloses`): không đóng khi action đang bận; chạy `beforeClose` với `reason: 'backdrop'` (kiểu `reason`
  thêm giá trị này); chỉ modal trên cùng phản ứng. Hộp thoại Promise (`confirm` / `alert` / `prompt`) bỏ qua option.
- Không đổi markup, CSS, token, PHP.

### Tests

- `src/feedback/td-v078-modal-backdrop.engines.browser-test.js` (Chromium / Firefox / WebKit, chuột thật): mặc định tắt, đóng một lần +
  trả focus, kéo từ trong ra / từ nền vào không đóng, bận, guard, chồng hai modal, chạm, hộp thoại Promise.

### Demo

- `demo.html` bổ sung các component còn thiếu: Hint, Rating, Carousel, Icon, Media gallery, Check matrix, lưới media field 0.77
  (ô vuông, crop, avatar tròn), cropper `pan`, badge kính; nút modal `backdropCloses`.

## 0.77.0

**`td-media-field`: khung xem trước luôn là ô vuông 1:1, ảnh `contain` bên trong (mặc định mới); tắt bằng `preview-shape="ratio"`**
(owner qua dsuite, 2026-10-16; plan v0.77.0-media-field-square.md (đã xoá; xem git history)). Mẫu là placeholder của dcms2 media picker
(`aspectRatio` mặc định `1/1`, ảnh `object-contain`). Trước đây khung theo `aspect-ratio` (hoặc theo tỉ lệ ảnh khi không đặt) và ảnh `cover`.

### Changed

- **Mặc định cho mọi site**: `.td-media-field__frame` / `.td-media-field__open` vuông 1:1 cả lúc trống lẫn có ảnh, kể cả khi có `aspect-ratio` (banner `16/7`
  cũng vuông). Ảnh `object-fit: contain`, căn giữa (ảnh dọc / ngang có khoảng trống hai bên). Cạnh = `min(--td-media-field-frame-w, 100% ô, --td-media-field-max-h)`;
  `--td-media-field-max-h` (24rem) nay là cạnh tối đa của ô vuông. Site muốn ô to hơn thì tăng token đó.
- `aspect-ratio` vẫn dùng cho tỉ lệ khung cắt (`crop-ratio` mặc định theo nó) và chữ tỉ lệ (`16:7`) trong ô trống; SVG sizer vẫn được in (JS + PHP) nhưng bị ẩn ở chế độ vuông.
- `croppable` có crop: ô vuông hiện **đúng vùng đã cắt** (contain trong ô), qua `span.td-media-field__view` mới (CSSOM `--_td-mf-view-w` / `-h`), kể cả crop tự do (không `aspect-ratio`).
  Chưa có crop hoặc chưa biết kích thước ảnh: ảnh gốc contain.
- `preview-fit` chỉ còn tác dụng ở `preview-shape="ratio"` (chế độ vuông luôn contain).

### Added

- Attribute `preview-shape="ratio"` (không phân biệt hoa thường, khớp nguyên văn: ` ratio ` có khoảng trắng KHÔNG phải opt-out) = đúng hành vi 0.76.0 (khung theo `aspect-ratio`,
  không có thì theo tỉ lệ ảnh; `preview-fit`; xem trước vùng cắt 2 %). PHP `td_media_field(…, ['preview_shape' => 'ratio'])` in `preview-shape="ratio"` (trim + không phân biệt hoa thường; giá trị khác không in gì).

Giữ kiểu cũ:

```html
<td-media-field name="hero" aspect-ratio="3/2" preview-shape="ratio"></td-media-field>
```

```php
<?= td_media_field('hero', $id, ['aspect_ratio' => '3/2', 'preview_shape' => 'ratio']) ?>
```

Không ảnh hưởng: `td-media-gallery` (ô gallery vốn vuông), `td-media-picker`, `td-cropper`.

## 0.76.0

**`td-badge` đổi kiểu mặc định sang "tinted" (nền pastel đậm vừa, chữ đậm, không viền nhìn thấy, bóng đổ mềm hai lớp) và thêm biến thể kính `--glass` (opt-in)**
(owner kit, 2026-10-16; plan v0.76.0-badge-tinted-glass.md (đã xoá; xem git history), [ADR 0011 › Bổ sung v0.76](docs/internal/decisions/0011-minimal-surfaces.md)). Badge success / warning / danger / info
trước đây là nền đặc (`--td-solid-*`, chữ trắng, warning chữ đen trên amber `#f59e0b`); nay là nền ~200 + chữ ~800 (tối: nền ~900 + chữ ~200). Chữ trắng trên cam `#f97316` chỉ đạt 2.8:1
nên không làm kiểu "đặc + chữ trắng" nữa. Mọi cặp chữ / nền vẫn ≥ 4.7:1, sáng và tối.

### Changed

- **Kiểu mặc định của `.td-badge--{neutral,accent,success,warning,danger,info}`**: nền tint, chữ đậm, `--td-badge-{v}-border` mặc định `transparent` (viền 1px vẫn chiếm chỗ nên kích thước badge không đổi),
  `--td-badge-shadow` thành `0 1px 2px rgb(0 0 0 / 10%), 0 2px 6px -1px rgb(0 0 0 / 10%)` (tối có giá trị riêng `… 50%, … 45%`). `--td-badge-{v}-bg` / `-fg` đổi **giá trị** (tên token giữ nguyên);
  neutral không còn đọc `--td-color-fill` / `--td-color-on-fill` (token chung không đổi). `--td-solid-*` và nút không đổi. `--outline` / `--stamp` không đổi.
- **Badge accent theo accent của site đậm hơn**: nền `accent 22 % + #fff` (tối `accent 40 % + #111113`), chữ `accent 62 % + #000` (tối `accent 30 % + #fff`). Bộ sinh theme (`palette.js`) đổi
  shade `0.14 / 0.26` thành `0.22 / 0.40`; **`ALGORITHM_VERSION` 4 → 5** (cùng seed cho ra `--td-badge-accent-bg` khác: sinh lại file theme bằng `npx td-theme`).
- Token badge nay có giá trị riêng theo giao diện tối nên được đăng ký trong `SCHEME_TOKENS` của bộ sinh theme (palette sinh ra ở chế độ tối nhận đúng màu tối): `--td-badge-{neutral,success,warning,danger,info}-{bg,fg}`,
  `--td-badge-shadow`, `--td-badge-{v}-glass-fg`, `--td-badge-glass-edge`, `--td-badge-glass-highlight`. Không phải token hợp đồng (`THEME_TOKENS_VERSION` không đổi).

Site đang dựa vào badge đặc kiểu cũ thì đặt lại token (không cần sửa markup):

```css
/* khôi phục badge đặc của 0.36 → 0.75 */
:root {
  --td-badge-success-bg: var(--td-solid-success-bg);   --td-badge-success-fg: var(--td-solid-success-fg);
  --td-badge-warning-bg: var(--td-solid-warning-bg);   --td-badge-warning-fg: var(--td-solid-warning-fg);
  --td-badge-danger-bg:  var(--td-solid-danger-bg);    --td-badge-danger-fg:  var(--td-solid-danger-fg);
  --td-badge-info-bg:    var(--td-solid-info-bg);      --td-badge-info-fg:    var(--td-solid-info-fg);
  --td-badge-neutral-bg: var(--td-color-fill);         --td-badge-neutral-fg: var(--td-color-on-fill);
  --td-badge-success-border: #0f5a2b;  --td-badge-warning-border: #ac6f08;
  --td-badge-danger-border:  #9a1b1b;  --td-badge-info-border:    #1a45a5;  --td-badge-neutral-border: #ababac;
  --td-badge-shadow: 0 1px 2px rgb(0 0 0 / 12%);
}
```

### Added

- **`.td-badge--glass`** (opt-in): cùng bảng màu nhưng nền trong suốt 85 % (`color-mix`) + `backdrop-filter: blur(12px) saturate(160%)`, viền trắng mảnh và vệt sáng mép trên; nên dùng khi badge nằm trên ảnh / nền màu.
  Chữ kính riêng `--td-badge-{v}-glass-fg` (đậm hơn một nấc: ≥ 4.7:1 trên **mọi** nền phía sau ở alpha 85 %). Token: `--td-badge-glass-alpha` (85 %), `--td-badge-glass-blur` (12px), `--td-badge-glass-edge`,
  `--td-badge-glass-highlight` (+ 6 token `-glass-fg`). Đi cùng `--outline` / `--stamp` thì không có tác dụng.
- **Dự phòng đặc** (nền tint, không blur): trình duyệt thiếu `backdrop-filter` / `color-mix`, `prefers-reduced-transparency`, **`<html data-td-glass="off">`** (cùng công tắc với `glass.css`; đường duy nhất trên Safari / iOS),
  `prefers-contrast: more`, `forced-colors`.
- **PHP `td_badge($text, ['glass' => true])`** in thêm class `td-badge--glass`.
- Story Glass (trên nền gradient); test engines `td-v076-badge-tinted` (3 engine), cặp tương phản `--glass` (chữ trên tint pha 85 % lên nền đen / trắng và trên nền đặc) trong `test:contrast`,
  state CSP `td-badge.glass`.

### Ghi chú

- Đổi giao diện, không đổi API; nhóm "đổi giao diện" trong [breaking-changes](docs/upgrading/breaking-changes.md#0760). Pill đếm của `td-tabs` (0.70.0) dùng token `--td-badge-*` nên đổi theo.
- Baseline `td-badge.*` của gate CSP chụp lại có chủ đích; `golden.json` ghi các delta badge (sáng + tối) và các token mới.

## 0.75.0

**Cropper `pan` (M2): `mode` / `shape` đi qua mọi nơi nhúng `td-cropper` — hộp thoại, `td-media-field`, `td-media-gallery`, media picker và helper PHP**
(owner kit, 2026-10-14; plan v0.73.0-cropper-pan-mode.md (đã xoá; xem git history), [ADR 0036](docs/internal/decisions/0036-cropper-pan-mode.md)). Ví dụ avatar tròn:
`<td-media-field usage croppable crop-ratio="1" crop-mode="pan" crop-shape="circle">`. Hoàn toàn opt-in: vắng tham số thì `<td-cropper>` trong hộp thoại
không có attribute `mode` / `shape` (DOM và hành vi giống từng byte 0.74.0).

### Added

- **`TdCropper.openDialog({ mode, shape })`** (= `openCropDialog`): `mode: 'pan'` ⇒ `<td-cropper mode="pan">`, `shape: 'circle'` ⇒ `shape="circle"`. Chỉ hằng `pan` / `circle` được đặt lên cropper;
  mọi giá trị khác (`box`, `rect`, lạ, rỗng, không phải chuỗi) ⇒ không đặt attribute.
- **`<td-media-field crop-mode crop-shape>`** (cần `usage` + `croppable`): áp cho cả nút "Cắt ảnh" lẫn bước cắt của picker (field luôn đặt `crop` ở `open()`, nên thắng `pickerOptions.crop` /
  `configureDefaults({ crop })`). Chỉ giá trị khác mặc định mới được đưa vào object `crop` (vắng ⇒ object y như 0.74.0). Thiếu `usage` ⇒ cùng cảnh báo một lần với `croppable`.
- **`<td-media-gallery crop-mode crop-shape>`** (cần `usage`): áp cho hộp cắt của mọi ô; thêm vào `observedAttributes` và danh sách attribute host nhận lại từ SSR.
- **`TdMediaPicker.open({ crop: { mode, shape } })`** / `configureDefaults`: `resolveOptions` chuẩn hoá thành `cropResolved = { aspectRatio, allowFocalPoint, mode: 'box' | 'pan', shape: 'rect' | 'circle' }`.
- **PHP `td_media_field` / `td_media_gallery`: option `crop_mode`, `crop_shape`** in `crop-mode="pan"` / `crop-shape="circle"` (chỉ hằng của kit, không in lại chuỗi của site); hai tên thêm vào danh sách
  attribute dành riêng của `attrs`. Giá trị khác im lặng không in; thiếu `usage` ⇒ bỏ + một `E_USER_WARNING`.
- `parseCropMode()` / `parseCropShape()` trong `src/utils/media-field-model.js` (văn phạm của attribute `td-cropper`: `trim().toLowerCase()`, danh sách trắng) và bảng parity `CROP_MODE_CASES` /
  `CROP_SHAPE_CASES` (JS = PHP). Test engines `td-v075-cropper-pan-embeds` (3 engine), test node cho model, `resolveOptions` và hai helper PHP.

### Ghi chú

- Không phá vỡ: không token, CSS, nhãn, event hay state CSP mới; ảnh xem trước tròn của field / gallery là CSS của site (recipe trong [media-field.md](docs/components/media-field.md#avatar-tròn-0750)).
- `cropResolved` của `resolveOptions` giờ luôn có `mode` / `shape` (test node của 0.35 cập nhật theo); API công khai của picker không đổi.

## 0.74.0

**`td-media-picker`: hai khu "Album" và "Ảnh" ở cấp ngoài nhận ra ngay, bìa album không bị cắt, thẻ album kiểu "chồng ảnh"** (yêu cầu từ site dsuite, owner kit đã duyệt phương án B;
plan v0.74.0-media-picker-album-sections.md (đã xoá; xem git history)). Không đổi API JS, adapter, request hay event.

### Changed

- **Bìa album `object-fit: contain`** (trước là `cover`): ảnh sản phẩm nền trắng không còn bị cắt; phần thừa là nền `--td-color-surface-muted`.
- **Thẻ album kiểu "chồng ảnh một lớp"**: bìa 4:3 có viền 1px (`--td-color-border`) và bo góc `--td-radius-md`; MỘT lớp mỏng lệch lên trên sau bìa (`::before`,
  viền `--td-color-border-strong`, không thêm phần tử HTML); tên + số ảnh nằm dưới bìa. Nút `.td-media-picker__coll` **không còn** viền / nền / bóng / `overflow: hidden` —
  viền, bo góc và hình nhấn chuyển sang `.td-media-picker__coll-cover` (hover và nhấn đổi viền bìa sang accent; lớp tint nhấn là `::after` của bìa, chỉ có khi đang nhấn).
  Site đang ghi đè các thuộc tính đó trên nút cần chuyển sang bìa.
- **Tiêu đề hai khu cùng kiểu** (chữ `--td-text-sm`, `--td-fw-medium`, `--td-color-text`; số đếm màu phụ, weight thường): "Album n" (heading cũ, trước là chữ mờ) và **"Ảnh n"** mới
  ngay trước lưới, có đường kẻ `1px solid var(--td-color-border)` phía trên. "Ảnh" chỉ hiện khi dải album hiện. Số khu Album = số thẻ (`n+` khi `truncated`); số khu Ảnh = `total`
  của `list()`, hoặc số ảnh đang hiện khi chỉ có một trang, hoặc không có số (cursor không `total`, đang tải, lỗi).

### Added

- Nhãn `collectionsMore` (`'{n}+'`) và `itemsHeading` (`'Ảnh'`; picker chỉ `kinds: ['video']` / `['file']` dùng `kind.video` / `kind.file`).
- Phần tử `h4.td-media-picker__items-heading` và `span.td-media-picker__section-count` (chỉ ở phiên có bộ sưu tập). State CSP `td-media-picker.collections`; ca test engines
  `td-v074-media-picker-album-sections`, ca responsive `media-picker-collections` (360 / 768 / 1280), hàng `picker collection` ở `test:touch`, cặp contrast `section-count`.

### Ghi chú

- Không phá vỡ: API / adapter / request / event giữ nguyên; phiên không có bộ sưu tập có DOM giống từng byte 0.73.0; không token mới (golden không đổi).
- Cropper M2 (option cho hộp thoại / media field / gallery / picker / PHP) dời sang **0.75.0** vì 0.74.0 dành cho picker.

## 0.73.0

**`td-cropper` kiểu `mode="pan"`: khung cố định, kéo / phóng ảnh bên dưới (avatar) — mốc M1; kiểu cũ `box` không đổi** (owner kit, 2026-10-14;
plan v0.73.0-cropper-pan-mode.md (đã xoá; xem git history), [ADR 0036](docs/internal/decisions/0036-cropper-pan-mode.md)). Option cho hộp thoại, media field / gallery / picker và PHP là mốc M2, xong ở [0.75.0](#0750) (dời sang 0.75.0 vì 0.74.0 dành cho picker).

### Added

- **`mode`** (`box` mặc định | `pan`): `pan` đặt khung cố định giữa vùng cắt (cách mép `--td-cropper-pan-inset`) và người dùng kéo / phóng **ảnh**. Luôn có tỉ lệ (`aspect-ratio` → preset đang chọn, bỏ mục
  "Tự do" → 1:1), không tay nắm, không bao giờ cắt tự do. Kéo ảnh ở bất kỳ đâu trên vùng cắt (không ngưỡng kéo), wheel quanh con trỏ, pinch phóng quanh và theo trung điểm, phím mũi tên dịch ảnh,
  nút − / +, "Đặt lại". Đổi tỉ lệ giữ tâm + zoom tương đối. Giá trị lạ = `box`, im lặng.
- **Thanh trượt zoom** `<td-slider class="td-cropper__zoom">` (dùng lại `td-slider`, chỉ tạo ở `pan`) cùng hàng giữa nút − và +; thang logarit; `crop-input` / `crop-change` với `source: 'button'`.
- **`shape`** (`rect` mặc định | `circle`): vẽ khung tròn, chỉ khi `mode="pan"` và tỉ lệ đang áp dụng 1:1; kết quả vẫn là hình vuông bao. Cấu hình tĩnh sai ⇒ một cảnh báo mỗi element.
- **Trần phóng to 8×** ở `pan` (một pixel ảnh vẽ tối đa 8 pixel màn hình): trần kích thước phần tử, không phải trần chất lượng; chỉ chặn chiều phóng to.
- **1:1 ở `pan` ra pixel vuông tuyệt đối** (`pixels.width === pixels.height`); output của `box` không đổi một byte.
- Token `--td-cropper-pan-inset` (`24px`); nhãn `TdCropper.labels.zoom` ("Thu phóng ảnh") và `panHelp`; attribute trạng thái `data-mode="pan"` / `data-shape="circle"` do JS đặt (kiểu `box` không có);
  `pan` tắt công cụ điểm trọng tâm (giá trị `focal` có sẵn vẫn được giữ và trả ra).
- Story: "Avatar: khung cố định 1:1", "Avatar tròn", "Pan + preset tỉ lệ", "Pan: ảnh lớn 4000 × 3000" (ảnh mẫu `test/fixtures/crop-large.png`).
- Cổng trợ năng `test/engines/cropper-pan-a11y.spec.mjs` (cây trợ năng của `pan` trên Chromium / Firefox / WebKit, kiểu `box` làm đối chứng). Ở `pan`, câu trợ giúp của tay nắm và điểm trọng tâm
  (không có ở kiểu này) được ẩn khỏi trình đọc màn hình.
- Cử chỉ bị cắt ngang ở `pan`: đổi `mode`, `disabled` hoặc gỡ element khi đang kéo thanh trượt ⇒ về khung lúc bắt đầu, không event (như kéo bị huỷ); `pointercancel` trên thanh trượt ⇒ chốt (`crop-change`).

### Ghi chú

- Vắng `mode` / `shape`: DOM, CSS hiệu lực và hành vi giống 0.72.0 (7 baseline CSP liên quan crop không đổi một byte; thêm state `td-cropper.pan`, `td-cropper.pan-circle`). Site tự đặt attribute tên `mode` /
  `shape` lên `<td-cropper>` cho việc riêng sẽ bị ảnh hưởng (rủi ro rất thấp).
- `td-cropper.js` nay import `td-slider.js` (`module-graph.json` đổi); site dùng `td.css` đã có CSS slider.
- Trợ năng: dịch ảnh (và dịch khung ở `box`) chỉ bằng kéo hoặc bàn phím — chưa đạt WCAG 2.5.7 cho phần dịch, ghi trong [accessibility](docs/guides/accessibility.md). Docs: [cropper.md › Hai kiểu thao tác](docs/components/cropper.md#hai-kiểu-thao-tác--mode-0730).

## 0.72.0

**`td-media-picker`: `autoSelectFirst` mặc định chỉ bật cho picker chọn MỘT ảnh — picker `multiple` (album, `td-media-gallery`) mở ra chưa chọn gì** (owner kit: "ko nhé";
plan v0.72.0-auto-select-single-only.md (đã xoá; xem git history), [ADR 0013 § Bổ sung v0.72](docs/internal/decisions/0013-media-picker-boundary.md#bổ-sung-v072)).

### Changed

- **Đổi hành vi (mặc định).** 0.68.0 bật `autoSelectFirst` cho mọi picker, kể cả `multiple`. Từ 0.72.0, khi không đặt option, mặc định **theo `selection.mode`**: picker một ảnh (mặc định của
  `open()` và của `td-media-field`) vẫn chọn sẵn asset đầu tiên chọn được như 0.68; picker `multiple` (album, `td-media-gallery`) **mở ra chưa chọn gì**, "Chèn" tắt tới khi người dùng chọn, và từ 720px
  khung chi tiết vẫn xem trước ảnh đầu. Tính theo chế độ, không theo `maxItems` (`multiple` còn một chỗ trống vẫn là `multiple`).
- Giá trị đã đặt thắng ở cả hai chế độ, quy tắc 0.68 giữ nguyên: chỉ boolean `false` tắt, mọi giá trị khác có mặt (kể cả `true`) bật, `null` / `undefined` = chưa đặt (rơi về mặc định theo chế độ,
  không đè lớp dưới). `autoSelectFirst: true` tường minh trên `multiple` (qua `open()`, `pickerOptions` của gallery hay `configureDefaults`) vẫn chọn sẵn một ảnh, như 0.67.
- Việc site cần làm: không phải sửa gì nếu muốn đúng hành vi mới. **Site còn `configureDefaults({ autoSelectFirst: true })` từ 0.67.0** (0.68.0 từng bảo dòng đó "vô hại") vẫn có picker `multiple`
  chọn sẵn: bỏ dòng đó (với picker một ảnh nó đã thừa từ 0.68). Muốn một picker `multiple` chọn sẵn ảnh đầu: `open({ autoSelectFirst: true, selection: { mode: 'multiple' } })` hoặc
  `gallery.pickerOptions = { autoSelectFirst: true }`. Site đã đặt `autoSelectFirst: false` ở album / gallery theo gợi ý của 0.68: dòng đó giờ thừa, vô hại. Test của site dựa vào "picker `multiple`
  mở ra đã có một ảnh được chọn" phải bật tường minh.

### Ghi chú

- Mã chỉ đổi một dòng ở `resolveOptions` (mặc định tính ở đó vì `selection` không bao giờ lấy từ `configureDefaults`); logic picker, DOM, CSS, token, sự kiện và PHP không đổi.
- Docs: [Tự chọn ảnh đầu](docs/components/media-picker.md#tự-chọn-ảnh-đầu-khi-mở--autoselectfirst-0670) (tiêu đề về lại "(0.67.0)" để các liên kết cũ chạy lại; trước đó đuôi "bật mặc định từ 0.68.0" làm hỏng neo),
  [media-gallery.md](docs/components/media-gallery.md), [media-field.md](docs/components/media-field.md). Test mới: `td-v072-media-gallery-auto-select` (picker thật qua `td-media-gallery`, trước đó chưa
  test nào mở picker thật từ gallery); bộ `td-v067-…` đổi các ca `multiple` sang `autoSelectFirst: true` tường minh và thêm ca mặc định mới.

## 0.71.0

**`td-media-field`: bề rộng riêng cho khung ảnh (`--td-media-field-frame-w`) · `td-table`: thông báo rỗng canh theo vùng đang nhìn thấy** (yêu cầu K10 / K11 của dsuite,
owner kit duyệt; plan v0.71.0-field-frame-table-empty.md (đã xoá; xem git history)).

### Added

- Token **`--td-media-field-frame-w`** (mặc định `100%`): bề rộng của **riêng khung ảnh** của `td-media-field` (độ dài hoặc phần trăm của ô, tối đa bằng ô; là custom property nên
  đặt trên cha là đủ). Nhãn, nút "Đổi ảnh" / "Gỡ", gợi ý, ô alt và dòng lỗi giữ bề rộng của ô, nên ô logo vuông nhỏ (vd `7.5rem`) không còn ép chúng vào 120px. Khung giữ tỉ lệ
  (`aspect-ratio`), xem trước vùng cắt co theo khung; ngưỡng xếp dọc hai nút (< 360px) vẫn tính theo ô, không theo khung. Không đặt token: bố cục không đổi.
  Chi tiết: [media-field.md](docs/components/media-field.md#khung-nhỏ-trong-ô-rộng---td-media-field-frame-w-0710). Story mới `SmallFrame`.

### Fixed

- `td-table` cuộn ngang (vd `layout="table"` trên điện thoại): thông báo "không có dữ liệu" (`td-empty-state` trong ô rỗng) canh giữa theo **bề rộng cuộn** nên nằm ngoài tầm nhìn,
  lệch ra mép và bị cắt. Giờ nó canh giữa theo **vùng đang nhìn thấy** và bám mép đầu khi cuộn ngang (`position: sticky` + giới hạn `100cqi`, cùng một token `--td-space-lg` với
  khoảng đệm của ô). Bảng không cuộn và chế độ thẻ không đổi; Chrome / Edge 102–104 (không có đơn vị `cqi`) giữ cách cũ.

### Ghi chú

- Test `td-drawer` ("show() / close() are idempotent…") hết dùng chờ cố định làm tín hiệu sẵn sàng (đã đỏ một lần trên CI chậm): chờ sự kiện `open` / `close` theo điều kiện, và giữ
  một cửa sổ quan sát 450 ms có chủ ý để vẫn bắt được sự kiện bắn đôi. Chỉ đổi test, không đổi mã sản phẩm.

## 0.70.0

**`td-tabs`: số đếm có màu cạnh nhãn thẻ (`count`, `tone`, `setTabCount`)** (yêu cầu K9 của dsuite, owner kit duyệt;
plan v0.70.0-tabs-counts.md (đã xoá; xem git history), [ADR 0035](docs/internal/decisions/0035-tabs-count-pill.md)).

### Added

- Mỗi mục của `tabs` nhận `count` (số hữu hạn hoặc chuỗi; `null` / `undefined` / trống / `NaN` = không vẽ; `0` vẽ "0"; chuỗi hiển thị nguyên văn, không cắt) và `tone`
  (`neutral` | `info` | `success` | `warning` | `danger`, cùng bộ tone của badge; thiếu hoặc lạ → `neutral`): một viên thuốc nhỏ sau nhãn, chữ số `tabular-nums`.
- **`setTabCount(tabId, count, tone?)`** (trả `boolean`): đặt, đổi hoặc xoá viên số đếm của một thẻ **tại chỗ**. Thanh và các nút giữ nguyên là cùng phần tử nên focus, thẻ đang chọn
  và roving tabindex không đổi; không phát `tab-change`. `count` rỗng (`null`…) xoá viên thuốc (cho số đếm đến muộn); `tone` bỏ trống giữ tone hiện có. Id không tồn tại → `false`,
  không làm gì. Đo lại bề rộng, chế độ cuộn và viên chỉ báo **một lần** gộp theo khung hình, kể cả khi gọi lúc phần tử đang bị gỡ khỏi DOM.
- Tên truy cập của thẻ có số là **"Nhãn, 12"** (từ nội dung, không `aria-label`); màu không là tín hiệu duy nhất. Viên thuốc dùng lại cặp màu đặc của badge
  (`--td-badge-{tone}-bg` / `-fg` / `-border`): không token mới, đúng ở theme sáng / tối và forced colors (viền `ButtonText`).
- Viên thuốc nằm cùng hàng với nhãn, không xuống dòng, và **không làm thẻ cao hơn** (dải lọc không giật khi số đếm đến muộn). Số dài làm thẻ rộng ra và có thể chuyển hàng
  thẻ sang chế độ cuộn ngang, như một nhãn dài.
- Không có `count` thì DOM, CSS hiệu lực và hành vi giống từng byte 0.69. Gán lại `tabs` vẫn dựng lại cả thanh (count / tone của mảng mới thắng `setTabCount`).

## 0.69.0

**`td-button` / `td_button`: biến thể `plain`, nút chữ cho hành động nằm trong dòng chữ** (owner kit, 2026-10-12, từ ảnh chụp của dsuite;
plan v0.69.0-button-plain.md (đã xoá; xem git history)).

### Added

- `variant="plain"` (PHP: `'variant' => 'plain'`): giống `ghost` (chữ accent, không nền, không bóng) nhưng **không padding ngang và
  không viền**, nên hộp của nút đúng bằng nội dung và icon / nhãn bắt đầu **đúng mép cột chữ** (ghost thụt vào bằng padding của nó:
  cỡ `sm` ≈ 14,6px). Dành cho hành động dạng chữ đặt trong luồng chữ, ví dụ "Gợi ý lại theo tên" dưới dòng helper của ô nhập.
  - Hover và nhấn **chỉ đổi màu chữ** (không gạch chân, không nền, không bóng); vòng focus như mọi nút; disabled vẫn trong suốt.
  - Dùng lại token của ghost (`--td-btn-ghost-fg`, `-hover-fg`, `-hover-fg-fallback`): không token mới, theme và palette không đổi.
  - `color` / `text-color` bị bỏ qua với `plain`. Không dùng trong `.td-alert__actions` / `.td-empty-state__actions` (kéo nút 100%).
    Bảng, modal và empty-state có danh sách `variant` riêng chưa có `plain` (rơi về `secondary`).
- Không đổi gì cho ai không dùng `plain`: các biến thể khác, baseline CSP, token và theme giữ nguyên.

## 0.68.0

**`td-media-picker`: `autoSelectFirst` bật mặc định** (owner kit, 2026-10-12: "bật đê";
plan v0.68.0-auto-select-default-on.md (đã xoá; xem git history), [ADR 0013 § Bổ sung v0.68](docs/internal/decisions/0013-media-picker-boundary.md)).

### Changed

- **Đổi hành vi:** không đặt `autoSelectFirst` thì picker giờ **chọn sẵn asset đầu tiên chọn được** của lần tải danh sách đầu, "Chèn"
  bật ngay (0.67.0: mặc định tắt, mở ra chưa chọn gì). Chỉ boolean `false` mới tắt; `null` / vắng = mặc định và không đè lớp dưới
  (một `configureDefaults({ autoSelectFirst: false })` không bị `open({ autoSelectFirst: null })` bật lại).
  - Áp cho mọi chỗ mở picker, kể cả ô `td-media-field` còn trống và picker `multiple` (album, gallery: chọn sẵn một ảnh). Ô đã có ảnh
    (`selection.initialIds`) không bị đè.
  - Tắt cho cả site: `TdMediaPicker.configureDefaults({ …, autoSelectFirst: false })`; tắt một lần mở: `open({ autoSelectFirst:
    false })`, với field `pickerOptions.autoSelectFirst = false`.
  - Mọi quy tắc khác của 0.67.0 không đổi (chỉ lần tải đầu và "Thử lại" của nó, một asset, không `selection-change`, một thông báo
    live region, không chuyển focus).
- Docs `media-picker.md`, `media-field.md` và ADR 0013 ghi lại: "tự chọn bị loại" (v0.36.0, QĐ 69) không còn là mặc định.

## 0.67.0

**`td-media-picker`: chọn sẵn ảnh đầu khi mở (`autoSelectFirst`, opt-in)** (owner kit, 2026-10-11;
plan v0.67.0-auto-select-first.md (đã xoá; xem git history), [ADR 0013 § Bổ sung v0.67](docs/internal/decisions/0013-media-picker-boundary.md)).

### Added

- Option `autoSelectFirst` (boolean, mặc định `false`; trong `open()` và `configureDefaults()`): picker chọn sẵn asset đầu tiên
  chọn được của lần tải danh sách đầu, nên "Chèn" bật ngay và khung chi tiết xem trước đúng asset đó.
  - Chỉ lần tải đầu của phiên. Lần đầu bị lỗi thì "Thử lại" vẫn là lần mở đó. Không áp dụng cho tìm kiếm, bộ lọc, phân trang,
    bộ sưu tập, "Thử lại" của một lần tải khác, hay gõ tìm trước khi trang đầu về.
  - Bỏ qua khi `selection.initialIds` có phần tử, nên ô `td-media-field` đã có ảnh không bị đè; ô còn trống thì được chọn sẵn.
  - Chọn bằng code như `initialIds`: không phát `selection-change`; kết quả `confirm` mang selection; đóng picker vẫn trả
    `selection: []`.
  - Nhãn mới `autoSelected` ("Đã chọn sẵn: {name}"), gộp vào thông báo số kết quả của live region; không chuyển focus.

### Notes

- Mặc định vẫn **tắt**. v0.36.0 (QĐ 69) cố ý không tự chọn để một cú bấm "Chèn" vội không chèn nhầm; nếu bật cho mọi site thì ô logo,
  banner, SEO… sẽ chèn ảnh mới nhất. Site bật một lần: `TdMediaPicker.configureDefaults({ adapter, autoSelectFirst: true })`.
  Phiên không bật option giữ DOM, request và hành vi giống từng byte 0.66.

## 0.66.0

**Bộ sưu tập (album) trong `td-media-picker`** — yêu cầu K8 của dsuite (A2.15, 2026-10-10), owner kit duyệt 2026-10-11.
Hoàn toàn **opt-in**: adapter không có `collections` và không mở bằng `initialCollection` thì DOM, request và hành vi giống
từng byte 0.65. Xem [docs/components/media-picker.md › Bộ sưu tập](docs/components/media-picker.md#bộ-sưu-tập-0660),
[ADR 0013 › Bổ sung v0.66](docs/internal/decisions/0013-media-picker-boundary.md#bổ-sung-v066-k8), plan v0.66.0-media-collections.md (đã xoá; xem git history).

### Added

- **`adapter.collections({ query, filters, context, signal })`** (tuỳ chọn) trả `{ items: CollectionCard[], truncated? }`,
  `CollectionCard = { id, label, count?, coverUrl?, description? }`. Có hàm này thì capability `collections` bật. Kit chuẩn hoá
  (`normalizeCollections`): ≤ 20 thẻ, `id` ≤ 512, `coverUrl` qua `safeMediaUrl` (không `blob:`), `description` chỉ làm `title`.
- **Dải thẻ album** phía trên lưới: chỉ hiện khi đã gõ tìm (bật hiện sẵn bằng option `collections: { showWithoutQuery: true }`),
  một hàng cuộn ngang, dòng gợi ý "Gõ thêm để thu hẹp" khi `truncated`. Lỗi → ẩn dải + `operation-error` `collections`, lưới vẫn chạy.
- **Vào / ra bộ sưu tập**: bấm thẻ → breadcrumb "Tất cả / {album}" + nút Quay lại; ô tìm tìm trong album; Quay lại khôi phục
  query + dải cũ (không gọi lại `collections()` khi bộ lọc không đổi) và về trang 1. Lựa chọn giữ nguyên qua hai cấp.
- **`collectionId`** trong `list`, `facets`, `upload` và `uploadFromUrl`: chỉ ở phiên có bộ sưu tập (`null` ở cấp ngoài, id khi ở trong).
- **`open({ initialCollection: { id, label } })`**: mở thẳng vào album (focus vẫn ở ô tìm; không lấy từ `configureDefaults`).
- **Event `collection-change`** `{ collection: { id, label } | null, reason: 'enter' | 'initial' | 'back' }`; `operation-error`
  có thêm `operation: 'collections'`.
- **Nhãn mới**: `collections`, `allItems`, `location`, `collectionCount`, `collectionName`, `collectionsTruncated`,
  `collectionEntered`, `collectionLeft`.

### Changed

- **Esc trong một bộ sưu tập = Quay lại** (không đóng picker). Thứ tự: popup / dialog lồng → xoá chữ ở ô tìm → Quay lại → đóng.
  Ở cấp ngoài Esc giữ như cũ. Đây là ngoại lệ có chủ ý so với [ADR 0032](docs/internal/decisions/0032-calendar-picker.md) (lý do ở ADR 0013).

### Docs

- [media-picker › Bộ sưu tập](docs/components/media-picker.md#bộ-sưu-tập-0660), [security-model §6](docs/internal/security-model.md#6-media-picker--media-field),
  [breaking-changes § 0.66.0](docs/upgrading/breaking-changes.md#0660) (không phá vỡ).

## 0.65.0

**Adapter PHP dùng bản minify mặc định**: `Td::configure()` không truyền `assets` giờ là `'dist'` (owner, 2026-10-10;
[ADR 0034](docs/internal/decisions/0034-minified-dist.md) QĐ 6 cập nhật).

### Changed

- `assets` mặc định là `'dist'`: import map, `td.css` và preload trỏ vào `{baseUrl}/dist`.
  - Thiếu `dist/td.css` thì `configure()` ném `RuntimeException` ngay, câu lỗi ghi cách sửa (copy `dist/`, hoặc
    `['assets' => 'source']`), thay vì một trang mất hết CSS.
  - Đã kiểm trên repo các site: dsuite đã chạy `dist`; 135 nạp mọi URL qua `td.php`; dwp chưa dùng kit.
  - Xem [breaking-changes § 0.65.0](docs/upgrading/breaking-changes.md#0650).

## 0.64.0


**Bản minify `dist/` và preload cả chuỗi module** (đề nghị của dsuite, owner duyệt; [ADR 0034](docs/internal/decisions/0034-minified-dist.md),
plan v0.64.0-dist.md (đã xoá; xem git history)). Source vẫn là nguồn sự thật: `exports` không đổi, Vite / npm dùng như cũ.

### Added

- **`dist/`**: bản minify từng file, cùng cấu trúc với gốc package (`dist/index.js`, `dist/src/**`, `dist/td.css`), mỗi file kèm
  `.map` trỏ về `src/`. Sinh bằng `npm run build:dist` (esbuild 0.25.12, `bundle:false`, giữ tên class, cú pháp không vượt sàn
  Chrome 102 / Firefox 112 / Safari 16.4) và commit trong tag.
  Gzip: JS 955 KB → 485 KB (−49 %), `td.css` 148 KB → 63 KB (−57 %).
- **`module-graph.json`**: import tĩnh trực tiếp của từng module (không gồm `import()` lười).
- **PHP `Td::configure(…, ['assets' => 'dist'])`** (mặc định `'source'`, URL y như 0.63): import map, `td.css` và preload trỏ
  vào `{baseUrl}/dist`. `Td::assets()` trả chế độ hiện tại.
- Gate: `check:dist` (từng byte, file thừa / thiếu, source map, đồ thị, tập export giống source, tập file `npm pack` ship).
  CI thêm bộ test Chromium và gate CSP chạy trên chính byte `dist/` đã commit (`test:browser:dist`, `test:csp:dist`, cùng
  baseline với source).

### Changed

- **`Td::modulePreloads()`** in thêm mọi module mà các tên được nêu import tĩnh, trực tiếp hoặc gián tiếp: các tên trước theo
  thứ tự gọi, rồi phụ thuộc sắp theo đường dẫn, không trùng. Nhờ vậy trình duyệt tải song song cả chuỗi, không phải tải từng
  tầng import. Điều kiện là thư mục kit có `module-graph.json`; thiếu file thì in như cũ, file hỏng thì `RuntimeException`.
  Chữ ký hàm không đổi.

### Không làm

- Gộp lõi (base element, icons, utils) thành ít file hơn. Trang dùng lõi gộp cạnh subpath lẻ sẽ nạp mỗi class hai lần
  (`instanceof` sai, đăng ký thẻ lần hai báo lỗi). Preload cả chuỗi đã xoá thác nước import.

## 0.63.3

**Vá giao diện `editable` của `<td-datetime-range>`: dấu "–" cách đều hai ngày** (báo cáo của 135).

### Fixed

- 0.63.0–0.63.2 chia đôi bề rộng ô cho hai ô gõ, chữ căn trái: ô rộng thì sau ngày "Từ" thừa một khoảng trống lớn, dấu "–" dính
  sát ngày "Đến" (`26/07/2026        – 26/07/2026`). Nay mỗi ô rộng đúng bằng chữ nó hiện (placeholder khi trống, một ngày đầy đủ
  khi có giá trị — đo bằng một `span.td-dtr__sizer` ẩn cạnh ô, không JS đo), chỗ thừa dồn về trước nút lịch: dòng đọc
  `26/07/2026 – 26/07/2026` ở mọi bề rộng, mọi trình duyệt. Ô hẹp hơn chữ: hai ô co đều như trước.

## 0.63.2

**Vá `editable`: một chuỗi chèn một lần (Playwright `fill()`, đọc chính tả, thay thế chữ) không còn bị chặn thành ô trống.**

### Fixed

- 0.63.1 chặn mọi `insertText` có ký tự không phải số — kể cả cả chuỗi chèn một lần (`fill('15/03/1994')`), làm ô trống. Nay chỉ
  phím đơn bị chặn; cả chuỗi được xử lý như dán: đọc được (`15/03/1994`, `1994-03-15`) → định dạng hiển thị, không thì chỉ giữ chữ số.

## 0.63.1

**Chỉ gõ chữ số + mặt nạ khi gõ cho `editable`** (owner 2026-10-10: "gõ 11122026 thì phải hiển thị real time thành 11/12/2026",
"chỉ allow digits"). Codex
impl-review APPROVE r3 (sol / high), security-review sạch. Không đổi API / markup / sự kiện.

### Changed

- `td-datetime-picker` / `td-datetime-range` có `editable`: **chỉ gõ được chữ số** (chữ, khoảng trắng, dấu bị chặn) và ô hiện
  đúng định dạng **ngay lúc gõ** (`11122026` → `11/12/2026`; datetime `111220260930` → `11/12/2026 - 09:30`; month `031994` →
  `03/1994`). Dấu do mặt nạ viết, chỉ khi có chữ số tiếp theo (Backspace không kẹt); xoá không định dạng lại; phím `/ . - :` / cách
  điền số 0 cho phần mới có một chữ số (`1/3/1994` → `01/03/1994`); dán một ngày đọc được (`1994-03-15`…) → định dạng hiển thị, dán thứ
  khác → chỉ giữ chữ số; IME làm sạch khi gõ xong. Chốt và `change` như 0.63.0. Hàm thuần `maskTypedValue()` / `padTypedSegment()` /
  `maskCaret()` trong `src/utils/datetime.js`.

## 0.63.0

**Gõ ngày bằng tay trong `td-datetime-picker` / `td-datetime-range` — attribute `editable` (opt-in)** (yêu cầu của 135, owner duyệt
2026-10-09). Plan v0.63.0-typed-dates.md (đã xoá; xem git history), Codex plan-review APPROVE r4, impl-review APPROVE r3 (sol / high),
security-review sạch. Không có thay đổi phá vỡ — `docs/upgrading/breaking-changes.md#0630`.

### Added

- `editable` trên `td-datetime-picker` và `td-datetime-range`: ô nhập chữ + nút mở lịch (`.td-dtp__trigger` / `.td-dtr__trigger`
  vẫn mở lịch). Gõ dễ dãi: `15031994`, `15/3/1994`, `15-3-1994`, `15.3.1994`, `1994-03-15` → `15/03/1994` (năm luôn 4 chữ số; datetime
  thêm `9:05` / `0905`). Chốt khi Enter / rời ô / trước khi mở lịch: hợp lệ hoàn toàn → **một** `change` `{ value, dbValue }`; sai /
  ngoài min–max / sai thứ tự → giữ chữ đã gõ, hiện lỗi dưới ô (`aria-invalid` trên ô sai), **không** `change`, không tự kẹp. Sự kiện
  `input` / `change` gốc của ô nhập không lọt ra ngoài element. Range: hai ô Từ / Đến (`.td-dtr__input[data-side]`), mỗi lần ghi
  hợp lệ một `change`.
- Thiết bị cảm ứng (`(hover: none) and (pointer: coarse)`): ô `readonly`, chạm mở lịch như cũ — không bàn phím ảo.
- PHP: option `editable` cho `td_datetime_picker()` / `td_date()` / `td_datetime_range()` (in attribute; markup SSR không đổi).
- Labels `openCalendar*` (picker), `openCalendar`, `startInput*`, `endInput*`, `sidePlaceholder*` (range); messages `incompleteDate`
  (picker), `incompleteDatetime` (range); `parseTypedValue()` trong `src/utils/datetime.js`.

### Changed

- `messages.incomplete` của picker (datetime) nay là "Vui lòng nhập đầy đủ ngày và giờ"; câu cũ chuyển sang `incompleteDate`.

### Fixed

- `td-datetime-range`: một bên có giá trị không tồn tại (vd `start="31/02/2026"`) mở lịch như bên trống (về bên kia / `open-at` /
  hôm nay) thay vì một ngày không có thật.

## 0.62.1

**Vá lỗi: phím mũi tên trong lịch popover không còn làm ô đang chọn trượt khỏi vùng nhìn thấy** (CI `calendar-a11y` đỏ lặp lại
trên WebKit). Codex impl-review. Không đổi API / markup.

### Fixed

- `td-datetime-picker` popover ở màn thấp (vùng lịch phải cuộn): khi phím mũi tên cuộn ô đang chọn vào vùng nhìn thấy, chính cú
  cuộn đó kích hoạt việc đặt lại vị trí popover, làm vùng cuộn bị kéo ngược (~30px) và ô bị che. Nay cuộn **bên trong** popover
  không đặt lại vị trí nữa, và mỗi lần đặt lại đều giữ nguyên vị trí cuộn của người dùng.
- Lịch: bước cuộn để hiện ô đang chọn được làm tròn lên và kiểm lại một lần (WebKit lưu `scrollTop` là số nguyên, ô có kích thước
  lẻ có thể hụt < 1px).

## 0.62.0

**Đợt chỉnh giao diện: `td-alert` bỏ vạch trái, guard drawer dùng hộp xác nhận của kit, hovercard skeleton, media-picker mở như
modal, API màu cho `td-scroll-top`** (owner 2026-10-09; thiết kế alert qua Hallmark, owner duyệt mock). Plan
plan v0.62.0-polish.md (đã xoá; xem git history), Codex plan-review APPROVE r3, impl-review APPROVE r2, security-review sạch;
[ADR 0033](docs/internal/decisions/0033-polish-batch.md). Đổi giao diện — `docs/upgrading/breaking-changes.md#0620`.

### Changed

- `td-alert`: bỏ vạch màu bên trái; viền mảnh 1px bốn cạnh + **ô icon** vuông bo góc tô nhạt theo biến thể (≥ 3,2:1 icon trên ô
  với mọi palette sinh ra); cao thêm ~5px. Markup không đổi. Token `--td-alert-{v}-accent` / `--td-alert-accent-width` còn khai
  báo nhưng không còn tác dụng.
- `td-hovercard` nội dung tải từ `url`: khung **skeleton** (avatar + dòng) thay spinner, giữ kích thước khi chuyển sang nội dung;
  `aria-busy` khi đang tải.
- `td-media-picker`: mở / đóng **giống `td-modal`** — ≥ 720px phóng lò xo, < 720px trượt lên như sheet; reduced motion → chỉ fade;
  site tắt qua `--td-media-picker-enter-from` / `--td-media-picker-sheet-from`.

### Added

- `td-scroll-top`: attribute `color` / `text-color` (kiểm hợp lệ, áp qua CSSOM, tự đủ tương phản) + token `--td-scroll-top-bg` /
  `-fg` / `-border` / `-shadow` / `-bg-hover` / `-pressed`; màu hover mặc định. Giá trị inline site đặt trước được giữ và trả lại
  khi gỡ attribute.

### Fixed

- Story / docs "UnsavedGuard" của drawer dùng `window.confirm` của trình duyệt → nay dùng `TdModal.confirm` (kit đã mặc định như
  vậy); thêm lint chặn `confirm()` / `alert()` / `prompt()` gốc trong source + story.

## 0.61.0

**Lịch cho `<td-datetime-range>` + hộp thoại `datetime` hai bước (ngày → giờ) cho cả picker và range** (owner sau khi xem
demo 0.60: "date + time đang bị gom cả calendar và chọn giờ vào cùng 1 màn → rối, cao quá phải scroll, scroll còn lỗi"). Plan
plan v0.61.0-range-calendar.md (đã xoá; xem git history), Codex plan-review APPROVE (r4 + delta r6), impl-review APPROVE r3,
security-review sạch; [ADR 0032](docs/internal/decisions/0032-calendar-picker.md) (hệ quả). Đổi giao diện + luồng hộp thoại
— `docs/upgrading/breaking-changes.md#0610`.

### Changed

- `<td-datetime-range>` dùng **một lưới lịch** cho cả hai mốc: bấm 1 = Từ, bấm 2 = Đến, tô khoảng, xem trước khi di chuột /
  focus; ngày thứ hai sớm hơn Từ bắt đầu khoảng mới. `max-days`: ô vượt giới hạn mờ nhưng vẫn bấm được + ghi chú "Tối đa N
  ngày". Preset, `allow-open-end`, tên trường, định dạng giá trị, `change`, PHP và SSR giữ nguyên.
- `mode="datetime"` (picker và range) là **hai bước**: bước 1 chọn ngày (không ghi giá trị), bước 2 chọn giờ + "Chọn"; "‹" hoặc
  Backspace quay lại. Range: Từ (ngày → giờ) → "Tiếp: Đến" → Đến (ngày → giờ) → "Chọn"; bản nháp rỗng sau "Xoá" xác nhận được ở
  bước 1.
- Bottom sheet: mỗi bước vừa màn hình (picker vừa 320×568 không cuộn; range tối đa một vùng cuộn), hàng nút ở chân TdModal mang
  `data-action`.

### Fixed

- Lỗi cuộn của bottom sheet 0.60 ở `mode="datetime"` (hai vùng cuộn lồng nhau + hàng nút dính).

### Removed

- Hộp ba ô số cũ của range (`src/form/datetime-panel.js`, CSS `.td-dtp-panel*`).

## 0.60.0

**Date picker dạng lịch: `<td-datetime-picker>` thiết kế lại tại chỗ — bấm chọn trên lịch, không còn gõ ngày / tháng / năm**
(owner: "cái hiện tại nhập khó quá vì phải type"; phương án chốt sau tranh luận Claude × Codex dựa trên chuẩn ngành —
MUI / Ant / Polaris / react-aria / USWDS / APG). Plan v0.60.0-calendar-picker.md (đã xoá; xem git history), Codex plan-review
APPROVE 4 vòng, impl-review APPROVE (mốc M2 + toàn nhánh 2 vòng) + security-review APPROVE;
[ADR 0032](docs/internal/decisions/0032-calendar-picker.md). Đổi giao diện + hợp đồng SSR — `docs/upgrading/breaking-changes.md#0600`.

### Changed

- Hộp chọn ngày là **lịch**: lưới tháng (thứ Hai đầu tuần, hôm nay có viền, ngày chọn tô + đậm, ngày ngoài `min` / `max`
  mờ), bấm tiêu đề tháng / năm để nhảy nhanh (lưới 12 tháng, lưới 12 năm theo trang). Máy tính (≥ 720 px): popover bám ô
  (tự lật lên / xuống, cuộn bên trong khi thấp, tránh safe-area); điện thoại: sheet từ dưới, ô ngày ≥ 44 px tới 320 px.
- `mode="date"` / `month` / `year`: bấm một lần là chọn xong (một `change`, đóng, focus về ô) + nút "Hôm nay" / "Tháng này"
  / "Năm nay"; `mode="datetime"`: chọn ngày + bánh xe giờ / phút như cũ, "Chọn" xác nhận, "Bây giờ" đặt thời điểm hiện tại.
- Bàn phím theo APG: mũi tên ± ngày / tuần, Home / End đầu / cuối tuần, PageUp / PageDown ± tháng, Shift + PageUp / PageDown ±
  năm, Enter / Space chọn, Esc đóng; một điểm Tab; live region đọc tháng / năm.
- **Không `min` / `max` = mọi ngày (năm 1–9999)**: bỏ cửa sổ ngầm 2000–2099 ở picker, `td-datetime-range` và PHP.
- PHP `td_date()` / `td_datetime_picker()` in `data-td-ssr="datetime-picker@2"` (không còn `min` ngầm; `max="9999-12-31"`
  khi site không đặt); JS vẫn nhận markup `@1` in trước 0.60.

### Removed

- Ba ô gõ ngày / tháng / năm, dòng xem trước trùng lặp, hiệu ứng bánh xe cuộn từ 00 và nút "Chọn" / "Đóng" ở chế độ chỉ ngày /
  tháng / năm (ở picker; `td-datetime-range` giữ hộp cũ tới 0.61).

## 0.59.2

**Vá: bảng dạng thẻ với `hide-single-page` khi chỉ có một trang — hàng nút sắp xếp dính sát mép trên** (135: thanh trên ẩn
thì chip sắp xếp chỉ còn cách mép 5 px, trước đó ~17 px). Codex impl-review APPROVE. Chỉ CSS, chỉ dạng thẻ —
`docs/upgrading/breaking-changes.md#0592`.

### Fixed

- Dạng thẻ (`layout="cards"` hoặc `auto` dưới `card-below`): khi thanh trên của bảng bị ẩn (một trang + `hide-single-page`,
  không `title` / menu cột), chip sắp xếp và chip "chọn tất cả" giữ khoảng cách bằng thanh trên trước đó (5 → 17 px). Bảng
  không có chip thì không chừa dải trống; dạng bảng không đổi; bảng cây dạng thẻ như nhau.

## 0.59.1

**Nhãn bên trái công tắc: `label-position="start"` cho `td-toggle` và `td-checkbox`** (owner, qua dsuite: nút gạt ở đầu trang
sản phẩm chỉ cần nhãn "Hiển thị" bên trái). Codex impl-review APPROVE. Thêm tính năng, không breaking —
`docs/upgrading/breaking-changes.md#0591`.

### Added

- `label-position="start" | "end"` (mặc định `end` = như cũ) trên `td-toggle` / `td-checkbox`, property `labelPosition`, PHP
  `td_toggle` / `td_checkbox` option `label_position` (chế độ element: attribute trên host; chế độ native: class
  `td-switch--label-start` / `td-checkbox--label-start`). Chỉ đổi bằng CSS (`order`) — thứ tự DOM, tên truy cập, thứ tự focus,
  vùng bấm và khung SSR giữ nguyên; RTL tự đúng; không xê dịch lúc nâng cấp.
- Kết hợp: gợi ý / lỗi căn theo mép đầu của nhãn; chữ trạng thái (`on-text` / `off-text`) vẫn nằm phía ngoài công tắc
  (nhãn — công tắc — chữ trạng thái).

## 0.59.0

**Năm việc nhỏ từ dsuite (owner duyệt, đều opt-in): phân trang một trang, hộp thoại nhiều dòng, số có dấu `+`, cảnh báo icon
lạ + icon giá, nút xoá ngày / "Không hạn"**. Plan v0.59.0-dsuite-small.md (đã xoá; xem git history), Codex plan-review APPROVE
2 vòng, impl-review APPROVE 2 vòng + security-review APPROVE 3 vòng. Không breaking — `docs/upgrading/breaking-changes.md#0590`.

### Added

- `hide-single-page` (`td-pagination`, `td-table`): khi chỉ có một trang, ẩn thanh trên và các nút trang, giữ **một** dòng
  đếm (vẫn là live region cho trình đọc màn hình).
- `TdModal.confirm` / `success` / `error` / `info`: `message` nhận `Node` hoặc mảng (chuỗi → mỗi mục một đoạn, chữ thuần;
  danh sách = truyền `<ul>`). Không bao giờ nhận chuỗi HTML.
- `<td-number-input signed>` (PHP `signed`): hiển thị `+300.000` / `-300.000`; giá trị gửi đi không có `+`; gõ / dán `+` / `−`
  được xử lý, con trỏ giữ đúng chỗ (kể cả khi đổi `signed` lúc đang gõ).
- Icon core `price` (Lucide `banknote`, alias `banknote`).
- `<td-datetime-picker clearable>` (PHP `clearable`): nút "Xoá ngày" (≥ 44 px cảm ứng, bắn `change`, form "bẩn", focus về ô);
  `<td-datetime-range allow-open-end>` (PHP `allow_open_end`): nút "Không hạn", ô cuối không còn bắt buộc, chữ
  "01/10/2026 – Không hạn".

### Changed

- `td-action-button` với `icon` không có trong registry: một `console.warn` mỗi tên (PHP `E_USER_WARNING`), trước đây im lặng.

### Security

- Tiện ích dùng chung `src/utils/log-safe.js` cho cảnh báo console (escape ký tự điều khiển, U+2028 / U+2029, ký tự đảo chiều
  bidi, `"` / `\`; chỉ đọc 64 ký tự đầu; dừng sau 200 cảnh báo) — dùng cho `td-action-button` và `td-repeater`.

## 0.58.0

**Nhãn nổi (floating label) cho `td-input-field`: `label-mode="floating"`** (owner: biến thể của input-field, dùng lại thiết kế
`label_mode=floating` của dwp). Plan v0.58.0-floating-label.md (đã xoá; xem git history), Codex plan-review APPROVE 3 vòng,
impl-review APPROVE 2 vòng + security-review APPROVE; [ADR 0031](docs/internal/decisions/0031-floating-label-variant.md).
Opt-in, không breaking — `docs/upgrading/breaking-changes.md#0580`.

### Added

- `<td-input-field label-mode="floating">` (property `labelMode`; PHP `td_field` option `label_mode`): nhãn nằm trong ô, nổi lên
  và thu nhỏ (12 px) khi focus / có giá trị / trình duyệt tự điền; luôn nổi với ô ngày tháng và ô có `prefix` / `suffix`.
  Thuần CSS (`:placeholder-shown` / `:focus` / `:autofill`) nên đúng cả khi chưa có JS và không xê dịch lúc nâng cấp.
- Ô cao 48 / 56 / 64 px theo `size` (≥ 44 px cảm ứng); `textarea` có nhãn bám trên + nền đặc sau nhãn nổi. Nhãn vẫn là
  `<label for>` thật (tên truy cập không đổi, bấm nhãn focus ô); vùng bấm của nhãn nổi không đè dòng giá trị.
- Placeholder thật vẫn dùng được: ô thường hiện khi focus, ô luôn-nổi hiện khi trống. Không có placeholder → placeholder của
  control = chữ nhãn, luôn ẩn (cây truy cập giống hệt kiểu nhãn thường).
- RTL, dark + palette, `forced-colors`, giảm chuyển động, nhãn dài cắt `…`, chữ phóng to (ô lớn theo dòng giá trị, kể cả ô
  có prefix / suffix). Token `--td-field-float-*`.

## 0.57.2

**Câu đếm phân trang của bảng cây: "Hiển thị 1-3 / 3 nhóm · 6 dòng"** (dsuite: bảng cây phân trang theo nhánh gốc nên câu
"1-3 / 3 mục" lệch với 6 dòng đang hiện). Codex impl-review APPROVE 2 vòng + security-review APPROVE. Bảng phẳng giữ nguyên
từng byte — `docs/upgrading/breaking-changes.md#0572`.

### Added

- Bảng cây: câu đếm mặc định đếm nhóm gốc **và** số dòng đang hiện (gốc + nhánh đang mở; không tính dòng "Đang tải…" / lỗi);
  cập nhật khi mở / đóng nhánh, tải con, `moveRow`, `data` mới. Nhãn `TdTable.labels.treeItemLabel` ('nhóm'),
  `treePageInfo` ('{info} · {rows} dòng').
- Hook theo từng bảng `formatPageInfo(ctx)` (`ctx`: `from` / `to` / `total` / `item` / `rows` / `totalRows` / `tree` / `page` /
  `perPage` / `text`) và `td-pagination` `formatInfo(ctx)` — kết quả là **chữ** (không bao giờ HTML); lỗi / không phải chuỗi →
  câu mặc định + một cảnh báo; hai thanh phân trang luôn cùng một câu.
- Attribute `total-rows` (chế độ server, tuỳ chọn) — chỉ để điền `ctx.totalRows`.

### Docs

- Hợp đồng chế độ server của bảng cây: **một trang = danh sách gốc kèm trọn con cháu**, không cắt theo dòng phẳng;
  `total-items` = số gốc.

## 0.57.1

**Chữ lỗi to theo chữ gợi ý (`--td-field-error-size`) + `TdModal` focus ban đầu theo `[autofocus]`** (dsuite: nâng gợi ý lên
14 px thì lỗi vẫn 12 px; modal có bảng với công tắc ở hàng đầu nhận focus vào công tắc). Codex impl-review APPROVE 2 vòng.
Có đổi hành vi nhỏ — `docs/upgrading/breaking-changes.md#0571`.

### Added

- Token `--td-field-error-size` cho mọi `.td-field-error` (kể cả lỗi trong footer của ô nhập). Không đặt → theo
  `--td-field-note-size` **tại chỗ** (`var(--td-field-error-size, var(--td-field-note-size))`), nên đặt cỡ gợi ý cho một vùng
  (`.checkout { --td-field-note-size: … }`) cũng nâng lỗi trong vùng đó. Mặc định không đổi (xs; sm trên màn cảm ứng).

### Changed

- `TdModal`: focus ban đầu — `focusTarget` → phần tử `[autofocus]` đầu tiên dùng được trong body / footer (bỏ qua disabled /
  ẩn; host không focus được như `<td-input-field autofocus>` chuyển cho control bên trong; `tabindex="-1"` hiện được cũng nhận)
  → thứ tự cũ (field đầu tiên → phần tử focus được đầu tiên → nút X → dialog). Không có `autofocus` → như cũ. `autoFocus:
  false` / `confirm` không đổi. `td-drawer` / `td-media-picker` chưa đổi.
- Site đã đặt `--td-field-note-size`: chữ lỗi giờ cùng cỡ gợi ý (muốn giữ 12 px: `--td-field-error-size: var(--td-text-xs)`).

## 0.57.0

**Bảng cây: `<td-table tree>` — dòng lồng nhau có cột thao tác / toggle, mở–đóng, tải con lười, `moveRow`** (owner duyệt danh
sách Catalog của dsuite: danh mục cần cột "Thao tác" + toggle trạng thái mà `td-tree` không có). Plan
plan v0.57.0-tree-table.md (đã xoá; xem git history), Codex plan-review APPROVE 3 vòng, impl-review APPROVE 3 vòng + security-review
APPROVE 3 vòng; [ADR 0030](docs/internal/decisions/0030-tree-table-treegrid.md). Kéo thả để đổi cha: v0.58.0 (tên đã giữ chỗ).
Có đổi hành vi nhỏ — `docs/upgrading/breaking-changes.md#0570`.

### Added

- `td-table` `tree` (opt-in, cần `row-key`): dữ liệu lồng `children` (`children-key`) hoặc phẳng `parent-key`; cột cây
  (`tree-column`) thụt theo cấp; mọi tính năng của bảng cho từng dòng (cột thao tác, toggle, `render(row, i, ctx)` với
  `ctx = { level, parentKey, hasChildren, expanded }`, chọn dòng kể cả dòng con, sắp xếp trong từng nhóm anh em).
- Mở / đóng: `expandedKeys`, `expand` / `collapse` / `toggleExpanded` / `expandAll` / `collapseAll`, event `expanded-change`;
  trạng thái mở giữ qua sắp xếp / đổi trang / `data` mới; `getState().expandedKeys`.
- Tải con lười `loadChildren` + `rowHasChildren`: dòng "Đang tải…" sau 400 ms, dòng lỗi + "Thử lại" (bàn phím tới được),
  thông báo qua live region, yêu cầu mới thắng yêu cầu cũ; event `load-error`.
- `moveRow(key, parentKey, index)` + `canDrop` + `max-depth`: đổi cha / thứ tự, `index` là vị trí cuối trong nhóm anh em
  đích; từ chối vòng lặp / quá sâu / `canDrop` false; dữ liệu của app không bị sửa (`getTree()` trả thứ tự hiện tại).
- ARIA `treegrid` (`aria-level` / `aria-expanded` / `aria-setsize` / `aria-posinset`), một điểm Tab cho các dòng, ← → mở /
  đóng; dạng card trên màn hẹp có đường dẫn cấp. Mở nhánh chỉ vẽ dòng mới (1000+ dòng).

### Changed

- Menu "Thao tác" của card (cả bảng phẳng) đọc dòng lúc mở và kiểm lại lúc chọn — dòng đã rời bảng không còn nhận
  `row-action` (trước có thể trúng dòng khác ở chỉ số cũ).
- `getState()` có thêm `expandedKeys`.

### Security

- Dữ liệu cây không tin cậy: không đệ quy theo độ sâu (chuỗi 50 000 dòng vẫn dựng, giữ 16 cấp), phát hiện vòng lặp O(n),
  dựng cây nguyên khối (lỗi giữa chừng giữ nguyên cây cũ).

## 0.56.0

**`td-repeater` `value` / `disabled` / `readonly`, icon + preset nút thao tác cho catalog, PHP `td_date()`** (owner duyệt danh
sách Catalog của dsuite). Plan v0.56.0-repeater-icons-date.md (đã xoá; xem git history), Codex plan-review APPROVE 2 vòng,
impl-review APPROVE 2 vòng + security-review APPROVE 2 vòng; [ADR 0029](docs/internal/decisions/0029-repeater-field-values-and-lock.md).
Có đổi hành vi nhỏ — `docs/upgrading/breaking-changes.md#0560`.

### Added

- `td-repeater`: `value` (get / set) — mảng object mỗi hàng, field nhận diện bằng `data-td-field="key"` (không đụng `name` /
  `form`), đọc rồi gán lại không đổi gì; setter tôn trọng `min-rows` / `max-rows` (trần 1000 khi không có `max-rows`), bắn đúng
  một `rows-change` `reason: 'set'`, không làm form "bẩn". Hook `readRow(row, defaultRead)` / `writeRow(row, data, defaultWrite)`
  cho field đặc biệt.
- `td-repeater` `disabled` (như `<fieldset disabled>`: không gửi, không thêm / xoá / sắp xếp) và `readonly` (vẫn gửi, không sửa
  được; field không hỗ trợ readonly → cảnh báo + hook `TdRepeater.lockField`). `<fieldset disabled>` bao ngoài được nhận đúng;
  gỡ khoá trả lại đúng thuộc tính kit đã thêm.
- Icon core: `archive`, `restore`, `category` (cây thư mục), `brand` (tag), `product` (package), `ban` + alias `archive-restore`,
  `folder-tree`, `tag`, `trademark`, `package`.
- `td-action-button` preset `archive` (Lưu trữ), `restore` (Khôi phục), `discontinue` (Ngừng kinh doanh); PHP
  `Td::registerActionPresets()` (site đăng ký preset riêng ở PHP như `registerPreset` của JS).
- PHP `td_datetime_picker()` + `td_date()` (chỉ ngày): SSR `datetime-picker@1`, `<input type="date">` native khi chưa có JS
  (gửi ISO `yyyy-mm-dd`), khoảng năm khớp picker, `helper_text`, `min` / `max`, không xê dịch khi nâng cấp (≤ 1 px).

### Security

- Cảnh báo console của repeater escape ký tự điều khiển / U+2028 / U+2029 trong key do API đưa vào (CWE-117).

## 0.55.0

**Chữ / icon đứng trước – sau ô nhập (`prefix` / `suffix`) cho `td-input-field` + `td-number-input`, `locale` cho số, token cỡ
chữ gợi ý** (owner duyệt danh sách Catalog của dsuite). Plan v0.55.0-affix-number.md (đã xoá; xem git history), Codex plan-review
APPROVE 2 vòng, impl-review APPROVE 3 vòng + security-review APPROVE 2 vòng; [ADR 0028](docs/internal/decisions/0028-field-affix-number-locale.md).
Có đổi hành vi nhỏ — `docs/upgrading/breaking-changes.md#0550`.

### Added

- `td-input-field`: `prefix` / `suffix` (chữ: "inch", "mAh", "https://"), `prefix-icon` / `suffix-icon`, `unit-label`
  (tên đọc của đơn vị) và con `[slot="prefix"|"suffix"]` (Element của trang, không nhận chuỗi HTML). Đơn vị được đọc **một lần**
  như mô tả, tên vẫn là nhãn. Chỉ host **không** có `data-td-ssr` nhận slot (trên host SSR, slot bị cổng hydrate từ chối).
- `td-number-input`: `prefix-icon` / `suffix-icon`, slot, `locale` (BCP 47 → dấu nhóm / thập phân từ bảng cố định chung JS +
  PHP; ngoài bảng: JS kiểm qua Intl, PHP mặc định + cảnh báo). Intl không bao giờ dùng để in giá trị (không làm tròn tiền).
- PHP: `td_field` (`prefix`, `suffix`, `prefix_icon`, `suffix_icon`, `unit_label`), `td_number_input` (`prefix_icon`,
  `suffix_icon`, `locale` — in ra `group-separator` / `decimal-separator` tường minh). Không dùng option mới → markup giống
  từng byte 0.54.
- Token `--td-field-note-size` (cỡ chữ mọi gợi ý: `.td-field__note`, `<td-hint>`, note của checkbox / toggle / choice-group …;
  mặc định như cũ) + `--td-field-affix-fg` / `--td-field-affix-gap` / `--td-field-affix-icon`.

### Changed

- `td-number-input` có `decimals > 0`: gõ `.` hoặc `,` (kể cả dấu nhóm của ô) chèn **dấu thập phân của ô** — bàn phím điện thoại
  hiện dấu theo máy, không theo ô.

### Docs

- `decimals` là số lẻ **tối đa** (không thêm 0, không làm tròn) — giá trị `6.70` từ DB hiện `6,70`: site tự chuẩn hoá.
- Checkbox / toggle chế độ element (PHP `helper_text` buộc chế độ này từ 0.54): **host** là form control, gửi `value` qua
  ElementInternals; `<input>` bên trong chỉ để hiển thị (đọc `el.value` / `el.checked` / `FormData`, không đọc input trong).

## 0.54.1

**Vá: property gán trước khi phần tử kit được nâng cấp không còn bị mất** (dsuite: `td-table` clone từ `<template>`, gán
`columns` / `data` rồi mới gắn vào modal → bảng rỗng). Plan v0.54.1-preupgrade-props.md (đã xoá; xem git history), Codex
impl-review APPROVE 2 vòng. Không đổi API; site có thể bỏ mẹo "gán lại trong `onShow`".

### Fixed

- Mọi phần tử kit: property gán khi phần tử **chưa nâng cấp** (clone nội dung `<template>`, `document.createElement` trước
  `customElements.define`, tài liệu `DOMParser` rồi `adoptNode`) được phát lại qua setter ở lần kết nối đầu, đúng thứ tự gán,
  trước render / hydrate. Làm chung ở base class (tự phát hiện mọi setter), không còn danh sách riêng từng component — 5
  component trước đây mất giá trị: `td-table` (`columns`, `data`, `selectedKeys`, các hook …), `td-tabs`, `td-media-grid`
  (`onSelectChange`), `td-hint` (`htmlFor`), `td-drawer` (`open`).
- `td-drawer`: `open = false` trên drawer đang đóng gỡ luôn attribute `open` (trước: `<td-drawer open>` + `open = false`
  trước nâng cấp vẫn mở ra).

### Giới hạn (docs)

- `importNode` / `cloneNode` tạo bản sao: property JS không đi theo bản sao (chuẩn DOM) — gán sau khi sao.

## 0.54.0

**Hint thống nhất cho mọi form control + `<td-hint>` + chữ trạng thái của `td-toggle`** (owner, qua dsuite: "hỗ trợ td hint cho
tất cả các component có thể cần tới hint … hoặc cho td hint làm một component riêng"). Plan v0.54.0-hint.md (đã xoá; xem git history),
Codex plan-review APPROVE 3 vòng, impl-review 5 vòng + security-review 3 vòng APPROVE; [ADR 0027](docs/internal/decisions/0027-shared-helper-contract.md).
Có thay đổi hành vi — `docs/upgrading/breaking-changes.md#0540`.

### Added

- `helper-text` trên **cả 19 form control** (lớp nền `TdFormElement`): attribute `helper-text`, property `helperText`,
  `setHelper(msg)`, `helperMessage`; nối vào `aria-describedby`. Mới có ở dropdown, chip-input, tree-select, datetime-picker,
  datetime-range, color-picker, slider, otp-input, scan-input, check-matrix, dropzone, tree, checkbox, toggle.
- Nội dung phong phú (`<code>`, link): một `<td-hint>` con trực tiếp của control thay cho chữ hint (chỉ Element, không chuỗi HTML).
- `<td-hint for="id">` độc lập (`./hint`, `TdHint`) cho control ngoài kit: tự nối / gỡ `aria-describedby` theo `for` và `id`,
  theo dõi đích đổi / xuất hiện muộn, tôn trọng `hidden`. PHP `td_hint($for, $text | Td::html(...), $o)` (id mặc định `{for}-hint`).
- `td-toggle` `on-text` / `off-text`: chữ trạng thái hiện thật cạnh công tắc, theo bật / tắt, không nhảy chiều rộng, đọc đúng
  với trình đọc màn hình; có chữ trạng thái thì host thẳng baseline với chữ xung quanh.
- PHP: `'helper_text'` trên cả 15 helper form (thắng `hint` cũ của `td_field` / `td_number_input` khi có khoá); `'on_text'` /
  `'off_text'` trên `td_toggle`. Token `--td-field-note`, `--td-switch-state-fg`.

### Changed

- Đang hiện lỗi thì hint **ẩn** và rời `aria-describedby` (trước: input-field / number-input / choice-group / media-field /
  media-gallery hiện cả hai). Lỗi checkbox / toggle thụt dưới nhãn như hint.
- Đổi `helper-text` lúc chạy cập nhật tại chỗ (giữ focus), không vẽ lại control.

### Fixed

- PHP giữ `aria-describedby` site truyền qua `attrs` (trước bị bỏ ở chế độ element của td_field / td_number_input /
  td_otp_input / td_scan_input / td_color_picker); id của site đứng trước id của component.

## 0.53.2

**Vá giao diện: công tắc `td-toggle` căn giữa chữ đứng cạnh; panel thông tin lightbox trên điện thoại che thanh ‹ đếm ›**
(dsuite + owner). Codex impl-review APPROVE. Chỉ CSS; site nên gỡ các mẹo `margin-top` / `top` tự thêm cho `td-toggle`.

### Fixed

- `td-toggle` không label đứng cạnh chữ (hàng flex, dòng chữ thường, ô `td-table` dạng bảng / thẻ) không còn nhô lên 2–9 px:
  host `display: inline-flex; vertical-align: middle` → hộp host = đúng hộp công tắc (md 24 px, trước 29 px); switch in từ
  PHP (chế độ native) cũng `vertical-align: middle`. Có label cũng thẳng hàng hơn. Checkbox / button không bị ảnh hưởng.
- `td-lightbox` trên điện thoại: bottom sheet thông tin mở lên giờ nằm **trên** thanh ‹ đếm › (trước: thanh nổi đè lên
  panel); đóng lại thì thanh vẫn bấm được.

## 0.53.1

**Vá: `td-choice-group variant="segmented"` trong container hẹp** (dsuite: sidebar 216 px — các ô xuống dòng không đều, thanh
không giãn hết chiều rộng). Plan v0.53.1-segmented-layout.md (đã xoá; xem git history) (Codex plan-review APPROVE 7 vòng,
impl-review 2 vòng APPROVE). Đổi giao diện nhỏ ở `size="sm"` — `docs/upgrading/breaking-changes.md#0531`.

### Fixed

- Một quyết định bố cục cho **cả thanh**, không bao giờ lẫn: `equal` (ô bằng nhau, icon + chữ cùng dòng) → `fit` (cùng dòng,
  ô theo nội dung + chia đều phần dư) → `stacked` (icon trên chữ ở mọi ô). Trạng thái chỉ đọc `data-layout` /
  `data-overflow` trên `.td-choice__options`. 3 ô + icon `sm` ở 216 px nằm trên một dòng.
- Thanh không bao giờ làm tràn trang: hẹp quá (ô ≥ 44 px trên cảm ứng) thì cuộn ngang **bên trong** thanh, cả trước khi JS nạp;
  bàn phím / đổi chọn bằng code luôn đưa ô được chọn vào tầm nhìn (LTR + RTL).

### Added

- `stretch` (attribute + property; PHP `'stretch' => true`): thanh giãn hết container.
- Token `--td-choice-seg-gap`, `--td-choice-seg-px`, `--td-choice-seg-font`, `--td-choice-seg-icon`, `--td-choice-seg-icon-gap`;
  method `relayout()` (đổi token kích thước lúc chạy mà chiều rộng không đổi).

### Changed

- `size="sm"` gọn hơn (đệm ngang 6 px, icon 16 px, khoảng icon 4 px, chữ `text-xs`) để vừa sidebar / menu hẹp.

## 0.53.0

**`TdMenu`: item `type: 'custom'` — đặt bất kỳ Element nào vào menu** (dsuite: thanh chọn theme trong menu tài khoản; owner:
kit phải linh động, không fix cứng một loại item riêng). Plan v0.53.0-menu-custom-item.md (đã xoá; xem git history), Codex
plan-review APPROVE 2 vòng, impl-review 4 vòng + security-review 4 vòng APPROVE; [ADR 0026](docs/internal/decisions/0026-menu-panel-custom-rows.md).
Không phá vỡ: menu không có item custom giống từng byte với 0.52.

### Added

- `{ type: 'custom', render(ctx) → Element | null, label?, id?, order?, when? }`: `render` chạy mỗi lần mở, trả **Element mới
  chưa gắn vào trang** (chuỗi / fragment / node đã gắn / render ném lỗi → bỏ dòng + cảnh báo chữ cố định); `ctx.signal` huỷ khi
  đóng (đăng ký listener với `{ signal }`), `ctx.close()`. Bấm bên trong không đóng menu; ↑/↓ coi dòng là một điểm dừng (vào
  radio đang chọn), ←/→/Space/Enter/gõ chữ thuộc về widget; Esc luôn đóng; Tab đi qua item rồi control của dòng; hỗ trợ
  open shadow root.
- Menu có item custom được dựng thành **menu panel** (`role="dialog"` không modal, item thường nằm trong khối `role="menu"`) —
  cách duy nhất hợp lệ ARIA để chứa widget tuỳ ý; `aria-haspopup` đổi sang `"dialog"` khi panel thật sự có dòng custom.
- Docs: công thức thanh chọn theme Tự động / Sáng / Tối (`td-choice-group variant="segmented"`) trong menu tài khoản.

### Security

- Chỉ nhận Element (không HTML string); kit không clone / sửa attribute / `innerHTML` nội dung của caller; dọn dẹp khi đóng chỉ
  gỡ phần tử của kit. Còn nợ: kiểm tay VoiceOver / NVDA (theo quyết định owner ở 0.52). Giới hạn có ghi docs: segment
  disabled trong panel sáng trên nền tối dưới 2.2:1 (WCAG miễn control bị vô hiệu).

## 0.52.0

**`<td-toggle>` tone + locked, `<td-choice-group variant="segmented">`** (dsuite màn Users / 2FA + bộ chọn theme; plan
plan v0.52.0-toggle-tone-segmented.md (đã xoá; xem git history), Codex plan-review APPROVE 2 vòng, impl-review 3 vòng + security-review
2 vòng APPROVE). Không phá vỡ; palette `td-theme` algorithm 4 — `docs/upgrading/breaking-changes.md#0520`.

### Added

- `<td-toggle>`: `tone="success|warning"` (màu rãnh khi bật từ token trạng thái của theme, ✓ / đồng hồ trên núm, chữ trạng
  thái ẩn qua `aria-describedby`; `color` vẫn thắng về màu), `status-text`, `locked` + `locked-reason` (giữ trạng thái, vẫn
  focus được và gửi form, `aria-readonly`, mô tả "Không thể thay đổi: lý do", `commit()` thành no-op), đổi lúc chạy giữ focus.
  `TdToggle.messages` (`statusSuccess`, `statusWarning`, `locked`). Docs có công thức 2FA (controlled + xác nhận + `commit()`).
- PHP `td_toggle()`: `'tone'`, `'status_text'`, `'locked'`, `'locked_reason'` (có khoá nào → chế độ element); SSR vẫn
  `toggle@1` (không dùng option mới thì giống từng byte).
- `<td-choice-group variant="segmented">`: thanh pill gọn (icon + nhãn hoặc `icon-only`), ngữ nghĩa radio, `size`, ô ≥ 44 px;
  PHP `'variant' => 'segmented'`, `'size'`, `'icon_only'`, option `'icon'`. Docs có công thức chọn theme Tự động / Sáng / Tối.
- Icon `lock`, `clock`, `sun`, `moon`, `monitor`.

### Changed

- Palette `td-theme`: `ALGORITHM_VERSION` 4 — `--td-btn-disabled-fg` được giải thêm trên nền hover (≥ 2.2:1).

### Security

- `status-text` / `locked-reason` cắt 200 code point mà không đọc hết chuỗi; chỉ là chữ (`textContent` / escape PHP). Khoá là
  UX, server phải tự chặn. Còn nợ: kiểm tay VoiceOver / NVDA (owner duyệt phát hành với bằng chứng tự động).

## 0.51.1

**Vá: form in từ PHP không còn "nháy" control gốc của trình duyệt trước khi JS nạp** (dsuite: dropdown trạng thái hiện
`<select>` thô ~1 s rồi nhảy sang nút trigger). Plan v0.51.1-ssr-fouc.md (đã xoá; xem git history) (Codex plan-review APPROVE
3 vòng, impl-review APPROVE); [ADR 0025](docs/internal/decisions/0025-pre-upgrade-parity.md). **Chỉ CSS** — không đổi
markup PHP, JS hay hợp đồng hydrate; site chỉ cần nâng version.

### Fixed

- Trạng thái trước nâng cấp (`:not(:defined)`) khớp trạng thái đóng sau nâng cấp (≤ 1 px, Chromium / Firefox / WebKit, 390 /
  1280): `td_dropdown` mặc định (trước: xô 18–21 px, select thô), `td_tree_select` (đơn / nhiều), `td_multiselect` chế độ
  element, `td_datetime_range` (hai ô ngày trong một khung giống trigger), `td_scan_input` / `td_check_matrix` khi container
  hẹp (giữ chỗ phần JS thêm), `td_copy` (giữ chiều cao). Mũi tên select vẽ bằng gradient (CSP-safe), có RTL và forced-colors.
- Không JS: control native vẫn dùng được đầy đủ (luật chỉ áp khi `@media (scripting: enabled)` với các trường hợp thu gọn).
- Ngoại lệ có ghi trong docs: chip-input khi chip xuống nhiều dòng (xô đúng bằng số dòng thêm); chữ ngày trong
  datetime-range theo định dạng trình duyệt.

### Added

- Gate `test/engines/ssr-fouc.spec.mjs` (render fixture PHP với `td.css` rồi nâng cấp, so kích thước cùng lượt chạy).

## 0.51.0

**`<td-media-gallery>`: chú thích từng ảnh + giới hạn độ dài alt / chú thích** (dsuite A2.10; plan
plan v0.51.0-gallery-caption.md (đã xoá; xem git history), Codex plan-review APPROVE 3 vòng, impl-review 3 vòng + security-review 4
vòng APPROVE; phụ lục [ADR 0021](docs/internal/decisions/0021-media-gallery-form-shape.md)). Không có thay đổi phá vỡ: không
bật thuộc tính mới thì markup, FormData và state giống từng byte với 0.50.

### Added

- `caption` (chế độ `usage`): `caption` / `caption="line"` (mặc định) = ô một dòng (xuống dòng khi dán thành một dấu cách),
  `caption="multiline"` = textarea giữ xuống dòng. Gửi `name[i][caption]` sau `alt`; **vắng khoá = server giữ nguyên chú
  thích**, chuỗi rỗng = xoá. Chỉ là chữ (không HTML), trần cứng 1 000 ký tự, `trackFormDirty` thấy thay đổi.
- `alt-maxlength` / `caption-maxlength` (mặc định tắt): đếm code point sau khi bỏ khoảng trắng hai đầu (cùng luật JS / PHP),
  bộ đếm hiện từ 80 %, quá giới hạn → lỗi ngay ở ô + chặn submit (`customError`), **không bao giờ tự cắt**.
- PHP `td_media_gallery()`: `'caption' => true|'line'|'multiline'`, `'alt_maxlength'`, `'caption_maxlength'`; SSR vẫn
  `media-gallery@1` (markup 0.43–0.50 vẫn hydrate tại chỗ).

### Security

- Chú thích chỉ đọc 4 000 code point đầu trước mọi regex / chuẩn hoá (JS và PHP); PHP không đọc chú thích khi tắt
  `caption`. Mẫu server trong docs: từ chối chuỗi > 16 KiB trước khi xử lý, kiểm số ảnh trước khi lặp, hình dữ liệu lạ → 422
  (không bao giờ thành "gỡ hết"), chuẩn hoá CRLF → LF trước khi đếm.

## 0.50.0

**`<td-rating>` + `<td-carousel>`** (dsuite; plan v0.50.0-rating-carousel.md (đã xoá; xem git history), Codex plan-review APPROVE,
impl-review 4 vòng + security-review 3 vòng APPROVE; [ADR 0024](docs/internal/decisions/0024-carousel-native-scroll.md)). Không
có thay đổi phá vỡ cho component cũ.

### Added

- `<td-rating>` (`./rating`, `TdRating`): sao chỉ đọc, tô phần lẻ chính xác (CSSOM), `max` 1–10, số lượt đánh giá, kích
  thước. PHP `td_rating()` + SSR `rating@1` (nhận `itemprop` cho microdata).
- `<td-carousel>` (`./carousel`, `TdCarousel`): cuộn ngang native (scroll-snap, không autoplay), `per-view` 1–6, nút trước /
  sau, chấm trang, bộ đếm, RTL, bàn phím, giảm chuyển động; giữ chỗ không xô layout khi nâng cấp (trừ `dots="on"` > 2 hàng:
  xô một lần). PHP `td_carousel()` + SSR `carousel@1`.

### Security

- PHP `td_carousel($slides)`: chuỗi thường được **escape thành chữ**; HTML của template site phải bọc tường minh
  `Td::html($cardHtml)` (lớp `TdTrustedHtml`) — không bao giờ bọc dữ liệu người dùng nhập. Khung carousel (viewport, track,
  nút, chấm, bộ đếm) chỉ nhận đúng thẻ + allowlist thuộc tính, lệch → thay bằng node của kit (cả khi gắn lại).

## 0.49.0

**`<td-choice-group>` + chế độ `stepper` của `<td-number-input>`** (dsuite; plan v0.49.0-choice-stepper.md (đã xoá; xem git history),
Codex plan-review APPROVE, impl-review + security-review APPROVE 7 vòng; [ADR 0023](docs/internal/decisions/0023-unowned-radio-group.md)).
Đổi hành vi rất nhỏ: `safeColor()` từ chối chuỗi màu > 64 ký tự — chi tiết `docs/upgrading/breaking-changes.md#0490`.

### Added

- `<td-choice-group>` (`./choice-group`, `TdChoiceGroup`): chọn một trong các thẻ lựa chọn (chữ, mô tả, ô màu, ảnh, ghi chú,
  "hết hàng") — radio group riêng không thuộc form (chỉ host gửi), mũi tên vòng ở cả hai đầu, form-associated. PHP
  `td_choice_group()` + SSR `choice-group@1`.
- `<td-number-input stepper>`: nút − / + hai bên (PHP `'stepper' => true`). Đổi cấu trúc khi đang focus giữ focus.
- `TdFormElement`: hook `_ariaTarget()` / `_ssrVerifiedParts()` (mặc định như cũ).

### Security

- Option: tối đa 400 ứng viên đọc / 100 nhận, trần độ dài từng trường trước mọi trim / regex, giá trị chuẩn hoá (không ký tự
  điều khiển, UTF-8 hợp lệ) trước khi so trùng, **một** cảnh báo gộp chỉ có số đếm. Ô màu chỉ qua `safeColor`, ảnh chỉ qua
  `safeMediaUrl` / `td__media_url`. SSR được kiểm ngân sách (node, độ sâu, thuộc tính, độ dài) trước khi đọc; PHP kiểm cùng
  giới hạn nhóm — vượt thì không in gì + một cảnh báo.

## 0.48.0

**`<td-color-picker>` — trường chọn màu `#rrggbb`** (dsuite; plan v0.48.0-color-picker.md (đã xoá; xem git history), Codex plan-review
APPROVE, impl-review + security-review APPROVE 3 vòng; phụ lục [ADR 0007](docs/internal/decisions/0007-td-canonical-over-dcms.md): color-picker không còn là phần riêng của CMS).
Không có thay đổi phá vỡ.

### Added

- `<td-color-picker>` (`./color-picker`, `TdColorPicker`): form-associated, ô nhập chữ (`#rgb`, `#rrggbb`, `rgb()`, tên màu
  tiếng Việt…) + ô màu + nút xoá; popup với vùng HSV, thanh hue, eyedropper (khi trình duyệt có), độ tương phản, preset
  (tối đa 48). Esc huỷ: trả lại màu lúc mở, phát đúng một `input` + `change` khi có đổi, focus về ô màu.
- PHP `td_color_picker()` + `td_color_value()` (chuẩn hoá phía server — **gọi trên mọi POST trước khi lưu**) + SSR
  `color-picker@1`; không JS vẫn gửi được `#RRGGBB`.
- Icon `pipette`. Token `--td-color-picker-*` (alias của hợp đồng theme, không cần sinh lại `td-theme`).

### Security

- Giá trị gõ / preset / eyedropper chỉ tới CSSOM dưới dạng `#rrggbb` đã chuẩn hoá; preset và nhãn có trần (192 ứng viên,
  12 288 byte, nhãn 120 ký tự) trước mọi xử lý; PHP không phản chiếu giá trị sai dài quá 64 byte.

## 0.47.0

**`<td-check-matrix>` — lưới quyền × vai trò** (dsuite, ưu tiên cao; plan v0.47.0-check-matrix.md (đã xoá; xem git history),
Codex plan-review APPROVE, impl-review + security-review APPROVE 2 vòng; [ADR 0022](docs/internal/decisions/0022-check-matrix-grid-form-shape.md)).
Không có thay đổi phá vỡ.

### Added

- `<td-check-matrix>` (`./check-matrix`, `TdCheckMatrix`): lưới checkbox hàng × cột — chọn cả hàng / cột / nhóm / tất cả
  (ba trạng thái), nhóm thu gọn, ô khoá / không áp dụng / ghi chú, bàn phím lưới một tab stop, header + cột nhãn dính,
  điện thoại hiện một cột một lúc; ✓ vẽ bằng CSS (`.td-check--drawn`, phụ lục ADR 0017) — 200 × 12 ô vẫn nhẹ.
- Form (hợp đồng công khai, ADR 0022): đủ tập theo cột `name[col]=''` + `name[col][]=row`, ô khoá đang tick gửi đúng một lần,
  sentinel `name[_v]=1` cuối — server **phải** từ chối post thiếu `_v` (bị `max_input_vars` cắt) và tự kiểm ô khoá. Dữ liệu
  hỏng / vượt giới hạn → không gửi gì (không bao giờ thành "xoá hết").
- PHP `td_check_matrix()` + SSR `check-matrix@1` (form chạy cả khi không có JS; giới hạn `data` 512 KiB UTF-8 giống JS).

### Security

- Khoá hàng / cột của app không bao giờ chạm `Object.prototype` (map không prototype); hydrate / gắn lại so từng node với
  bản render; mẫu server (Laravel / PHP thuần) khoá bản ghi theo `lock_version`, kiểm 422 từng cột.

## 0.46.0

**`<td-diff>` — so sánh trước / sau cho audit log** (dsuite; plan v0.46.0-diff.md (đã xoá; xem git history), Codex plan-review
APPROVE, impl-review 4 vòng + security-review 3 vòng APPROVE). Không có thay đổi phá vỡ. Chi tiết nâng cấp:
`docs/upgrading/breaking-changes.md#0460`.

### Added

- `<td-diff>` (`./diff`, `TdDiff`): so sánh theo trường — Thêm / Xoá / Đổi bằng chữ (không chỉ màu), bảng (≥ 480px) hoặc
  từng dòng (hẹp), `items` (policy `fields` / `keys`) hoặc hai snapshot, mảng chuỗi so như **tập** (+ / − cho quyền), giá trị
  `masked` (chuỗi đã che ở server hiện nguyên văn, còn lại `[ĐÃ ẨN]`, kit không tự che gì), xem JSON, nhóm trường không đổi.
- PHP `td_diff()` / `td_diff_snapshots()` / `Td::diffModel()` + SSR `diff@1` (model và markup giống từng byte với JS).
- Theme: `--td-diff-added-bg` / `--td-diff-removed-bg` đăng ký với bộ sinh palette → `ALGORITHM_VERSION` 3 (file `td-theme`
  cũ vẫn đúng; sinh lại để có hai dòng mới).

### Security

- Dữ liệu không tin cậy: chỉ đọc khoá riêng của object thuần, getter / Proxy ném lỗi → `[không đọc được]`, vòng lặp được
  bắt; mọi giới hạn (độ sâu, kích thước, một ngân sách việc chung, 200 phần tử mỗi mảng) chạy trước việc tốn kém; khoá dài /
  UTF-8 hỏng không bao giờ gộp làm mất thay đổi; ký tự bidi / vô hình hiện thành `⟨U+…⟩`.

## 0.45.0

**`<td-steps>` + `<td-timeline>`** (dsuite #21 wizard nhiều bước, #16 lịch sử sự kiện; plan
plan v0.45.0-steps-timeline.md (đã xoá; xem git history), Codex plan-review APPROVE 3 vòng, impl-review + security-review APPROVE).
Không có thay đổi phá vỡ.

### Added

- `<td-steps>` (`./steps`, `TdSteps`): thanh tiến trình nhiều bước — `current` theo key (fallback số thứ tự 1-based), trạng
  thái suy từ một luật ưu tiên duy nhất, bước bấm được (`href` / event), dọc / ngang, gọn trên màn hẹp (`narrow`). PHP
  `td_steps()` + SSR.
- `<td-timeline>` (`./timeline`, `TdTimeline`): lịch sử sự kiện nhóm theo ngày theo múi giờ IANA (`time-zone`), mục không
  rõ thời gian vào nhóm "Không rõ thời gian", chi tiết mở bằng `<details>` (tĩnh hoặc lazy `renderDetails`, tối đa 6
  lời gọi cùng lúc), "Xem thêm" (`loadMore` / `more-href`), `append()` cho realtime; giới hạn 1 000 mục mỗi lần nạp và
  5 000 mục tổng. PHP `td_timeline()` + SSR. ISO nhận 1–9 chữ số phần giây (cắt giống nhau JS / PHP).

### Security

- Link (`href`, actor, `more-href`) chỉ http(s) cùng origin (JS) / tương đối (PHP); chữ luôn là text; SSR chỉ nhận đúng
  markup + đúng SVG icon của registry; `load-more-error` không mang lỗi gốc (`{ kind: 'rejected' }`).

## 0.44.0

**Gõ chữ để xác nhận + theo dõi form chưa lưu + chặn đóng modal / drawer** (dsuite #19, #20; plan
plan v0.44.0-confirm-dirty.md (đã xoá; xem git history), Codex plan-review APPROVE 2 vòng, impl-review + security-review APPROVE;
phụ lục [ADR 0006](docs/internal/decisions/0006-modal-no-backdrop-close.md)). Không có thay đổi phá vỡ; PHP / SSR không đổi.

### Added

- `TdModal.confirm({ typeToConfirm: 'XOA' })`: nút xác nhận chỉ hoạt động khi đã gõ đúng chuỗi (NFC, bỏ khoảng trắng hai
  đầu, phân biệt hoa thường và dấu, tối đa 100 ký tự); chạy đúng với bộ gõ tiếng Việt (IME) và bàn phím ảo; gõ sai rồi bấm
  → báo lỗi tại ô nhập. Truyền `typeToConfirm` nhưng giá trị không hợp lệ (rỗng, không phải chuỗi, quá dài) → **không mở
  modal**, Promise bị từ chối (`TypeError`) — không bao giờ lùi về hộp xác nhận thường.
- Chặn đóng bất đồng bộ: `TdModal.show({ beforeClose })` + `TdModal.requestClose()`; `<td-drawer>.beforeClose` +
  `requestClose()` + `TdDrawer.open({ beforeClose })`. Guard trả `false` / throw / reject → giữ mở (fail closed).
- `trackFormDirty(form)` (`./form-validation`): biết form có thay đổi chưa lưu (so snapshot: đổi rồi đổi lại = sạch; native
  + mọi control td form-associated, kể cả `td-media-gallery`, `td-table` chọn dòng), cảnh báo khi rời trang
  (`beforeunload` chỉ bật khi bẩn), `confirmDiscard()` cho drawer / modal, `markClean()` sau khi lưu. Submit điều hướng
  chính cửa sổ này được miễn cảnh báo một lần (submit thật, ngắn hạn).

### Security

- Log của guard / tracker chỉ in chuỗi cố định, không in đối tượng lỗi của app (có thể chứa token / URL).

## 0.43.0

**`<td-media-gallery>` — trường nhiều ảnh** (roadmap "field gallery"; plan v0.43.0-media-gallery.md (đã xoá; xem git history),
Codex plan-review APPROVE 3 vòng; [ADR 0021](docs/internal/decisions/0021-media-gallery-form-shape.md)). Không có thay đổi
phá vỡ.

### Added

- `<td-media-gallery>` (`./media-gallery`, `TdMediaGallery`): lưới ảnh có thứ tự — thêm bằng media picker chọn nhiều
  (chỉ thêm, bỏ qua ảnh đã có, giới hạn theo `max`), gỡ từng ảnh, sắp xếp lại bằng kéo / chạm để nhấc / bàn phím; alt,
  vùng cắt và điểm trọng tâm theo từng ảnh (hộp cắt sẵn có, chỉ toạ độ); ảnh đầu là ảnh bìa (badge tuỳ chọn `cover`);
  `required` / `min` / `max` (trần cứng 100); 2 cột trên điện thoại.
- Form: `name[]=id` (mặc định) hoặc `name[i][id|alt|crop|focal]` (chế độ `usage`); gallery rỗng gửi `name=`; dữ liệu
  lỗi hoặc vượt `max` **không gửi gì** (server giữ nguyên, không bao giờ thành "xoá hết").
- PHP `td_media_gallery()` + SSR `media-gallery@1` (id `int` được chuẩn hoá thành chuỗi; một đường kiểm tra chung với JS).
- Hướng dẫn vendor PHP: thư mục `bin/` (CLI `td-theme`), chạy bằng `node <vendor>/bin/td-theme.mjs`, sinh lại file theme
  khi `ALGORITHM_VERSION` đổi.

### Fixed

- PHP `td_media_field()` / `td_media_gallery()`: `preview_src` / `src` có UTF-8 hỏng hoặc dài hơn 8192 byte bị bỏ (không
  có ảnh) thay vì in ra; `td_media_gallery()` không bao giờ ném `JsonException` (UTF-8 hỏng → bỏ trường, mã hoá lỗi →
  fail closed) và giới hạn mọi chuỗi trước khi mã hoá (tên hiển thị tối đa 512 ký tự, như JS).

## 0.42.1

**Vá tương phản dark** (theme dark có sẵn; light không đổi). Chi tiết: `docs/upgrading/breaking-changes.md#0421`.

### Fixed

- Link trong khung tóm tắt lỗi form khi **nhấn** ở dark: 3.30 → 6.34:1 — token mới `--td-form-summary-pressed-bg` (dark
  làm tối nền khi nhấn; light = `var(--td-color-pressed)` như cũ).
- Nút × xoá chip (`td-chip-input`) khi **nhấn** ở dark: 4.22 → 4.88:1 (`--td-chip-remove-hover` dark 16 % → 13 %).
- Bộ sinh màu: `ALGORITHM_VERSION` 1 → 2 — file sinh mới có thêm `--td-form-summary-pressed-bg` theo palette; mọi giá
  trị khác giữ nguyên từng byte, file sinh bằng bản 1 vẫn hiển thị đúng.

## 0.42.0

**Bộ sinh màu tự cân tương phản + theme theo vùng** (theming R2; plan v0.41.0-theming.md (đã xoá; xem git history) phần R2;
[ADR 0020](docs/internal/decisions/0020-theme-scope-portal.md)). Không đặt `data-td-theme` hoặc chỉ đặt trên `<html>`:
mọi token giữ giá trị như 0.41 (golden light + dark không đổi). Chi tiết nâng cấp: `docs/upgrading/breaking-changes.md#0420`.

### Added

- **Bộ sinh màu** `@dazzxq/td-components/theme` (`generatePalette`, `toCss`…): từ `bg` + `accent` (tuỳ chọn `surface`,
  `raisedSurface`, `controlSurface`, màu trạng thái) sinh ~86 token theme + 36 token component phụ thuộc sáng / tối (hover,
  nhấn, tạo mới, dòng chọn… — theme tối dưới tên riêng không phụ thuộc rule dark của kit), chữ / viền / focus / accent / trạng thái tự đạt
  WCAG AA; nền rơi vào "vùng chết" giữ nguyên màu site, chọn chữ đen / trắng tốt nhất và báo
  `TD_THEME_CONTRAST_UNSATISFIABLE` (không bao giờ tự đổi nền). Tất định: cùng seed → cùng CSS từng byte.
- **CLI** `npx td-theme --bg '#ece5d8' --accent '#b3261e' > site-theme.css`: CSS tĩnh bọc `@layer td.tokens` ra stdout,
  chẩn đoán ra stderr (`--diagnostics=json`), exit 1 khi trượt AA bắt buộc (trừ `--allow-aa-failure`), 2 input sai, 3 lỗi
  nội bộ; `--preset light|dark` in lại theme có sẵn. Site PHP chỉ cần `<link>` file sinh ra — không cần Node lúc chạy.
- **Trang chọn màu không cần Node**: `src/theme/builder/theme-builder.html` (mở qua web server tĩnh bất kỳ, không
  `file://`), xem trước component, bảng tỉ lệ WCAG, copy / tải CSS; trượt AA phải tick "Xuất dù trượt AA".
- **Theme theo vùng**: `data-td-theme="dark|light|auto|<tên>"` trên bất kỳ phần tử nào; popup / modal / toast mở từ trong
  vùng đi theo theme của vùng (cầu portal; overlay gọi bằng code nhận `themeRoot`).
- Gate: fuzz 10 000 seed, so khớp từng byte giữa module / CLI / builder trên 3 engine, first paint với CSS sinh sẵn khi tắt JS,
  gate toàn trang thêm bảng màu do generator sinh (be, navy ở khe trang và dạng theme có tên) + cặp
  tương phản trạng thái hover / nhấn / tạo mới / dòng chọn.

### Changed

- Token **màu** khai báo lại trên `[data-td-theme]`: override màu không layer trên `:root` của site không còn chảy vào bên
  trong vùng có attribute (chỉ ảnh hưởng site **chủ động** dùng vùng); token hình học vẫn chỉ trên `:root`.
- Gom 4 hàm tính tương phản trùng lặp vào một lõi màu chung (`src/theme/color.js`), không đổi kết quả.

## 0.41.0

**Theme chính thức: light / dark / auto** (theming R1; owner: "hỗ trợ cả dark mode và light mode" + màu nền tuỳ biến;
đồng thuận Codex think-about; plan v0.41.0-theming.md (đã xoá; xem git history), Codex plan-review APPROVE 2 vòng). Không
đặt `data-td-theme` → light **giữ y nguyên từng pixel** như 0.40 (golden test khoá), trừ hai thay đổi đã duyệt: vòng focus
bàn phím ≥ 3:1 và viền checkbox chọn dòng của bảng. Chi tiết nâng cấp:
`docs/upgrading/breaking-changes.md#0410`; hướng dẫn `docs/customization/theming.md`.

### Added

- `data-td-theme="light|dark|auto"`: `auto` theo `prefers-color-scheme` bằng CSS thuần (sinh lúc build từ khối dark — không
  JS, không chớp trắng); `color-scheme` theo từng chế độ tường minh.
- Hợp đồng token theme (`src/theme/tokens.js`): `--td-color-surface-raised`, `--td-color-text-label`, `--td-color-fill`,
  `--td-color-fill-strong`, `--td-color-on-fill`; ô nhập / popup / glass đọc `surface-raised` (mặc định = surface). Site
  nền be: đặt `--td-color-bg` + `--td-color-surface` (công thức trong theming.md). Bộ sinh màu tự động là v0.42.
- Gate mới: golden token (light + dark khoá), quét chữ / viền control / focus / "đảo trắng" toàn trang với 4 bảng màu
  (light, dark, be, navy) × 3 engine; test first-paint không JS cho `auto`. Demo có chọn theme.

### Changed

- **Dark** (opt-in) tinh chỉnh: viền ô nhập / checkbox / switch ≥ 3:1 (`--td-control-border-soft` `#76767c`), chữ phụ
  `#acacb4`, accent `#4b8df8`, tooltip nền xám `#3a3a3e` + viền sáng, `--td-shadow-1..3` và viền / bóng popup rõ hơn.
- Component đọc token ngữ nghĩa: site đã đổi `--td-color-surface` / `-text` / `-text-muted` / màu trạng thái sẽ thấy ô
  nhập, modal, placeholder, mực badge đi theo.
- **Vòng focus bàn phím** (`--td-focus-ring`, light + dark, owner duyệt): vòng đặc 2px màu `--td-focus` sau khe 1px màu
  `--td-color-surface` (cùng bề dày 3px) thay vòng mờ 35 % / 45 % (≈ 1.7:1) → ≥ 3:1 với nền ngoài và nền control; gate
  toàn trang đo vòng thật sau khi Tab. Khôi phục: `:root { --td-focus-ring: 0 0 0 3px rgb(37 99 235 / 35%); }`.

### Fixed

- Checkbox chọn dòng của `td-table` dùng viền checkbox chung (light 1.27 → 1.52:1 như mọi checkbox; dark ≥ 3:1) — lỗi từ
  0.37.
- Test vuốt lightbox chuyển ảnh theo quãng đường (không còn phụ thuộc tốc độ sự kiện giả lập).

## 0.40.0

**`<td-datetime-range>` — chọn khoảng ngày / giờ + preset** (plan v0.39.0-filters-range.md (đã xoá; xem git history) phần
v0.40, Codex plan-review APPROVE 3 vòng). Trang: `docs/components/datetime-range.md`. Không có thay đổi phá vỡ. Xong P1.

### Added

- `<td-datetime-range>` (`./datetime-range`, `TdDatetimeRange`): một trigger "Từ – Đến", hộp thoại hai phía (dưới 720px là
  sheet, chuyển "Từ | Đến"), preset ("Hôm nay", "7 ngày qua", "Tháng này"… hoặc của site), kiểm thứ tự Từ ≤ Đến, giá trị
  `{ start, end }`, form-associated (`name[start]` / `name[end]`), `required` theo từng phía, khôi phục trạng thái form
  (JSON v1, giới hạn độ dài). Gợi ý ghép với bộ lọc `<td-table>` + `<td-filter-chips>` (v0.39) trong docs.
- PHP `td_datetime_range()` + SSR `datetime-range@1` (cổng hydrate riêng, kiểm cấu trúc chặt; ngày kiểm `checkdate`).
- Nội bộ: phần nhập ngày của `<td-datetime-picker>` tách thành `datetime-panel.js` (picker không đổi hành vi).

## 0.39.0

**Bộ lọc ngoài, ẩn / hiện cột, chip bộ lọc** (plan v0.39.0-filters-range.md (đã xoá; xem git history) phần v0.39, Codex
plan-review APPROVE 3 vòng). Chi tiết nâng cấp: `docs/upgrading/breaking-changes.md#0390`.

### Added

- `<td-table>`: event `request-change` (lọc / sắp xếp / trang / per-page từ một chỗ), chế độ `controlled` + `setState()`
  (app giữ trạng thái, đồng bộ URL; `requestId` bỏ phản hồi muộn), `setFilters()`; `getState()` thêm `filters`,
  `totalItems`, `requestId` (table.md mục 11).
- Ẩn / hiện cột: `hideable` / `hidden` trong `columns`, `hiddenColumns`, event `columns-change`, nút menu "Cột"
  (`column-menu`), `min-visible`; cột chọn dòng không bao giờ bị ẩn (table.md mục 12).
- `<td-filter-chips>` (`./filter-chips`, `TdFilterChips`): chip bộ lọc đang áp, × bỏ từng lọc, "Xoá tất cả"; link × chạy
  không cần JS; < 480px một hàng cuộn ngang. PHP `td_filter_chips()` + SSR `filter-chips@1`.
- TdMenu `ctx.setDisabled(id, disabled, hint?)`; icon `columns`.

### Changed

- `hidden: true` trong định nghĩa cột giờ thật sự ẩn cột (trước không có tác dụng).
- `onPageChange` (server mode) chạy khi lượt bấm đổi trang kết thúc (sau `page-change` và `request-change`).

### Security

- `href` / `clear-href` của chip: link "bỏ lọc" không bao giờ rời site — JS chỉ nhận http(s) cùng origin (tương đối,
  `?query`, `#hash`), PHP chỉ URL tương đối; chặn `//host`, `\`, `javascript:`, `data:`, `blob:`…; tối đa 200 chip, xử lý
  có trần (review SEC-1 / SEC-2); chip chỉ dựng bằng text, cắt độ dài, bỏ ký tự điều khiển. Ẩn cột là hiển thị, không
  phải phân quyền (server không gửi cột người dùng không được xem).

## 0.38.0

**`<td-scan-input>` — ô quét mã vạch** (dsuite A3; plan v0.38.0-scan-input.md (đã xoá; xem git history), Codex plan-review
APPROVE 3 vòng). Trang: `docs/components/scan-input.md`. Không có thay đổi phá vỡ.

### Added

- `<td-scan-input>` (`./scan-input`, `TdScanInput`): nhận diện lần quét từ máy quét kiểu bàn phím (nhịp gõ nhanh +
  Enter / Tab) khác người gõ tay; chuẩn hoá (bỏ ký tự điều khiển, cắt 128 ký tự), chống quét trùng, `validate(value,
  { signal })` bất đồng bộ có hàng đợi theo thứ tự (tối đa 16, bỏ kết quả muộn), âm báo tuỳ chọn (Web Audio, nút tắt
  tiếng); chế độ **một mã** và **nhiều mã** (`multiple`, danh sách có xoá từng dòng, `max`), form-associated (`name[]` →
  một mục mỗi mã hợp lệ).
- PHP `td_scan_input()` + SSR `scan-input@1` (kiểm cấu trúc chặt khi adopt).
- Icon `scan`, `volume`, `volume-off`; lane `test:engines` chạy mọi `test/engines/*.spec.mjs`.

## 0.37.0

**`<td-table>` chọn dòng** (plan v0.37.0-table-row-selection.md (đã xoá; xem git history), Codex plan-review APPROVE 2 vòng;
[ADR 0018](docs/internal/decisions/0018-table-row-selection.md)). Chi tiết nâng cấp:
`docs/upgrading/breaking-changes.md#0370`.

### Added

- `selectable="multiple|single"` + `rowKey`: mỗi dòng một `button[role=checkbox]` dùng tick chung `.td-check`; ô chọn tất
  cả (trang này, ba trạng thái); Shift chọn dải; `max-selected` (chỉ chặn thao tác người dùng); lựa chọn giữ qua trang /
  sắp xếp / đổi dữ liệu; `rowSelectable` khoá từng dòng.
- API `selectedKeys` / `selectedRows` / `select()` / `deselect()` / `clearSelection()` (im lặng trừ `{ emit: true }`),
  event `select-change` (`keys`, `added`, `removed`, `trigger`) và `select-limit`.
- Tham gia form: có `name` → mỗi khoá đã chọn là một mục FormData (`String(key)`, kể cả khoá ở trang khác).
- Dạng card: chip "chọn tất cả trang này" đầu thanh sắp xếp, card đã chọn viền accent; ô chọn 44px trên cảm ứng.
- Công thức thanh thao tác hàng loạt + "chọn tất cả N kết quả" trong docs; ví dụ PHP nhận form có CSRF, giới hạn id, xoá
  trong một truy vấn có điều kiện chủ sở hữu.

### Changed

- `<td-table disabled>` giờ khoá cả bảng như một control form (trình duyệt chặn click bên trong). Chỉ muốn khoá việc
  chọn: `rowSelectable = () => false`.

### Security

- Khoá dòng chỉ đọc từ thuộc tính riêng / prototype của lớp (không bao giờ từ `Object.prototype`); getter ném lỗi → dòng
  không chọn được. Khoá trùng (sau `String(key)`, kể cả `1` và `"1"`) trên toàn dữ liệu client → chỉ dòng đầu chọn được.

## 0.36.2

**Chuẩn cảm ứng toàn kit** (owner: "hỗ trợ behaviors touch chuẩn nhất có thể cho toàn bộ components"; đồng thuận Codex
think-about; plan v0.36.2-touch.md (đã xoá; xem git history), Codex plan-review APPROVE 3 vòng;
[ADR 0019](docs/internal/decisions/0019-touch-standard.md), hướng dẫn `docs/guides/touch.md`). Chi tiết nâng cấp:
`docs/upgrading/breaking-changes.md#0362`.

### Added

- **Hình nhấn** trên mọi control tương tác (`:active` + `[data-td-pressed]` qua Pointer Events — có cả trên iPhone), token
  `--td-*-pressed` (contrast gate kiểm cả cặp nhấn).
- `<td-number-input enterkeyhint>`.
- Lane test cảm ứng `npm run test:touch` (Chromium touch + CDP vuốt / pinch, WebKit iPhone smoke) trong `npm test`;
  lint CSS: `:hover` phải nằm trong `(hover: hover) and (pointer: fine)`, control tương tác phải có hình nhấn.
- Checklist iPhone thật `docs/internal/release-touch-checklist.md` + khu "Cảm ứng" trong demo.

### Changed

- Hover chỉ còn trên con trỏ mịn (hết hover dính sau khi chạm).
- Tooltip không bật khi chạm (kể cả focus do chạm); bàn phím / chuột / bút không đổi.
- Ngưỡng kéo theo loại con trỏ ở sortable / repeater / media-grid: chạm 10px, bút 8px, chuột 4px.
- Modal / drawer / media picker (kể cả dialog tải lên, sheet bộ lọc) co theo bàn phím ảo: ô đang nhập + dòng lỗi + footer
  luôn thấy được, không cuộn trang, không đổi focus.
- Lightbox: ảnh đi theo ngón khi vuốt ngang, chuyển khi qua 1/4 bề rộng hoặc vuốt nhanh, không thì bật về; một ảnh = dây
  chun; reduced motion đổi ngay.

## 0.36.1

**`<td-table>` dạng card gọn hơn** (plan v0.36.1-table-card-density.md (đã xoá; xem git history), Codex plan-review APPROVE 2
vòng; QĐ 62 của 0.36.0). Đo ở 360 / 393 / 768: card 5 cột 220 → 115px, card 9 cột 294 → 174px (chuột) / 208px (cảm
ứng), thanh sắp xếp 2–3 hàng → 1 hàng. Chi tiết nâng cấp: `docs/upgrading/breaking-changes.md#0361`.

### Added

- Vai trò card **`lead`** (`card: 'lead'`): ID nhỏ, màu nhạt, đứng trước tiêu đề; cột đầu không khai báo `card` tự thành
  `lead` khi có cột khác `card: 'primary'`.
- Class `td-table__action--icon`: action có `icon` hợp lệ (và nút "Thao tác") chỉ hiện icon ở card.
- Token `--td-table-card-pair-min`, `--td-table-card-cell-py`.

### Changed

- Cặp `secondary` xếp theo nội dung (cặp ngắn chung dòng), bỏ mốc 480px; giá trị bị cắt (ellipsis) ở cùng dòng với nhãn.
- Thao tác nằm cuối dòng meta; thanh sắp xếp một hàng cuộn ngang.
- Khoảng cách card gọn hơn (`--td-table-card-gap` / `-px` / `-py` lùi một bậc); tiêu đề primary `line-height` 1.25.

## 0.36.0

**Polish theo owner** — tick chung, phím tắt chọn, màu ngữ nghĩa đặc, toast 6 vị trí, OTP tuỳ độ dài / ký tự, nút thao
tác, picker / modal gọn trên di động, lightbox điện thoại, hàng option kiểu dcms2 (plan
plan v0.36.0-polish.md (đã xoá; xem git history), Codex plan-review APPROVE 3 vòng; [ADR 0016](docs/internal/decisions/0016-toast-placement.md),
[ADR 0017](docs/internal/decisions/0017-shared-check-mark.md)). Chi tiết nâng cấp: `docs/upgrading/breaking-changes.md#0360`.

### Added

- **`<td-action-button>`** (`./action-button`) — 23 preset kiểu dcms2 ActionButtons (sửa, xoá, xem, sao chép…), icon +
  nhãn + tooltip, PHP `td_action_button()` + SSR.
- **Toast vị trí**: `TdToast.configure({ placement })` + tham số thứ ba `{ duration?, placement? }`; 6 vị trí logic
  (`top-start|center|end`, `bottom-start|center|end`), mới nhất sát mép.
- **OTP**: `length` 1–10 (mặc định 6), `charset` (`numeric` | `alphanumeric` | `alpha`, kiểu Steam), `case`; PHP cùng
  option.
- **`td-checkbox indeterminate`**; ô tick chung `.td-check` (ADR 0017) cho media grid / picker / tree / multiselect / menu.
- **Phím tắt chọn**: Ctrl/Cmd+click bật/tắt một mục, Shift+click chọn dải trong `td-media-grid` / picker.
- **Media picker**: sheet "Bộ lọc" < 1024px, tự xem trước (≥ 720px: mục đang xem → mục đã chọn đầu tiên → mục đầu; không
  tự chọn; kết quả rỗng → panel trống, 720–1023px cột chi tiết thu lại), dialog tải lên là sheet < 720px, chip footer
  "{n} đã chọn ×" thay "Đã chọn …" + "Bỏ chọn tất cả", < 720px "Quay lại" là mũi tên trên header và tối đa 3 nút trong
  pane chi tiết (còn lại vào "Thêm").
- **Lightbox điện thoại**: thanh đáy "‹ 3 / 12 ›" < 480px, đĩa 48px hai bên ảnh trên cảm ứng ≥ 480px, menu "Thêm" cho nút
  phụ, option `pinned` cho nút riêng.
- `td-copy for=` đọc được `<td-input-field>`.
- Hướng dẫn `docs/guides/media-renditions.md`: phục vụ ảnh cắt từ ảnh gốc + **chống lạm dụng** (URL ký HMAC, allowlist
  bề rộng / định dạng, làm tròn toạ độ, cache, giới hạn tần suất) — việc của site.

### Changed

- Nút / badge ngữ nghĩa **màu đặc** (warning chữ tối); badge viền 1px + bóng; alert vạch màu đặc ở mép đầu dòng.
- **Toast DOM**: root > lane > chồng (xem breaking changes); màu đặc.
- Tab và phân trang giữ bề rộng chữ đậm (không còn xê dịch khi đổi tab / trang).
- Hàng option trong dropdown / multiselect / tree-select / menu **tràn mép** như dcms2 (không bo, vạch nhấn khi active
  bằng bàn phím); token `--td-option-*`.
- Modal < 720px: header ≤ 56px, footer ≤ 64px; datetime sheet < 720px gọn (3 dòng bánh xe); drawer < 480px chừa dải trang.
- Lượt UX di động: lưới media 2 cột trên điện thoại, nhãn ≥ 14px, khoảng cách chạm ≥ 8px, repeater gọn.
- `td-cropper`: lăn trackpad được giảm chấn.
- Lightbox: bấm chuột ra ngoài menu tải về / "Thêm" chỉ đóng menu (không zoom); vuốt RTL đúng chiều; bỏ qua vuốt bắt đầu
  sát mép; sheet panel chỉ kéo từ thanh nắm.

### Fixed

- Ô OTP bị ép méo trên điện thoại.
- Lightbox mở lại loé ảnh của lần xem trước.
- Ảnh thumbnail lightbox, ảnh media field, toast root, nhóm nút thao tác tự đặt `max-width` / `line-height` — reset CSS của
  trang chủ không còn làm lệch.

## 0.35.0

**Cắt ảnh — chỉ toạ độ** (dsuite #13; plan v0.35.0-cropper.md (đã xoá; xem git history), Codex plan-review APPROVE 3 vòng;
[ADR 0015](docs/internal/decisions/0015-td-cropper.md); ADR 0013 mục "Bổ sung v0.35").

### Added

- **`<td-cropper>`** — khung cắt trên ảnh, **chỉ trả toạ độ** (không bao giờ tạo canvas / blob / file mới, không
  `fetch`, không upload — có test chặn): `src` (qua allowlist URL), `natural-width` / `natural-height`, `aspect-ratio`
  (khoá tỉ lệ, hoặc tự do với preset 1:1, 4:3, 3:2, 16:9, 1.91:1), `crop`, `focal-point` + `focal`. Kéo / đổi cỡ bằng chuột, cảm ứng, bút; zoom =
  đổi cỡ khung quanh tâm / con trỏ / giữa hai ngón; **bàn phím** (mũi tên 1%, Shift 10%, `+` / `-`, Tab qua khung → 4 góc →
  điểm trọng tâm) + thông báo cho trình đọc màn hình; vùng chạm ≥ 44px trên cảm ứng. Sự kiện `crop-input`, `crop-change`
  (`normalized` 0..1 + `pixels` theo ảnh gốc khi biết kích thước + `aspectRatio`), `focal-change`, `image-ready`,
  `image-error`. Export `@dazzxq/td-components/cropper`.
- **Media picker — bước cắt:** `crop: { enabled, aspectRatio, allowFocalPoint }` → chọn một ảnh rồi "Chèn" mở bước cắt ("Quay
  lại" / "Chèn"); kết quả vào `SelectedMedia.usage.crop` / `focalPoint` (picker không sửa trang gọi). Chọn nhiều → bỏ
  crop + cảnh báo một lần.
- **`<td-media-field croppable>`** (chế độ `usage`): nút "Cắt ảnh", `crop-ratio` (mặc định theo `aspect-ratio`), xem
  trước đúng vùng đã cắt. `focal-point` bật thêm mục form **`name[focal]`** = `{"v":1,"x","y"}` hoặc `null` (không bật →
  vẫn đúng 3 mục như 0.34). Cắt cần ảnh **nguyên chưa cắt**: có adapter thì lấy `urls.preview` + kích thước gốc qua
  `get()`; trang PHP / HTML phải in `preview-src` là ảnh gốc. Field không `croppable` giữ nguyên hành vi 0.34 (kể cả khi
  site bật crop trong defaults).
- PHP `td_media_field`: option `croppable`, `crop_ratio`, `focal_point`, `focal`; phần in `crop` không đổi.

### Changed

- Picker: `crop: { enabled: true }` (0.32–0.34 chỉ cảnh báo, `usage.crop` luôn `null`) giờ **mở bước cắt** khi chọn một
  ảnh; `urls.preview` của adapter phải là ảnh nguyên chưa cắt (lệch tỉ lệ so với `width/height` → bước cắt báo lỗi, "Chèn"
  khoá). Tỉ lệ cắt công khai (`crop.aspectRatio`, `crop-ratio`, PHP `crop_ratio`, `<td-cropper aspect-ratio>`) trong
  **[0.01, 100]** — ngoài khoảng bị từ chối + một cảnh báo, cắt tự do.
- `<td-media-field>` getter `selection`: `usage.focalPoint` là giá trị thật khi có `focal-point` (0.34 luôn `null`).
  Không có thay đổi phá vỡ: field không `croppable` / `focal-point` gửi form đúng từng byte như 0.34.

## 0.34.0

**Responsive chuẩn toàn kit** — điện thoại → máy gập → tablet dọc (iPad mini) → desktop (owner + yêu cầu dsuite; audit đo ở
360/393/430/600/700/744/768/884/1024/1280/1440 + ngang 844×390, chuột và cảm ứng; plan
plan v0.34.0-responsive.md (đã xoá; xem git history), Codex plan-review APPROVE 3 vòng; quy ước:
[ADR 0014](docs/internal/decisions/0014-breakpoints-container-queries.md)).

### Added

- **Breakpoint chung** `xs < 480 · sm 480–719 · md 720–1023 · lg 1024–1279 · xl ≥ 1280` + `short` (cao ≤ 500):
  `@dazzxq/td-components/breakpoints` (`BREAKPOINTS`, `SHORT_MAX`, `mqBelow()`, `matchesBelow()`, `isCoarsePointer()`, `isShort()`); `check:css` chặn mọi số breakpoint khác.
  Ranh giới sm/md đặt ở **720** (không phải 768) để iPad mini dọc (744) vào nhóm tablet. Component nằm trong nội dung trang
  phản ứng theo **bề rộng của chính nó** (container query) — đúng cả khi đặt trong cột hẹp trên desktop; trình duyệt chưa
  có container query (Chrome 102–104) dùng bản dự phòng theo viewport do build tự sinh.
- **`<td-table>` dạng card** khi bảng hẹp (< 720px, `card-below="sm|md|lg"`, `layout="table|cards"`): cột có vai trò
  `card: 'primary' | 'secondary' | 'meta' | 'actions'`, thao tác dòng `actions` + sự kiện `row-action` (> 2 thao tác gom vào
  menu), sắp xếp thành thanh sort, giữ phân trang / loading / server mode, vẫn đúng ngữ nghĩa bảng cho trình đọc màn hình.
- Gate **`npm run test:responsive`** (3 trình duyệt, trong `npm test` + CI): tràn trang, phần tử không với tới, vùng chạm,
  overlay trong màn hình, chữ đè, tab bị cắt, ARIA của bảng card; ảnh chụp 8 khổ là artifact CI.

### Changed / Fixed

- **Vùng chạm ≥ 44px** trên màn cảm ứng cho mọi control (tree, tree-select, tick media-grid / sortable, tay nắm lightbox…);
  chuột ≥ 24px.
- **Pagination** không còn tràn ra mép trái trên điện thoại (nút "trang trước" từng ở x = −135); dạng gọn khi hẹp
  (< 480: đầu / hiện tại / cuối), dạng trạng thái `‹ 57 / 200 ›` khi khung < 360 (`TdPagination.labels.status`).
- Khung hẹp (container): repeater đưa cụm nút xuống hàng riêng (< 480); empty-state / alert xếp nút dọc toàn bề rộng
  (< 480; alert nhận thêm khối tuỳ chọn `div.td-alert__actions`); dropzone ẩn câu hướng dẫn, nút chọn file toàn bề rộng
  (< 360); media-field xếp Đổi / Gỡ dọc (< 360).
- Dropdown / tree-select / datetime: giá trị bị cắt `…` có `title` chứa giá trị đầy đủ.
- **Tabs** không bao giờ cắt nhãn: tab dài hơn ô chia đều → hàng tab cuộn ngang.
- Nút có nhãn dài xuống dòng thay vì đẩy rộng trang; field co theo cột lưới.
- Modal thường thành sheet khi < 720px (trước ≤ 640); drawer toàn màn hình < 480, tôn trọng tai thỏ; lightbox theo 720 /
  1024; toast toàn bề rộng trên điện thoại, chừa tai thỏ (trên ≥ safe-area + 8px, hai bên ở mọi bề rộng), ngang màn chỉ 2 toast
  mới nhất; datetime 3 hàng khi ngang màn; lightbox màn thấp (≤ 500px) ẩn filmstrip, thanh công cụ gọn (nút giữ cỡ).
- Media picker: luôn toàn màn hình; bố cục trong đổi ở 720 (trước 768); iPad dọc giữ 2 cột lưới; chế độ gọn khi màn ngang.
- Popup (dropdown, tree-select, datetime…) bám **visual viewport** — bàn phím ảo không che danh sách; trên thiết bị cảm
  ứng không tự focus ô tìm (trước iPad bật bàn phím đè lên danh sách).
- `td-table`: cột `ellipsis` không còn ép cả bảng sang layout cố định (cột chia đều).
- `td-media-grid` justified: chiều cao dòng theo **bề rộng lưới** (`--td-media-grid-row-ratio`, `-md`, `-sm`).

## 0.33.0

**Media picker giống dcms2** + phần nợ v0.32.1 (xoá / tải bản gốc) + **lưới justified** cho `td-media-grid` (học từ lưới
album photos.aetv.vn của dwp). Plan v0.33.0-media-picker-dcms-parity.md (đã xoá; xem git history) (Codex plan-review APPROVE
3 vòng); kiểm kê dcms2: `docs/internal/research/dcms2-media-picker-inventory.md`.

### Changed

- **`<td-media-picker>` dựng lại theo dcms2:** mở **toàn màn hình** ở mọi khổ; thanh công cụ một hàng (Tải lên · tìm ·
  sắp xếp · "Chỉ của tôi" · facet gọn · "Hiển thị a–b / n" + ‹ ›); card ảnh 3:2 (tên + dung lượng • ngày, viền xanh khi
  đang xem, xanh lá khi đã chọn, ô tick góc trên-phải); panel chi tiết 400px sửa alt / caption tại chỗ + hàng nút; footer
  "Đóng" / "Chèn (n)"; mobile: chi tiết thay lưới, có "Quay lại". Mọi control là component kit (`td-input-field`,
  `td-button`, `td-dropdown`, `td-toggle`, `td-chip-input`, `td-pagination`, `td-tabs`, `td-dropzone`…). Không chép các
  lỗi UX của dcms2: tự chọn ảnh đầu, Enter toàn trang = chèn, tự lưu, lỗi thô của server, không đóng được bằng Esc.
- Phân trang: mặc định theo cursor (‹ › một request mỗi lần, chỉ sang trang khi thành công); `pagination: 'pages'` dùng
  `td-pagination` số trang.
- `td-media-grid` tự đặt kích thước ảnh (CSSOM) — CSS của site không còn làm ảnh thừa / thiếu chiều; giá trị inline cũ
  của site được trả lại khi gỡ.

### Added

- **Dialog tải lên** hai tab **Tệp** / **Từ URL**. Tab URL chỉ hiện khi adapter có **`uploadFromUrl(url, { fields,
  context, signal, onProgress })`** (tuỳ chọn, cùng hợp đồng kết quả với `upload`). Kiểm URL ở trình duyệt chỉ để tiện
  (http/https, ≤ 2048 ký tự, không user/pass) — **server phải tự chặn SSRF**, giới hạn dung lượng / loại tệp.
- **Xoá** (`adapter.delete`, bật bằng capability): hỏi xác nhận; **server quyết định** xoá được hay không — bị chặn thì
  picker chỉ **hiện danh sách nơi đang dùng do server trả về** (kit không tự kiểm tra). **Tải bản gốc**
  (`adapter.download`: URL qua allowlist hoặc Blob — chỉ tải xuống, thu hồi object URL). **Copy link** (capability
  `copyLink`, mặc định tắt). Xoá / tải về mặc định tắt — site v0.32 không tự dưng có nút mới.
- **`<td-media-grid layout="justified">`** — mỗi dòng cùng chiều cao, ảnh giữ tỉ lệ, dòng lấp đủ bề rộng (không bao giờ
  tràn), dòng cuối thiếu giữ chiều cao; tự xếp lại khi đổi kích thước / thêm ảnh / ảnh tải xong; chạy được với
  `<td-sortable>` bọc trong (gallery kéo thả). `select-mode="tick"`.
- `td-dropzone`: `prompt-title`, `prompt-text`, `hint-style="badges"` (badge `td-badge`). `td-modal` toàn màn hình chừa
  vùng an toàn (tai thỏ / thanh home).
- Adapter chỉ **thêm** phần tuỳ chọn — adapter v0.32 chạy nguyên không cần sửa.

## 0.32.0

**Media picker** dùng chung cho dcms2 / 135 / dwp / dsuite (yêu cầu dsuite, contract adapter của dsuite research/17; owner:
port ý tưởng `MediaPickerPlaceholder` của dcms2; phạm vi chốt qua Claude × Codex think-about; plan
plan v0.32.0-media-picker.md (đã xoá; xem git history), Codex plan-review APPROVE 3 vòng; ranh giới:
[ADR 0013](docs/internal/decisions/0013-media-picker-boundary.md)).

### Added

- **`<td-media-picker>` / `TdMediaPicker.open(options)`** — hộp chọn media: lưới + xem chi tiết (≤ 640px: bottom sheet),
  tìm kiếm, facet, chọn một / nhiều (`maxItems`, giữ lựa chọn khi tải thêm / lọc), upload (tiến trình, huỷ, ảnh trùng →
  dùng lại), sửa metadata **lưu tường minh** (lỗi từng field từ server hiện đúng chỗ). Trả `{ status: 'selected',
  selection: SelectedMedia[] }` hoặc `{ status: 'cancelled', reason }`; **không** sửa trang gọi, không tạo usage. Kit chỉ
  gọi **adapter** của site (`list` / `get` / `facets?` / `upload?` / `update?`, mọi lời gọi có `AbortSignal`, kết quả cũ bị
  bỏ) — không endpoint, không tên quyền, không biết envelope API. Có thay đổi chưa lưu / upload đang chạy → hỏi trước khi
  đóng. Dữ liệu adapter chỉ render dạng text, URL qua allowlist, có giới hạn kích thước.
- **`TdMediaPicker.configureDefaults({ adapter, capabilities, assetFields, uploadFields, messages, … })`** — khai báo một
  lần lúc khởi động site; `open({ adapter })` / `field.adapter` / `field.pickerOptions` ghi đè.
- **`<td-media-field>`** (chọn một) — ô form thật thay cho "placeholder" của dcms2: khung theo `aspect-ratio`, nút mở
  picker + Đổi / Gỡ, xem trước; **giá trị là `assetId`** (không bao giờ URL). Mặc định gửi `name=id`; `usage` → gửi
  `name[id]`, `name[alt]`, `name[crop]`. `required`, reset, khôi phục trạng thái form (chỉ id / alt / crop — ảnh xem trước
  lấy lại qua `adapter.get()` theo phiên hiện tại). Video = chọn qua ảnh poster.
- **PHP `td_media_field($name, $assetId, $o)`** — in sẵn field kèm ảnh xem trước (`preview-src`) để trang PHP không nháy và
  không phải gọi API; không JS vẫn gửi đúng giá trị.
- Icon `video`, `file`, `filter`. Export `@dazzxq/td-components/media-picker`, `/media-field`.

### Ghi chú

- Chưa có trong bản này: xoá / tải bản gốc (v0.32.1), crop (v0.33), field nhiều ảnh (gallery), kéo thả / dán file vào field.
- `preview-src` chỉ để hiển thị, không gửi đi; link `http:` chỉ được nhận trên trang `http:`.

## 0.31.0

dsuite P1 lô 3 — **sắp xếp + che giá trị nhạy cảm** (yêu cầu dienthoaihay.vn #8, #10; plan
plan v0.31.0-sortable-masked.md (đã xoá; xem git history), Codex plan-review APPROVE 3 vòng).

### Added

- **`<td-sortable>`** — sắp xếp lại danh sách / lưới bằng **kéo thả** (chuột, cảm ứng, bút — chỉ từ nút tay nắm `grip`, không
  giành click của field bên trong) **và bàn phím** (Enter / Space nhấc, mũi tên di chuyển — lưới ↑↓ nhảy cả hàng, Home /
  End, Escape huỷ, Tab / rời tay nắm thả tại chỗ); chạm tay nắm A rồi tay nắm C cũng chuyển được (WCAG 2.5.7); trình đọc
  màn hình nghe "vị trí x trên y" (không đọc nội dung mục); tự cuộn gần mép; giảm chuyển động khi
  `prefers-reduced-motion`. Mỗi mục cần `data-id` duy nhất — thiếu / trùng thì tắt sắp xếp thay vì gửi thứ tự thiếu. Sự
  kiện **`order-change`** `{ order, previous, id, from, to, source }` chỉ khi thả; `setOrder()` qua API không phát (app
  hoàn tác được mà không lưu lại). Dùng được trong `<td-media-grid>` (gallery) không cần CSS riêng.
- **`<td-repeater sortable>`** — opt-in kéo thả / bàn phím cho dòng repeater (mỗi bước phát `rows-change` `reason: 'move'`,
  nút ↑ ↓ vẫn giữ). Không có `sortable` → hành vi v0.30 không đổi.
- **`<td-masked-value>`** — hiện giá trị che (`masked`, chuỗi do server che sẵn) + nút "Hiện"; bấm → gọi **`reveal()`** do app
  truyền (app lo quyền / 2FA / audit), hiện giá trị thật rồi **tự che lại** sau `duration` giây, khi tab ẩn, khi rời trang
  (`pagehide` — không vào bfcache), khi gỡ khỏi trang. Giá trị thật **không** nằm trong attribute, sự kiện, thông báo hay
  console; lỗi chỉ báo `{ kind }` do kit đặt. Bấm lại khi đang chờ bị bỏ qua (mỗi lần gọi là một sự kiện audit).
  `copyable` dùng `<td-copy sensitive>`. Sự kiện `revealed`, `remasked`, `reveal-error`.
- **PHP `td_masked_value($masked, $o)`** — chỉ nhận chuỗi đã che (không có tham số giá trị thật), element mode
  `masked-value@1`.
- Icon `grip`. Export `@dazzxq/td-components/sortable`, `/masked-value`.

### Changed

- `TdRepeater.labels.moved` → "Đã chuyển tới vị trí {n} trên {count}." (trước: "{n} / {count}").

## 0.30.0

dsuite P1 lô 2 — **dòng động + ô số / tiền** (yêu cầu dienthoaihay.vn #14, #11; plan
plan v0.30.0-number-repeater.md (đã xoá; xem git history), Codex plan-review APPROVE 3 vòng).

### Added

- **`<td-repeater>`** — danh sách dòng động: nâng cấp tại chỗ các dòng app in sẵn, thêm dòng từ `<template>`, xoá, lên /
  xuống (nút ở biên `aria-disabled`, nút vừa bấm giữ focus), `min-rows` / `max-rows`, `add-label`; id trong dòng nhân bản
  có hậu tố riêng (`for` / `aria-*` / `field-id` cập nhật theo); sự kiện **`before-remove`** huỷ được (hỏi xác nhận) và
  **`rows-change`** đồng bộ sau **mọi** thay đổi (người dùng, API, app sửa DOM trực tiếp). **Kit không đổi `name`** các
  field trong dòng — app đặt lại index trong `rows-change` (docs có công thức `rename()` dùng `data-name`).
- **`<td-number-input>`** — ô số / tiền: hiển thị nhóm nghìn (`12.990.000`), giá trị gửi form là chuỗi số sạch
  (`12990000`), rỗng gửi `""` (không bao giờ `0`); tính chính xác bằng `BigInt` tới 30 chữ số; `decimals`, `prefix` /
  `suffix` (₫, %), `unit-label`, `min` / `max` / `step` (↑ ↓ PageUp PageDown), vượt ngưỡng = lỗi validation (`clamp`
  opt-in); dán `1.234.567` / `1,234,567` / `12 990 000 ₫` theo bảng quy tắc, chuỗi mơ hồ bị từ chối (không đoán, không
  cắt); giữ vị trí con trỏ khi định dạng lại. Không có `min` → không nhận số âm.
- **PHP `td_number_input($name, $value, $o)`** — mặc định `<input type="number">` native (chạy không JS, gửi giá trị
  sạch, ngầm `min="0"`); element mode `number-input@1` hydrate tại chỗ, không xô lệch.
- Export `@dazzxq/td-components/repeater`, `/number-input`.

### Fixed

- `<td-otp-input>` đặt trong một hàng flex (ví dụ `display: flex` của site) bị co còn ~150px — hộp 6 ô giờ giữ đủ chiều
  rộng và vẫn co lại khi khung hẹp hơn.

### Ghi chú

- `<td-repeater>`: `min-rows` tối đa 200 (lớn hơn bị bỏ qua kèm cảnh báo — chống treo trang khi cấu hình sai).
- PHP `td_number_input`: `$value` / `min` / `max` / `step` chỉ nhận chuỗi hoặc số nguyên (số thực như `12.5` bị từ chối,
  không bị ép kiểu thành `12`); cảnh báo không in lại giá trị thô.
- `prefix` là property DOM có sẵn — đặt bằng attribute, không qua `el.prefix`.
- Trước khi JS nạp, ô element mode hiện giá trị sạch (`12990000`); JS nạp xong mới nhóm nghìn, con trỏ có thể về cuối.

## 0.29.0

dsuite P1 lô 1 — **cây phân cấp** (yêu cầu dienthoaihay.vn #9; plan v0.29.0-tree.md (đã xoá; xem git history), Codex
plan-review APPROVE 3 vòng). Viết mới (dcms2 / dwp không có cây thật).

### Added

- **`<td-tree>`** — cây mở / đóng theo mẫu WAI-ARIA tree (roving tabindex; ↑ ↓ ← → Home End, `*`, gõ chữ để nhảy);
  `selection="none | single | multiple"`, `cascade` (opt-in: checkbox ba trạng thái, form chỉ gửi **lá**); mục khoá
  (`disabled` kế thừa xuống cả nhánh — chống chọn con làm cha); `loadChildren(node, { signal })` tải nhánh khi mở
  (request mới nhất thắng); `searchable` lọc tại chỗ (hiện mục khớp + tổ tiên); form-associated (`name` nguyên văn, một
  mục `FormData` mỗi giá trị, `required`). Dữ liệu `{ value, label, children?, disabled?, description?, hasChildren? }` (`hasChildren` không có `children` = nhánh tải sau), chỉ
  render text; tối đa 16 cấp, quá 5.000 nút thì cảnh báo (chỉ nhánh đang mở nằm trong DOM).
- **`<td-tree-select>`** — chọn nút trong cây qua popup: chọn một = combobox (focus ở ô, `aria-activedescendant`), chọn
  nhiều = nút mở popup có ô tìm + cây `aria-multiselectable` (ô hiện tóm tắt "A, B +3"); `allow-clear`, `cascade`,
  `loadChildren`, giá trị chưa tải giữ tới khi nhánh tải (`value-label` / `value-labels`); nâng cấp `<select>` con trực
  tiếp; chồng đúng với modal / drawer.
- **PHP `td_tree_select($name, $tree, $selected, $o)`** — mặc định `<select>` native thụt lề theo cấp (chạy không JS);
  element mode `tree-select@1` hydrate tại chỗ, không xô lệch.
- Export `@dazzxq/td-components/tree`, `/tree-select`.

### Ghi chú

- Mục **khoá đang được chọn vẫn được gửi** trong form (khác `<option disabled>`): chọn một thì không đổi / xoá được, chọn
  nhiều thì "xoá" chỉ bỏ mục không khoá. Server vẫn phải tự kiểm tra quyền.
- Không có JS, `<select>` chọn một có placeholder gửi `name=` rỗng; sau nâng cấp ô rỗng không gửi mục nào.
- Không JS, chọn nhiều có mục khoá: cùng tập giá trị, mục khoá gửi sau (sau nâng cấp: theo thứ tự cây).
- Phím `*` chỉ mở các nhánh anh em **đã tải** (như `expandAll()`); nhánh lazy chưa tải không bị tải hàng loạt.

## 0.28.0

dsuite P0 lô 2 — **chọn nhiều** (yêu cầu dienthoaihay.vn #3; plan v0.28.0-multiselect.md (đã xoá; xem git history), Codex
plan-review APPROVE 3 vòng). Nâng cấp `<td-chip-input>` thay vì thêm `multiple` vào `<td-dropdown>`. Hết P0 của dsuite.

### Added

- **`<td-chip-input selection-only>`** — chỉ chọn từ `options` / kết quả `search()`, chữ gõ chỉ để lọc (không bao giờ
  thành chip). Listbox `aria-multiselectable`, mục đã chọn vẫn hiện kèm ✓; Enter / click lật chọn, popup giữ mở
  (`close-on-select` để đổi); mục khoá (`disabled`, nhóm `disabled`, hoặc chưa chọn khi đủ `max-items`) không chọn được
  bằng mọi đường, mục đã chọn luôn bỏ chọn được; thông báo "Đã đạt tối đa N mục".
- **`select-all`** — dòng "Chọn tất cả (N)" / "Bỏ chọn tất cả (N)" cho các mục **đang hiện** (sau lọc), dừng ở `max-items`;
  không bao giờ chọn mục chưa tải (chọn toàn bộ phía server là việc của app).
- **Nhóm một cấp** `{ label, disabled?, options: [...] }` (như `<optgroup>`), chỉ trong `selection-only`.
- **Nâng cấp `<select multiple>`** con trực tiếp (progressive enhancement như dropdown 0.17): option / optgroup / disabled /
  lựa chọn sống / `name` / `required` / `<label for>` ngoài; select đang focus → chờ rời ô rồi nâng cấp. Ngầm bật
  `selection-only`.
- **Form**: `name` giữ nguyên văn (`roles[]`), `FormData` một mục mỗi giá trị theo thứ tự chọn, `required` → `valueMissing`,
  reset về lựa chọn mặc định.
- **PHP `td_multiselect($name, $options, $selected, $o)`** — mặc định `<select multiple>` native (chạy không JS); element
  mode (`'element' => true` / `ssr_elements`) in `<td-chip-input data-td-ssr="chip-input@1" selection-only>` bọc select.

### Ghi chú

- Mục `disabled` (hoặc trong `<optgroup disabled>`) có `selected` sẵn trong `<select multiple>` **được giữ** trong lựa
  chọn và mặc định reset khi nâng cấp (khoá: không thêm lại được, nhưng bỏ chọn được). Khác select native: sau nâng cấp
  giá trị đó được gửi cùng form.
- Element mode giảm xô lệch layout (select có chiều cao tối thiểu bằng khung chip) nhưng không triệt tiêu hẳn — số chip
  quyết định chiều cao sau nâng cấp.

## 0.27.0

dsuite P0 lô 1 (yêu cầu dienthoaihay.vn; lộ trình chốt với Codex; plan v0.27.0-dsuite-p0a.md (đã xoá; xem git history),
plan-review APPROVE 4 vòng).

### Added

- **`<td-otp-input>`** — mã 6 số: **một** ô native (`autocomplete="one-time-code"`, dán / autofill / password manager, chạy
  không JS) hiển thị thành 6 ô; lọc chữ số (cả full-width); sự kiện `complete` **một lần** khi đủ 6 số (không tự submit —
  app quyết định); form-associated, lỗi, `required`. PHP `td_otp_input()` (native mặc định, element mode `otp-input@1`).
- **`<td-drawer>` / `TdDrawer.open()`** — panel trượt trái / phải (RTL), kích thước, ≤ 640px toàn màn hình; focus trap, trả
  focus, inert, khoá cuộn, Escape / bấm nền (`dismissible`), sự kiện **`before-close`** chặn được (form chưa lưu), `open`
  / `close` sau khi hiệu ứng xong; chồng đúng với modal / lightbox. `body` / `footer` dạng chuỗi là **văn bản** (HTML tin
  cậy chỉ qua `bodyHtml` / `footerHtml`). Không JS: nội dung hiện tại chỗ.
- **`<td-copy>`** — nút icon (kiểu action button dcms2): copy → icon ✓ vài giây rồi tự trả về; fallback chọn văn bản khi
  clipboard bị chặn; `for="id"` hoặc `<code class="td-copy__source">`; `sensitive` không đưa giá trị vào sự kiện. PHP
  `td_copy()`.
- **CSS skeleton** `.td-skeleton` (`--text`, `--circle`, `--rect`) + token `--td-skeleton-*`; skeleton của `td-table` dùng
  chung token.

### Changed

- `TdModal` dùng controller lớp hộp thoại chung (`dialog-layer.js`) với drawer — hành vi modal không đổi (toàn bộ test cũ
  giữ nguyên).

## 0.26.1

### Fixed

- `<td-password-meter for="…">` trỏ vào **id của ô** bên trong một `<td-input-field>` (`field-id`, ví dụ ô mật khẩu in bằng
  PHP element mode 0.26.0) giờ cập nhật khi gõ — đồng hồ lấy chính `<td-input-field>` chứa ô đó làm nguồn (trước: không
  bao giờ đổi vì field phát `input` từ host). `for` trỏ id host vẫn chạy như cũ. (Báo lỗi từ site 135.)

## 0.26.0

**Hết "flash" lúc tải — bước 2 + 3:** `<td-input-field>`, `<td-toggle>`, `<td-checkbox>`, vỏ `<td-dropdown>` và
`td_empty()` / `<td-empty-state>` in sẵn từ PHP và hydrate tại chỗ (ADR 0012; plan `v0.26.0-ssr-form.md` + 
`v0.26.0-ssr-dropdown-empty.md`, Codex plan-review APPROVE).

### Added

- **PHP element mode** cho `td_field()`, `td_toggle()`, `td_checkbox()` (`['element' => true]` hoặc cờ toàn site
  `ssr_elements`): in host + ô native đã có style (`data-td-ssr` `input-field@1` / `toggle@1` / `checkbox@1`). Chưa có JS
  vẫn nhập, submit, validation native, password manager / autofill. `id` người gọi = id của ô native (`<label for>` ngoài
  vẫn đúng); host có id riêng (`{id}-host` hoặc tự sinh).
- **Hydrate form-associated:** JS nhận ô tại chỗ — giữ chữ đã gõ / autofill / trạng thái tích trước khi JS nạp, giữ
  focus + vị trí con trỏ, không phát `input` / `change`; dữ liệu form đúng **một** mục mỗi tên; `reset` về mặc định
  native; label ngoài chuyển sang host. Markup lệch / bị sửa / thuộc tính form khác host → dựng lại an toàn ngay, giữ chữ đã gõ,
  vị trí con trỏ, trạng thái tích và focus.
- Base: ghi nhận property gán sớm (`_earlyProps`, ưu tiên hơn state native).
- **Dropdown không xô lệch:** `td_dropdown(…, ['element' => true])` in `<select class="td-dropdown__native">` có **đúng hộp**
  của nút chọn (giữ mũi tên native) → JS thay bằng nút chọn không nhảy layout; `<select>` đang focus lúc JS nạp → chờ rời
  ô rồi nâng cấp đúng một lần với lựa chọn lúc đó.
- **`td_empty($title, $message, $o)`** mới: in sẵn `<td-empty-state>` đầy đủ (icon registry / `site-*`, không có hoặc lạ →
  `inbox`; `size`, `compact`, `heading`, `actions` → nút link element mode); `<td-empty-state>` nhận markup tại chỗ, giữ
  actions của server tới khi site gán `actions` bằng JS.
- `Td::icon()` nhận cỡ số nguyên 8–128px.

### Fixed

- `<td-empty-state>`: `actions` / `iconNode` gán trước khi component nạp trước đây bị bỏ qua — giờ có tác dụng.
- `<td-checkbox>` / `<td-toggle>`: sau `form.reset()` ô bên trong hiện đúng trạng thái tích của host (trước: host vẫn
  tích + vẫn gửi nhưng ô hiện bỏ tích).

### Changed

- `<td-empty-state>` gắn lại (di chuyển) giữ nguyên node thay vì render lại.
- Site **đã bật `ssr_elements` từ 0.25** giờ cũng nhận element mode cho `td_field` / `td_toggle` / `td_checkbox` / `td_dropdown` (đúng
  ADR: cờ toàn site áp cho mọi helper đã có contract). Trong element mode: `td_toggle` / `td_checkbox` đưa `class` /
  `attrs` lên host (native: lên `<label>`), `input_attrs` vẫn xuống ô.

## 0.25.0

**Hết "flash" lúc tải trang SSR** — bước 1: nền tảng hydrate tại chỗ + `<td-button>` / link (đề xuất site 135; ADR 0012,
Codex think-about CONSENSUS; plan v0.25.0-ssr-button.md (đã xoá; xem git history), plan-review APPROVE 3 vòng).

### Added

- **PHP element mode (opt-in, mặc định vẫn native):** `td_button($label, ['element' => true])` /
  `td_link(…, ['element' => true])` hoặc bật toàn site `Td::configure($base, $dir, ['ssr_elements' => true])` → in
  `<td-button data-td-ssr="button@1" …>` **kèm sẵn** `<button class="td-btn …">` / `<a class="td-btn …">` đã có style. Trang
  hiện nút đúng ngay khung hình đầu, chạy được khi chưa có JS; JS nạp xong **nhận tại chỗ** (không dựng lại: không nhảy
  layout, giữ focus, giữ dữ liệu form / submitter).
- Nền tảng `TdBaseElement`: hook `canHydrate()` / `hydrateExisting()`, `static hydratable`, dấu `data-td-ssr` theo schema
  của từng component; component hydratable gắn lại (di chuyển node) không render lại.
- `Td::modulePreloads(['button', …], $nonce?)` → `<link rel="modulepreload">` đúng phiên bản (tối ưu nạp; thứ tự khuyên dùng:
  stylesheet → import map → modulepreload → entry module).
- `td_badge($label, ['icon' => 'tên'])` — icon trong badge (registry kể cả `site-*`; tên lạ → bỏ icon).
- CSS lưới an toàn: host `<td-button>`, `<td-input-field>`, `<td-dropdown>`, `<td-toggle>`, `<td-checkbox>` in tay (không
  có dấu SSR) được giữ chỗ chiều cao trước khi JS nạp.

### Changed

- `<td-button>` gắn lại vào DOM (di chuyển) giữ nguyên node bên trong thay vì render lại.

## 0.24.0

Lightbox: điều hướng bằng chuột ở hai bên ảnh + tải sẵn ảnh kề + màn báo lỗi + filmstrip tuỳ chọn + trượt khi chuyển
(plan v0.24.0-lightbox-nav.md (đã xoá; xem git history); thiết kế: Codex think-about nghiên cứu iCloud / Google Photos /
PhotoSwipe / Fancybox… CONSENSUS; plan-review APPROVE 3 vòng).

### Added

- **Vùng bấm hai bên** (máy dùng chuột): nút trước / sau chuyển ra hai dải `clamp(64px, 15%, 240px)` hai bên cột ảnh,
  gần trọn chiều cao, đĩa mũi tên 48px luôn hiện — bấm chỗ nào trong dải cũng chuyển ảnh; bấm giữa ảnh vẫn phóng to.
  Đang phóng to → chỉ còn đĩa; video → đĩa nhỏ hoặc về toolbar khi chật; cảm ứng / bút → không dải (vẫn vuốt, nút ở
  toolbar); RTL; counter đọc "2 / 5" cho trình đọc màn hình. Vẫn một nút trước / một nút sau (không trùng).
- **Tải sẵn ảnh kề** (trước + sau) sau khi ảnh hiện tại tải xong — option `preload: 'same-origin'` (mặc định: chỉ ảnh cùng
  origin với trang, không gửi Referer) | `'all'` (site có CDN tin cậy) | `false`; bỏ qua khi bật tiết kiệm dữ liệu.
- **Màn báo lỗi ảnh:** "Không tải được ảnh" + **Thử lại** + **Ảnh sau** (`labels.loadError`, `labels.retry`).
- **Filmstrip tuỳ chọn:** `filmstrip: true | 'auto' (≥ 8 mục) | false` (mặc định tắt); trường mới `item.thumb` (qua
  `isAllowedUrl`); `labels.thumb(n)`; video không ảnh → ô giữ chỗ.
- **Trượt khi chuyển ảnh** 160ms theo hướng, chỉ chạy khi ảnh mới đã sẵn sàng; tắt khi giảm chuyển động.
- Token `--td-lb-*` mới (dải, đĩa, thumb, filmstrip, trượt).

### Changed

- Trên máy dùng chuột, nút trước / sau **không còn nằm trong toolbar** (ra hai bên). Bấm nền để đóng chỉ khi cú bấm cũng
  bắt đầu trên nền (bấm ảnh rồi kéo ra không còn đóng nhầm). Overlay đặt `line-height` riêng; toolbar / counter khai báo
  `box-sizing` tường minh (hiển thị giống nhau dù site có reset hay không).
- URL của item (`src`, `poster`, `thumb`) được **chuẩn hoá thành URL tuyệt đối** theo `document.baseURI` rồi mới kiểm
  `isAllowedUrl` (và giá trị lưu / trả ra — `ctx.item`, `detail`, `href` tải xuống — là URL tuyệt đối đó). Trước đây có thể
  lệch khi trang có `<base href>`.

## 0.23.0

Component mới `<td-media-grid>` — lưới ảnh / media chọn được (đề xuất của site 135, kiểu dwp photos; plan
plan v0.23.0-media-grid.md (đã xoá; xem git history), Codex plan-review APPROVE 2 vòng).

### Added

- `<td-media-grid>` nâng cấp **markup của site** (item `data-td-media-item` + `data-id`, phần tử mở
  `[data-td-media-open]` là `<button>` hoặc `<a>`): chèn nút tick (`aria-pressed`, `tabindex=-1`), không render lại ô;
  item thêm / gỡ sau vẫn được nhận.
- Tick ẩn → hiện khi rê chuột, khi focus vào ô, khi đang chọn; cảm ứng mờ 0.55 (vùng chạm 44px). Đã chọn: ảnh thu
  88% trên nền surface, tick đặc (theo màu nút primary, tự đảo ở dark).
- Hành vi: chưa chọn → bấm ảnh = `activate`, bấm tick = chọn; đang chọn → bấm = lật (lightbox / link không mở); Shift =
  chọn dải (chỉ thêm, giữ điểm neo); Space = lật, Enter = `activate`, Esc = bỏ hết (khi không có modal / menu / dropdown
  mở); `max` + sự kiện `select-limit`; `disabled`.
- API: `selectedIds`, `select()`, `deselect()`, `toggle()`, `selectAll()`, `clear()`, `items`; sự kiện `select-change`
  (`ids`, `added`, `removed`), `activate` (cancelable), `select-limit`; hook `onSelectChange`; `TdMediaGrid.labels`.
- Export `@dazzxq/td-components/media-grid`; token `--td-media-grid-*`.

### Fixed

- Docs cài đặt: import map viết tay thiếu `dropzone`, `progress`, `alert` (có từ 0.18) — đã bổ sung cùng `media-grid`.

## 0.22.1

### Fixed

- **Mở / đóng modal không còn làm trang nhảy ngang.** Khoá cuộn (`scroll-lock`) giữ chỗ thanh cuộn: `scrollbar-gutter:
  stable` trên `<html>`, nếu không giữ được (trình duyệt cũ, site tự style thanh cuộn) thì bù `padding-inline-end` +
  biến `--td-scroll-lock-gap` cho modal. Giá trị inline cũ của site được trả lại nguyên vẹn. Trước đây trên Windows / macOS
  "luôn hiện thanh cuộn", trang và modal nhảy ~15px giữa hiệu ứng → cảm giác giật.

### Changed

- **Chuyển động modal theo dcms:** mở = phóng từ `scale(0.95)` 300ms có nảy nhẹ (`cubic-bezier(0.34, 1.56, 0.64, 1)`) +
  hiện mờ 200ms, nền tối 120ms; đóng = 200ms / mờ 150ms. Token mới `--td-modal-enter-ease`, `--td-modal-fade-dur`,
  `--td-modal-fade-ease`, `--td-modal-exit-fade-dur`, `--td-modal-sheet-ease`; `--td-modal-enter-dur` giờ là thời lượng
  transform (300ms), `--td-modal-ease` là đường cong fade. Sheet điện thoại vẫn trượt lên (không nảy). Reduced motion
  không đổi.

## 0.22.0

`<td-dropdown>` dòng hành động "＋ Thêm … mới…" ở đáy menu (đề xuất của site 135; plan
plan v0.22.0-dropdown-create.md (đã xoá; xem git history), Codex plan-review APPROVE 3 vòng).

### Added

- `<td-dropdown create-label="Thêm film mới">` (property `createLabel`): một dòng hành động **cố định ở đáy** menu,
  ngoài danh sách cuộn, không bị lọc khi tìm (đang gõ → `Thêm “{chữ đang gõ}”`, `TdDropdown.labels.createWithQuery`).
  Bấm / Enter → menu đóng, focus về trigger, gọi `onCreate(query)` rồi phát sự kiện `create` (`detail: { query }` — chữ
  đang gõ, chỉ trim hai đầu). Không bao giờ là giá trị: không đổi lựa chọn, không `change`, không vào form, không ảnh
  hưởng `required`. Site mở modal của nó, lưu, rồi `options = [...]` + `setValue(id)`.
- PHP: `td_dropdown(…, ['create_label' => '…'])`.
- Token `--td-dropdown-create-fg`.

### Changed

- DOM menu dropdown: thông báo "Không có kết quả" nằm **trước** listbox; listbox chứa `.td-dropdown__scroller` (vùng
  cuộn) — code / CSS site bám vào `.td-dropdown__options` như vùng cuộn cần chuyển sang `.td-dropdown__scroller`.

## 0.21.1

Sửa lỗi khi kết hợp component (popup / modal / lightbox) — plan v0.21.1-combination-fixes.md (đã xoá; xem git history)
(Codex plan-review APPROVE 3 vòng; audit bằng probe test).

### Fixed

- Dropdown / chip-input / menu / tooltip / hovercard trong khung cuộn (thân modal cuộn, bảng…) **đóng khi trigger bị cuộn
  khuất** khỏi khung, không còn nổi đè lên header / footer của modal.
- Popup đang mở bị **modal mở sau phủ lên** (mở bằng code: timer, confirm async, hết phiên) → popup đóng, không còn bấm
  được xuyên qua modal mới; focus vào modal mới; Escape thuộc modal mới. Tooltip đang hiện do hover ẩn khi bất kỳ lớp
  chặn nào mở.
- Modal / lightbox **đóng** → popup con (anchor nằm trong) đóng ngay, focus về opener (không rơi về `<body>`).
- **Lightbox mở từ trong modal** nằm trên modal, dùng được (trước: nằm dưới, bị inert). Thứ tự chồng modal / lightbox theo
  thứ tự mở, z-index thị giác theo token `--td-z-*` site đặt (và `TdModalStackManager.BASE_Z_INDEX`).
- TdMenu **còn mở khi anchor bị gỡ / ẩn** → đóng; chọn mục không trả focus về anchor đã mất.
- Menu mở từ nút **trong hovercard** không làm hovercard đóng / mất focus; hovercard đóng thì đóng menu con trước.
- Popup **đóng khi trigger bị ẩn** không qua cuộn (đổi tab, accordion, `display:none`).
- Popup mở lúc modal đang chạy hiệu ứng vào **không còn lệch chỗ** (đặt lại vị trí khi transition kết thúc).
- Tooltip hiện do hover **không cướp Escape** của dropdown / menu đang mở.

### Changed

- `TdMenu` `onClose(reason)` có thêm giá trị `'covered'` (bị lớp chặn mở sau phủ).

## 0.21.0

Màu pastel, primary + tooltip đen, shadow rõ hơn, toast kiểu dcms, modal có animation, wheel datetime cuộn khi mở,
tooltip căn chữ, viền focus ô nhập nhạt hơn (plan v0.21.0-pastel-toast-modal.md (đã xoá; xem git history), Codex plan-review
APPROVE 3 vòng).

### Changed (đổi giao diện)

- Nút `success` / `danger` / `warning` / `info`: **pastel** (nền nhạt + chữ đậm cùng tông + viền), hover đậm hơn một nấc.
  Token mới `--td-pastel-{success,danger,warning,info}-bg/-border/-fg` (dark: bản trầm, đặc); badge mềm dùng chung.
- Nút **primary mặc định đen** (`#18181b`, hover `#3f3f46`; dark đảo trắng). Về màu accent:
  `--td-btn-primary-bg: var(--td-accent-fill)` + `--td-btn-primary-fg: var(--td-accent-contrast)` +
  `--td-btn-primary-hover: color-mix(in srgb, var(--td-accent-fill) 92%, #000)`.
- **Tooltip mặc định đen** chữ trắng (cả dark, thêm viền mảnh).
- **Shadow rõ hơn**: `--td-glass-shadow` / `-shadow-lg` / `--td-btn-lift` thành hai lớp (tiếp xúc + toả), alpha cao hơn.
- **Toast kiểu dcms**: viên gọn, **đặc pastel theo loại**, không blur, không icon, nút đóng chỉ hiện khi focus bằng bàn
  phím; bấm để đóng; trượt vào từ phải. Trình đọc màn hình nghe tiền tố loại (`TdToast.labels.types`).
- **Modal** mở ease-in-out 260ms (nhích lên + phóng nhẹ từ 0.98), đóng 180ms; token `--td-modal-enter-dur`,
  `-exit-dur`, `-ease`, `-exit-ease`, `-scrim-dur`, `-scrim-ease`, `-enter-from` (`none` = chỉ fade). Reduced motion →
  chỉ fade.
- **Ô nhập focus nhạt hơn** (như dcms): viền accent nhạt + vòng 12% (`--td-field-focus`, `--td-field-focus-ring`), áp
  cho input, dropdown, chip-input, datetime.

### Added

- `<td-datetime-picker>`: khi mở, wheel giờ / phút cuộn mượt từ đầu tới giá trị (như dcms); lựa chọn không đổi giữa
  chừng; thao tác của người dùng huỷ cuộn; reduced motion → căn tức thì.
- Tooltip `data-tooltip-align="start|center|end"`; mặc định chữ xuống dòng **căn giữa** (`--td-tooltip-text-align`).
- Token `--td-btn-{v}-border`, `--td-btn-{v}-hover`, `--td-btn-primary-hover`, `--td-btn-primary-border`.

### Fixed

- Datetime: bấm phím mũi tên khi wheel đang cuộn không còn chọn nhầm giá trị chỗ cuộn bị cắt.
- Modal (reduced motion): khi đóng, chờ hết lần mờ dần 120ms rồi mới gỡ khỏi DOM (trước gỡ ngay).
- Toast: gỡ khỏi DOM sau khi chuyển động ẩn thực tế chạy xong (đọc computed style, tối thiểu 200ms), nên
  `--td-toast-exit-dur` dài hơn không còn bị cắt.
- Datetime: ô số trong panel ngày dùng vòng focus nhạt `--td-field-focus-ring` như các ô nhập khác.

## 0.20.0

**Minimal surfaces** — bỏ hiệu ứng Liquid Glass giả bằng CSS, chỉ giữ nền + một viền mảnh + một shadow mềm (+ blur 12px
cho popup nhỏ), tham khảo dcms (plan v0.20.0-minimal-surfaces.md (đã xoá; xem git history), Codex think-about CONSENSUS,
plan-review APPROVE 2 vòng; ADR 0011). Markup, class công khai và API JS **không đổi**.

### Changed (đổi giao diện lớn)

- Nút mọi variant (kể cả `.td-btn--custom`): **màu đặc**, một shadow `--td-btn-lift`, hover = nền đậm hơn; bỏ blur,
  film, sheen, rim, hairline, glow và hiệu ứng lún khi bấm. Primary vẫn theo `--td-accent`.
- Modal, loading, tooltip, scroll-top: nền **đặc**, không blur. Menu, dropdown, gợi ý chip-input, hovercard, toast: nền
  94% + `blur(12px)`. Lightbox toolbar / counter: tối 88% + blur; panel đặc; bỏ lớp dim cục bộ và bóng icon.
- Toast: nền trung tính, màu trạng thái chỉ ở icon (bỏ wash + viền đỏ của error).
- Bỏ mọi scale trang trí (pop-in của popup, lift của switch / slider, press của scroll-top); popup chỉ fade.
- Giá trị token mới: `--td-glass-bg` 90% / `-bg-strong` 94%, `-solid` `#fff`, `-border` `rgb(0 0 0 / 7%)`, `-blur` =
  `-blur-lg` = `blur(12px)`, shadow mềm hơn; dark tương ứng.
- `prefers-contrast: more`: bỏ cả shadow; nút có nền thêm viền `currentcolor`.

### Added

- `--td-btn-{success,danger,info,warning}-bg`.

### Deprecated (vẫn khai báo, không còn tác dụng; xoá ở bản lớn sau)

- `--td-glass-edge`, `-side-edge`, `-bottom`, `-outline`, `-sheen`, `-dim`, `-dim-text`, `-clear-edge`,
  `-clear-glyph-shadow`, `-tint*`, `-glow`, `-glow-size`, `-press-scale`, `-lift-scale`, `-enter-scale`;
  `--td-btn-*-alpha`, `--td-btn-*-film`, `--td-btn-sheen`, `--td-btn-secondary-glass`, `--td-btn-secondary-edge`;
  `--td-toast-*-wash`, `--td-toast-error-border`.
- `--td-btn-{primary,success,danger,info,warning}-tint`: **alias** một chu kỳ — site đặt thì vẫn là màu nền nút; dùng
  `-bg` thay.

## 0.19.0

Đề xuất đợt 3 của site 135 sau khi áp v0.18.0 (plan v0.19.0-135-feedback-3.md (đã xoá; xem git history), Codex plan-review
APPROVE 2 vòng).

### Added

- `<td-button>`: `aria-pressed` (`true|false|mixed`), `aria-expanded` (`true|false`), `aria-haspopup`
  (`true|false|menu|listbox|tree|grid|dialog`) và `aria-controls` trên host được chuyển xuống `<button>` / `<a>` bên trong,
  cập nhật tại chỗ (không render lại); giá trị ngoài danh sách bị bỏ + `console.warn` một lần.
- `<td-dropzone>`: hook `upload` reject với giá trị có `message` chuỗi không rỗng (ví dụ `Error`) → dòng file hiện lý do (text thuần, tối đa 200 ký tự);
  không có → `labels.uploadError`; huỷ không hiện lỗi. File chưa nhận `onProgress` lần nào → thanh indeterminate +
  `labels.uploadWaiting` ("Đang chờ…").
- `<td-dropzone accept-label="…">`: nhãn định dạng thân thiện thay chuỗi `accept`; `accept-label=""` ẩn riêng phần định
  dạng. Lọc file vẫn theo `accept`.
- Token `--td-badge-font-family` và `--td-badge-stamp-font-family`.
- `<td-datetime-picker>` `setDBValue('' | null | undefined)` xoá giá trị (như `setValue(null)`).

### Changed

- `<td-datetime-picker>` không có `open-at` → luôn mở tại **hôm nay** (kẹp vào `[min, max]`); bỏ quy tắc 0.18.0 "năm của
  `min` < 2000 → mở tại `min`". Muốn mở ở đầu khoảng: `open-at="min"`.
- Badge `stamp` mặc định dùng font mono (`--td-font-mono`); trả về sans: `--td-badge-stamp-font-family: var(--td-font-sans)`.
- `<td-dropzone>`: file mới thêm không còn `aria-valuenow="0"` (đang chờ = indeterminate); `reject(new Error('500'))` giờ
  hiện "500" thay nhãn chung.

## 0.18.0

Đề xuất đợt 2 của site 135 sau khi áp v0.17.0 (plan v0.18.0-135-feedback-2.md (đã xoá; xem git history), Codex plan-review
APPROVE 4 vòng).

### Added

- `<td-button name value>`: `name`/`value` chuyển xuống `<button>` bên trong → là submitter thật (FormData có cặp).
- `<td-input-field>` type `month`, `datetime-local`, `time` (giá trị = `.value` native, giữ giây/phần lẻ).
- `<td-datetime-picker mode="datetime|date|month|year">` (định dạng hiển thị / db / iso theo mode; datetime giữ
  nguyên `yyyy-mm-ddThh:mm:00`) và `open-at="today|min|max|<ngày>"`; mặc định mở tại `min` khi năm của `min` < 2000;
  `min`/`max` nhận cả `mm/yyyy`, `yyyy-mm`, `yyyy`.
- Component mới: `<td-progress>` (thanh tiến độ, indeterminate), `<td-dropzone>` (kéo-thả upload, form-associated,
  lọc accept/size/count, hook `upload` có tiến độ + huỷ, preview ảnh), `<td-alert>` (thông báo tĩnh, SSR không cần JS,
  nút đóng khi JS nạp) và CSS `.td-badge` (soft / outline / stamp).
- PHP: `td_badge()`, `td_alert()`, `td_link(…, ['bare' => true])` (link thường, không kiểu nút), `Td::iconAliases()`.
- Alias icon dùng chung JS/PHP (`icons.json` → `aliases`): `external-link`, `x`, `chevron-*`, `ellipsis`, `expand`,
  `pen`; `resolveIconName()`; `td-button` cảnh báo (một lần) tên icon kiểu registry không tồn tại.
- CI: job `php80` chạy lint + test adapter PHP trên PHP 8.0.

### Changed

- `php/td.php` yêu cầu PHP ≥ 8.0 (trước ghi 8.1). `td_dropdown` `searchable`: chuỗi `'false'`/`'0'`/`'off'`/`'no'`/`''`
  giờ tắt tìm kiếm (trước bị coi là bật); `null`/vắng = tự động như cũ.
- `hasIcon()` / `tdIcon()` hiểu alias (`hasIcon('pen')` → `true`).
- `<td-datetime-picker>` attribute `value` / `setValue()` nhận thêm ISO của mode (`2026-06-15T10:30`) — trước bị báo
  `badInput`.

## 0.17.0

Đề xuất của site 135 sau khi chuyển sang v0.16.0 (plan v0.17.0-135-feedback.md (đã xoá; xem git history), Codex plan-review
APPROVE 3 vòng).

### Added

- **Adapter PHP chính thức** `php/td.php` (ship trong gói): `TdComponents\Td::configure/importMap/registerIcons`,
  `td_import_map`, `td_import_map_tag`, `td_stylesheet_tag`, `td_icon`, `td_button` (cả ghost + `href`), `td_link`,
  `td_field`, `td_dropdown`, `td_toggle`, `td_checkbox` — tên/option tương thích adapter 135. Button/field/checkbox/toggle
  in control native (không cần JS); `td_dropdown` in `<td-dropdown><select>` được nâng cấp. Hướng dẫn:
  `docs/guides/php-adapter.md`.
- `td-input-field`: `autocomplete`, `inputmode`, `enterkeyhint`, `autocapitalize`, `spellcheck`, `autofocus` truyền xuống
  control (password manager hoạt động).
- `td-button`: `variant="ghost"` (không nền/kính, chữ accent, hover đậm hơn giữ ≥ 4.5:1 — theo `--td-accent` của site) và
  `href` → nút dạng link `<a class="td-btn">` (URL whitelist, `target`, `download`, trạng thái disabled/loading riêng).
- `td-dropdown`: nâng cấp tại chỗ `<select>` con (progressive enhancement — không JS vẫn submit; option `value=""` đầu
  tiên là placeholder); option/optgroup `disabled`.
- `TdMenu`: mục tải xuống (`download: true | 'tên-file'`) và option `isAllowedUrl`. `TdLightbox`: `downloads(item, ctx)`
  → nhiều biến thể tải qua menu.
- Component mới: `<td-password-meter>` (chấm điểm cục bộ, hook `score`, checklist, không lộ mật khẩu) và
  `<td-scroll-top>`.
- Icon: `trash`, `pencil`, `copy`, `log-out`, `menu`, `rotate-cw`, `zoom-out`.
- Barrel `index.js` export thêm `tdIcon`, `registerIcons`, `hasIcon`, `listIcons`, `fillIconSlots`, các hàm `dom-utils`,
  `TdPasswordMeter`, `TdScrollTop`.

### Changed (đổi hành vi)

- `td-dropdown.value` (property) trả giá trị **đang chọn** (= `getValue()`), gán = `setValue()`; trước là attribute
  ban đầu.
- `<td-dropdown>` có `<select>` con giờ được nâng cấp (select bị gỡ, component submit thay) — trước đây select bị bỏ
  qua.

### Docs

- Bỏ stamp phiên bản rải rác; dropdown là chọn một; `TdModal.open` → `show`; markup SSR chính thức = adapter PHP (fixture
  `test/contracts/*.html` chỉ là fixture test); ví dụ SVG dùng được; MIME `text/javascript` cho `.mjs`.

## 0.16.0

Sửa toàn bộ backlog phát hiện khi viết docs 0.15.1 (plan v0.16.0-backlog.md (đã xoá; xem git history), Codex plan-review
APPROVE 3 vòng). Trusted Types cho toàn kit vẫn ở backlog (owner đồng ý).

### Changed (đổi hành vi — xem `docs/upgrading/breaking-changes.md` 0.16.0)

- `td-input-field.value` trả giá trị **đang nhập** (trước: attribute ban đầu); gán `.value` = `setValue()`.
- `td-slider`: bỏ `required` (không có nghĩa với range, như native); `setValue()` snap theo `step`; không có `value`
  → giá trị = `min` (hết lỗi underflow giả).
- `td-dropdown`: gán lại `options` giữ lựa chọn hiện tại nếu còn trong danh sách mới (không kéo về attribute `value`);
  lựa chọn không còn trong danh sách bị bỏ (cả `updateData()`) — không còn submit giá trị ma; `onSelect` **và**
  `onChange` cùng chạy (onSelect trước).
- `TdModal.confirm`: `onConfirm` đồng bộ trả `false` hoặc throw → **giữ** hộp thoại mở (như `actions`).
- `TdDateTime.toAbsolute` chỉ thay các cụm chữ gồm toàn token (không thay trong từ; `[…]` là chữ nguyên văn);
  timestamp `0` hợp lệ; `toRelative` với tương lai → `Trong N phút|giờ|…` (dưới 1 phút = lệch đồng hồ → `Vừa xong`).
- Token mặc định chuyển lên `:root` (lightbox `--td-lb-*`, `--td-checkbox-box`, kích thước switch mặc định,
  `--td-spinner-size`, `--td-empty-state-pad/-gap`, `--td-pagination-item-size`): override `:root` của site giờ có tác
  dụng (kể cả trên màn cảm ứng, nơi kit trước đây ép 44px).
- Dark theme: nút primary + trang active của pagination theo `--td-accent` qua token mới `--td-accent-fill`
  (dark = accent pha 20 % đen, fallback #2563eb) — trước gán cứng #2563eb.

### Added

- Property gán trước khi element được gắn vào trang / trước `customElements.define` không còn bị mất (mọi component
  dựa trên `TdBaseElement`; dropdown nhận cả `options`/`onChange`/`onSelect` gán sớm); chỉ render một lần.
- `td-input-field`: `pattern`, `minlength` trong validity.
- Nhãn / thông báo dịch được: `TdInputField.messages`, `TdSlider.messages`, `TdCheckbox.messages`, `TdToggle.messages`,
  `TdDropdown.labels`, `TdPagination.labels`, `TdEmptyState.labels`, `TdToast.labels`, `TdLoading.labels`, `TdModal.labels`
  (thêm tiêu đề/nội dung mặc định).
- `TdToast.show/success/…` trả handle `{ close() }` (huỷ cả khi còn trong hàng đợi); `TdToast.clear()`.
- `TdLoading.wrap(fn, { message, maxDuration })`.
- `TdBaseElement._setOwnedStyle()` — component chỉ gỡ biến CSS inline do chính nó đặt.
- `TdIconElement` trong barrel `index.js`.

### Fixed

- checkbox/toggle khôi phục `checked` khi trình duyệt restore form.
- Biến CSS inline site đặt trên button/checkbox/toggle/slider/pagination không còn bị xoá khi re-render.
- dropdown tìm kiếm không phân biệt dấu (`fold`).
- Callback lỗi không còn chặn event sau: dropdown onSelect/onChange, tabs onChange, table render/onSort/onPageChange,
  TdFormValidation onValid (bọc try/catch + `console.error`; ô table lỗi → rỗng).
- TdFormValidation: reset form xoá summary/note/`aria-invalid` và tắt kiểm tra trực tiếp.
- Comment z-index (dropdown thực tế ở tầng popover 450); `--td-z-dropdown/-sticky/-overlay` ghi rõ "dự trữ".

### Packaging

- `files` không còn ship test/stories; `sideEffects` liệt kê module đăng ký element + CSS; `engines.node >= 20`;
  `exports["./package.json"]`; `vite` là devDependency tường minh (đã có trong lockfile); `./icons` không còn export
  `_validateIconDefinition`.

## 0.15.1

### Docs — viết lại từ đầu dạng hub-spoke (owner request)

- `docs/README.md` là hub; spoke: `getting-started/` (yêu cầu, cài đặt Vite · PHP + import map · WordPress, bắt đầu
  nhanh), `concepts/how-it-works.md`, `components/` (mỗi component một trang theo cùng khuôn: ví dụ, attribute,
  property/method, event, hook, token, DOM contract, bàn phím/a11y, bảo mật, lưu ý), `customization/` (theming, styling,
  danh mục hook, mở rộng), `guides/` (form, a11y, bảo mật, CSP, WordPress & PHP), `upgrading/` (quy trình, thay đổi phá
  vỡ theo phiên bản 0.4 → 0.15, bảng đổi class). Mọi API trong docs được đối chiếu với source.
- Tài liệu nội bộ (ADR, plan, luật Liquid Glass, kiến trúc, quy ước, roadmap, mô hình bảo mật, lịch sử) chuyển vào
  `docs/internal/` (không viết lại; chỉ chỉnh vài chỗ đã lệch với code — xem "Fixed" — và roadmap thêm backlog như quy
  trình yêu cầu); mọi tham chiếu trong repo đã trỏ lại. `docs/components.md` và
  `docs/migration/class-map.md` cũ được thay bằng `docs/components/*.md` và `docs/upgrading/class-map.md`.
- README gốc rút gọn, trỏ vào hub. Các lỗi/khoảng trống phát hiện khi viết docs ghi ở `docs/internal/roadmap.md` (Next).

### Fixed

- Lightbox: trigger video dùng prefix `td` (đơn lẻ hoặc trong group) vẫn hiện con trỏ `zoom-in` — một rule cũ đứng sau
  đè lên rule `pointer` của 0.15.0. Test phủ thêm trigger trong group và trigger đơn.
- Comment/tài liệu nội bộ lỗi thời: token nút ("SOLID, never glass"), luật G3 (giá trị 0.14.3), ADR 0009 (chữ ký
  `bind`/`download`/`isAllowedUrl`), comment focus của hovercard, mô hình bảo mật (chính sách URL), architecture
  (render lại khi gắn lại).

## 0.15.0

**TdLightbox — dwp parity.** A read-only comparison with the current dwp lightbox showed every dwp change predates the
port (two-column panel, bottom sheet, grab, swipes were already there); the gaps were API. Plan
plan v0.15.0-lightbox-parity.md (đã xoá; xem git history) (Codex plan-review APPROVE, 2 rounds).

### Added

- Handle while open: `setPanel(false | true | renderer)` (switch panel mode / content without reopening — dwp
  `setViewerMode` + `setSidePanel`), `refreshPanel()`, `addToolbarButton(spec)` → `remove()` (same id replaces — dwp
  `addToolbarButton`), `removeToolbarButton(id)`.
- `itemEl` / `groupEl` in ctx (panel, toolbar, download) and in `td-lightbox-open|change|close` details;
  `open(items, { groupEl })`.
- `bind(root, { attrPrefix: 'dwp' })` reads `data-dwp-lightbox-*` markup (whitelisted prefix); `filter(el, event)`
  skips clicks (dwp `ownedByVideoModule`).
- Trigger cursors: zoom-in for image triggers, pointer for video triggers (`td` + `dwp` prefixes).
- Demo: the panel-mode lightbox has a toolbar button that toggles the info panel while open.

### Fixed

- Mobile bottom-sheet swipe used Pointer Events on a scrollable panel, so the browser's pan cancelled it
  (`pointercancel`) — now touch events like dwp; a panel that goes away closes the sheet and drops a swipe in progress.

## 0.14.4

### Fixed (visual)

- **datetime-picker wheel band:** the selection band had only top/bottom borders (`border-block`), so its rounded ends
  looked clipped ("missing side borders") — now a full 1px border, in the soft `--td-control-border-hover` tone
  (`--td-dtp-band-border`) like the other control edges; the band fill and the bold selected value still mark it.

### Added

- `demo.html`: a **Lightbox** section (`TdLightbox.bind()` gallery with captions + a panel-mode button) — the component
  shipped in 0.6.0 but was missing from the demo.

## 0.14.3

### Changed (visual) — "brighter, less grey" (owner feedback on the demo)

- **Secondary button = white glass with a visible border:** `--td-btn-secondary-glass` (80 % white; dark 84 %) +
  `--td-control-border-soft` edge; the 4 % grey film (`--td-glass-secondary-film`, removed) and the dark hairline are
  gone. **Bug fix:** `.td-btn:not(.td-btn--custom)` out-ranked `.td-btn--secondary`, so the secondary glass fill never
  applied and the button rendered opaque grey (#f0f0f2) — now `.td-btn--secondary:not(.td-btn--custom)`.
- **Coloured buttons brighter:** tint alpha 90 → 94 %, darkening film 16–18 % → 6–13 % (still ≥ 4.7:1 over every
  backdrop in the contrast gate).
- **Lighter lift shadow** (`--td-btn-lift`), rest and hover.
- **Disabled reads as greyed out:** #f4f4f5 fill, #a1a1aa label, #e4e4e7 border (dark #202024 / #6b6b73) — it used to
  be almost the same grey as the old secondary. The contrast gate now requires ≥ 2.2:1 for disabled labels AND icons
  (WCAG 1.4.3 / 1.4.11 exempt inactive controls) instead of 4.7 / 3.2:1, and renders icon buttons (rest + disabled). 12 CSP baselines recaptured (buttons, empty-state actions, picker footer).

## 0.14.2

### Changed (visual)

- **Softer hover borders** (owner request): hovering a field / dropdown / datetime / chip-input, an unchecked checkbox or
  an off toggle, and the active option outline in dropdown / chip-input suggestions now use
  `--td-control-border-hover` (#aeaeb2 light / #636366 dark, Apple systemGray2) instead of gray-500 / gray-600. The
  option's highlight fill is unchanged. Strict-contrast sites: map `--td-control-border-soft` and
  `--td-control-border-hover` to `var(--td-control-border-strong)`. 1 CSP baseline recaptured.

## 0.14.1

### Changed (visual)

- **Softer control borders** (owner request): input-field, textarea, dropdown (trigger + search), datetime-picker,
  chip-input, toggle and checkbox rest on `--td-control-border-soft` (#d1d1d6 light / #3a3a3c dark, Apple systemGray4)
  instead of gray-500; hover darkens to `--td-control-border-strong`, keyboard focus keeps the focus ring.
  Trade-off: the resting border is ~1.5:1 (below WCAG 1.4.11's 3:1); sites that need strict 3:1 at rest set
  `--td-control-border-soft: var(--td-control-border-strong)`. Tests now assert a visible soft border (≥ 1.3:1) and a
  ≥ 3:1 hover border; 23 CSP baselines recaptured.

## 0.14.0

**Real Liquid Glass.** The owner found the kit "not liquid glass at all"; the rules were re-derived in a Codex
think-about debate (Apple sources: WWDC25 219/323/356, HIG Materials/Color, SwiftUI Glass APIs) and every value is now
accepted by a rendered contrast gate. Plan: plan v0.14.0-liquid-glass.md (đã xoá; xem git history) (Codex plan-review APPROVE, 3 rounds);
rules: `docs/internal/design/liquid-glass.md` v2.

### Changed (visual / behaviour)

- **Glass material:** 40 % / 52 % light (44 % / 60 % dark) instead of 72 % / 86 %, blur 16px + saturate + brightness,
  135° sheen, two-tone rim, dark outer hairline, deeper lift; Clear 6 % + dim 46 %.
- **Buttons are glass:** prominent variants = tinted glass (90 % tint + contrast film), secondary = neutral glass;
  warning is now bright amber with dark text; disabled uses opaque state colours instead of `opacity: .55`; buttons in
  tables / dense areas / glass surfaces keep the look without their own blur.
- **Button hover = outer glow** (the fill behind the label never changes), press uses `--td-glass-press-scale`; a
  custom `color` is always applied opaque (translucent colours composited over white first).
- **Checkbox is round** by default (`--td-checkbox-radius`).
- **Toasts are tinted glass** (per-type wash, deeper icons; dark variants lighter).
- **Frontmost glass wins:** a dropdown / menu / suggestions / tooltip / hovercard over an open modal keeps its glass and
  the covered dialog goes solid (was: the popover went solid).
- **Tooltip = dwp look & behaviour:** arrow, 14px text, shows on touch and on any focus, hides on scroll / resize / tap
  elsewhere, opacity fade; aliases `data-dwp-tooltip`, `data-tooltip-pos`, `data-dwp-tooltip-pos`.
- Modal close X and toast close use the glass foreground (muted greys failed 3:1 on translucent glass).
- Hovercard opens at once only on keyboard focus (`:focus-visible`); a mouse click goes through the hover intent.
  `tabindex="-1"` triggers are made Tab-reachable while bound. Overlapping `bind()` / `bindAll()` owners (menu and
  hovercard) share one attribute snapshot, restored only when the last owner releases the trigger.

### Added

- **Menu option registry:** `TdMenu.define()`, `TdMenu.register()` (plugins add options with `order` / `group`),
  `when(ctx)`, `TdMenu.open(anchor, 'name')`, `TdMenu.has()`, declarative `data-td-menu="name"` + `data-td-menu-*`
  context via `TdMenu.bindAll(root)`; `onSelect` / builders receive ctx.
- **`TdHovercard`** (`./hovercard`): glass hover/focus card with Node, `<template>` or same-origin URL content (string =
  trusted HTML), loading / error states, render-token guard, keyboard contract that works inside a modal.
  Security review: optional `TdHovercard.sanitize` hook (+ `TrustedHTML` accepted) for fragments with user content;
  URL fetches bounded (LRU 50 without `#hash`, 256 KB streamed cap, 10 s timeout, one in flight, aborted on close,
  `TdHovercard.clearCache()`, which also closes the card; `Cache-Control: no-store` honoured; `cache: false` /
  `data-td-hovercard-cache="false"`); Trusted Types safe (DOM-built spinner, innerHTML failures → error state).
- **Rendered contrast gate** `npm run test:contrast` (buttons × states, toasts; light/dark; black/white/checker/photo;
  Chromium/Firefox/WebKit; minimum contrast; opacity assertion) — part of `npm test`.
- Foundations/Glass › Showcase story and a Liquid Glass section in `demo.html`; CSP states for hovercard and the
  clamped tooltip arrow; all CSP baselines recaptured.

## 0.13.0

Backlog quick wins (all additive, opt-in). Plan: plan v0.13.0-backlog.md (đã xoá; xem git history) (Codex plan-review APPROVE, 2 rounds).

### Added

- `TdButton.run(asyncFn)`: busy (`loading`) while the action runs, cleared in `finally`; re-entrant calls share the
  in-flight promise (no double submit).
- `td-toggle` `commit(asyncFn, next?)`: optimistic persistence with a pending state (`aria-busy`,
  `.td-switch[data-pending]`, activation ignored); resolved `false` / rejection reverts and fires `commit-error`.
- `td-input-field` `autoresize` (textarea): grows with its content via CSS `field-sizing`, `rows` stays the minimum
  (`--td-field-rows`, CSSOM), capped by `--td-field-autoresize-max`, then scrolls.
- `demo.html`: a real form (validation gates `run()`, `commit()` toggle, FormData printed as text).
- GitHub CI workflow `.github/workflows/test.yml` (**not run on GitHub yet** — nothing is pushed during the overnight
  run).
- CSP states `td-toggle.pending`, `td-input-field.textarea-autoresize`; stories for the three APIs.

## 0.12.0

**New components** (token-native, Vietnamese defaults): `TdMenu`, `<td-chip-input>`, `TdFormValidation`. Plan:
plan v0.12.0-new-components.md (đã xoá; xem git history) (Codex plan-review APPROVE, 2 rounds; inventory + decisions D1–D25 in
`v0.12.0-new-components-inventory.md`). Built by three agents in isolated worktrees on a shared base, integrated here.

### Added

- **`TdMenu`** (`./menu`): APG menu button as a static helper (`open`, `close`, `isOpen`, `bind`, `button`) —
  strong-glass popover at `--td-z-popover`, roving focus, type-ahead, checkable items (`menuitemcheckbox` /
  `menuitemradio`), `hint` on any item, `href` whitelist https (http only on an http page; others render disabled), `iconNode` SVG only, caller items
  never mutated (`ctx.checked`), focus back to the
  trigger after a selection. Differences from dwp/135: no outside-press swallowing, no custom-node / secondary-action
  items, scrolling no longer closes the menu.
- **`<td-chip-input>`** (`./chip-input`): editable combobox (APG) collecting chips; local `options` or async
  `search(query, { signal })` (debounce, abort + stale-response guard), `show-on-focus`, `allow-create` + `create()`,
  `max-items`, roving chip keyboard, one status region, FormData value (one entry per item), error contract,
  `search-error` event, `renderOption` / `renderChip` (Node or text).
- **`TdFormValidation`** (`./form-validation`): `validate` / `apply` / `clear` / `attach`; native constraints + JS
  `rules`; server errors scoped to the root (fieldMap, name, dotted → bracket, `[data-field]` wrapper → real control);
  a throwing rule fails closed; focus the first invalid control; optional `role=alert` summary; live revalidation after the first failed submit.
- Shared: `utils/typeahead.js` (`fold`, `nextTypeaheadIndex`; td-dropdown uses it), `placeFloating` `align` option,
  `npm run check:stories` + `src/stories-dom.browser-test.js` (story XSS gate: node for string stories, real browser for
  every story; in `npm test`), `npm run test:engines` (menu Tab in Chromium, Firefox,
  WebKit; in `npm test`), index.js exports, CSP states (menu 6, chip-input 6, form-validation 2), token gate popover
  glass fallbacks.

### Changed

- Constraint messages of td-checkbox, td-toggle and td-slider are Vietnamese (were English).
- `.gitignore` ignores a `node_modules` symlink too.

## 0.11.0

**Tailwind is no longer needed.** Every component has been token-native since 0.10.0; this release removes what was
left. A site needs only `td.css` (plus a bundler for the ES modules). Plan: plan v0.11.0-drop-tailwind.md (đã xoá; xem git history)
(Codex plan-review APPROVE, 2 rounds). ADR 0008 is done; ADR 0002 stays superseded.

### Breaking

- The `tailwindcss` **peer dependency is removed**. Tailwind hosts keep working (td.css is layered and components own
  their font/line-height/box-sizing/borders — the `legacy+td` CSP profile checks it); non-Tailwind hosts no longer get a
  peer warning.
- `td-sample` (export `./sample`) renders `.td-sample` BEM markup with a `.td-btn` button instead of Tailwind classes
  (same attributes and `count-change` event).

### Changed

- Storybook and `demo.html` run on `td.css` only (Tailwind CDN, `src/styles/tailwind.css`, `postcss.config.js` and the
  `@tailwindcss/postcss` devDependency removed; `@tailwindcss/cli` stays for the CSP host-interference fixture).
- Docs: README setup is `td.css` only; components/architecture/conventions/vision/CLAUDE.md updated.

### Added

- Guard test `src/styles/no-tailwind.test.js`: fails when a non-`td-*` class token appears in component markup or a
  module imports Tailwind. `td-sample` browser suite (td.css only).

## 0.10.0

Migration **batch 4 — the last legacy components**: `td-datetime-picker` and `td-table` are now **token-native**
(td.css only). Every component is now token-native; the Tailwind peer dependency is dropped in 1.0.0. Plan:
plan v0.10.0-batch4.md (đã xoá; xem git history) (Codex plan-review APPROVE, 3 rounds; inventory + decisions D1–D25 in
`v0.10.0-batch4-inventory.md`). Built by two agents in isolated worktrees on a shared base, integrated here.

### Breaking (internal DOM / classes)

- Internal classes renamed to BEM — `docs/upgrading/class-map.md` (`.td-dtp-wheel-*` → `.td-dtp-wheel__*`, the modal
  body → `.td-dtp-panel__*`; `.td-table-*` → `.td-table__*`). Both components require `td.css`.
- `src/utils/adopt-styles.js` removed (no component uses CSS-in-JS any more; it was never a package export).

### Behaviour changes

- **Datetime-picker:** the trigger is a `button[role=combobox][aria-haspopup=dialog]` (was a readonly input) and is
  updated in place (focus kept); keyboard-operable end to end; Escape closes the dialog (TdModal `escapeCloses`, ADR
  0006 addendum) and discards the edit, as do X and "Đóng"; hour/minute are validated (no more 25:99);
  `getValue()`/`getDBValue()` return `''` when empty, invalid or outside `min`/`max` (was "now"); minutes snap down to `minute-step` when the
  dialog opens; `setDBValue()` ignores garbage and accepts ISO-local; an invalid value submits its raw text.
- **Table:** sorting/paging/data/loading update the table in place (focus stays on the sort button or page control;
  one announcement per page change — the top pagination is `quiet`); `zebra="false"` works (was always on); server mode
  keeps the page when `data` changes (was reset to 1) and requires `total-items` (paginations hidden + warning
  otherwise); the page is clamped; `render` is resolved by column index and gets `(row, rowIdxInPage)`, a Node is
  accepted; `update()` ignores non-array `data`/`columns`; default `empty-text` is "Chưa có dữ liệu để hiển thị.";
  deterministic skeleton, title visible while loading; `th[scope=col]`.

### Added

- Picker: `min` / `max` (date-only bounds expand to 00:00 / 23:59), `error-text` + `setError()`/`clearError()`,
  `aria-label` forwarding, site-overridable `labels` / `messages`; pure parse/format helpers in `utils/datetime.js`
  (`parseDisplay`, `parseDb`, `parseIsoLocal`, `format*`, `isValidParts`, `parseBound`) with node tests.
- Table: `max-height` (sticky header), `cellPaddingClass` (`px-0`…`px-6` → `td-table__cell--px-N`), column `ellipsis`
  (+ auto fixed layout), `empty-title`, `heading-level`, `aria-label` / "Bảng dữ liệu" naming, `sort-change` event,
  `data-col` / `data-col-key` hooks, focusable named scroll region while overflowing.
- TdModal `escapeCloses` option; td-pagination `quiet`; icon `sort`; token `--td-color-sheen`.
- Tests: batch-4 suites (picker 44, table 41, shared), contract fixtures, CSP states (picker 7, table 9 — `_meta.mixed`
  is now empty), token gate sticky-header opacity (light + dark) in 3 engines.

### Fixed

- Idle spinners inside buttons were visible (`.td-spinner { display }` defeated `[hidden]`) — every TdModal action
  button showed a ring.
- `.td-field-error` inherited the host font (serif on unstyled pages).
- Table border colour no longer depends on the host reset (UA `table { border-color: gray }` vs Tailwind preflight).

### Security

- Storybook stories escape every control value (all stories, see 0.9.0 security review); the table stories build row
  content as Nodes. `render` string output stays a documented trusted-HTML hatch.

## 0.9.0

Migration **batch 3 — the floating layer**: `TdModal` / `TdModalStackManager`, `TdToast`, `TdTooltip`, `td-dropdown`
are now **token-native** (td.css only) and Liquid Glass. Plan: plan v0.9.0-batch3.md (đã xoá; xem git history) (Codex plan-review
APPROVE, 4 rounds; inventory + decisions D1–D24 in `v0.9.0-batch3-inventory.md`). Built by four agents in isolated
worktrees on a shared base (`utils/layers.js`, `utils/floating.js`), integrated here.

### Breaking (internal DOM / classes / stacking)

- Internal classes renamed to BEM — `docs/upgrading/class-map.md` (`.td-modal-*` → `.td-modal__*`, `.toast-item` →
  `.td-toast`, `.td-tooltip-content` → `.td-tooltip__content` (arrow removed), `.td-dropdown-*` → `.td-dropdown__*`).
  These components require `td.css`.
- **z-index from tokens:** modal `--td-z-modal` 400, dropdown menu `--td-z-popover` 450 (was 10010), toast
  `--td-z-toast` 500 (was 99999), tooltip `--td-z-tooltip` 510 (new token). Sites with fixed chrome above these
  override the whole `--td-z-*` set. `TdModalStackManager.BASE_Z_INDEX` (`@dazzxq/td-components/modal-stack`) is now an opt-in override (default `null`, warns);
  `TOAST_Z_INDEX_BASE` is 500 and `getToastZIndex()` returns the token value (both deprecated).
- `TdToast.getTheme(type)` returns `{ type, icon }` (was Tailwind classes + SVG markup).

### Behaviour changes

- **One keyboard owner for overlays** (`utils/layers.js`): Escape goes only to the top layer (a menu or tooltip closes
  itself; a modal swallows it, so it never reaches a lightbox below); Tab is trapped by the top blocking layer.
  Lightbox and loading moved onto it; the loading overlay now holds Tab focus.
- **Modal:** `role=dialog` + `aria-modal` + `aria-labelledby` (promise dialogs `alertdialog`), X named "Đóng"; focus
  always moves into the dialog on open (`autoFocus:false` now focuses the dialog itself instead of nothing;
  `focusTarget` only if inside it) and is restored to the opener **before** `onClose`; the page behind is `inert`;
  only the body scrolls (old 60/70 vh cap removed); covered stacked dialogs go solid; a promise-returning `onConfirm`
  keeps the dialog open until it settles; a sync `onConfirm` runs before the promise resolves; `onClose(value)` gets the
  footer action's value. Still never closes on ESC/backdrop (ADR 0006); bottom sheet below 640 px kept.
- **Toast:** strong glass + status icon (no coloured fills); every toast has a close button (sticky too); timers
  pause on hover/focus and while the page is hidden; the message text appears one frame after insertion (announced);
  reachable by keyboard while a modal is open.
- **Tooltip:** `role=tooltip` + `aria-describedby` while shown; opens on keyboard focus; never on touch; no 30 s
  auto-hide; hoverable (100 ms grace); Escape dismisses; scroll repositions instead of hiding; long text wraps;
  `title` handling per D15 (see components.md); `data-tooltip-text-color` requires `data-tooltip-color`;
  `disconnect()` fully tears down.
- **Dropdown:** APG select-only combobox — trigger `role=combobox`, options are no longer Tab stops
  (`aria-activedescendant`), clear option in the arrow order, type-ahead; Tab closes the menu; outside click closes on
  `pointerdown`; exactly one `change` per selection; `open()` does nothing while disabled.

### Added

- `utils/layers.js` (`LAYERS`, `register`, `hasActiveAbove`, `trapContainers`, `focusablesIn`, `trapTab`),
  `utils/floating.js` (`placeFloating`, `isReferenceHidden`), `inert-lock` `registerFloating` / `hasFloatingAbove`.
- Modal `actions` (async footer buttons), `onShow(root, payload)` + `onShowPayload`, `messageHtml`, `TdModal.labels`.
- Dropdown `label` attribute and error contract (`error-text`, `setError`, `clearError`), `aria-required`.
- Toast placement tokens `--td-toast-top/-bottom/-inline-start/-inline-end/-align`.
- Tests: layer + integration suites (loading over modal, menu in stacked modals, Escape routing, toast reachable over a
  modal, tooltip over toast), per-component batch-3 suites, contract fixtures for all four, CSP matrix +20 states
  (td-datetime-picker moved to `_meta.mixed`), token gate floating-glass fallbacks (glass off / forced colours / solid
  over a modal) in 3 engines.

### Fixed

- CSP smoke tests for td-tooltip and td-modal-stack exercised nothing (dead event / instance methods on a static
  class); the tooltip is now in the matrix and the stack smoke drives its static API.
- Dropdown menu and tooltip usable inside a modal (floating registrations are exempt from the modal's inert lease).

### Security

- Trusted-HTML hatches documented: modal `body` (string form) and `messageHtml`; `message` and toast text are text only.
- Modal `width`/`height`/`bodyPadding` validated with `CSS.supports` (no `url()`/`var()`) before use.

## 0.8.0

Migration **batch 2**: `td-input-field`, `td-slider`, `td-pagination`, `td-tabs`, `td-empty-state` are now
**token-native** (td.css only). Plan: plan v0.8.0-batch2.md (đã xoá; xem git history) (Codex plan-review APPROVE, 3 rounds; inventory +
decisions D1–D19 in `v0.8.0-batch2-inventory.md`). Built in parallel by four agents in isolated worktrees, integrated here.

### Breaking (internal DOM / classes)

- Internal classes renamed to BEM — `docs/upgrading/class-map.md` (`.td-input*` → `.td-field*`, `.td-slider-*` →
  `.td-slider__*`, `.td-pagination-*` → `.td-pagination__*`, `.td-tab-btn` → `.td-tabs__tab`, `.td-empty-*` →
  `.td-empty-state__*`). These components require `td.css`.

### Behaviour changes

- **One event per kind** for input-field and slider (native `input`/`change` no longer bubble); input-field `change`
  only when the value changed since focus.
- **Tabs keyboard:** APG roles, roving tabindex, ← → Home End move focus, **Enter/Space select** (manual activation);
  `activation="auto"` makes arrows select. Default tablist name "Các thẻ".
- **Pagination:** page numbers are buttons (`aria-current`), focus kept across page changes, `max-pages` is now the
  window of consecutive pages (was only a threshold — bug), current page is a solid accent pill (was red text,
  3.76:1), `current-page` clamped. td-table no longer forces `#ef4444` and names its two paginations.
- **Input-field:** error AND helper show together; form reset clears the error; attribute changes update in place
  (focus + caret kept); the counter at the limit no longer turns the border red; the label is always associated
  (`field-id` verbatim, else `{host-id}-control`).
- **Slider:** default colour is the accent token; `color` accepts any safe CSS colour; `track-color` is applied
  (it was ignored); step marks only when ≤ 50; `role=slider`/`aria-value*` duplicates removed (native range).
- **Empty-state:** raw `<svg>` string `icon` deprecated and validated (see Security); unknown icon names warn and fall
  back to `inbox`; `actions` render `.td-btn` buttons and no longer stack listeners.

### Added

- `aria-required`, `aria-describedby` (helper, counter, error), host `aria-label` forwarding and external
  `<label for>` naming for every form control (shared `_applyAccessibleName` in `TdFormElement`); the error id is also
  in `aria-describedby` for checkbox/switch (AT support for `aria-errormessage` is patchy).
- `TdFormElement`: `_mountErrorNote`, `_describedByIds`, `_syncDescribedBy` hooks; slider + input-field on the error
  contract.
- td-tabs `tab.panel` (managed tabpanel with attribute restore), `activation`, `aria-label`; td-pagination `aria-label`;
  td-empty-state `iconNode`, `heading-level`; td-slider `--td-slider-w`, `aria-valuetext`, knob glass lift while
  dragging; icons `upload`, `link`, `image`; `svgStringToDefinition` / `renderIconDefinition`.
- CSP harness: `_meta.mixed` (td-table: Tailwind + td.css), td-only page body reset (`fixture/harness.css`), 44 new
  token-native baselines; contract fixtures for all five; per-component batch-2 browser suites.

### Fixed

- **External `<label for="host-id">` click** now focuses the inner control (and toggles checkbox/switch) — the base
  class documented it but never did it.
- **Moving an element in the DOM** kept it rendered but dead (listeners were removed on disconnect and never re-bound);
  it now re-renders on reconnect.
- Tabs indicator re-measured on resize (ResizeObserver); the `tabs` setter re-validates the active tab.

### Security

- td-empty-state raw-SVG hatch closed: strings are parsed as `image/svg+xml` and rebuilt from the icon geometry
  allowlist (root attributes allowlisted too); anything else is rejected.
- `renderIconDefinition()` validates its input (it is exported); SVG strings are bounded (32 KB, no DTD, ≤ 64 shapes,
  attribute values ≤ 8 000 chars); td-pagination `max-pages` clamped to 25 (bounded DOM for API/CMS-bound values).

## 0.7.0

Migration **batch 1**: `td-button`, `td-checkbox`, `td-toggle`, `TdLoading` are now **token-native** (td.css only,
no Tailwind, no adopted stylesheets). Plan: plan v0.7.0-batch1.md (đã xoá; xem git history) (Codex plan-review APPROVE, decisions D1–D10).

### Breaking (internal DOM / classes)

- Internal classes renamed to BEM — see `docs/upgrading/class-map.md`. Public tags, attributes, properties, methods
  and events are unchanged except the behaviour changes below.
- These four components **require `td.css`** (`import '@dazzxq/td-components/td.css'` or `<link>`).
- `td-checkbox` host custom property `--td-cb-color` → `--td-checkbox-color`.

### Behaviour changes

- **One `change` event** for `td-checkbox` / `td-toggle` (the inner input's native `change`/`input` no longer bubble
  alongside the CustomEvent).
- **`td-toggle`** is a native `<input type="checkbox" role="switch">` (accessible name, native Space/disabled/focus);
  **Enter no longer toggles** (APG switch pattern).
- **`td-button` loading** keeps focus: `aria-busy` + `aria-disabled` + swallowed clicks instead of native `disabled`
  and a re-render. `disabled`/`loading`/`label` update in place.
- **`td-button` look**: solid fills (glass removed — liquid-glass R1/R7); status variants use the semantic colour
  tokens (all ≥ 4.5:1; the old glass variants were 2.0–3.2:1). Radius token `--td-btn-radius` (14 px; capsule on
  touch). `icon` takes a registry name; other values are a deprecated legacy class list.
- **`td-checkbox` default colour** is the accent token (was `#2196F3`); **`td-toggle` default on-colour** `#16a34a`
  (was `#4ADE80`, 1.7:1) with a 3:1 off-track edge (WCAG 1.4.11).
- **`TdLoading.wrap()` is ref-counted**; the overlay is `role="status"`, holds focus, makes the page `inert`
  (toasts excluded) and locks scroll, restoring all of it exactly once. `z-index` token `--td-z-loading: 480`
  (was 99999: now below toasts).

### Added

- **Error contract** in `TdFormElement` (opt-in; on for checkbox + switch): `setError(msg)`, `clearError()`,
  `errorMessage`, `error-text` attribute → `aria-invalid` + `aria-errormessage` + `.td-field-error` note; cleared on reset.
- **Accessible-name precedence** for checkbox/switch: `label` → host `aria-label` → external `<label for>` via
  `aria-labelledby`. Hit areas ≥ 24 px (44 px on touch).
- **Shared inert lease** `src/utils/inert-lock.js` (security review): TdLoading and td-lightbox no longer make the
  page inert independently — overlapping overlays stack by layer, `inert` is removed only when no overlay needs it,
  body children appended while blocked are covered, the site's own `inert` is never touched.
- `TdCheckableElement` base; `fillIconSlots()` in `@dazzxq/td-components/icons`; shared `.td-spinner`;
  tokens `--td-btn-*`, `--td-checkbox-*`, `--td-switch-*`, `--td-control-border-strong`, `--td-field-error`,
  `--td-z-loading`; `TdLoadingSpinner.create({ label })`; `td-button` forwards `aria-label`; button auto text colour
  by WCAG contrast for any CSS colour (browser-resolved; alpha composited over white).
- CSP harness: token-native profile (`_meta.tokenNative`; td.css-only baselines, 28 states; the `legacy+td` run proves
  host Tailwind cannot alter them); golden markup contracts `test/contracts/{button,checkbox,switch,loading}.html`;
  batch-1 browser suite (contrast, focus, events, naming, error contract, hit targets, loading lifecycle).

### Removed

- `*-csp-fallback.browser-test.js` for checkbox/toggle/loading (they tested the adopted-sheet fallback ADR 0008 removes).

## 0.6.0

First **token-native** component and the shared icon registry. Plan: plan v0.6.0-lightbox.md (đã xoá; xem git history)
(Codex plan-review APPROVE). No change to existing components.

### Security

- Dev tooling: Storybook 8.6.14 → **8.6.18** (GHSA-mjf5-7g4m-gx5w WebSocket hijacking; GHSA-8452-54wp-rmv6
  `.env` leak into builds) + `npm audit fix` (non-breaking). Remaining advisories are dev-only transitive deps
  that need breaking majors (`extract-zip` via `@web/test-runner`'s puppeteer browsers — unused, tests use the
  Playwright launcher; `uuid` via Storybook addons) — tracked in the roadmap. The published package has no runtime
  dependencies.

### Added

- **`TdLightbox`** (`@dazzxq/td-components/lightbox`, [ADR 0009](docs/internal/decisions/0009-td-lightbox-hooks.md)) —
  clean-room port of the dwp lightbox core, styled by `td.css` (Clear glass chrome + local dim, solid panel):
  - `open(items, options)` → handle, `bind(root, options)` → unbind, events `td-lightbox-open|change|close`;
    no side effects on import, no window globals, no inline styles.
  - Hooks: `isAllowedUrl` (default `https:`, `http:` only on an `http:` page — no cleartext downgrade), `download`, `video` (default native `<video>`; failure-isolated,
    abortable), `history` (off by default; `true` or an adapter with a defined push/back/pop contract incl.
    async-push races), `panel` (caption or custom element; 2-column / bottom sheet), `toolbar` (registry icons),
    `labels` (Vietnamese defaults), `closeOnBackdrop`, `isForeignLayerOpen`.
  - Pointer Events gestures (pinch, pan, double-tap / click zoom, swipe navigate / close / sheet), keyboard
    (Esc, arrows, F, Tab trap that always holds), fullscreen, preload + spinner, render-token stale guards.
  - Fixes vs the dwp original: restores only the `inert` it set, shares the ref-counted scroll lock with the
    modal stack, no selector built from toolbar ids, no `innerHTML` icons, gallery index by element (not src).
- **Icon registry** (`@dazzxq/td-components/icons`, [ADR 0010](docs/internal/decisions/0010-icon-registry.md)) —
  `tdIcon(name, { size, label, class })`, `registerIcons()` (allowlisted data only), `hasIcon`, `listIcons`,
  opt-in `<td-icon>` (`./icon-element`); 24 core icons (Lucide geometry, td names) authored in
  `src/icons/icons.json` (also exported for PHP) → generated `registry.js` (`build:icons` / `check:icons`);
  size tokens `--td-icon-s|m|l`, `--td-icon-stroke`; `THIRD_PARTY_NOTICES.md`.
- Tests: lightbox browser suite (42), icon suite, lightbox page in the token CSP gate (3 engines × self /
  nonce-only: zero violations, zoom, close); markup contract fixture `test/contracts/lightbox.html`.
- Storybook: **Feedback/Lightbox** (gallery, caption panel, hooks, video), **Foundations/Icons**; Foundations/Glass
  stories use registry icons instead of text glyphs.

## 0.5.0

Foundation for the token-driven kit ([ADR 0008](docs/internal/decisions/0008-drop-tailwind-token-css.md),
plan: plan v0.5.0-foundation.md (đã xoá; xem git history)). **No existing component changes appearance**: the legacy
Tailwind components are untouched and the new stylesheet is reset-free (proven by a combined parity run).

### Added

- **`td.css`** (package export `@dazzxq/td-components/td.css`) — one canonical, self-contained stylesheet
  built from `src/styles/` (`npm run build:css`; `npm run check:css` fails when stale):
  - layer order `@layer td.tokens, td.component, td.utilities` declared once;
  - public `--td-*` tokens (type, spacing, neutrals, radius, shadow, z-index, motion, semantic colours,
    accent, controls) and the Liquid Glass token set (Regular, Clear, dim, tint, interaction, geometry);
  - opt-in dark theme via `<html data-td-theme="dark">` (never automatic; experimental values);
  - Liquid Glass recipes `.td-glass-surface` (`--strong`, `--lg`, `--clear`), `.td-glass-dim(--text)`,
    `.td-glass-tint`, with accessibility fallbacks that sites cannot defeat by overriding public tokens:
    no `backdrop-filter`, `prefers-reduced-transparency`, `<html data-td-glass="off">` (manual switch for
    Safari/iOS), `prefers-contrast: more`, `forced-colors` (system colours), `prefers-reduced-motion`;
  - `.td-sr-only`.
- **Token gate** `npm run test:tokens` — Chromium, Firefox and WebKit × CSP `style-src 'self'` and
  nonce-only (`style-src 'nonce-…'; style-src-attr 'none'`): zero violations, token resolution, subtree
  theming, every fallback on every recipe, no automatic dark flip. Uses the newest cached Firefox/WebKit
  when the pinned revision is not installed (`TD_FIREFOX_PATH` / `TD_WEBKIT_PATH` override).
- **Combined legacy parity** `npm run test:csp:combined` — the legacy CSP harness with `td.css` linked after
  the Tailwind fixture must match the same 73 baselines.
- Storybook: `td.css` loaded globally; new **Foundations/Glass** stories (Regular, Strong + Large,
  Clear over media, Clear + text) with `glass` on/off and `theme` light/dark controls.
- Docs: CSS authoring + site override guide (`docs/internal/architecture.md`), class-map skeleton
  (`docs/upgrading/class-map.md`).

### Verified

- Under nonce-only CSP, CSSOM style writes **and** constructable stylesheets (`adoptedStyleSheets`) are
  applied in all three engines → legacy `adoptStyles` components also work under nonce-only CSP.

## 0.4.1

Bugfix release on the current (Tailwind) architecture. Sources: dcms2 + dwp fixes since 2026-06
(see `docs/internal/history/2026-09-sync-dcms-dwp.md`). No API removals.

### Fixed

- **`TdToast` froze the tab on the 6th simultaneous toast.** The FIFO cap looped on
  `_activeToasts.length`, but a toast only left that list after its 180ms exit animation, so the
  `while` never terminated. Toasts now leave the list synchronously (`shift()` + removal before the
  animation).
- **`TdToast` roles** — every toast was `role="alert"` while also declaring `aria-live="polite"`.
  Now `role="status"` (polite) for success/info/warning and `role="alert"` only for errors.
- **Storybook build (and older-target consumer builds) broke** on the top-level
  `await import('./td-modal-stack.js')` in `td-toast.js`. Replaced with a static import.
- **`TdModal` closed in the same frame it opened leaked its focus trap.** The entrance rAFs and the
  50ms auto-focus timer now re-check that the modal is still open, so a modal closed immediately is
  never un-hidden, never traps Tab, and never steals focus. `TdModal.closeAll()` now also removes
  every focus-trap listener (it previously left them attached).
- **Modal scroll lock clobbered the host page.** `TdModalStackManager` wrote
  `document.body.style.overflow = 'hidden'` / `''`, erasing any overflow the page had set and
  turning `<body>` into a scroll container (breaks `position: sticky`). It now uses a shared,
  ref-counted lock on `<html>` (`src/utils/scroll-lock.js`) that restores the page's previous inline
  value exactly. Other overlays can take their own lease (`lockScroll()` → release fn).
- **`td-input-field` `setError('')` erased the helper text**, and focus/blur reset the border from
  the `error-text` *attribute*, dropping a runtime `setError()` border. Error and helper are now
  separate states: the note shows the error if any, otherwise the helper; the red border survives
  focus/blur and the counter; the inner control gets `aria-invalid="true"` while in error. A new
  `error-text` / `helper-text` attribute value replaces an earlier runtime override.
- **`td-dropdown` placement and focus.**
  - The menu no longer clamps `top` to 8px (which covered the trigger / fixed headers): it opens on
    the side with more room and caps the options list height to fit the viewport.
  - Clamped horizontally into the viewport.
  - Closes once the trigger is effectively hidden (within 8px of the viewport edge or not rendered),
    not only when fully off-screen.
  - The delayed search-box focus timer is cancelled on close / disconnect / destroy.
  - Closing while focus is inside the menu returns focus to the trigger.

### Added

- `src/utils/scroll-lock.js` — `lockScroll()` / `isScrollLocked()` (internal utility, used by the
  modal stack; will be shared with `td-lightbox`).
- Browser regression suite `src/feedback/td-regressions-v041.browser-test.js` (B1–B6).

## 0.4.0

Logic / behavioral / a11y improvements ported from the dcms-components comparison. No public
attribute/property/event renames and no rendered visual change; CSP parity gate stays at 73/73.
One **deliberate behavioral change**: `td-modal` no longer dismisses on backdrop-click (see Changed).

### Fixed

- **`td-dropdown`** — `searchable` and `allow-clear` can finally be turned **off**. Their
  internal checks (`_isSearchable()` / `_isAllowClear()`) were written `!hasAttr || hasAttr`,
  which always returned `true`, so the search box and clear option could never be disabled.
  They now default **ON** and turn off only when explicitly set to a falsy value
  (`searchable="false"` / `"0"` / `"off"`, likewise `allow-clear`); a bare/absent attribute
  stays ON. Both the **attribute** and the **JS property** disable them — `el.searchable = false`
  / `el.allowClear = false` write `="false"` (not `removeAttribute`, which the base mapping did,
  leaving the flag stuck ON), and the property getter returns a real boolean.
- **`td-modal.confirm()` promise hang** — dismissing a `confirm()` (X button or `closeAll()`)
  left its Promise **unresolved forever** (no `onClose` handler). Ported dcms's settled-flag +
  resolve-first pattern: every close path now resolves **exactly once** (confirm → `true`;
  cancel / X / `closeAll` → `false`), and a throwing user callback (`onConfirm`/`onCancel`) can
  no longer hang the Promise. `success`/`error`/`info` got the same treatment (OK → `true`,
  dismiss → `false`).

### Changed

- **`td-modal` no longer closes on backdrop-click** (the click-to-dismiss handler was removed),
  and it never closed on ESC — **deliberate**, to prevent **accidental dismissal**. A modal is
  dismissed only via the **X button**, a **footer button**, or programmatically
  (`closeById`/`closeAll`). `closable:false` now solely **hides the X** (force-action modal). The
  Tab focus-trap is unchanged.

### Added

- **`td-input-field` `type="date"`** — now renders a native `<input type="date">` (calendar
  picker) instead of degrading to `text`. Native `min`/`max` are forwarded to the inner control
  for `date`, and the host independently recomputes range/type validity via its probe so
  constraint validation stays correct. Form-association is unchanged (the host still owns
  submission/validity).
- **`td-toggle` a11y** — the switch now exposes `role="switch"` with `aria-checked` kept in sync
  on every state change, plus `aria-disabled`, keyboard focusability (`tabindex`), and Space/Enter
  operability. No visual change.
- **`src/utils/dom-utils.js` toolbox** (new subpath export `@dazzxq/td-components/dom-utils`) —
  pure, framework-free helpers ported from `dcms-utils.js`: `slugify` (Vietnamese-aware),
  `formatFileSize`, `formatNumber`, `debounce`, `throttle`, `getAccessibleTextColor`,
  `contrastRatio`, plus `parseColorToRgb`/`relativeLuminance`. No component is forced to use it;
  it is an opt-in toolbox. App/Laravel-coupled helpers (CSRF, API-response, image-resize URL)
  were intentionally excluded.

## 0.3.1

`td-button` now supports a `type` attribute (`button`|`submit`|`reset`, default `button`, whitelisted) so it can submit/reset a form (light-DOM inner `<button>`). Backward compatible.

## 0.3.0

**CSP-strict compatible** — no declarative inline styles, no injected `<style>`; styling is
applied via CSSOM (`element.style`) and **constructable stylesheets** (`adoptedStyleSheets`).
The library now renders correctly under a strict `Content-Security-Policy: default-src 'self'`
with **no `style-src 'unsafe-inline'`**. A non-vacuous parity gate (`npm run test:csp`) proves,
under that enforced header, zero CSP violations **and** pixel-identical computed styles vs a
pre-refactor baseline across every component's full state matrix (73 states).

### ⚠️ Compatibility notes (compatibility-impacting minor)

1. **Requires `adoptedStyleSheets`** — Chromium 73+, Safari 16.4+, Firefox 101+. On an older
   browser (or SSR) the constructable-stylesheet helper degrades gracefully: components still
   render structurally (Tailwind utility classes + CSSOM scalars apply); only the
   selector/pseudo-class/`@keyframes` embellishments (hover, checked, spinner animation) are
   absent. No CSS-file fallback (the library ships no CSS by design).
2. **The DOM no longer carries the old inline `style` attributes.** Per-element styling is now
   set imperatively via CSSOM, and shared selector/state/keyframe rules live in an adopted
   stylesheet. Any consumer/integration/test that inspected those inline `style="…"` attributes
   (or an injected `<style>` element) will observe the change. Public attributes, properties,
   events, and rendered visual output are unchanged.
3. **Trusted raw-HTML escape hatches remain the consumer's CSP responsibility** (unchanged from
   0.2.0): `TdModal.show({ body })`, `td-table` column `render(row)`, and `td-empty-state`'s raw
   `<svg>` icon inject consumer HTML verbatim — if you pass `style="…"`/`<style>` through them, a
   strict CSP will block it. This release hardens only **library-authored** render output.

### Changed

- Every component's styling moved off declarative inline `style=`/injected `<style>`:
  per-instance scalars → CSSOM (`utils/css-safe.js` gains `applyStyles(el, map)`); selector,
  pseudo-class, `::before`/`::after`, state-combinator, `@keyframes`, and `@media` rules → a
  single per-component constructable stylesheet adopted once via the new
  **`utils/adopt-styles.js`** (`adoptStyles(css, key)` — feature-detected, lazy, idempotent,
  never throws in node/SSR). Per-instance dynamic values inside selector rules use CSS custom
  properties set via CSSOM. SVG inline styles → SVG presentation attributes.
- `TdBaseElement` calls an optional `_applyStyles()` hook after `afterRender()` on every render
  (initial + observed-attribute re-render), so state-dependent scalars stay correct.

### Added

- `npm run test:csp` — a standalone Playwright CSP parity gate (strict-CSP render + zero
  violations + computed-style parity + animation liveness), wired into `npm test`. Added
  explicit pinned devDeps `playwright-core` and `@tailwindcss/cli` + a deterministic Tailwind
  fixture used as the parity oracle.

## 0.2.0

The form-controls release: every form control is now a real **form-associated custom
element** (via `ElementInternals`), and a context-based XSS model hardens the whole library.

### ⚠️ Breaking changes

1. **`td-toggle` is now UNCONTROLLED by default.** Clicking it self-toggles like a native
   checkbox (and still emits `change`). To restore the old emit-only behavior (where you
   flip `checked` yourself), add the new boolean attribute **`controlled`**:
   ```html
   <td-toggle controlled></td-toggle>
   ```
2. **`td-input-field`'s inner native control no longer carries a `name`.** Submission now
   goes through the host element's `name`. If you relied on the inner `<input name>` (e.g.
   reading it from `FormData` under a different name, or styling `input[name=…]`), use the
   host's `name` instead. No change needed for normal `<form>` usage.

> **Not changed:** `tailwindcss` remains a **required** peer dependency (`>=4.0.0`). The
> baseline still expects Tailwind v4 on the host — see the README for the `@source` setup.

### Added

- **Form association for all form controls** (`td-input-field`, `td-checkbox`, `td-toggle`,
  `td-slider`, `td-dropdown`, `td-datetime-picker`): each submits in a host `<form>`
  (`FormData`/POST), supports `name`/`required`, participates in constraint validation,
  resets with the form, and is excluded by an ancestor `<fieldset disabled>`. Autofill/
  bfcache **state restore** is implemented for `td-input-field`, `td-dropdown`, and
  `td-datetime-picker`. New base class **`TdFormElement`** (exported;
  `@dazzxq/td-components/form-element`).
- `td-datetime-picker`: submits **ISO 8601** by default; `form-value-format="display"|"db"`
  to change the submitted shape.
- `td-input-field`: `min`/`max`/`step` (number), host-computed `typeMismatch`/range/step/
  `tooLong`/`valueMissing` validity.
- CSS-context sanitizers (`src/utils/css-safe.js`): `safeColor`, `safeHexColor`,
  `safeCssDimension`, `clampNumber`; `TdBaseElement.safeColor()`.
- Real-browser test suite (`@web/test-runner` + Playwright) for form behavior and XSS.
- Docs: a full [component catalog](docs/components/README.md) with a security model / context table.

### Security

- Closed the **`color` → CSS injection / attribute-breakout** vector: all color attributes
  (`color`/`track-color`/`active-color`/`text-color`) across checkbox, toggle, slider,
  button, pagination, and table are validated before entering a `<style>` rule or
  `style=""` attribute.
- **`TdToast` messages are now HTML-escaped** (previously interpolated raw into `innerHTML`).
- `td-table` column keys are escaped in `data-*` attributes; widths are CSS-sanitized and
  `align` is whitelisted; `td-input-field` `max-length` is coerced to a safe integer.
- `TdLoadingSpinner` colors are sanitized before entering the SVG.
- Trusted raw-HTML escape hatches are documented as explicit opt-ins (`TdModal` body,
  `td-table` column `render(row)`, `td-empty-state` raw `<svg>` icon).

## 0.1.0

- Initial release: ~16 vanilla Web Components (no Shadow DOM) on `TdBaseElement`, styled
  with host Tailwind v4. Form/feedback/display families with Storybook.
