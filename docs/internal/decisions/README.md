[Tài liệu nội bộ](../README.md) › Decisions (ADR)

# Decisions (ADR)

Mục lục ADR: một dòng / ADR (số, tóm tắt một câu, trạng thái); nội dung nằm ở file ADR. Khuôn, luật bất biến sau Accepted
và cách đổi quyết định: [docs-standard.md](../docs-standard.md#adr).

| # | Quyết định | Status |
|---|---|---|
| [0001](0001-web-components-no-shadow-dom.md) | Web Components, không Shadow DOM | Accepted |
| [0002](0002-tailwind-v4-peer.md) | Tailwind v4 là peerDependency | Superseded by 0008 |
| [0003](0003-elementinternals-form-association.md) | Form association bằng ElementInternals | Accepted |
| [0004](0004-toggle-uncontrolled-default.md) | td-toggle mặc định uncontrolled | Accepted |
| [0005](0005-csp-strict-cssom-adopted-sheets.md) | CSP strict: CSSOM + constructable stylesheet | Accepted (thu hẹp bởi 0008) |
| [0006](0006-modal-no-backdrop-close.md) | td-modal không đóng khi click backdrop | Accepted |
| [0007](0007-td-canonical-over-dcms.md) | td là thư viện chuẩn; dcms2 đứng độc lập | Accepted |
| [0008](0008-drop-tailwind-token-css.md) | Bỏ Tailwind khỏi component → CSS token phân lớp (`td.css`) | Accepted 2026-09-27 — done 0.11.0 |
| [0009](0009-td-lightbox-hooks.md) | td-lightbox: port clean-room lõi lightbox của dwp, mở rộng bằng hook | Accepted 2026-09-27 |
| [0010](0010-icon-registry.md) | Icon registry: render icon theo tên, dữ liệu Lucide, không hardcode SVG | Accepted 2026-09-27 |
| [0011](0011-minimal-surfaces.md) | Minimal surfaces thay Liquid Glass: nền + viền mảnh + một shadow, blur chỉ cho popup nhỏ | Accepted 2026-10-02 |
| [0012](0012-ssr-hydration.md) | SSR contract + hydrate tại chỗ (hết "flash" lúc tải) | Accepted 2026-10-03 |
| [0013](0013-media-picker-boundary.md) | Media picker: ranh giới kit / app, hợp đồng adapter, hình dạng form của media field | Accepted 2026-10-04 |
| [0014](0014-breakpoints-container-queries.md) | Breakpoint chung + quy ước `@container` / `@media` (responsive toàn kit) | Accepted 2026-10-04 |
| [0015](0015-td-cropper.md) | `td-cropper`: tự viết, chỉ xuất toạ độ, zoom = cỡ khung, không bao giờ tạo pixel | Accepted 2026-10-04 |
| [0016](0016-toast-placement.md) | Toast: 6 vị trí logic, một portal root, giữ token neo cũ như "stack legacy" | Accepted 2026-10-05 |
| [0017](0017-shared-check-mark.md) | Ô tick chung: một phần hình `.td-check` = hình của `td-checkbox` cho mọi "tick để chọn" | Accepted 2026-10-05 |
| [0018](0018-table-row-selection.md) | `td-table` chọn dòng: bảng tĩnh + một checkbox mỗi dòng, danh tính theo khoá, form-associated opt-in | Accepted 2026-10-05 |
| [0019](0019-touch-standard.md) | Chuẩn hành vi cảm ứng toàn kit | Accepted 2026-10-05 (amended by 0051, 0059) |
| [0020](0020-theme-scope-portal.md) | Theme theo vùng + cầu portal | Accepted 2026-10-05 |
| [0021](0021-media-gallery-form-shape.md) | Gallery ảnh: element riêng, hai dạng FormData, fail closed không bao giờ "xoá hết" | Accepted 2026-10-05 (phụ lục 2026-10-06) |
| [0022](0022-check-matrix-grid-form-shape.md) | `td-check-matrix`: `role=grid` + checkbox native, FormData đủ tập nhóm theo cột + marker + sentinel `_v` | Accepted 2026-10-06 |
| [0023](0023-unowned-radio-group.md) | Nhóm radio không có form owner bên trong host form-associated | Accepted 2026-10-06 |
| [0024](0024-carousel-native-scroll.md) | td-carousel: cuộn native, không autoplay, không lặp, không kéo chuột | Accepted 2026-10-06 |
| [0025](0025-pre-upgrade-parity.md) | Parity trước nâng cấp: `:not(:defined)` + `@media (scripting: enabled)` | Accepted 2026-10-06 |
| [0027](0027-shared-helper-contract.md) | Hợp đồng gợi ý chung (`helper-text`) + `<td-hint>` | Accepted 2026-10-07 |
| [0028](0028-field-affix-number-locale.md) | Affix chung cho ô nhập + `locale` của number chỉ suy dấu phân cách | Accepted 2026-10-07 |
| [0026](0026-menu-panel-custom-rows.md) | Menu có nội dung tuỳ biến là "menu panel" (`role="dialog"` + khúc `role="menu"`) | Accepted 2026-10-07 |
| [0029](0029-repeater-field-values-and-lock.md) | `td-repeater` đọc / ghi giá trị field `data-td-field` và khoá `disabled` / `readonly` | Accepted 2026-10-07 |
| [0030](0030-tree-table-treegrid.md) | `td-table` chế độ cây: treegrid chỉ khi `tree`, focus theo dòng, kit không sửa dữ liệu | Accepted 2026-10-07 |
| [0031](0031-floating-label-variant.md) | Nhãn nổi là variant CSS thuần của `td-input-field` | Accepted 2026-10-08 |
| [0032](0032-calendar-picker.md) | Lịch dạng lưới cho `<td-datetime-picker>`, thay tại chỗ; bỏ cửa sổ năm 2000–2099 | Accepted 2026-10-09 |
| [0033](0033-polish-batch.md) | Lô polish 0.62.0: alert không vạch (ô icon), media-picker cùng chuyển động với modal | Accepted 2026-10-09 |
| [0034](0034-minified-dist.md) | Bản minify `dist/` cạnh source, đồ thị preload, PHP chọn `assets` | Accepted 2026-10-10 |
| [0035](0035-tabs-count-pill.md) | Số đếm có màu của `td-tabs` (K9): dùng lại token badge, tên từ nội dung, cập nhật tại chỗ | Accepted 2026-10-12 |
| [0036](0036-cropper-pan-mode.md) | `td-cropper` kiểu `pan`: một model rect, hai cách hiển thị; trần hiển thị 8×; tròn chỉ ở `pan`; thanh trượt dùng lại `td-slider` | Accepted 2026-10-14 |
| [0037](0037-client-image-resize.md) | Resize ảnh ở trình duyệt trước khi upload: opt-in policy, canvas trên main thread, metadata byte-level, hàng đợi FIFO một slot | Accepted 2026-11-01 |
| [0038](0038-rich-text-per-link-target-rel.md) | td-rich-text: `target` / `noreferrer` theo từng link, hộp thoại link bằng td-modal, `RichTextPolicy::sanitize()` | Accepted 2026-11-02 |
| [0039](0039-owner-drawn-icons.md) | Icon owner tự vẽ trong registry core (`"source": "td"`, `paint: "fill"`), bổ sung ADR 0010 | Accepted 2026-11-03 |
| [0040](0040-check-matrix-override-mode.md) | `td-check-matrix mode="override"`: ô ba trạng thái là `button`, FormData đủ tập `_v=2` | Accepted 2026-11-03 |
| [0041](0041-media-picker-background-uploads.md) | Upload nền từ lưới của `td-media-picker` (bổ sung ADR 0013) | Accepted 2026-11-03 |
| [0042](0042-modal-external-overlays-wp.md) | Modal / drawer với UI ngoài mở chồng, kính opt-in, `compat/td-wp-admin.css` | Accepted 2026-11-04 |
| [0043](0043-button-busy-helper.md) | Busy helper: một hàm trạng thái dùng chung, không `disabled` gốc | Accepted 2026-11-04 |
| [0044](0044-glass-selection-bar.md) | Thanh chọn nền kính opt-in `surface="glass"` (ngoại lệ ADR 0011 luật 2) | Accepted 2026-11-04 |
| [0045](0045-td-embed.md) | td embed: kit chạy trong shadow root của một trang lạ (userscript) | Accepted 2026-11-15 |
| [0046](0046-menu-submenu.md) | Menu con trong TdMenu: một cấp, cùng phiên | Accepted 2026-11-20 |
| [0047](0047-media-field-frame-token.md) | td-media-field: token bề rộng khung ảnh, không làm kiểu gọn | Accepted 2026-10-12 |
| [0048](0048-media-picker-grid-drop-pipeline.md) | td-media-picker thả file vào lưới: dùng lại máy upload của dropzone, xem trước bằng giải mã có resize | Accepted 2026-10-31 |
| [0049](0049-rich-text-prosemirror-engine.md) | td-rich-text chạy trên ProseMirror trực tiếp, engine vendor opt-in | Accepted 2026-10-30 |
| [0050](0050-docs-organisation.md) | Tổ chức docs: Diátaxis + ADR + test chạy được + lớp QA gọn | Accepted 2026-12-03 |
| [0051](0051-chip-input-density-compact.md) | `td-chip-input density="compact"`: số đo desktop trên con trỏ thô, opt-in từng instance (bổ sung ADR 0019) | Accepted 2026-12-10 |
| [0052](0052-create-sortable-facade.md) | `createSortable`: facade công khai trên SortableController nội bộ (dòng bảng của app, dòng đi kèm) | Accepted 2026-12-10 |
| [0053](0053-setting-row.md) | Setting row: primitive bố cục thuần CSS cho trang cài đặt (control hẹp / rộng tự nhận, dòng con khoá theo công tắc cha) | Accepted 2026-12-11 |
| [0054](0054-icons-per-import.md) | Icon theo import: component chỉ kéo icon core nó vẽ, registry đầy đủ tải lười, `./icons/runtime` (Amends 0010) | Accepted 2026-12-11 |
| [0055](0055-css-per-component.md) | CSS theo component: file nguyên tử + đồ thị khai báo tay + profile do kit giữ; token tính năng về file tính năng | Accepted 2026-12-11 |
| [0056](0056-scroll-lock-padding-default.md) | Khoá cuộn mặc định bằng cách đệm (host giữ rãnh thì tôn trọng, cách giữ rãnh cũ là opt-in); z-index lớp nổi +10000 | Accepted 2026-12-12 |
| [0057](0057-button-label-helper.md) | `setButtonLabel`: đổi chữ nút `.td-btn` bằng hàm công khai, chỉ text (Amends 0043) | Accepted 2026-12-13 |
| [0058](0058-field-error-helper.md) | `setFieldError` / `setFieldNote` cho field không host + `td_field_label()` (dùng lại error contract, chỉ text) | Accepted 2026-12-13 |
| [0059](0059-button-density.md) | `density` (`compact` / `field`) của `td-button` / `td-action-button`: số đo desktop hoặc cao bằng ô nhập trên con trỏ thô, opt-in từng instance (Amends 0019, 0051) | Accepted 2026-12-17 |
| [0060](0060-media-picker-image-edit.md) | Media picker "Sửa ảnh": chỉnh ảnh trong picker trước khi chèn, kết quả là ảnh mới do server tạo từ công thức `ImageEditsV1` (Amends 0013) | Accepted 2026-12-23 |
