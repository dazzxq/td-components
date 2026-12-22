# ADR 0060 — Media picker "Sửa ảnh": chỉnh ảnh trong picker trước khi chèn, kết quả luôn là ảnh mới do server tạo từ công thức `ImageEditsV1`

Trạng thái: Accepted 2026-12-23. Owner quyết định (sửa ảnh NGAY trong picker trước "Chèn"; cắt gồm 1:1, xoay 90°, độ sáng / tương phản / bão hoà "nếu khả thi");
`/codex-think-about` (Claude + Codex, gpt-5.6-sol high, 2 phiên) đồng thuận; `/codex-plan-review` APPROVE sau 4 vòng. Use case gốc: ô favicon bắt buộc 1:1, người dùng chọn emblem
không vuông và không có Photoshop.
Amends: [0013](0013-media-picker-boundary.md) (danh sách method adapter + capability)
Liên quan: [0015](0015-td-cropper.md) vẫn hiệu lực (kit không bao giờ tạo pixel) · [Hướng dẫn](../../guides/media-picker-image-edit.md) ·
[Fixture](../../../test/fixtures/image-edits-v1.json) · [Media picker](../../components/media-picker.md)

## Bối cảnh

Picker cho chọn ảnh có sẵn; bước cắt sau "Chèn" (ADR 0015 / 0013 bổ sung v0.35, `createCropDerivative` v0.119) chỉ ra **toạ độ** cho từng chỗ dùng. Khi server đòi một ràng buộc
cứng lên chính file (favicon vuông, avatar tỉ lệ cố định) mà ảnh trong thư viện không đạt, người dùng kẹt: picker cho qua, server từ chối. Cần cho họ tạo **một bản sao đã
chỉnh** ngay trong luồng chọn, rồi chèn bản sao đó.

Ràng buộc không đổi: ADR 0015 (kit không `<canvas>`, `toBlob`, `fetch` ảnh, `crossorigin`), CSP strict, không Shadow DOM, không dependency, solo dev.

## Quyết định

1. **Kết quả luôn là asset MỚI** (`derivedFromAssetId`); ảnh gốc không đổi. Không "thay ảnh gốc", không phiên bản trong v1.
2. **Kit không tạo pixel** (ADR 0015 giữ nguyên, guard test tĩnh mở rộng sang file editor mới). Xem trước = `<img>` + CSS transform (xoay / lật) + `filter:
   brightness() contrast() saturate()` qua custom property CSSOM (không `style=""`). Server là sự thật, CSS chỉ là gợi ý thị giác.
3. **Method adapter mới, tuỳ chọn**: `adapter.createDerivative({ sourceAssetId, edits, signal, context }) → Promise<MediaAsset>`. `edits` = `ImageEditsV1`:
   `{ v: 1, rotate: 0|90|180|270, flip: { horizontal, vertical }, crop: { normalized: { x, y, width, height } } | null, adjustments: { brightness, contrast, saturation } }`.
   `rotate` tuyệt đối theo chiều kim đồng hồ; `crop` chuẩn hoá trong ảnh **sau xoay + lật**, trước điều chỉnh (`null` = cả ảnh); `adjustments` là hệ số, trung tính = 1, đoạn
   [0, 2]. Kit chuẩn hoá / kẹp trước khi gọi nhưng server vẫn phải validate. **Thứ tự chuẩn**: server chuẩn hoá EXIF → xoay → lật → cắt → điều chỉnh → encode.
   Kết quả: `kind: 'image'`, `width` / `height` là số nguyên dương, `id` khác `sourceAssetId` (sai → "invalid result", không đổi gì). Kit đặt
   `usage.derivedFromAssetId = sourceAssetId` trên `SelectedMedia` của asset do editor tạo (cùng trường với `crop.output: 'new-asset'`).
4. **`createCropDerivative` (cắt sau "Chèn") giữ nguyên từng byte**; không alias, không fallback giữa hai method. Hai method khác nghĩa: cái trước là cắt theo chỗ dùng, cái sau là biên tập ảnh.
5. **Capability `editImage`** = `typeof adapter.createDerivative === 'function'` **và** `capabilities.editImage !== false` (option top-level qua `open()` / `configureDefaults` / `pickerOptions` như các
   capability khác); `capabilities.editImage === false` per-asset chỉ được thu hẹp. Kit ẩn nút cho `kind !== 'image'`, `image/svg+xml`, `image/gif` (khi biết mime). Vẫn là gợi ý trình bày, không phải quyền (ADR 0013 QĐ 2).
6. **UI = hộp thoại editor lồng** dựng trên vỏ crop-dialog hiện có (`openDialogLayer` + `td-modal`; full-sheet < 720 px; focus, Escape, abort, một dialog một lúc), nút "Sửa ảnh" trong action của chi tiết.
   Ba nhóm công cụ (Cắt / Xoay-Lật / Điều chỉnh) + so sánh "Ảnh gốc". Hình học xoay nằm ở lớp editor + hàm thuần; `<td-cropper>` công khai không đổi (nhận ảnh nguồn, hook định hướng nội bộ,
   toạ độ crop giữ trong không gian ảnh nguồn, editor đổi sang không gian đã xoay).
