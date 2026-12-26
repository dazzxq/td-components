[Tài liệu](../README.md) › Components

# Danh sách component

Mỗi component có một trang riêng theo cùng một khuôn: ví dụ nhanh → cách dùng → attribute → property & method →
event → hook → token CSS → cấu trúc DOM → bàn phím & trợ năng → bảo mật → lưu ý.

Có hai kiểu component:

- **Custom element** (thẻ HTML, ví dụ `<td-button>`): import module là thẻ được đăng ký, sau đó dùng thẳng trong HTML.
- **API JS tĩnh** (ví dụ `TdToast.success(…)`, `TdModal.show(…)`): gọi từ JavaScript, kit tự tạo DOM khi cần. Không
  có thẻ HTML riêng.

"Form-associated" = gửi được trong `<form>` như control gốc của trình duyệt (có `name`, vào `FormData`, hỗ trợ
`required`, reset theo form…). Xem [hướng dẫn Form](../guides/forms.md).

Mọi import đều theo dạng `@dazzxq/td-components/<tên>` (xem [Cài đặt](../getting-started/installation.md)). Luôn
nạp `td.css` một lần cho cả trang (hoặc chỉ CSS của component dùng trên trang: [CSS theo component](../guides/css-per-component.md)).

**Render phía server (SSR) từ PHP:** dùng [adapter PHP](../guides/php-adapter.md) `php/td.php` ship kèm gói; danh sách helper `td_*` đầy đủ ở [Adapter PHP › Bảng hàm](../guides/php-adapter.md#bảng-hàm). Helper in đúng markup của component (control native, chạy không cần JS). Component không có helper PHP (menu, table, pagination, trigger
lightbox, hovercard, drawer, repeater, sortable…) có mẫu markup ngay trong trang của nó (mục cấu trúc DOM / SSR).

## Form

