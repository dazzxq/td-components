[Tài liệu nội bộ](README.md) › Quy trình phát hành

# Quy trình phát hành

Một bản = một nhánh, một lần CI xanh trên đúng commit, một tag. Số phiên bản hiện tại: xem `version` trong `package.json`.
Các cổng và nơi bằng chứng: [test-strategy.md](test-strategy.md). Quy tắc commit / review (Codex) nằm ở workflow của owner, không lặp ở đây.

## Các bước

1. **Nhánh**: làm trên nhánh riêng, không commit thẳng vào `main`.
2. **Ghi lịch sử**: `CHANGELOG.md` (mục `## x.y.z`: Fixed / Changed / Added / Breaking) và [roadmap.md](roadmap.md) (đổi trạng thái).
   Đổi API / hành vi → cập nhật trang `docs/components/*.md` liên quan.
3. **Bump version** ở các chỗ sau (grep chuỗi version cũ để chắc không sót; `dist/embed/td-embed.js` do build sinh lại):
   - `package.json` (`version`)
   - `package-lock.json` (2 chỗ đầu: gốc và `packages[""]`)
   - `README.md` (`npm install github:dazzxq/td-components#vX.Y.Z`)
   - `php/README.md` (đường dẫn `td-components/X.Y.Z`)
   - `php/td.php` (2 chỗ, ở comment hướng dẫn)
4. **Build**: `npm run build` ([ADR 0034](decisions/0034-minified-dist.md)) sinh lại `td.css`, icon, engine + policy rich-text, `dist/`, embed.
   Build ghi đè `src/vendor/td-rich-text-engine.js`: chạy `git checkout src/vendor/td-rich-text-engine.js` để hoàn tác.
   Commit mọi đầu ra còn lại (các cổng `check:*` so từng byte). Nâng esbuild là **một thay đổi riêng**, không gộp với tính năng.
5. **Kiểm cục bộ**: `npm test` xanh (hoặc các cổng đụng tới + CI).
6. **Review**: Codex impl-review (thêm security-review nếu đụng input / CSP / auth) trước commit.
7. **Push nhánh + CI**: `git push origin <nhánh>`, rồi `gh workflow run test.yml --ref <nhánh>`. Chờ mọi job xanh.
   - Job fail ở bước **"Install browsers"** (apt mirror treo / lỗi) không phải lỗi code: `gh run rerun <id> --failed`.
   - Lỗi khác: sửa, đẩy lại, chạy lại.
8. **Merge**: fast-forward vào `main` (`git merge --ff-only`), tag `vX.Y.Z`, push `main` + tag, xoá nhánh.
9. <a id="bao-consumer"></a>**Báo consumer**: dwp, 135, dsuite, dcms2 (và site khác đang vendor kit) biết bản mới và điểm cần sửa;
   ghi rõ trong CHANGELOG nếu đổi cấu trúc `manifest.json`, thứ tự `@layer` hay tên file CSS component (dwp tự build CSS con từ `src/styles/`).

Consumer cài bằng `npm install github:dazzxq/td-components#vX.Y.Z`.

## <a id="checklist-iphone-that"></a>Checklist iPhone thật (bản có đụng cảm ứng)

Khoảng 10 phút, chạy sau khi phát hành một bản đụng hành vi chạm ([ADR 0019](decisions/0019-touch-standard.md)). Trang: `npm run demo` →
`demo.html`, khu **"Cảm ứng"** (truy cập từ iPhone qua IP máy dev, Safari). Ghi kết quả (máy, iOS, Safari, đạt / lỗi) vào mục CHANGELOG của bản đó.
Lỗi tìm thấy → bản vá (không đổi yêu cầu thành ghi docs).

| # | Bước | Đạt khi |
|---|---|---|
| 1 | Chạm giữ một nút primary, một nút ghost, một hàng option trong dropdown, một tab, một nút trang | Thấy nền đổi màu ngay khi ngón chạm (không chớp xám của WebKit); nhả tay về nền nghỉ |
| 2 | Chạm rồi nhấc tay khỏi các control ở bước 1, đợi 2 giây | Không control nào giữ màu "hover" |
| 3 | Chạm nút có tooltip (khu "Nút") | Tooltip **không** hiện; hành động của nút chạy một lần |
| 4 | Mở sheet modal có form dài ("Cảm ứng" → "Form trong sheet"), chạm ô cuối (có lỗi) | Bàn phím mở; ô, nhãn và dòng lỗi nhìn thấy được; nút Huỷ / Lưu ở trên bàn phím; trang phía sau không nhảy |
| 5 | Như bước 4 với media picker (ô tìm) và drawer (ô từ khoá) | Ô và footer nằm trên bàn phím |
| 6 | Trong sheet, pinch zoom trang rồi chạm ô | Kit không giật / không đổi kích thước dialog trong lúc zoom |
| 7 | Lightbox nhiều ảnh: vuốt chậm 1/3 màn hình rồi thả; vuốt ngắn rồi thả; flick nhanh | Ảnh theo ngón; 1/3 → sang ảnh kế; ngắn → lò xo về; flick → sang ảnh |
| 8 | Lightbox: vuốt từ mép trái màn hình | Safari xử lý cử chỉ back (kit không bắt) |
| 9 | Lightbox: pinch zoom ảnh, double-tap, kéo khi đang zoom | Zoom / pan như cũ; kéo khi zoom không chuyển ảnh |
| 10 | Lightbox 1 ảnh: vuốt ngang | Ảnh nhích ít (dây chun) rồi về; không chuyển |
| 11 | Sortable: chạm-kéo tay nắm thật chậm 1–2 px rồi nhả; kéo hẳn tay nắm; vuốt dọc trên thân item | Run nhẹ → nhấc (tap-to-move); kéo hẳn → sắp xếp; vuốt thân → trang cuộn |
| 12 | Xoay ngang máy với modal / lightbox đang mở | Bố cục đúng, nút với tới được, safe-area không che |
| 13 | VoiceOver: đi qua lightbox (nút trước / sau / đóng) và modal (tiêu đề, ô, nút) | Đọc đúng tên, thứ tự hợp lý, double-tap kích hoạt |
| 14 | Bật Reduce Motion (Cài đặt › Trợ năng) rồi vuốt lightbox | Ảnh không theo ngón, thả qua 1/3 → đổi ngay |
| 15 | Kiểu pan trên iPhone thật: `<td-cropper mode="pan">` (story "Avatar: khung cố định 1:1", thử cả "Avatar tròn" và ảnh lớn 4000 × 3000): kéo một ngón, pinch hai ngón, kéo thanh trượt zoom, chạm − / + | Khung đứng yên; ảnh theo ngón từ px đầu, không giật; pinch phóng quanh trung điểm và theo trung điểm; trang không cuộn khi vuốt dọc trên vùng cắt; thanh trượt và nút ≥ 44px |
