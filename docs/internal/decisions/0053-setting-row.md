# ADR 0053 — Setting row: primitive bố cục thuần CSS cho trang cài đặt

Trạng thái: Accepted 2026-12-11. Owner (dcms2, trang cài đặt editor): "CSS class, không custom element; helper PHP `td_setting_row`; kit tự nhận
control hẹp / rộng; dòng con mờ + khoá khi công tắc cha tắt, khai báo bằng attribute + binder JS nhỏ; không sửa td-toggle" (11/12).
Plan được Codex plan review APPROVE (terra / medium, 2 vòng).
Reference: [setting-row.md](../../components/setting-row.md).

## Bối cảnh

Trang cài đặt có hàng "nhãn + gợi ý trái, control phải, full-width". `td-toggle label-position="start"` chỉ đặt nhãn trước công tắc trong một
nhãn inline, không tạo hàng full-width, không có gợi ý, không xử lý control rộng, không có dòng con phụ thuộc.

## Quyết định

1. **Khối CSS `.td-setting-row`** (BEM `__text` / `__label` / `__hint` / `__control`, modifier `--child` / `--stack` / `--inline`), không custom element:
   không có state để hydrate, markup do host hoặc PHP in, chạy không cần JS.
2. **Bố cục theo bề rộng của chính hàng** (container query `td-setting-row`, ngưỡng 480px = `sm`, kèm bản dự phòng viewport do build sinh;
   [ADR 0014](0014-breakpoints-container-queries.md)). Hàng là lưới `1fr auto`; dưới ngưỡng, control không phải loại hẹp chuyển `grid-column: 1 / -1`.
3. **Tự nhận loại control bằng `:has(> …)`** trên danh sách selector control hẹp (con trực tiếp của `__control`, kể cả khi ô đó là fieldset khoá). Không
   có `:has()` → xếp chồng (an toàn). Modifier `--stack` / `--inline` cho host ép tay khi danh sách không đủ.
4. **Dòng con**: `data-td-depends="<id>"` + binder `bindSettingRows(root)` / `syncSettingRows(root)` ở subpath `./setting-row`
   (mẫu `TdMenu.bindAll`: idempotent theo root, trả hàm huỷ). Cha tắt → `aria-disabled="true"` trên hàng + `disabled` trên
   chính ô control, là `<fieldset class="td-setting-row__control" data-td-row-lock>` (control host thêm sau tự nằm trong vùng khoá). Binder chỉ ghi `fieldset.disabled`, không bao giờ đọc / ghi
   `disabled` của control (không MutationObserver, không sổ sở hữu: các đường fail-open của cách khoá từng control đã bị loại); host tự do `disabled`
   control, kết hợp với fieldset là tự nhiên. Cascade qua hàng của cha, chống vòng; tìm cha trong chính root.
5. **Fieldset luôn có / No-JS**: `td_setting_row` có `depends` luôn in ô control dạng fieldset khoá, con đầu là `<legend class="td-setting-row__lock-legend" hidden>` của kit (trình duyệt miễn khoá con của legend đầu fieldset disabled; legend kit đứng đầu nên legend của caller không bao giờ được miễn; SSR = markup sau bind, không di chuyển node);
   `depends_on => false` thêm `disabled` + `aria-disabled` (khoá cả khi không JS). Markup tự viết có `div.__control`: binder thay div bằng fieldset một lần (giữ class / attribute, chuyển con sang, không clone), mỗi sync bảo đảm legend kit là con đầu và gỡ fieldset lồng kiểu cũ. Hai đường fail-open của bản fieldset bọc trong (control trong `<legend>` đầu; control đứng cạnh fieldset) bị loại bằng cách này.
6. **Mờ bằng màu, không opacity của phần tử** (nhãn / gợi ý đổi sang `--td-setting-row-fg-disabled`; control tự có kiểu disabled), theo quy ước của kit:
   disabled = màu đặc rõ ràng (xem `button.css`).
7. `$control` của helper PHP là markup tin cậy (`Td::html(...)`), chuỗi thường bị escape (như `td_hint`).

## Hướng đã loại

- Sửa `td-toggle` (`label-position="start"` + full-width): trộn trách nhiệm bố cục hàng vào một control, không phủ được control khác.
- Custom element `<td-setting-row>`: thêm vòng đời / hydrate cho thứ không có state; không chạy không JS.
- Media query viewport: hàng nằm trong cột hẹp của trang desktop sẽ sai.
- Ẩn dòng con khi cha tắt: owner chốt vẫn hiện (người dùng thấy tuỳ chọn tồn tại).

## Hệ quả

- Thêm một subpath export (`./setting-row`) và một file CSS vào `td.css`; không ảnh hưởng component sẵn có.
- Danh sách control hẹp nằm một chỗ trong `setting-row.css` (lặp ở truy vấn container: đổi thì đổi cả hai, test layout giữ).