| Component | Dạng | Import | Form-associated | Dùng để |
|---|---|---|---|---|
| [Button](button.md) | `<td-button>` | `/button` (+ `/button-busy` cho helper `setButtonBusy` / `runWithButton` / `setButtonLabel`) | không (nhưng `type="submit"` gửi form cha) | Nút bấm: 6 biến thể màu đặc + ghost + plain, loading, icon, `run(asyncFn)` chống bấm đúp |
| [Action button](action-button.md) | `<td-action-button>` | `/action-button` | không | (0.36.0) Nút thao tác vuông chỉ icon như dcms2 `ActionButtons`: preset (sửa / xem / xoá / gửi…), tooltip = nhãn, tone và cỡ, `registerPreset()`; PHP `td_action_button` |
| [Input field](input-field.md) | `<td-input-field>` | `/input-field` (+ `/field-error` cho `setFieldError` / `setFieldNote` trên field PHP không host) | có | Ô nhập text/số/email/mật khẩu/textarea, label, ghi chú, lỗi, đếm ký tự, tự giãn |
| [Checkbox](checkbox.md) | `<td-checkbox>` | `/checkbox` | có | Ô chọn (tròn), trạng thái lỗi |
| [Toggle](toggle.md) | `<td-toggle>` | `/toggle` | có | Công tắc bật/tắt, `commit()` lạc quan có trạng thái chờ; `tone` (success / warning, không chỉ bằng màu) + `locked` (khoá, vẫn gửi form) từ 0.52.0 |
| [Slider](slider.md) | `<td-slider>` | `/slider` | có | Thanh kéo chọn giá trị số |
| [Dropdown](dropdown.md) | `<td-dropdown>` | `/dropdown` | có | Chọn **một** giá trị, tìm kiếm (combobox); nâng cấp tại chỗ `<select>` con (progressive enhancement, `<select multiple>` giữ native) |
| [Datetime picker](datetime-picker.md) | `<td-datetime-picker>` | `/datetime-picker` | có | Lịch lưới tháng (popover / bottom sheet, từ 0.60.0; bánh xe chỉ ở màn giờ của mode `datetime`), mode `datetime` / `date` / `month` / `year`, `min`/`max`; PHP `td_datetime_picker` / `td_date` (0.56.0) |
| [Datetime range](datetime-range.md) | `<td-datetime-range>` | `/datetime-range` | có (hai mục `name[start]` / `name[end]`) | Khoảng "Từ – Đến" (ngày hoặc ngày-giờ) + chọn nhanh Hôm nay / 7 ngày / 30 ngày / Tháng này (callback), kiểm thứ tự / `max-days` / `required` theo mốc; PHP `td_datetime_range` (0.40.0) |
| [Color picker](color-picker.md) | `<td-color-picker>` | `/color-picker` | có (một mục `#rrggbb` hoặc rỗng) | Ô chọn màu cho form cài đặt: gõ / dán mã (`#ABC`, `rgb()`, `oklch()`…), preset của site, vùng bão hoà × độ sáng + thanh sắc độ, lấy màu trên màn hình (Chromium), tương phản trắng / đen tuỳ chọn; PHP `td_color_picker` + `td_color_value` chuẩn hoá phía server (0.48.0) |
| [Color panel](color-panel.md) | `<td-color-panel>` | `/color-panel` | không | Lưới màu preset + "Xoá màu" để đặt trong popover của site (vd. thanh công cụ trình soạn thảo); sự kiện `pick` (0.136) |
| [Icon picker](icon-picker.md) | `<td-icon-picker>` | `/icon-picker` | có (một mục: tên icon canonical hoặc rỗng) | Ô chọn một icon đã đăng ký (icon core + icon site) cho form cài đặt: popup lưới, tìm không dấu bằng tên / nhãn / từ khoá; PHP `td_icon_picker` + `td_icon_value` chuẩn hoá phía server (0.94.0) |
| [Chip input](chip-input.md) | `<td-chip-input>` | `/chip-input` | có | Nhập nhiều thẻ (tag), gợi ý từ server, tạo mới |
| [Tree](tree.md) | `<td-tree>` | `/tree` | có | Cây phân cấp (WAI-ARIA tree): không chọn / chọn một / chọn nhiều (độc lập hoặc `cascade` ba trạng thái), nút khoá vẫn gửi, nhánh tải chậm, lọc |
| [Tree select](tree-select.md) | `<td-tree-select>` | `/tree-select` | có | Chọn một / nhiều nút của cây trong ô gọn (combobox + popup cây): danh mục cha, chuyên mục; nâng cấp `<select>` con; PHP `td_tree_select` |
| [Number input](number-input.md) | `<td-number-input>` | `/number-input` | có | Ô nhập số / tiền: hiện có dấu phân cách nghìn, gửi số sạch, hậu tố `₫` / `%`, `min` / `max` / `step`, `stepper` (0.49.0); PHP `td_number_input` |
| [Choice group](choice-group.md) | `<td-choice-group>` | `/choice-group` | có (một mục; chưa chọn → không có mục) | Chọn một trong N: nút, ô màu, thanh `segmented` (0.52.0) hoặc ô icon `tiles` (0.87.0); radio native, chạy không JS; PHP `td_choice_group` (0.49.0) |
| [Hint](hint.md) | `helper-text` + `<td-hint>` | `/hint` | không | 0.54.0: gợi ý dưới control — `helper-text` / `setHelper()` trên **mọi** form control (ẩn khi có lỗi), `<td-hint>` con cho link / `<code>`, `<td-hint for>` cho control của site; PHP `helper_text` + `td_hint()` |
| [Repeater](repeater.md) | `<td-repeater>` | `/repeater` | không (field trong dòng tự gửi) | Danh sách dòng động (thêm / xoá / sắp xếp bằng nút ↑ ↓ ×, `sortable`: kéo thả + bàn phím) từ `<template>` của app: "Hộp gồm", FAQ, quyền lợi; `min-rows` / `max-rows`; app tự đặt `name` qua `rows-change` |
| [Rich text](rich-text.md) | `<td-rich-text>` | `/rich-text` (không có trong barrel gốc) | có (một chuỗi HTML chuẩn) | (0.88.0) Ô soạn văn bản có định dạng nhỏ (preset `comment`: đậm, nghiêng, gạch chân, gạch ngang, liên kết) trên ProseMirror đóng gói sẵn; HTML ra đã lọc theo allowlist, server lọc lại bằng `php/td-rich-text-policy.php` |
| [Password meter](password-meter.md) | `<td-password-meter>` | `/password-meter` | không | Đo độ mạnh mật khẩu tại chỗ: thanh 4 mức, nhãn đọc được, checklist điều kiện, hook `score` |
| [OTP input](otp-input.md) | `<td-otp-input>` | `/otp-input` | có | Nhập mã một lần (2FA, xác thực lại), mặc định 6 chữ số, cấu hình độ dài 1–10 và bộ ký tự: một input thật, dán / tự điền từ SMS; PHP `td_otp_input` |
| [Scan input](scan-input.md) | `<td-scan-input>` | `/scan-input` | có (đơn hoặc `multiple`; khuôn ở trang component) | Ô cho máy quét mã vạch kiểu bàn phím: nhận ra một lần quét, `validate` của app, danh sách nhiều mã; PHP `td_scan_input` (0.38.0) |
| [Check matrix](check-matrix.md) | `<td-check-matrix>` | `/check-matrix` | có (đủ tập, nhóm theo cột; khuôn `FormData` ở trang component) | (0.47.0) Lưới checkbox hàng × cột (quyền × vai trò), chọn cả hàng / cột / nhóm; PHP `td_check_matrix` (form không JS) |
| [Media field](media-field.md) | `<td-media-field>` | `/media-field` | có (xem trang component) | Ô chọn **một** ảnh / video / file từ thư viện media: xem trước, bấm khung để chọn / đổi, gỡ, cắt ảnh (`croppable`); PHP `td_media_field` |
| [Media gallery](media-gallery.md) | `<td-media-gallery>` | `/media-gallery` | có (danh sách; khuôn `FormData` ở trang component) | (0.43.0) **Danh sách** ảnh có thứ tự: thêm nhiều qua picker, gỡ, sắp lại, alt + cắt theo từng ảnh, `min` / `max`; fail closed không xoá; PHP `td_media_gallery` |
| [Cropper](cropper.md) | `<td-cropper>` + `TdCropper.openDialog()` | `/cropper` | không (giá trị form ở media field) | Khung cắt ảnh theo preset / tỉ lệ khoá + điểm trọng tâm; **chỉ xuất toạ độ** (chuẩn hoá 0..1 + pixel khi biết kích thước gốc), không tạo file, không canvas; zoom bàn phím / lăn chuột / pinch (0.35.0) |
| [Dropzone](dropzone.md) | `<td-dropzone>` | `/dropzone` | có (gửi file qua `FormData`) | Chọn / kéo thả file: lọc `accept` / `max-size` / `max-files`, danh sách + xoá, hook `upload` có tiến độ từng file, thumbnail ảnh, tối ưu ảnh trước khi upload (`imageResize`, 0.90.0) |
| [Form validation](form-validation.md) | `TdFormValidation` + `trackFormDirty()` | `/form-validation` | — | Kiểm tra form: ràng buộc gốc + rule riêng + lỗi từ server, tóm tắt lỗi; theo dõi thay đổi chưa lưu (0.44.0) |