7. **"Lưu thành ảnh mới"**: khoá editor + busy, huỷ được qua `signal`; lỗi → ở lại editor và chỉ hiện `userMessage`; thành công → đóng, asset vào đầu lưới, chi tiết xem asset mới. Chọn đơn: thay nguồn nếu nguồn đang chọn,
   không thì chọn asset mới; chọn nhiều: chỉ thay nguồn nếu nguồn đang chọn, không bao giờ thêm vào lựa chọn đã đầy.
8. **Quy tắc bẩn**: form metadata bẩn phải xử lý trước khi mở editor; editor bẩn → hỏi bỏ khi Huỷ / Escape / đóng. `beforeApply` vẫn chỉ chạy ở "Chèn". `selection.minSize` tính theo pixel đầu ra: crop nhỏ hơn → khoá Lưu + giải thích.
9. **`selection.aspectRatio`** (mới, tách khỏi `crop.aspectRatio`): số `w / h` trong [0.01, 100], sai → `TypeError` lúc `open()`; dung sai cố định 1 % (như `ratioMismatch` của cropper). Ảnh biết kích thước mà lệch tỉ lệ → cảnh báo không chặn trong chi tiết +
   nút "Cắt thành 1:1" (khi có `editImage`); không biết kích thước → "Chưa kiểm được tỉ lệ". Không ép bước cắt sau "Chèn", không chặn chọn, không lấy từ defaults. `td-media-field` nhận qua thuộc tính **riêng** `required-ratio` / property `requiredRatio`
   (thuộc tính `aspect-ratio` cũ của khung xem trước không được chuyển tiếp, giữ nguyên hành vi); sai / ngoài khoảng → bỏ qua + một `console.warn`, không ném.
10. **Nhãn tiếng Việt, ghi đè qua `messages`**: "Sửa ảnh", "Lưu thành ảnh mới", "Cắt", "Xoay/Lật", "Điều chỉnh", "Độ sáng", "Tương phản", "Độ bão hoà", "Ảnh gốc"… (danh sách đầy đủ ở trang reference).
11. **Tài liệu và hợp đồng cho server**: [hướng dẫn](../../guides/media-picker-image-edit.md) (công thức Filter Effects, thứ tự, công thức server sharp / Imagick, cảnh báo GD) + fixture `test/fixtures/image-edits-v1.json` kèm test node tính lại
    bằng cài đặt tham chiếu trong file test.
12. **Non-goals v1**: exposure, vibrance, preset / filter, xoay tự do, straighten, sharpen, cân bằng trắng, markup, hàng loạt, lịch sử, thay ảnh gốc, processor canvas phía client.

## Hướng đã loại

- **Bake bằng canvas phía client** (vẽ `<canvas>`, `toBlob`, upload): phá vĩnh viễn ADR 0015, cần CORS / tainted canvas, nén lại hai lần, giới hạn bộ nhớ trên điện thoại, và server vẫn phải validate lại nên không bớt việc.
- **Recipe ở tầng usage** (lưu `edits` cùng `crop` trong `name[...]`, server render lúc phục vụ): không cho ra file thật, favicon / avatar vẫn là ảnh gốc sai tỉ lệ; còn mở rộng hợp đồng FormData đã chốt ở ADR 0013 QĐ 6.
- **Sidebar sửa tại chỗ** trong cột chi tiết: cột chỉ rộng 15-25 rem, không đủ cho stage cắt + hai thanh công cụ; dialog lồng tái dùng vỏ đã có (focus, abort, full-sheet).
- **Thay ảnh gốc**: ảnh đã được asset khác / bài viết dùng, đổi nội dung ngầm là sự cố; cần versioning, quyền riêng, cache bust — ngoài phạm vi.
- **Exposure / vibrance**: không có primitive CSS tương đương nên xem trước sẽ nói dối; đợi khi có công thức chung xem trước = server.
- **Dùng `createCropDerivative` cho cả hai việc**: một method hai nghĩa (cắt theo chỗ dùng vs. biên tập), đổi ngầm hành vi site đã triển khai.
- **`sharp.modulate()` cho độ bão hoà**: làm việc trong HSL / LCH, không khớp `saturate()`; hợp đồng dùng ma trận Filter Effects (xem hướng dẫn).

## Hệ quả

- Site muốn có nút chỉ cần thêm một method adapter + endpoint; không thêm = nút không hiện, picker cũ không đổi. Server chịu mọi thứ về quyền, giới hạn, quét ảnh, dọn asset mồ côi (kit không dọn, không biết server lưu gì).
- Xem trước và kết quả có thể lệch nhẹ (làm tròn, không gian màu): server là nguồn sự thật; fixture + dung sai ± 1 mỗi kênh là cách hai bên kiểm cùng một công thức.
- Thêm trường vào `ImageEditsV1` về sau = `v` mới + ADR mới. Thêm method vào danh sách adapter là additive, không phá site hiện có.
- Test: node (hình học 4 góc xoay × lật, chuẩn hoá edits, kiểm kết quả adapter, fixture công thức), trình duyệt (luồng favicon, huỷ, lỗi, minSize, capability), guard tĩnh no-pixel, ma trận CSP.
