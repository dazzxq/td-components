[Tài liệu](../README.md) › [Hướng dẫn](README.md) › Media picker: chuyển từ dcms2 sang td

<a id="media-picker-from-dcms2"></a>
# Media picker: chuyển từ dcms2 sang td

Bảng giống / khác giữa media picker dcms2 và `TdMediaPicker`, để chuyển site sang kit.

<a id="media-picker-dcms2-td-giong-gi-khac-gi"></a>
## dcms2 → td: giống gì, khác gì

Picker theo bố cục và cách dùng của media picker dcms2. Bảng dưới là các điểm chính; lý do chi tiết từng điểm cố ý khác ở
[research §C](../internal/research/dcms2-media-picker-inventory.md#c-những-gì-giữ-nguyên-lập-trường-từ-chối-adr-0013--plan-v032-tránh).

| Hạng mục | dcms2 | td | |
|---|---|---|---|
| Kích thước | Full viewport (`100vh`) | Full viewport (`100dvh` + safe area) | khớp (sửa lỗi thanh địa chỉ iOS) |
| Tiêu đề | Theo loại | Theo `selection.kinds` | khớp |
| Toolbar | Upload · tìm · facet · phân trang, một hàng | Như dcms2, toàn component kit | khớp |
| Toolbar < 720px | Tràn ngang | Một hàng: [Tải lên (icon)] [ô tìm] [Bộ lọc (icon + badge)], phân trang xuống dưới lưới | sửa lỗi |
| Facet | Dropdown / toggle gọn, không nhãn | Như dcms2 + `aria-label` | khớp |
| Phân trang | Số trang + "Hiển thị a-b / total" | `pages` y như vậy; `cursor` là ‹ › + cùng dòng chữ | khớp (thêm chế độ cursor cho dsuite) |
| Card | 3:2 contain, tên, "cỡ • ngày", viền 2px, bo 12px | Như dcms2 | khớp |
| Màu trạng thái | `#3b82f6` / `#10b981` cứng | Token, mặc định accent / success, gate tương phản | khớp (theo token) |
| Thumb đã chọn mờ | Không cập nhật khi đổi lựa chọn | Cập nhật mỗi lần | sửa lỗi |
| Click ở chế độ nhiều | Click = xem, checkbox = chọn | Như dcms2 + Space / Shift chọn dải | khớp (thêm bàn phím) |
| Panel chi tiết | 400px, 1:1 contain, form inline, Copy / Xoá / Lưu | Như dcms2 + "Tải về" cho mọi loại | khớp |
| Nút Lưu | Luôn bật (ảnh) | Chỉ bật khi form bẩn | cố ý khác |
| Lưu | Enter trong ô alt, cả khi chỉ xem | Enter trong ô một dòng **chỉ trong phạm vi ô**; không autosave | cố ý khác |
| Sửa dở rồi đổi mục | Mất im lặng | Hỏi "Bỏ thay đổi?" | cố ý khác |
| Upload | Modal lồng, 2 tab file / URL | Như dcms2 (`td-tabs`, `td-dropzone`) | khớp |
| Tiến độ upload | Modal không huỷ được | Từng dòng trong dropzone, huỷ được | cố ý khác |
| URL upload: lỗi | Hiện `error.message` thô | Chỉ `userMessage` | cố ý khác |
| URL upload: loại | Chặn video ở client | Server trả `validation` | cố ý khác |
| Xoá | Xoá cứng / mềm, không hỏi usage | Hỏi lại; **server** kiểm usage + quyền, trả `blocked` | cố ý khác |
| Tải về | `window.open` | `<a download>` tạm; blob không bao giờ mở trong tab | cố ý khác |
| Copy link | Có | Tuỳ chọn (`copyLink`, mặc định tắt); link hiển thị, không phải danh tính | khớp có điều kiện |
| Tự chọn mục đầu | Có | Chọn một ảnh: có (`autoSelectFirst`, bật mặc định từ 0.68). Chọn nhiều ảnh: không (mặc định từ 0.72; bật bằng `autoSelectFirst: true`) | khớp có điều kiện |
| Enter toàn cục = Chèn | Có | Không | cố ý khác |
| Escape | Không đóng | Đóng theo tầng (qua cổng xác nhận); trong bộ sưu tập (0.66) thì lùi ra cấp ngoài trước | cố ý khác |
| Mobile chi tiết | Che kín, không lối ra | Pane trượt có "Quay lại" | sửa lỗi |
| Request cũ / debounce | Kết quả cũ thắng, không debounce | Latest-wins + abort, debounce 250ms | cố ý khác |
| Crop | Bấm "Chèn" → modal crop (CropperJS) khi có tỉ lệ; chọn nhiều không crop | Như dcms2: bước cắt sau "Chèn" (`crop`), khung lớn nhất đúng tỉ lệ căn giữa, chọn nhiều không crop; + "Quay lại", điểm trọng tâm, bàn phím | khớp UX |
| Kết quả crop | Canvas → JPEG → **upload file mới** | **Chỉ toạ độ** (`usage.crop` / `focalPoint`), không canvas, không file mới; server cắt bằng tham số đã ký | cố ý khác |
| Kiểm tỉ lệ ảnh | `validateRatio` | Kích thước tối thiểu: [`selection.minSize`](media-picker-crop-and-gates.md#kích-thước-tối-thiểu--selectionminsize-01170) (0.117.0; thẻ nhỏ hơn khoá chọn, tính cả khung lớn nhất đúng `crop.aspectRatio`); server vẫn kiểm lại | khác cách (chặn ở giao diện, không lọc) |
| Giá trị form | URL | `assetId` | cố ý khác |
| CSP | `<style>` chèn lúc chạy, `style.cssText`, z-index 100000 | CSP strict, CSSOM, tầng modal của kit | cố ý khác |