## Lớp nổi & phản hồi

| Component | Dạng | Import | Dùng để |
|---|---|---|---|
| [Modal](modal.md) | `TdModal` (+ `TdModalStackManager`) | `/modal`, `/modal-stack` | Hộp thoại, xác nhận, footer có hành động bất đồng bộ, nhiều modal chồng nhau |
| [Drawer](drawer.md) | `<td-drawer>` + `TdDrawer.open()` | `/drawer` | Panel trượt từ cạnh màn hình (bộ lọc, sửa nhanh, chi tiết), chặn trang như modal; khai báo trong HTML hoặc mở từ JS |
| [Media picker](media-picker.md) | `TdMediaPicker.open()` + `<td-media-picker>` | `/media-picker` | Thư viện media full viewport kiểu dcms2: tìm, facet gọn, phân trang (cursor / số trang), card, chi tiết inline (sửa thông tin, tải về, copy link, xoá có kiểm usage ở server), dialog tải lên file / URL — dữ liệu qua **adapter** của site |
| [Toast](toast.md) | `TdToast` | `/toast` | Thông báo ngắn góc màn hình (thành công/lỗi/cảnh báo/thông tin) |
| [Tooltip](tooltip.md) | `data-tooltip` + `TdTooltip` | `/tooltip` | Chú thích khi rê chuột/focus (giao diện + hành vi dwp) |
| [Loading](loading.md) | `TdLoading`, `TdLoadingSpinner` | `/loading` | Màn chờ toàn trang, spinner nội tuyến |
| [Menu](menu.md) | `TdMenu` | `/menu` | Menu thả xuống (menu button), registry option cho plugin |
| [Hovercard](hovercard.md) | `TdHovercard` | `/hovercard` | Thẻ thông tin khi rê/focus (HTML tự do, template, URL cùng origin) |
| [Lightbox](lightbox.md) | `TdLightbox` | `/lightbox` | Xem ảnh/video toàn màn hình, gallery, panel thông tin, cử chỉ |
| [Progress](progress.md) | `<td-progress>` | `/progress` | Thanh tiến độ (có/không xác định), 4 màu, 2 cỡ, `role="progressbar"` |
| [Scroll to top](scroll-top.md) | `<td-scroll-top>` | `/scroll-top` | Nút tròn nền đặc "lên đầu trang" cố định góc, hiện khi cuộn quá ngưỡng, trả focus về nội dung chính |
| [Alert](alert.md) | `<td-alert>` + khối CSS `.td-alert` | `/alert` | Khối thông báo tĩnh trong trang (info/success/warning/danger), tiêu đề, nút đóng; markup SSR (`td_alert`) có dáng không cần JS, JS nâng cấp tại chỗ |

