[Tài liệu](../README.md) › [Nâng cấp](README.md) › Thay đổi phá vỡ theo phiên bản

# Thay đổi phá vỡ theo phiên bản (0.4 → 0.81.0)

Trang này liệt kê, cho từng bản từ bản mới nhất ngược về **0.4.0**, những gì có thể làm site của bạn chạy
khác hoặc nhìn khác sau khi nâng cấp, và **chính xác site phải sửa gì**. Nguồn sự thật là
[CHANGELOG.md](../../CHANGELOG.md); trang này chỉ gom lại theo góc nhìn "tôi phải làm gì" và thêm ví dụ trước/sau.
Quy trình nâng cấp chung nằm ở [README.md](README.md).

Nhãn dùng trong trang:

- **Phá vỡ** — code / CSS / cấu hình của site sẽ hỏng hoặc mất tác dụng nếu không sửa.
- **Đổi hành vi** — API giữ nguyên nhưng component phản ứng khác (bàn phím, sự kiện, giá trị trả về).
- **Đổi giao diện** — không phải sửa code, nhưng site sẽ nhìn khác; có token để chỉnh lại nếu cần.
- **Không có thay đổi phá vỡ** — chỉ bổ sung (additive) và sửa lỗi.

## Tóm tắt

| Bản | Mức | Việc chính site phải làm |
|---|---|---|
| [0.81.0](#0810) | **Phá vỡ DOM (`td-media-gallery`)**: bỏ `.td-media-gallery__bar`; X đỏ `__remove` (icon close, không còn `__btn`) và `__cover-btn` / `__crop-btn` / `__edit` nằm trong `__media > __actions`; nút Thêm chuyển vào lưới (`ul > li.__add-cell > button.__add`, ô cuối); alt / chú thích thu gọn; marker SSR `media-gallery@2`; thêm 5 token + nhãn `edit` / `makeCover` | Xoá / viết lại CSS và test nhắm `.td-media-gallery__bar` hoặc nút Gỡ thùng rác; nút Thêm không còn là anh em sau `ul`. HTML PHP cache cũ (`media-gallery@1`) vẫn chạy (render lại an toàn). Giữ nguyên: `.td-media-gallery__item img`, tên nút Thêm, FormData, event. |
| [0.80.0](#0800) | **Đổi giao diện**: `td-choice-group` ô đang chọn có nền tint + vòng accent + tick góc; floating label có khoảng thở; affix chữ ngắn không bị cắt | Không phải sửa code. Giữ kiểu chọn cũ: `--td-choice-selected: var(--td-color-text); --td-choice-selected-bg: var(--td-choice-bg); --td-choice-mark: none`. Màu theo accent của site: đặt `--td-accent` ở `:root` / vùng `data-td-theme`. |
| 0.79.2 | Không phá vỡ: thêm `hide-alt` cho `td-media-field` | Không cần làm gì |
| [0.79.1](#0791) | Chỉ hình (`td-media-field`): khung có ảnh cũng nét đứt; khung rỗng chỉ có icon, chữ gợi ý mặc định ẩn | Cần chữ gợi ý thì đặt `prompt="…"` (PHP `'prompt' => '…'`). CSS site đè `border-style` của khung có ảnh vẫn chạy. |
| [0.79.0](#0790) | **Phá vỡ DOM (`td-media-field`)**: bỏ `.td-media-field__actions` / `__replace` (nút chữ "Đổi ảnh" / "Gỡ"); khung bấm được để đổi ảnh; X tròn đỏ + nút cắt dạng icon nằm trong `__frame > __tools`; chữ tỉ lệ `__ratio` ra dưới khung; marker SSR `media-field@2`; thêm `hide-label` / `hide-hints` + token mới | Xoá CSS đè `.td-media-field__actions` / `__replace`; CSS đè `__remove` / `__crop-btn` kiểu nút chữ viết lại theo token. HTML PHP cache cũ (`media-field@1`) vẫn chạy (render lại an toàn). Site đã tự ẩn nhãn / gợi ý / bo góc bằng CSS thì thay bằng `hide-label` / `hide-hints` / `--td-media-field-frame-radius`. |
| [0.77.0](#0770) | **Đổi giao diện**: `td-media-field` xem trước luôn là ô vuông 1:1, ảnh `contain` (kể cả khi có `aspect-ratio`); thêm `preview-shape="ratio"` | Không phải sửa code. Muốn khung theo tỉ lệ như 0.76: `preview-shape="ratio"` / PHP `'preview_shape' => 'ratio'`. Ô to hơn 24rem: tăng `--td-media-field-max-h` |
| [0.76.0](#0760) | **Đổi giao diện**: `td-badge` mặc định kiểu "tinted" (nền pastel, chữ đậm, không viền nhìn thấy, bóng đổ mềm) thay cho nền đặc; thêm `--glass` (opt-in) | Không phải sửa code (class, PHP, token giữ nguyên). Muốn badge đặc như 0.36 → 0.75: đặt lại `--td-badge-{v}-bg` / `-fg` / `-border` / `--td-badge-shadow` (đoạn CSS mẫu dưới). CSS site ghi đè `--td-badge-*` cũ vẫn được tôn trọng |
| [0.75.0](#0750) | Không phá vỡ: `mode` / `shape` của `td-cropper` (0.73.0) đi qua hộp thoại, `td-media-field` / `td-media-gallery` (`crop-mode`, `crop-shape`), media picker (`crop.mode`, `crop.shape`) và PHP (`crop_mode`, `crop_shape`) (opt-in) | Không phải sửa code. Muốn avatar tròn: `crop-ratio="1" crop-mode="pan" crop-shape="circle"`. Site tự đặt attribute tên `mode` / `shape` lên `<td-cropper>` cho việc riêng (từ 0.73.0) hoặc tự dùng `crop-mode` / `crop-shape` trên field / gallery cho việc khác thì đổi tên. |
| [0.74.0](#0740) | **Đổi giao diện**: `td-media-picker` có album — bìa `contain`, thẻ album "chồng ảnh", tiêu đề "Album n" / "Ảnh n" | Không phải sửa code (API / adapter không đổi). CSS site ghi đè viền / nền / bóng của `.td-media-picker__coll` cần chuyển sang `.td-media-picker__coll-cover`. |
| [0.72.0](#0720) | **Đổi hành vi**: `autoSelectFirst` của `td-media-picker` mặc định chỉ bật cho picker chọn một ảnh | Picker `multiple` (album, `td-media-gallery`) mở ra chưa chọn gì, "Chèn" tắt tới khi người dùng chọn. Muốn chọn sẵn: `autoSelectFirst: true` cho lần mở đó. Site còn `configureDefaults({ autoSelectFirst: true })` (từ 0.67) thì bỏ dòng đó, nếu không `multiple` vẫn chọn sẵn. Test của site dựa vào "`multiple` mở ra đã có ảnh" phải bật tường minh. |
| [0.71.0](#0710) | Không phá vỡ: `td-media-field` thêm token `--td-media-field-frame-w` (opt-in); `td-table` cuộn ngang canh thông báo rỗng theo vùng nhìn thấy (sửa lỗi) | Không phải sửa code. Ô logo nhỏ: đặt `--td-media-field-frame-w` thay vì thu `--td-media-field-w` rồi bỏ CSS vòng. Thông báo rỗng của bảng cuộn ngang tự hiện đúng chỗ; bảng không cuộn giống 0.70. |
| [0.70.0](#0700) | Không phá vỡ: `td-tabs` thêm số đếm (`count`, `tone`, `setTabCount`) (opt-in) | Không phải sửa code. Muốn dải lọc có số đếm: thêm `count` / `tone` vào mục `tabs`, cập nhật số bằng `td.setTabCount(id, n, tone?)` (không dựng lại thanh). Không dùng thì giống từng byte 0.69. |
| [0.69.0](#0690) | Không phá vỡ: thêm biến thể Button `plain` (opt-in) | Không phải sửa code. Muốn nút chữ thẳng cột với dòng chữ phía trên (thay vì ghost thụt vào): `variant="plain"` / `'variant' => 'plain'`. Không dùng thì giống từng byte 0.68. |
| [0.68.0](#0680) | **Đổi hành vi**: `autoSelectFirst` của `td-media-picker` giờ bật mặc định | Mở picker mà không đặt option thì ảnh đầu đã được chọn sẵn và "Chèn" bật (cả `multiple`). Không muốn: `TdMediaPicker.configureDefaults({ …, autoSelectFirst: false })` hoặc `open({ autoSelectFirst: false })`. Test của site dựa vào "mở ra chưa chọn gì" phải tắt tường minh. |
| [0.67.0](#0670) | Không phá vỡ: `autoSelectFirst` của `td-media-picker` là opt-in | Không phải sửa code. Muốn chọn sẵn ảnh đầu khi mở: `TdMediaPicker.configureDefaults({ …, autoSelectFirst: true })` (áp cả cho `td-media-field`; ô đã có ảnh không bị đè). Không bật thì giống từng byte 0.66. |
| [0.66.0](#0660) | Không phá vỡ: opt-in; adapter không có `collections` → giống từng byte 0.65 | Không phải sửa code. Muốn album trong picker: thêm `adapter.collections` (và dùng `collectionId` ở `list` / `facets` / `upload` / `uploadFromUrl`). **Esc trong một album = Quay lại**, không đóng picker. |
| [0.65.0](#0650) | **Đổi hành vi** PHP: `assets` mặc định là `'dist'` | Copy cả `dist/` + `module-graph.json` khi nâng kit (thiếu `dist/td.css` → `Td::configure()` ném `RuntimeException`). Muốn giữ URL source: `['assets' => 'source']`. Test so URL `td.css` / import map / preload phải thêm `/dist`. |
| [0.64.0](#0640) | Không phá vỡ: `dist/` và `assets` là opt-in; **đổi hành vi** `Td::modulePreloads()` (in thêm module phụ thuộc) | Không phải sửa code. Muốn bản minify: `Td::configure(…, ['assets' => 'dist'])` và copy cả `dist/` + `module-graph.json`. Test so nguyên chuỗi output của `modulePreloads` phải cập nhật. |
| [0.63.0](#0630) | Không phá vỡ: `editable` là opt-in | Không phải sửa code. Muốn gõ tay: thêm `editable`. `messages.incomplete` (picker datetime) đổi câu; site đã override cho mode `date` → override `incompleteDate`. |
| [0.62.0](#0620) | Đổi giao diện `td-alert` (bỏ vạch trái, ô icon) + DOM trạng thái tải của `td-hovercard` (skeleton) + `td-media-picker` có chuyển động mở | Không phải sửa code. Test chụp / đo alert (vạch 4px) hoặc bám `.td-hovercard__spinner` phải đổi; test đo picker ngay khi `data-state="open"` nên chờ chuyển động xong. |
| [0.61.0](#0610) | Đổi giao diện + tương tác `td-datetime-range` (lịch một lưới thay hai bộ ba ô số) + **hộp thoại `datetime` (picker VÀ range) là hai bước: ngày → giờ** + gỡ `.td-dtp-panel*` | Không đổi markup / attribute / form / `change` / PHP. Test tự động bám ô số của range hoặc "bấm ngày rồi Chọn ngay" ở `datetime` phải đổi (xem § 0.61.0). Range `datetime`: "Chọn" chỉ ở màn giờ. |
| [0.60.0](#0600) | Đổi giao diện + tương tác `td-datetime-picker` (lịch dạng lưới thay ba ô số) + đổi hành vi (hết cửa sổ năm 2000–2099, picker `date`/`month`/`year` chọn là ghi) + SSR `datetime-picker@2` | Không phải sửa code. Test tự động bám `.td-dtp-panel` / `[data-part]` / nút "Chọn" ở `mode="date"` phải đổi selector (có loại xanh giả). Site dựa vào cửa sổ 2000–2099 để chặn dữ liệu → đặt `min` / `max`. Triển khai JS và PHP cùng bản. |
| [0.59.2](breaking-changes-0.36-0.59.md#0592) | Sửa lỗi giao diện (`td-table` dạng thẻ + `hide-single-page`) | Không. Thanh chip sắp xếp cách mép trên như khi còn thanh trên; markup không đổi. |
| [0.59.1](breaking-changes-0.36-0.59.md#0591) | Thêm tính năng (opt-in: `label-position="start"` cho `td-toggle` / `td-checkbox`, PHP `label_position`) | Không bắt buộc. Không dùng → `render()`, PHP và giao diện giống từng byte 0.59.0. |
| [0.59.0](breaking-changes-0.36-0.59.md#0590) | Thêm tính năng (opt-in: `hide-single-page`, `message` mảng / Node, `signed`, `clearable`, `allow-open-end`, icon `price`) + cảnh báo mới (icon lạ của `td-action-button`) | Không bắt buộc. Không dùng option mới → `render()` / PHP giống từng byte 0.58. Console / log PHP có thể xuất hiện **cảnh báo mới** khi `td-action-button` / `td_action_button` dùng `icon` không có trong registry (trước: im lặng) — sửa tên icon. Kiểm tra `registerIcons()` của site: tên **`price`** giờ là icon core (alias `banknote`). |
| [0.58.0](breaking-changes-0.36-0.59.md#0580) | Thêm tính năng (nhãn nổi `label-mode="floating"` cho `td-input-field`, PHP `label_mode`) | Không bắt buộc. Opt-in: không dùng `label-mode` → `render()` và PHP giống từng byte 0.57. Ô floating cao hơn (48 / 56 / 64 px) và control đứng **trước** nhãn trong DOM — CSS / script của site kiểu `.td-field__label + .td-field__control` không khớp ô floating. |
| [0.57.2](breaking-changes-0.36-0.59.md#0572) | Đổi giao diện nhỏ (**chỉ bảng cây**: chữ thông tin phân trang) + thêm hook (`td-table` `formatPageInfo`, attribute `total-rows`; `td-pagination` `formatInfo`) | Không bắt buộc. Bảng cây (`tree` + `row-key`): "Hiển thị 1-3 / 3 mục" → "Hiển thị 1-3 / 3 nhóm · 6 dòng" (đổi qua `TdTable.labels.treeItemLabel` / `treePageInfo` hoặc `formatPageInfo`). Test / script đọc chữ này cần cập nhật. Bảng phẳng giữ nguyên. Server mode bảng cây: xem lại hợp đồng trang (một trang = gốc + toàn bộ con cháu; `total-items` = số gốc). |
| [0.57.1](breaking-changes-0.36-0.59.md#0571) | Đổi hành vi nhỏ (`TdModal` focus ban đầu theo `autofocus`) + đổi giao diện **chỉ khi site đặt `--td-field-note-size`** + thêm token `--td-field-error-size` | Không bắt buộc. Modal có phần tử `autofocus` trong body / footer: focus ban đầu giờ vào đó (trước: field đầu tiên) — `focusTarget` / `autoFocus: false` / `confirm` không đổi. Site đã đặt `--td-field-note-size`: chữ lỗi giờ to theo; muốn giữ lỗi 12 px → `--td-field-error-size: var(--td-text-xs)`. |
| [0.57.0](breaking-changes-0.36-0.59.md#0570) | Thêm tính năng (bảng cây `td-table tree`) + đổi hành vi nhỏ (menu "Thao tác" của card) | Không bắt buộc. Bảng cây là opt-in (`tree` + `row-key`); bảng không `tree` giống từng byte. Menu "Thao tác" (dạng card, > 2 action) giờ đọc dòng **lúc mở** và kiểm lại **lúc chọn**: dòng đã rời bảng trong lúc menu mở (đổi trang, `data` mới) → không phát `row-action` (trước: phát cho dòng **đang** ở chỉ số cũ — có thể là dòng khác). `getState()` thêm `expandedKeys`. |
| [0.56.0](breaking-changes-0.36-0.59.md#0560) | Thêm tính năng (`td-repeater` `value` / `disabled` / `readonly`, 6 icon + 3 preset nút thao tác, PHP `td_datetime_picker` / `td_date`, `Td::registerActionPresets`) + đổi hành vi nhỏ | Kiểm tra `registerIcons()` của site: tên **`archive`, `restore`, `category`, `brand`, `product`, `ban`** giờ là icon core → đăng ký trùng tên **ném lỗi** (đổi tên icon site, vd. `site-archive`). Alias mới `archive-restore`, `folder-tree`, `tag`, `trademark`, `package` (icon site cùng tên vẫn thắng). App xử lý `rows-change` bằng `switch (reason)` không có nhánh mặc định: thêm `'set'`. |
| [0.55.0](breaking-changes-0.36-0.59.md#0550) | Đổi hành vi rất nhỏ (`td-number-input`, phím `.` / `,`) + thêm tính năng (tiền tố / hậu tố cho `td-input-field`, icon / slot affix, `locale`, `--td-field-note-size`) | Không bắt buộc. Ô số có `decimals > 0`: gõ `.` **hoặc** `,` khi chưa có dấu thập phân giờ ra dấu thập phân của ô (trước: dấu nhóm bị chặn). Luật CSS hộp số chuyển sang `field.css` (cùng giá trị). |
| [0.54.0](breaking-changes-0.36-0.59.md#0540) | Đổi hành vi + đổi giao diện nhỏ (hint / lỗi) + thêm tính năng (`helper-text` mọi control, `<td-hint>`, toggle `on-text` / `off-text`) | Không bắt buộc, nhưng xem lại: đang hiện lỗi thì hint **ẩn** (trước 5 control hiện cả hai) — câu lỗi nên tự đủ nghĩa; lỗi checkbox / toggle thụt dưới nhãn; PHP giờ giữ `attrs['aria-describedby']` của site ở chế độ element. Import map: thêm `hint`. Thay các dòng hint tự viết bằng `helper-text` / `<td-hint for>`. |
| [0.53.1](breaking-changes-0.36-0.59.md#0531) | Đổi giao diện nhỏ (`td-choice-group variant="segmented" size="sm"`) | Không bắt buộc. `sm` gọn hơn (đệm ngang 6 px, icon 16 px, khoảng icon 4 px, chữ nhỏ hơn); muốn giữ cũ: đặt lại `--td-choice-seg-px` / `--td-choice-seg-icon` / `--td-choice-seg-icon-gap` / `--td-choice-seg-font` trên `.td-choice--sm`. Thanh segmented giờ cuộn ngang bên trong khi quá hẹp (trước: tràn ra ngoài). |
| [0.52.0](breaking-changes-0.36-0.59.md#0520) | Thêm tính năng (`td-toggle` `tone` / `locked`, `td-choice-group variant="segmented"`) + palette `td-theme` algorithm 4 | Không bắt buộc. File `td-theme` sinh ra: header `palette algorithm 4`, chỉ `--td-btn-disabled-fg` đổi (tối hơn chút để đạt 2.2:1 trên nền hover) — file cũ vẫn đúng, sinh lại khi tiện (site có gate so từng byte: nâng kit và sinh lại trong cùng một thay đổi). PHP `td_toggle`: có khoá `tone` / `status_text` / `locked` / `locked_reason` → luôn in chế độ element. |
| [0.49.0](breaking-changes-0.36-0.59.md#0490) | Thêm tính năng (`<td-choice-group>`, `td-number-input stepper`) + đổi hành vi rất nhỏ | Không bắt buộc. `safeColor()` (và `color` của checkbox / toggle / button…) từ chối chuỗi màu **> 64 ký tự** (trước nhận `rgb(…)` dài bất kỳ). `TdFormElement` có hook `_ariaTarget()` / `_ssrVerifiedParts()` (mặc định giữ hành vi cũ). Import map: thêm `choice-group`. |
| [0.46.0](breaking-changes-0.36-0.59.md#0460) | Thêm tính năng (`<td-diff>`, PHP `td_diff` / `td_diff_snapshots`) | Không bắt buộc. Import map: thêm `diff`. File `td-theme` sinh ra: header `palette algorithm 3` (thêm hai dòng `--td-diff-*-bg`, mọi giá trị khác như cũ) — file cũ vẫn đúng, sinh lại khi tiện. |
| [0.42.1](breaking-changes-0.36-0.59.md#0421) | Đổi giao diện **chỉ ở dark**, hai trạng thái nhấn | Không bắt buộc. Light giống từng pixel. Dark: link trong khung tóm tắt lỗi form khi nhấn làm tối nền (trước phủ trắng, chữ 3.30:1 → 6.34:1); nút × của chip-input hover / nhấn nhạt hơn một chút (16 % → 13 %, chữ khi nhấn 4.22 → 4.88). Site ghi đè giá trị dark cũ: xem dưới. |
| [0.42.0](breaking-changes-0.36-0.59.md#0420) | Thêm tính năng (palette `td-theme`, builder, theme theo vùng, popup theo vùng) + đổi hành vi **chỉ khi site dùng vùng** | Không bắt buộc. Trang không đặt `data-td-theme` trên phần tử con: không đổi gì (golden light / dark 0 khác biệt). Site **chủ động** đặt `data-td-theme` trên một vùng: override **màu** không layer trên `:root` không còn chảy vào trong vùng — ghi đè thêm trên `[data-td-theme="…"]`. Popup mở từ trong vùng nay theo vùng (trước theo trang). |
| [0.41.0](breaking-changes-0.36-0.59.md#0410) | Đổi giao diện **chỉ ở dark** + thêm tính năng (`light` / `auto`, hợp đồng theme) | Không bắt buộc. Không đặt `data-td-theme` = light **giống từng pixel**, trừ viền ô chọn dòng `td-table` (sửa hồi quy 0.37) và **vòng focus bàn phím** (rõ hơn, ≥ 3:1 — chỉ thấy khi focus bằng bàn phím). Dark đổi một số giá trị (viền control ≥ 3:1, chữ phụ, accent, tooltip, bóng — danh sách dưới); site ghi đè giá trị dark cũ thì xem lại. Site **đổi** `--td-color-surface` / `-text` / `-text-muted` / `-border-strong` / `--td-color-{success,warning,error}` / `--td-pastel-*-fg` ở light: ô nhập, modal, chữ control, placeholder, badge outline, nút thao tác, tiêu đề alert giờ **đi theo** (trước giữ màu cứng). Script `matchMedia` tự bật dark → thay bằng `data-td-theme="auto"`. |
| [0.39.0](breaking-changes-0.36-0.59.md#0390) | Thêm tính năng (bộ lọc ngoài, ẩn / hiện cột, `<td-filter-chips>`) + đổi hành vi nhỏ | Không bắt buộc. Cột có sẵn khoá `hidden: true` trong `columns` giờ **bị ẩn** (trước bị bỏ qua). `getState()` thêm `filters` / `totalItems` / `requestId`. `onPageChange` chạy khi lượt bấm đổi trang kết thúc (vẫn đồng bộ). Import map: thêm `filter-chips`. |
| [0.37.0](breaking-changes-0.36-0.59.md#0370) | Thêm tính năng (chọn dòng `td-table`) + đổi hành vi nhỏ | Không bắt buộc. `<td-table>` giờ **form-associated**: có trong `form.elements`; `disabled` trên chính `td-table` (trước vô nghĩa) giờ làm trình duyệt chặn mọi cú bấm chuột trong bảng. Chọn dòng là opt-in (`selectable` + `row-key`). |
| [0.36.2](breaking-changes-0.36-0.59.md#0362) | Đổi hành vi + đổi giao diện trên cảm ứng | Không bắt buộc. Hover chỉ còn trên con trỏ mịn; hình nhấn mới (token `--td-*-pressed`); tooltip không bật khi chạm (nhãn bắt buộc → chữ / menu); kéo bằng ngón cần 10 px; lớp phủ co theo bàn phím ảo — site override `height: 100dvh` trên con của modal / drawer đổi thành `100%`. Thêm `enterkeyhint` cho `<td-number-input>`. |
| [0.36.1](breaking-changes-0.36-0.59.md#0361) | Đổi giao diện card của `td-table` (mật độ) | Không bắt buộc. Cột đầu không khai báo `card` thành `lead` khi cột khác khai báo `card: 'primary'` (giữ cũ: `card: 'secondary'` trên cột đầu); cặp xếp theo nội dung (giữ cũ: `--td-table-card-pair-min: 100%`); action có `icon` chỉ hiện icon ở card; card / khoảng cách gọn hơn (token `--td-table-card-*`). |
| [0.36.0](breaking-changes-0.36-0.59.md#0360) | Đổi giao diện + **DOM toast** (màu ngữ nghĩa, badge, alert, toast, lightbox điện thoại; xem dưới) | CSS / script nhắm `#td-toast-container > .td-toast` phải đổi (toast nằm trong lane > chồng). Còn lại không bắt buộc. Nút / badge ngữ nghĩa thành màu đặc (warning chữ tối), badge viền + bóng, alert vạch mép; muốn pastel cũ: đoạn CSS khôi phục. Thêm `<td-action-button>` / `td_action_button()`. |
| [0.35.0](breaking-changes-0.15-0.35.md#0350) | Đổi hành vi (nhỏ, chỉ khi đã bật `crop` / `focal-point`) | Không bắt buộc. Thêm `<td-cropper>` (`./cropper`), `TdCropper.openDialog()`, field `croppable` / `focal-point` / `name[focal]` (opt-in), PHP `croppable` / `crop_ratio` / `focal_point` / `focal`. Site đã truyền `crop: { enabled: true }` cho picker: "Chèn" giờ mở **bước cắt**, `urls.preview` phải là ảnh nguyên, `aspectRatio` trong [0.01, 100]. Field không `croppable` không đổi; `selection.focalPoint` thật khi có `focal-point`. Import map: thêm `cropper`. |
| [0.34.0](breaking-changes-0.15-0.35.md#0340) | Đổi giao diện + đổi DOM (nhỏ) | Responsive: modal sheet < 720 (trước ≤ 640), `td-table` tự thành card khi hẹp (`layout="table"` để giữ cũ), `textContent` của ô bảng có thêm nhãn cột ẩn, site chỉ đè `--td-media-grid-row-ratio` giờ chỉ áp lưới ≥ 1024px. |
| [0.33.0](breaking-changes-0.15-0.35.md#0330) | Đổi giao diện + đổi văn bản (không breaking API) | Không bắt buộc sửa code. Media picker full viewport giống dcms2: nhãn mặc định đổi ("Chọn ({n})" → "Chèn ({n})", "Huỷ" → "Đóng", "Thư viện media" → tiêu đề theo `selection.kinds`), `pageSize` 40 → 30, "Tải thêm" → phân trang, bỏ khay thumb. `td-media-grid`: ô đã chọn hết thu nhỏ / nền, thành vòng inset; grid tự đặt kích thước `img` (CSS site trên `img` không còn thắng — dùng token). |
| [0.32.0](breaking-changes-0.15-0.35.md#0320) | Không có thay đổi phá vỡ | Không. Thêm `<td-media-picker>` / `TdMediaPicker`, `<td-media-field>`, `td_media_field()`. Import map tự liệt kê: thêm `media-picker`, `media-field`. |
| [0.31.0](breaking-changes-0.15-0.35.md#0310) | Đổi văn bản (nhỏ) | Không bắt buộc. Thêm `<td-sortable>`, `<td-masked-value>`, `td_masked_value()`, `<td-repeater sortable>`. Câu thông báo di chuyển dòng của repeater đổi chữ (test so đúng chữ phải cập nhật). Import map: thêm `sortable`, `masked-value`. |
| [0.30.0](breaking-changes-0.15-0.35.md#0300) | Không có thay đổi phá vỡ | Không. Sửa `<td-otp-input>` co hẹp trong flex row. Thêm `<td-repeater>`, `<td-number-input>`, `td_number_input()`. Import map tự liệt kê: thêm `repeater`, `number-input`. |
| [0.29.0](breaking-changes-0.15-0.35.md#0290) | Không có thay đổi phá vỡ | Không. Thêm `<td-tree>`, `<td-tree-select>`, `td_tree_select()`. Import map tự liệt kê: thêm `tree`, `tree-select`. |
| [0.28.0](breaking-changes-0.15-0.35.md#0280) | Không có thay đổi phá vỡ | Không. `<td-chip-input>` thêm `selection-only` / `select-all` / nhóm / nâng cấp `<select multiple>`; PHP `td_multiselect()`. |
| [0.27.0](breaking-changes-0.15-0.35.md#0270) | Không có thay đổi phá vỡ | Không. Thêm otp-input, drawer, copy, skeleton CSS. Import map tự liệt kê: thêm `otp-input`, `drawer`, `copy`. |
| [0.26.1](breaking-changes-0.15-0.35.md#0261) | Không có thay đổi phá vỡ | Không. Sửa password-meter `for` trỏ id ô của field. |
| [0.26.0](breaking-changes-0.15-0.35.md#0260) | Không phá vỡ (opt-in) | Site đã bật `ssr_elements`: field / toggle / checkbox / dropdown cũng in element mode — kiểm CSS / JS bám ô native, id. Thêm `td_empty()`. |
| [0.25.0](breaking-changes-0.15-0.35.md#0250) | Không có thay đổi phá vỡ | Không bắt buộc. Muốn hết flash: bật element mode PHP (`ssr_elements`); khi bật, `id` / `class` của `td_button` nằm trên host. |
| [0.24.0](breaking-changes-0.15-0.35.md#0240) | Đổi giao diện + đổi hành vi (nhỏ) | Lightbox: nút trước / sau ra hai bên trên máy chuột; URL item trả ra là tuyệt đối; tải sẵn ảnh kề chỉ cùng origin mặc định. |
| [0.23.0](breaking-changes-0.15-0.35.md#0230) | Không có thay đổi phá vỡ | Không. Thêm `<td-media-grid>`. |
| [0.22.1](breaking-changes-0.15-0.35.md#0221) | Không có thay đổi phá vỡ | Không. Modal đổi chuyển động (giống dcms); site đặt `--td-modal-ease` riêng: giờ là đường cong fade. |
| [0.22.0](breaking-changes-0.15-0.35.md#0220) | Đổi DOM (nhỏ) | CSS / code site cuộn hoặc đo `.td-dropdown__options` → `.td-dropdown__scroller`; "Không có kết quả" nằm trên listbox. |
| [0.21.1](breaking-changes-0.15-0.35.md#0211) | Không có thay đổi phá vỡ | Không. Sửa lỗi popup / modal / lightbox khi kết hợp; `TdMenu` `onClose` thêm reason `'covered'`. |
| [0.21.0](breaking-changes-0.15-0.35.md#0210) | Đổi giao diện + đổi DOM toast | Primary đen (về accent bằng token); nút ngữ nghĩa pastel; tooltip đen; toast bỏ icon (code query `.td-toast__icon` phải bỏ); modal có animation. |
| [0.20.0](breaking-changes-0.15-0.35.md#0200) | Đổi giao diện lớn | Kiểm bằng mắt nút / popup / toast / modal; override token kính cũ hết tác dụng → đổi sang token mới (bảng dưới). |
| [0.19.0](breaking-changes-0.15-0.35.md#0190) | Đổi hành vi (nhỏ) + đổi giao diện (nhỏ) | datetime-picker mặc định mở tại hôm nay (cần đầu khoảng → `open-at="min"`); stamp dùng font mono; `td-button` chuyển ARIA trạng thái xuống; dropzone hiện `err.message`. |
| [0.18.0](breaking-changes-0.15-0.35.md#0180) | Đổi hành vi (nhỏ) | `searchable="false"` (PHP) giờ tắt thật; `hasIcon()` hiểu alias; datetime-picker nhận ISO; `td-button` truyền `name`/`value`. |
| [0.17.0](breaking-changes-0.15-0.35.md#0170) | Đổi hành vi (nhỏ) | `dropdown.value` trả giá trị đang chọn; `<td-dropdown>` chứa `<select>` giờ được nâng cấp. |
| [0.16.0](breaking-changes-0.15-0.35.md#0160) | Đổi hành vi | `input-field.value`, slider `required`/`step`/mặc định, dropdown giữ/bỏ lựa chọn + `onSelect`+`onChange`, `confirm` giữ mở khi `onConfirm` trả `false`, định dạng `toAbsolute`, token `:root`, dark accent. |
| [0.15.1](breaking-changes-0.15-0.35.md#0151) | Không có thay đổi phá vỡ | Không. Tài liệu viết lại; sửa con trỏ trigger video lightbox. |
| [0.15.0](breaking-changes-0.15-0.35.md#0150) | Không có thay đổi phá vỡ | Không bắt buộc. Con trỏ trên trigger lightbox đổi. |
| [0.14.4](breaking-changes-0.4-0.14.md#0144) | Đổi giao diện (nhỏ) | Không bắt buộc. |
| [0.14.3](breaking-changes-0.4-0.14.md#0143) | Đổi giao diện + gỡ 1 token | Bỏ override `--td-glass-secondary-film`; kiểm tra nút secondary / disabled. |
| [0.14.2](breaking-changes-0.4-0.14.md#0142) | Đổi giao diện | Site cần tương phản chặt: ghi đè `--td-control-border-hover`. |
| [0.14.1](breaking-changes-0.4-0.14.md#0141) | Đổi giao diện | Site cần viền 3:1 lúc nghỉ: ghi đè `--td-control-border-soft`. |
| [0.14.0](breaking-changes-0.4-0.14.md#0140) | Đổi giao diện lớn + đổi hành vi | Kiểm tra glass, nút, checkbox tròn, toast, tooltip; tooltip dwp chạy trùng. |
| [0.13.0](breaking-changes-0.4-0.14.md#0130) | Không có thay đổi phá vỡ | Không. |
| [0.12.0](breaking-changes-0.4-0.14.md#0120) | Đổi hành vi (nhỏ) | Test so khớp thông báo lỗi tiếng Anh của checkbox/toggle/slider. |
| [0.11.0](breaking-changes-0.4-0.14.md#0110) | Phá vỡ | Site dùng Tailwind phải tự khai báo `tailwindcss`; `td-sample` đổi markup. |
| [0.10.0](breaking-changes-0.4-0.14.md#0100) | Phá vỡ + đổi hành vi | Class BEM của datetime-picker / table; `getValue()` trả `''`; server-mode cần `total-items`. |
| [0.9.0](breaking-changes-0.4-0.14.md#090) | Phá vỡ + đổi hành vi | Class BEM của modal / toast / tooltip / dropdown; z-index theo token; `getTheme()` đổi kiểu trả về. |
| [0.8.0](breaking-changes-0.4-0.14.md#080) | Phá vỡ + đổi hành vi | Class BEM của input-field / slider / pagination / tabs / empty-state; một sự kiện mỗi loại; tabs kích hoạt thủ công. |
| [0.7.0](breaking-changes-0.4-0.14.md#070) | Phá vỡ + đổi hành vi | Bắt buộc tải `td.css`; class BEM của button / checkbox / toggle / loading; `--td-cb-color` → `--td-checkbox-color`. |
| [0.6.0](breaking-changes-0.4-0.14.md#060) | Không có thay đổi phá vỡ | Không. |
| [0.5.0](breaking-changes-0.4-0.14.md#050) | Không có thay đổi phá vỡ | Không. |
| [0.4.1](breaking-changes-0.4-0.14.md#041) | Đổi hành vi (sửa lỗi) | Code đọc `body.style.overflow` của modal; role của toast. |
| [0.4.0](breaking-changes-0.4-0.14.md#040) | Đổi hành vi | Modal không còn đóng khi bấm nền; `searchable="false"` / `allow-clear="false"` giờ có tác dụng. |

Nhảy nhiều bản một lúc (ví dụ 0.6 → 0.15)? Làm theo thứ tự cũ → mới: tải `td.css` (0.7) trước, rồi đổi selector
theo [class-map.md](class-map.md) (0.7–0.10), rồi xử lý hành vi và giao diện.

---

## 0.81.0

**Phá vỡ DOM + đổi giao diện (`td-media-gallery`).** Lưới gọn theo dcms2; form (FormData, event, `value`, `items`, `selection`, API) giữ nguyên.

Đổi gì:

- **Bỏ** `div.td-media-gallery__bar`. `button.td-media-gallery__remove` ("Gỡ") giờ là **X đỏ tròn** (icon `close`, không còn class `td-media-gallery__btn`, không còn icon thùng rác) nằm trong `div.__media` ngay sau tay nắm.
  Nút đặt bìa / cắt / mô tả (`__cover-btn` / `__crop-btn` / `__edit`) nằm trong `div.td-media-gallery__actions` (chỉ in khi có `cover` / `croppable` / `usage`), cũng trong `__media`.
- Nút **Thêm** là ô cuối của lưới: `ul.__list > li.td-media-gallery__add-cell > button.__add` (trước: anh em sau `ul`). Đủ `max` thì cả `li` lẫn nút `hidden`.
- Alt / chú thích **thu gọn** (chỉ `usage`): mở bằng nút **Mô tả** hoặc bấm vào ảnh, mỗi lần một ô; ô lỗi luôn mở; không có JS thì các trường vẫn hiện.
- Chuột kéo cả ô ảnh; cảm ứng vẫn kéo bằng tay nắm. Với `cover`: nút "Đặt làm ảnh bìa" trên mọi ô trừ ô đầu.
- Marker SSR `media-gallery@1` → **`media-gallery@2`**. Markup PHP cũ còn cache bị cổng SSR từ chối và gallery render lại an toàn (giữ giá trị / focus); nâng kit và HTML PHP cùng lúc để giữ lợi ích "không nháy".
- Mới: token `--td-media-gallery-tool-size`, `-tool-bg`, `-tool-fg`, `-remove-bg`, `-remove-fg` ([bảng](../components/media-gallery.md#tuỳ-biến-giao-diện)); nhãn `edit`, `makeCover` (+ `madeCover` chỉ JS).

Việc site cần làm:

1. Xoá CSS nhắm `.td-media-gallery__bar` (phần tử không còn; luật cũ im lặng mất tác dụng).
2. CSS nhắm `.td-media-gallery__remove` như nút `__btn` chữ / thùng rác thì viết lại bằng token `--td-media-gallery-remove-bg` / `-remove-fg` / `-tool-size`.
3. Test / script: nút Thêm không còn là anh em sau `ul` (dùng `.td-media-gallery__add`, vẫn tìm được bằng tên "Thêm ảnh" / "Chọn ảnh"); đếm ô ảnh bằng `.td-media-gallery__item` (ô "+" là `li.__add-cell`, không phải `__item`); `ul.lastElementChild` là ô "+".
   Trường alt / chú thích ẩn tới khi mở ô — test điền alt phải bấm **Mô tả** (hoặc ảnh) trước.
4. Nhãn tuỳ biến: thêm `edit` / `makeCover` nếu site dịch nhãn gallery (PHP `Td::MEDIA_GALLERY_LABELS` cũng có hai khoá này; nhãn PHP khác nhãn JS thì render lại).

```css
/* trước (0.80): CSS đè của site */
td-media-gallery .td-media-gallery__bar { justify-content: flex-end; }
td-media-gallery .td-media-gallery__remove { background: #b91c1c; }
```

```css
/* sau (0.81): token, không cần đè cấu trúc */
td-media-gallery { --td-media-gallery-remove-bg: #b91c1c; --td-media-gallery-tool-size: 2rem; }
```

---

## 0.80.0

**Đổi giao diện, không đổi DOM / API / PHP.**

- `td-choice-group`: ô đang chọn có nền tint theo `--td-accent`, vòng 2px accent và tick ở góc dưới-cuối (trước: vòng mực
  `--td-color-text`). Site đặt `--td-accent` ở `:root` (hoặc vùng `data-td-theme`) thì ô chọn đi theo màu đó. Giữ kiểu cũ:

  ```css
  td-choice-group {
    --td-choice-selected: var(--td-color-text);
    --td-choice-selected-bg: var(--td-choice-bg);
    --td-choice-mark: none;
  }
  ```

- `td-input-field` floating: nhãn nổi thấp xuống vài px, giá trị thấp theo. Test so pixel / vị trí của ô floating phải chụp lại;
  textarea floating tối thiểu 86 / 98 / 108 px; trên cảm ứng ô `sm` cao 49 px.
- Affix chữ (`prefix` / `suffix`) giữ bề rộng tự nhiên (trước bị bóp kể cả khi còn chỗ); dài hơn nửa ô vẫn cắt `…`.

---

## 0.79.1

**Chỉ đổi hình (`td-media-field`), không đổi DOM / API.** Khung có ảnh nét đứt như khung rỗng; khung rỗng chỉ còn icon.
Site muốn giữ chữ gợi ý: đặt `prompt="Chọn ảnh"` (PHP `'prompt' => 'Chọn ảnh'`).

---

## 0.79.0

**Phá vỡ DOM + đổi giao diện (`td-media-field`).** Giao diện theo placeholder của dcms2; form (FormData, event, `value`, API) giữ nguyên.

Đổi gì:

- **Bỏ** `div.td-media-field__actions` và `button.td-media-field__replace` (nút chữ "Đổi ảnh"). Cả khung (`.td-media-field__open`) bấm được để chọn / đổi ảnh.
- `.td-media-field__remove` ("Gỡ") và `.td-media-field__crop-btn` ("Cắt ảnh") **không còn là `td-btn` chữ**: là nút icon tròn (`.td-media-field__tool`) nằm trong `.td-media-field__frame > .td-media-field__tools`
  (góc trên-cuối khung, đè lên ảnh). Con trỏ tinh: hiện khi rê / Tab vào khung; cảm ứng: luôn hiện (vùng chạm ≥ 44px). Tên trợ năng là "Gỡ {nhãn}" / "Cắt ảnh {nhãn}"; Tab: ô → Cắt → Gỡ.
- `span.td-media-field__ratio` chuyển ra **dưới `__frame`** (trước là con của `__empty`, chỉ khi rỗng), hiện cả khi có ảnh. Khung rỗng: vòng tròn xám có icon `{kind}` (`.td-media-field__badge-icon`) + `prompt`.
- Marker SSR `media-field@1` → **`media-field@2`**. Markup PHP cũ còn cache bị cổng SSR từ chối và field render lại an toàn (giữ value / alt đang gõ / focus); nâng kit và HTML PHP cùng lúc để giữ lợi ích "không nháy".
- `TdMediaField.labels.replace` **deprecated**: giữ key (ghi đè không vỡ), không còn render; bỏ ở 1.0.
- Mới: attribute `hide-label` / `hide-hints` (PHP `hide_label` / `hide_hints`) và token `--td-media-field-frame-radius`, `-tool-size`, `-remove-bg/-fg`, `-tool-bg/-fg`, `-tool-shadow`, `-empty-icon-size`, `-empty-icon-bg` ([bảng](../components/media-field.md#tuỳ-biến-giao-diện)).

Việc site cần làm:

1. Xoá CSS nhắm `.td-media-field__actions` / `.td-media-field__replace` (phần tử không còn; luật cũ im lặng mất tác dụng).
2. CSS nhắm `.td-media-field__remove` / `.td-media-field__crop-btn` như nút chữ (`td-btn`) thì viết lại: dùng token màu / kích thước ở trên.
3. Test / script tìm nút bằng chữ "Đổi ảnh" hoặc `.td-media-field__replace`: bấm thẳng `.td-media-field__open`; nút gỡ là `.td-media-field__tools .td-media-field__remove`.
4. Site đã tự viết CSS đè để ẩn nhãn / chữ gợi ý / chữ tỉ lệ hoặc bỏ bo góc khung: thay bằng attribute + token.

```css
/* trước (0.78): CSS đè của site */
td-media-field .td-media-field__label { position: absolute; clip: rect(0 0 0 0); }
td-media-field :is(.td-media-field__prompt, .td-media-field__ratio) { display: none; }
td-media-field :is(.td-media-field__frame, .td-media-field__open) { border-radius: 0; }
```

```html
<!-- sau (0.79): không cần CSS đè -->
<td-media-field name="avatar" label="Ảnh đại diện" hide-label hide-hints class="avatar-field"></td-media-field>
```

```css
.avatar-field { --td-media-field-frame-radius: 0; }
```

```php
<?= td_media_field('avatar', $id, ['label' => 'Ảnh đại diện', 'hide_label' => true, 'hide_hints' => true]) ?>
```

---

## 0.77.0

**Đổi giao diện (`td-media-field`).** API, DOM của chế độ ratio và hợp đồng form giữ nguyên.

- Khung xem trước (`.td-media-field__frame` / `__open`) luôn vuông 1:1, ảnh `object-fit: contain`, kể cả khi đặt `aspect-ratio` (16/7, OG 1200/630…) hoặc không đặt gì (trước đây theo tỉ lệ ảnh). Cạnh tối đa `--td-media-field-max-h` (24rem).
- `aspect-ratio` chỉ còn quyết định tỉ lệ khung cắt và chữ tỉ lệ trong ô trống. `preview-fit` chỉ có tác dụng với `preview-shape="ratio"`.
- Có crop (`croppable`): ô vuông hiện vùng đã cắt qua `span.td-media-field__view` (mới) bọc `<img>`. CSS site nhắm `.td-media-field__open > .td-media-field__img` (con trực tiếp) sẽ không khớp lúc đó: dùng `.td-media-field__img`.
- Mới: `preview-shape="ratio"` (PHP `preview_shape => 'ratio'`) trả đúng hành vi 0.76.0.

Việc site cần làm: không có. Muốn giữ khung theo tỉ lệ:

```html
<td-media-field name="hero" aspect-ratio="16/7" preview-shape="ratio"></td-media-field>
```

```php
<?= td_media_field('hero', $id, ['aspect_ratio' => '16/7', 'preview_shape' => 'ratio']) ?>
```

Muốn ô vuông to hơn 24rem: `td-media-field { --td-media-field-max-h: 32rem; }` (hoặc `--td-media-field-frame-w` để thu nhỏ).

---

## 0.76.0

**Đổi giao diện (chỉ `td-badge`).** API, class, PHP và tên token giữ nguyên; chỉ **giá trị mặc định** đổi.

- Success / warning / danger / info / neutral / accent: nền pastel ~200 + chữ đậm ~800 (tối: nền ~900 + chữ ~200), không viền nhìn thấy (`--td-badge-{v}-border: transparent`, vẫn chiếm 1px), bóng đổ hai lớp.
- Pill đếm của `td-tabs` (0.70.0) dùng token badge nên đổi theo. `--outline` / `--stamp` không đổi.
- Mới, opt-in: `.td-badge--glass` (PHP `'glass' => true`).
- Bộ sinh theme: `ALGORITHM_VERSION` 4 → 5 (shade badge accent 0.14 / 0.26 → 0.22 / 0.40, thêm token badge vào `SCHEME_TOKENS`). File theme sinh sẵn cũ vẫn chạy; sinh lại bằng `npx td-theme` để nhận giá trị mới.

Việc site cần làm: không có. Muốn lại nền đặc của 0.36 → 0.75:

```css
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

Site tự đặt `--td-badge-*-fg` / `-bg` phải tự kiểm tương phản (gate chỉ đo giá trị mặc định); hạ `--td-badge-glass-alpha` xuống dưới 85 % làm chữ kính có thể rớt dưới 4.7:1.

---

## 0.75.0

**Không phá vỡ.** Hoàn tất `td-cropper` kiểu `pan` (mốc M2 của 0.73.0): cùng hai tham số `mode` / `shape` giờ đi qua mọi nơi nhúng cropper. Hoàn toàn opt-in: vắng tham số thì
`<td-cropper>` trong hộp thoại **không có** attribute `mode` / `shape` (DOM giống từng byte 0.74.0); không token, CSS hay nhãn mới.

- `TdCropper.openDialog({ mode, shape })`, `<td-media-field crop-mode crop-shape>`, `<td-media-gallery crop-mode crop-shape>`, `TdMediaPicker.open({ crop: { mode, shape } })`
  (`resolveOptions().cropResolved` có thêm `mode` / `shape`), PHP `td_media_field` / `td_media_gallery` option `crop_mode` / `crop_shape`.
- Văn phạm giống attribute của `td-cropper`: cắt khoảng trắng, không phân biệt hoa thường, chỉ `pan` / `circle` có hiệu lực, giá trị khác = mặc định, im lặng.
- `crop-mode` / `crop-shape` / `crop_mode` / `crop_shape` thành tên attribute / option của kit: `attrs` của PHP không đặt được hai attribute này nữa (tên dành riêng, như `crop-ratio`).

---

## 0.74.0

**Đổi giao diện (chỉ `td-media-picker` có album).** API, adapter, request, event không đổi; phiên không có bộ sưu tập giống từng byte 0.73.0.

- Bìa album `object-fit: contain` (không cắt ảnh); thẻ album kiểu "chồng ảnh một lớp"; tiêu đề "Album n" đổi từ chữ mờ sang `--td-color-text`, thêm tiêu đề "Ảnh n" trước lưới (chỉ khi dải album hiện).
- Markup thêm `h4.td-media-picker__items-heading` và `span.td-media-picker__section-count`.

Việc site cần làm:

- CSS site đang nhắm vào viền / nền / bóng / `overflow` của `.td-media-picker__coll` không còn tác dụng: nút này trong suốt, viền + bo góc nằm ở `.td-media-picker__coll-cover`.
- Muốn tiêu đề khu lưới là "Media" thay vì "Ảnh": `messages: { itemsHeading: 'Media' }`.

---

## 0.72.0

**Đổi hành vi.** `autoSelectFirst` (bật mặc định từ 0.68.0) giờ **mặc định theo chế độ chọn**:

- picker chọn **một** ảnh (mặc định của `open()`, và `td-media-field`): vẫn chọn sẵn asset đầu tiên chọn được, như 0.68;
- picker **`multiple`** (album, `td-media-gallery`): mở ra **chưa chọn gì**, "Chèn" tắt tới khi người dùng chọn; từ 720px khung chi tiết vẫn xem trước ảnh đầu
  ([chi tiết](../components/media-picker.md#tự-chọn-ảnh-đầu-khi-mở--autoselectfirst-0670)). Tính theo `selection.mode`, không theo `maxItems`.

Giá trị đã đặt thắng ở cả hai chế độ (quy tắc 0.68 không đổi): chỉ boolean `false` tắt, mọi giá trị khác có mặt, kể cả `true`, bật; `null` = chưa đặt.

Việc site cần làm:

- **Bỏ `configureDefaults({ autoSelectFirst: true })`** nếu site còn dòng này từ 0.67.0 (0.68.0 từng gọi nó là "vô hại"): từ 0.72 nó **bật cả picker `multiple`**, trái với mặc định mới.
  Với picker một ảnh nó đã thừa từ 0.68.
- Muốn một picker `multiple` chọn sẵn ảnh đầu: `TdMediaPicker.open({ …, autoSelectFirst: true, selection: { mode: 'multiple' } })`, hoặc `gallery.pickerOptions = { autoSelectFirst: true }`.
- Site đã đặt `autoSelectFirst: false` ở album / gallery theo gợi ý của 0.68: dòng đó giờ thừa, vô hại, có thể bỏ.
- Test tự động của site dựa vào "picker `multiple` mở ra đã có một ảnh được chọn / 'Chèn' đang bật" phải đặt `autoSelectFirst: true` tường minh. Test dựa vào "chưa chọn gì" ở picker `multiple`
  không còn cần tắt tường minh.

## 0.71.0

**Không phá vỡ.** Hai thay đổi nhỏ, theo yêu cầu của một site (dsuite):

- **`td-media-field`: token mới `--td-media-field-frame-w`** (mặc định `100%`) là bề rộng của **riêng khung ảnh**; nhãn, nút "Đổi ảnh" / "Gỡ", gợi ý và dòng lỗi giữ bề rộng của ô
  ([chi tiết](../components/media-field.md#khung-nhỏ-trong-ô-rộng---td-media-field-frame-w-0710)). Opt-in: không đặt token thì bố cục không đổi. Site nào đã thu ô logo bằng
  `--td-media-field-w` (rồi vá nhãn / nút / lỗi bằng CSS riêng) có thể đổi sang token mới và bỏ phần vá. PHP không đổi.
- **`td-table` cuộn ngang: thông báo "không có dữ liệu" canh theo vùng đang nhìn thấy** (trước đây canh theo bề rộng cuộn nên lệch ra mép trên điện thoại). Là sửa lỗi nên không có tuỳ chọn;
  bảng không cuộn và chế độ thẻ không đổi. Nếu site đã tự vá bằng CSS cho `.td-table__empty > td-empty-state`, kiểm lại rằng bản vá không chồng với `position: sticky` mới (nên bỏ bản vá).

## 0.70.0

**Không phá vỡ.** `td-tabs` thêm số đếm có màu cạnh nhãn thẻ, hoàn toàn opt-in. Không có `count` ở mục nào thì DOM, CSS hiệu lực và hành vi giống từng byte 0.69; không token mới;
PHP không đổi (không có helper `td_tabs`).

Dùng cho dải lọc có số lượng theo mục: thêm `count` (số hoặc chuỗi) và `tone` vào mục của `tabs`, và cập nhật số bất đồng bộ bằng `setTabCount(id, count, tone?)`
([chi tiết](../components/tabs.md#số-đếm-count-tone-0700)): cập nhật tại chỗ, không dựng lại thanh, giữ focus và thẻ đang chọn; `null` xoá viên thuốc. Gán lại `tabs`
vẫn dựng lại cả thanh. Lưu ý: tên truy cập của thẻ có số thành "Nhãn, 12", nên test dựa vào tên thẻ phải tính cả phần số.

## 0.69.0

**Không phá vỡ.** Thêm biến thể `plain` cho Button (`<td-button variant="plain">`, `td_button(…, ['variant' => 'plain'])`). Không dùng thì DOM,
CSS hiệu lực và hành vi giống từng byte 0.68; biến thể khác không đổi.

Dùng khi một hành động dạng chữ nằm trong luồng chữ (dưới helper của ô nhập, cạnh một câu) mà `ghost` trông thụt vào: `plain` không có
padding ngang và không có viền nên icon / nhãn nằm đúng mép cột. Chuyển `'variant' => 'ghost'` thành `'plain'` ở những chỗ đó
([chi tiết](../components/button.md#nút-plain--hành-động-dạng-chữ-trong-dòng-chữ-0690)); ghost của toolbar giữ nguyên. Lưu ý: bảng,
modal và empty-state có danh sách variant riêng và rơi `plain` về `secondary`; `color` / `text-color` bị bỏ qua với `plain`.

## 0.68.0

**Đổi hành vi.** `autoSelectFirst` (thêm ở 0.67.0, mặc định tắt) giờ **bật mặc định**. Một picker mở ra mà không đặt option này:

- chọn sẵn asset đầu tiên chọn được của danh sách ([chi tiết](../components/media-picker.md#tự-chọn-ảnh-đầu-khi-mở--autoselectfirst-0670)),
  "Chèn" bật ngay, khung chi tiết (≥ 720px) xem trước đúng asset đó;
- **không** phát `selection-change` (lựa chọn này do code đặt); đọc selection ở `confirm` hoặc từ giá trị `open()` trả về;
- áp cả cho picker `multiple` (album, gallery: một ảnh được chọn sẵn) và cho ô `td-media-field` còn trống; ô đã có ảnh không bị đè.

Việc site cần làm:

- Muốn giữ hành vi cũ ("mở ra chưa chọn gì"): `TdMediaPicker.configureDefaults({ …, autoSelectFirst: false })` ở bootstrap (cả site), hoặc
  `open({ autoSelectFirst: false })` / `pickerOptions.autoSelectFirst = false` (một chỗ). `configureDefaults` thay cả object defaults, nên
  đặt cờ trong lời gọi hiện có của site, không gọi thêm lần thứ hai.
- Test tự động của site dựa vào "mở picker thì 'Chèn' đang tắt / selection rỗng" phải tắt tường minh như trên.
- Site đã đặt `configureDefaults({ autoSelectFirst: true })` từ 0.67.0: không còn cần dòng đó (vô hại) — **từ 0.72.0 không còn vô hại**: nó bật lại cả picker `multiple` (xem § 0.72.0).

## 0.67.0

**Không phá vỡ.** `autoSelectFirst` là option mới của `td-media-picker`, mặc định tắt: không bật thì DOM, request và hành vi giống
từng byte 0.66 ("Chèn" vẫn tắt tới khi người dùng chọn).

Bật thì picker chọn sẵn asset đầu tiên chọn được của lần tải danh sách đầu ([chi tiết](../components/media-picker.md#tự-chọn-ảnh-đầu-khi-mở--autoselectfirst-0670)):

- Chỉ lần tải đầu; ô `td-media-field` đã có ảnh (có `selection.initialIds`) không bị đè.
- Không phát `selection-change`. Code của site chỉ nghe `selection-change` để biết "đã có lựa chọn" sẽ không thấy lựa chọn chọn sẵn
  này; đọc selection ở `confirm` hoặc giá trị trả về của `open()`.
- Hộp thoại có sẵn một lựa chọn khi mở: bấm "Chèn" ngay là chèn ảnh đó.

## 0.66.0

**Không phá vỡ** — bộ sưu tập (album) trong `td-media-picker` là opt-in. Adapter không có `collections` và `open()` không truyền
`initialCollection` → DOM, request và hành vi giống từng byte 0.65 (phiên thường không có key `collectionId` ở bất kỳ request nào).

- **Việc phải làm khi nâng:** không có. Test của site so nguyên request `list` / `facets` / `upload` không đổi.
- **Muốn dùng:** thêm `adapter.collections({ query, filters, context, signal })` trả `{ items, truncated? }`; adapter nhận thêm
  `collectionId` (`null` ở cấp ngoài) ở `list`, `facets`, `upload`, `uploadFromUrl`. Xem
  [media-picker › Bộ sưu tập](../components/media-picker.md#bộ-sưu-tập-0660).
- **Đổi hành vi chỉ khi đã bật:** trong một bộ sưu tập Esc = Quay lại (không đóng picker); ô tìm được xoá khi vào và trả lại khi ra.
  Site có test bấm Esc để đóng picker trong lúc đang ở album thì phải bấm thêm một lần.

## 0.65.0

**Đổi hành vi** (adapter PHP): `Td::configure()` không truyền `assets` giờ là `'dist'`. Import map, `td_stylesheet_tag()` và
`modulePreloads()` trỏ vào `{baseUrl}/dist/…`.

- **Việc phải làm khi nâng:** copy cả `dist/` và `module-graph.json` (như mọi file trong `package.json#files`). Script vendor
  hay manifest kiểu `td-vendor-check` phải gồm chúng.
- **Thiếu `dist/td.css`:** `configure()` ném `RuntimeException` ngay, câu lỗi ghi cách sửa.
- **Giữ URL cũ:** `Td::configure($url, $dir, ['assets' => 'source'])`.
- **Không trộn:** một trang chỉ dùng một bản. Đường dẫn `…/src/…` gõ tay cạnh import map `dist` sẽ nạp mỗi class hai lần.
- **Test của site:** test so URL `td.css` / import map / preload phải thêm `/dist`.

## 0.64.0

**Đổi hành vi** (`Td::modulePreloads()`): khi thư mục kit có `module-graph.json` (có sẵn từ 0.64.0), hàm in thêm mọi module
mà các tên được nêu import tĩnh, sắp theo đường dẫn và đứng sau các tên đó. Chữ ký hàm giữ nguyên, các tên được nêu vẫn đứng
đầu theo thứ tự gọi. Test so nguyên chuỗi output phải cập nhật; muốn giữ output cũ thì đừng copy `module-graph.json`.

**Thêm (opt-in):** bản minify `dist/` và `Td::configure(…, ['assets' => 'dist'])`. Mặc định `'source'` nên URL không đổi.
Bật `dist` thì:

- copy cả `dist/` và `module-graph.json`;
- **không trộn** URL `…/src/…` với `…/dist/src/…` trên một trang, vì mỗi class sẽ bị nạp hai lần.

Xem [Cài đặt › Bản minify](../getting-started/installation.md#bản-minify-dist-0640).

## 0.63.0

**Mức: không phá vỡ (thêm tính năng opt-in).**

- Không có `editable`: markup, hành vi, form value, sự kiện như 0.62.
- `editable` (picker): `input.td-dtp__input[role=combobox]` + `button.td-dtp__trigger.td-dtp__trigger--icon` (vẫn là thứ mở lịch —
  test bấm `.td-dtp__trigger` chạy như cũ); `aria-invalid` / `aria-required` / mô tả lỗi nằm trên input. Range: `input.td-dtr__input
  [data-side="start|end"]` + `button.td-dtr__trigger.td-dtr__trigger--icon`. Selector lịch `.td-cal [data-date]`,
  `[data-action="confirm"]` không đổi.
- `TdDatetimePicker.messages.incomplete` (datetime) → "Vui lòng nhập đầy đủ ngày và giờ"; mode `date` dùng key mới `incompleteDate`.
- `td-datetime-range` với một bên không tồn tại (31/02) mở lịch như bên trống.

---

## 0.62.0

**Mức: đổi giao diện (không cần đổi markup / attribute / handler).**

- **`td-alert`**: không còn vạch màu bên trái (`border-inline-start` 4px); viền 1px bốn cạnh, icon nằm trong ô vuông bo góc tô nhạt,
  alert cao thêm ~5px. Token `--td-alert-{info,success,warning,danger}-accent` và `--td-alert-accent-width` **không còn tác dụng**
  (vẫn khai báo, site đặt cũng không lỗi). Token mới: `--td-alert-pad-y|pad-x|icon-box|icon-radius|tile-mix`, `--td-alert-{v}-tile`.
- **`td-hovercard`** khi tải `url`: `.td-hovercard__spinner` bị gỡ; trạng thái tải là `.td-hovercard__status--skeleton` chứa
  `.td-hovercard__skeleton`; card có `aria-busy="true"` khi đang tải.
- **`td-media-picker`**: hộp thoại có chuyển động mở / đóng như `td-modal`. Test đo kích thước / vị trí ngay khi `data-state="open"`
  có thể đọc giá trị giữa chuyển động (ví dụ `scale(0.95)`) — chờ `transform` về `none` hoặc bật `prefers-reduced-motion`.
- **`td-scroll-top`**: thêm `color` / `text-color` (không phá vỡ); nút có màu hover mới trong cổng hover.

---

## 0.61.0

**Mức: đổi giao diện + tương tác (không cần đổi markup / attribute / handler); hộp thoại `datetime` đổi luồng.** Thẻ,
attribute, định dạng giá trị, hai mục form `name[start]` / `name[end]`, `change` `{ value, dbValue, preset }`, method, helper PHP
(`td_datetime_range`, `td_datetime_picker`) và hợp đồng SSR (`datetime-range@1`, `datetime-picker@2`) **giữ nguyên**.

- **`<td-datetime-range>` dùng lịch** ([datetime-range § Hộp thoại](../components/datetime-range.md#hộp-thoại)): MỘT lưới cho cả
  hai mốc — bấm 1 = Từ, bấm 2 = Đến, tô khoảng, xem trước khi di chuột / focus; ngày thứ hai **sớm hơn** Từ bắt đầu khoảng mới
  (không còn lỗi thứ tự trong hộp ở `mode="date"`). Không còn ba ô số gõ ngày / tháng / năm; bánh xe không còn cuộn từ 00 khi mở.
  `max-days` ở `mode="date"`: ô vượt giới hạn **mờ nhưng vẫn bấm được** (bấm = bắt đầu khoảng mới), ghi chú "Tối đa N ngày".
- **Hộp thoại `datetime` là HAI BƯỚC** (cả `<td-datetime-picker mode="datetime">` và `<td-datetime-range mode="datetime">`):
  bước 1 chọn **ngày** (bấm ngày **không** ghi giá trị), bước 2 chọn **giờ** rồi bấm **"Chọn"** — "Chọn" chỉ có ở bước 2 (riêng range:
  khi bản nháp hoàn toàn rỗng sau "Xoá", "Chọn" hiện ở bước 1 và ghi khoảng rỗng — bỏ bộ lọc). "‹" hoặc Backspace quay lại bước 1.
  Range `datetime`: Từ (ngày → giờ) → "Tiếp: Đến" → Đến (ngày → giờ) → "Chọn". Mỗi bước vừa màn hình, không cuộn (đã sửa lỗi cuộn
  hai tầng của bottom sheet 0.60). **Test tự động** bấm một ngày rồi bấm "Chọn" ngay ở `datetime` phải thêm một thao tác.
- **Chân bottom sheet**: nút hành động của picker (`Hôm nay` / `Bây giờ` / `Chọn`) và của range (`Đóng` / `Xoá` / `Chọn`) nằm ở **chân
  TdModal** (không cuộn, không đè nội dung), mang `data-action`. Popover desktop giữ hàng nút nội bộ cùng `data-action`.
- **Selector bị gỡ** — test bám chúng hỏng, và `toHaveCount(0)` trên chúng nay luôn đúng (xanh giả): `.td-dtp-panel*`,
  `.td-dtr-panel__side|sides|legend`, `[data-part="day|month|year"]` trong hộp range. **Selector ổn định** mới: `.td-cal [data-date]`,
  `data-range="start|end|single|in"`, `.td-dtr-panel[data-step]` / `.td-dtp-pop[data-step]`, `.td-dtr-panel__tab[data-side]`,
  `[data-action="today|now|confirm|clear|close|back|next"]`; `.td-dtr-panel__preset` / `__open-end` / `__switch` / `__tab` / `__error` /
  `__status` giữ nguyên. Chọn một khoảng bằng test: bấm hai `[data-date]` rồi `[data-action="confirm"]`.
- **Nhãn mới** (`TdDatetimeRange.labels`): `rangeStart|rangeEnd|rangeSingle|rangeIn|overLimit|maxDaysNote|startChosen|endChosen|rangeChosen|restarted|sideChosen|editing|now`
  và các khoá lịch (`prevMonth`, `weekdaysShort`, `timeBack`, `timeHeading`, `timeFor`…, cũng thêm vào `TdDatetimePicker.labels`). Nhãn
  `date|day|month|year` của range không còn hiện (vẫn khai báo).
- Không token theme mới; `--td-cal-range-bg` / `--td-cal-preview-bg` là bí danh của token có sẵn.

---

## 0.60.0

**Mức: đổi giao diện + tương tác (không cần đổi markup / attribute / handler), đổi hành vi (hết cửa sổ năm 2000–2099),
đổi hợp đồng SSR (`datetime-picker@2`).** Thẻ, attribute, định dạng giá trị, `change` `{ value, dbValue }`, method, form và
helper PHP (`td_date`, `td_datetime_picker`) **giữ nguyên**: site không phải sửa code để tiếp tục chạy.

- **Giao diện + tương tác của hộp chọn ngày đổi hoàn toàn** ([datetime-picker § 10](../components/datetime-picker.md#10-lịch-0600)):
  lưới tháng bắt đầu Thứ Hai thay cho ba ô số gõ tay; popover neo vào ô ≥ 720px (không còn là một TdModal), bottom sheet
  < 720px. Người dùng không còn gõ ngày trong picker.
- **`mode="date"` / `month` / `year`: chọn là ghi ngay** — một lần bấm ghi giá trị, phát `change`, đóng; **không còn nút
  "Chọn" / "Đóng"**. `mode="datetime"` giữ "Chọn". Site nào mở hộp xác nhận riêng trong `change` nên xem lại (event tới sớm
  hơn một bước). Chọn lại đúng ngày đang có thì đóng, không `change`.
- **Cửa sổ năm 2000–2099 bị gỡ** (`<td-datetime-picker>` và `<td-datetime-range>`): không có `min` / `max` thì mọi ngày có thật
  (năm 1–9999, luôn 4 chữ số) hợp lệ. Giá trị trước đây `badInput` (ví dụ `15/03/1999`) nay hợp lệ **và được gửi đi dạng đã
  định dạng**. Site dựa vào cửa sổ ngầm để chặn dữ liệu → đặt `min="2000-01-01" max="2099-12-31"` tường minh; server luôn
  phải tự kiểm. Site đã lách bằng `min="1970-01-01"` có thể bỏ.
- **PHP**: `td_datetime_picker()` / `td_date()` không còn bỏ giá trị ngoài 2000–2099 và không còn `E_USER_WARNING` tương ứng; ô
  native không còn `min` ngầm — `max` là của site, không có thì `9999-12-31` (giới hạn biểu diễn của kit).
- **SSR `datetime-picker@2`**: JS 0.60 nhận tại chỗ cả `@1` (PHP ≤ 0.59, trong lúc nâng cấp dần) lẫn `@2`. JS < 0.60 gặp `@2`
  thì render lại an toàn (giữ giá trị đang có trong ô native) và vẫn coi năm ngoài 2000–2099 là không hợp lệ cho tới khi cache
  JS hết hạn — triển khai JS và PHP cùng bản. `datetime-range@1` không đổi.
- **DOM riêng tư của lịch đổi** — test tự động (Playwright, Cypress…) bám selector cũ sẽ hỏng, và có loại **xanh giả**:
  `.td-dtp-panel`, `.td-dtp-panel__input`, `[data-part="day|month|year"]`, `.td-dtp-panel__preview` không còn trong picker (`<td-datetime-range>` cũng đã gỡ ở 0.61); lịch ≥ 720px không còn là `.td-modal`; khẳng định `.td-dtp-panel` `toHaveCount(0)` nay
  luôn đúng. Dùng selector ổn định mới (`[data-date]`, `[data-month]`, `[data-year]`, `[data-pick]`, `[data-dir]`,
  `[data-action]`, hoặc `getByRole('gridcell', …)`) — bảng + công thức chọn 15/03/1999 ở
  [datetime-picker § 10](../components/datetime-picker.md#10-lịch-0600).
- **Bánh xe giờ / phút** không còn cuộn từ 00 khi mở (căn ngay). `<td-datetime-range>` cũng căn ngay từ 0.61.
- **Nhãn**: `labels.day|month|year|date|dateMonth|dateYear|close` và `messages.incomplete*` không còn hiện trong picker (vẫn khai
  báo). Thêm các khoá lịch (`prevMonth`, `weekdaysShort`, `weekdaysLong`, `heading`…). `weekdaysShort` / `weekdaysLong` phải là
  mảng 7 chuỗi (Thứ Hai trước).
- **Token mới** `--td-cal-*` (trỏ tới token theme có sẵn; `ALGORITHM_VERSION` của bộ sinh palette không đổi).
- **0.61.0**: `<td-datetime-range>` chuyển sang lịch và `.td-dtp-panel*` bị gỡ — xem [§ 0.61.0](#0610).

## Các bản cũ hơn (0.59.2 trở xuống)

Chi tiết từng bản cũ nằm ở ba trang theo khoảng phiên bản (bảng tóm tắt ở đầu trang này trỏ thẳng tới từng bản):

- [0.59.2 → 0.36.0](breaking-changes-0.36-0.59.md)
- [0.35.0 → 0.15.0](breaking-changes-0.15-0.35.md)
- [0.14.4 → 0.4.0 và trước 0.4](breaking-changes-0.4-0.14.md)


<a id="0592"></a><a id="0591"></a><a id="0590"></a><a id="0580"></a><a id="0572"></a><a id="0571"></a><a id="0570"></a><a id="0560"></a><a id="0550"></a><a id="0540"></a><a id="0531"></a><a id="0520"></a><a id="0490"></a><a id="0460"></a><a id="0421"></a><a id="0420"></a><a id="0410"></a><a id="0390"></a><a id="0370"></a><a id="0362"></a><a id="0361"></a><a id="0360"></a><a id="màu-ngữ-nghĩa-đặc-badge-viền-alert-vạch-mép-tab-nút-thao-tác"></a><a id="toast-6-vị-trí-dom-root--lane--chồng"></a><a id="otp-ô-giữ-hình---td-otp-cell-h-hết-tác-dụng-ở-chế-độ-element"></a><a id="ô-tick-chung-td-check"></a><a id="media-picker-dưới-1024px-modal-gọn-dưới-720px-phím-tắt-lưới"></a><a id="hàng-option-trong-popup-kiểu-dcms2-đổi-hình"></a><a id="lightbox-trên-điện-thoại-drawer-datetime-sheet"></a>
→ Chuyển sang [Thay đổi phá vỡ: 0.59.2 → 0.36.0](breaking-changes-0.36-0.59.md#breaking-changes-0-36-0-59).

<a id="0350"></a><a id="0340"></a><a id="0330"></a><a id="0320"></a><a id="0310"></a><a id="0300"></a><a id="0290"></a><a id="0280"></a><a id="0270"></a><a id="0261"></a><a id="0260"></a><a id="0250"></a><a id="0240"></a><a id="0230"></a><a id="0221"></a><a id="0220"></a><a id="0211"></a><a id="0210"></a><a id="0200"></a><a id="0190"></a><a id="0180"></a><a id="0170"></a><a id="0160"></a><a id="0151"></a><a id="0150"></a>
→ Chuyển sang [Thay đổi phá vỡ: 0.35.0 → 0.15.0](breaking-changes-0.15-0.35.md#breaking-changes-0-15-0-35).

<a id="0144"></a><a id="0143"></a><a id="0142"></a><a id="0141"></a><a id="0140"></a><a id="0130"></a><a id="0120"></a><a id="0110"></a><a id="0100"></a><a id="090"></a><a id="080"></a><a id="070"></a><a id="060"></a><a id="050"></a><a id="041"></a><a id="040"></a><a id="trước-04-tham-khảo"></a>
→ Chuyển sang [Thay đổi phá vỡ: 0.14.4 → 0.4.0 và trước 0.4](breaking-changes-0.4-0.14.md#breaking-changes-0-4-0-14).

## Xem thêm

- [README.md](README.md) — quy trình nâng cấp, rollback, checklist.
- [class-map.md](class-map.md) — class cũ → class BEM hiện tại.
- [theming.md](../customization/theming.md) — token `--td-*` và cách ghi đè.
- [accessibility.md](../guides/accessibility.md) — lý do của các đánh đổi tương phản (viền mềm, nút disabled).