## Hiển thị

| Component | Dạng | Import | Dùng để |
|---|---|---|---|
| [Table](table.md) | `<td-table>` | `/table` | Bảng dữ liệu: sắp xếp, header dính, cập nhật tại chỗ; chọn dòng (0.37); bộ lọc ngoài + `controlled` + `setState` cho đồng bộ URL, ẩn / hiện cột (0.39) |
| [Filter chips](filter-chips.md) | `<td-filter-chips>` | `/filter-chips` | Chip bộ lọc đang áp dụng ("Trạng thái: Đang bán ×"), "Xoá tất cả", chip cố định, × là link cho trang PHP / không JS, một hàng cuộn khi hẹp; `filter-remove` / `filter-clear` huỷ được; PHP `td_filter_chips` (0.39) |
| [Steps](steps.md) | `<td-steps>` | `/steps` | Tiến trình nhiều bước (wizard, import): xong / hiện tại / lỗi / chưa tới, ngang / dọc, tự gọn khi hẹp, bấm quay lại (`step-select` — kit không tự đổi bước); PHP `td_steps` (0.45) |
| [Timeline](timeline.md) | `<td-timeline>` | `/timeline` | Dòng sự kiện nhóm theo ngày (múi giờ IANA, "Hôm nay" / "Hôm qua"), icon, tông, người làm, chi tiết `<details>` (tải lười), "Xem thêm"; thời điểm phải có múi giờ; PHP `td_timeline` (0.45) |
| [Diff](diff.md) | `<td-diff>` | `/diff` | So sánh trước / sau theo trường cho màn audit log: Thêm / Xoá / Đổi bằng chữ, `[ĐÃ ẨN]`, mảng quyền so như tập (+ / −), giá trị dài thu gọn, JSON view tuỳ chọn, inline khi hẹp; chỉ hiển thị (server che dữ liệu); PHP `td_diff` / `td_diff_snapshots` (0.46) |
| [Rating](rating.md) | `<td-rating>` | `/rating` | Đánh giá sao **chỉ đọc**: số lẻ (nửa sao / tô đúng tỉ lệ), tên đọc bằng chữ "4,3 trên 5 sao", số lượt "(1.234 đánh giá)", "Chưa có đánh giá"; PHP `td_rating` chạy không JS (0.50) |
| [Carousel](carousel.md) | `<td-carousel>` | `/carousel` | Dải cuộn ngang native + scroll-snap: nút trước / sau, chấm, bộ đếm, số slide mỗi khung theo container query (token); không JS vẫn cuộn được; **không autoplay / loop / drag**; PHP `td_carousel` giữ chỗ (không CLS) (0.50) |
| [Tabs](tabs.md) | `<td-tabs>` | `/tabs` | Tab (chuẩn APG, kích hoạt thủ công); số đếm có màu cạnh nhãn, cập nhật tại chỗ bằng `setTabCount` (0.70.0); số đếm dạng chấm `countStyle: 'dot'`; PHP `td_tabs` |
| [Pagination](pagination.md) | `<td-pagination>` | `/pagination` | Phân trang |
| [Empty state](empty-state.md) | `<td-empty-state>` | `/empty-state` | Màn "chưa có dữ liệu" có hành động |
| [Media grid](media-grid.md) | `<td-media-grid>` | `/media-grid` | Lưới ảnh chọn được: nâng cấp markup site/PHP, tick khi rê/focus, chế độ chọn, Shift chọn dải, Space/Enter/Esc, `select-change` / `activate` / `item-remove`; nhóm nhiều lưới `selection-group` (0.95) |
| [Selection bar](selection-bar.md) | `<td-selection-bar>` | `/selection-bar` | Thanh thao tác hàng loạt dính đáy cho một hoặc nhiều media grid: tổng đã chọn, × bỏ chọn, nút thao tác của site (ghost, danger), hẹp thì chỉ icon + "…", `selection-action` rồi tự bỏ chọn (giữ bằng `preventDefault()`) (0.95) |
| [Page actions](page-actions.md) | `<td-page-actions>` | `/page-actions` | Nhóm nút cạnh tiêu đề trang: chật thì nút phụ tự vào "…" (nút chính luôn hiện); nút trong "…" bấm vẫn chạy đúng nút gốc (0.96) |
| [Toolbar](toolbar.md) | `<td-toolbar>` | `/toolbar` | Thanh công cụ quanh nút của site: `role=toolbar`, một điểm Tab + ←/→/Home/End, chật thì xuống dòng (chưa có menu tràn), nhóm / vạch ngăn, nút bật/tắt (site giữ `aria-pressed`) (0.133) |
| [Badge](badge.md) | class CSS `.td-badge` | `./badge` (helper `tdBadge`, 0.164.0) | Nhãn trạng thái dạng viên thuốc, viền, con dấu (`--stamp`); thuần CSS, PHP `td_badge`, JS `tdBadge` |
| [Avatar](avatar.md) | class CSS `.td-avatar` | `./avatar` (helper `tdAvatar`) | Ảnh đại diện tròn / ô chữ cái đầu (0.105.0); thuần CSS, PHP `td_avatar` |
| [Setting row](setting-row.md) | class CSS `.td-setting-row` + `bindSettingRows` | `/setting-row` (binder; bố cục chỉ cần `td.css`) | (0.145.0) Hàng cài đặt full-width: nhãn + gợi ý trái, control phải; màn hẹp control hẹp ở lại phải, control rộng xuống dưới (tự nhận); dòng con khoá / mờ theo công tắc cha; PHP `td_setting_row` |
| [Card](card.md) | class CSS `.td-card` | — (chỉ `td.css`) | Card ảnh bìa, cả card là một link (`<a class="td-card">`), bare hoặc `--surface`, badge đè ảnh, ô giữ chỗ; thuần CSS, PHP `td_card` |
| [Sortable](sortable.md) | `<td-sortable>` | `/sortable` | Sắp thứ tự danh sách / lưới của app bằng kéo tay nắm **và** bàn phím (Space nhấc, mũi tên, Space thả, Escape huỷ), chạm-để-chuyển, thông báo cho trình đọc màn hình, `order-change` khi thả; công thức lưới ảnh với media grid |
| [Masked value](masked-value.md) | `<td-masked-value>` | `/masked-value` | Giá trị nhạy cảm bị che (`09xx xxx 123`) + nút "Hiện": gọi hook async của app (quyền / 2FA / audit), tự che lại sau N giây, không giữ giá trị trong DOM / event; PHP `td_masked_value` |
| [Copy](copy.md) | `<td-copy>` | `/copy` | Nút icon chép một giá trị (mã, ID, đường dẫn) vào clipboard, phản hồi bằng icon + thông báo cho trình đọc màn hình; PHP `td_copy` |
| [Skeleton](loading.md#skeleton-khối-giữ-chỗ-thuần-css) | class CSS `.td-skeleton` | — (chỉ `td.css`) | Khối giữ chỗ có ánh sáng lướt (dòng chữ, avatar, khung ảnh) trong lúc tải; thuần CSS |
| [Icons](icons.md) | `<td-icon>`, `tdIcon()`, `fillIconSlots()` | `/icons`, `/icon-element` (hoặc barrel) | Bộ icon (Lucide) + đăng ký icon riêng; PHP: `td_icon()` |

## Nền tảng

| Trang | Import | Dùng để |
|---|---|---|
| [Base element](base-element.md) | `/base`, `/form-element`, `/sample` | Tự viết component mới theo cùng chuẩn (vòng đời, escape, form, lỗi) |
| [Tiện ích](utilities.md) | `/dom-utils`, `/datetime`, `/form-validation`, `/breakpoints`, `/external-overlay`, `/theme`… (bảng subpath ở trang Tiện ích) | Hàm tiện ích dùng chung được export; danh sách subpath và phần re-export từ barrel: [Tiện ích](utilities.md#import-từ-barrel) |
| [Thumb loader](thumb-loader.md) | `/thumb-loader` (cũng có trong barrel) | 0.111.0: tải thumbnail có nhịp theo luật WAF của CDN, thử lại, lùi khi bị chặn, không icon vỡ |

## Import tất cả một lần

```js
import '@dazzxq/td-components';   // đăng ký mọi custom element + export mọi API (TdToast, TdModal…)
import { TdToast, tdIcon, fillIconSlots, debounce } from '@dazzxq/td-components'; // class, hàm icon, dom-utils
```

Tiện khi thử nhanh, nhưng tải toàn bộ kit. Ở site thật nên import từng component cần dùng — xem
[Cài đặt](../getting-started/installation.md).
