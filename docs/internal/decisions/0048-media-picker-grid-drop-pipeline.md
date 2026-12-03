# ADR 0048 — td-media-picker thả file vào lưới: dùng lại máy upload của dropzone, xem trước bằng giải mã có resize

Trạng thái: Accepted 2026-10-31 (v0.93.0; xem trước kiểu cover bổ sung 2026-11-02, v0.93.1). Rút từ plan
v0.93.0-media-picker-grid-drop và v0.93.1-preview-cover 03/12/2026.
Liên quan: [ADR 0013](0013-media-picker-boundary.md), [ADR 0037](0037-client-image-resize.md),
[ADR 0041](0041-media-picker-background-uploads.md), [media-picker › Thả file vào lưới](../../components/media-picker.md#thả-file-vào-lưới-0930).

## Bối cảnh

Owner (31/10) muốn kéo file thả thẳng vào picker đang mở, hiện thẻ chờ trong lưới, và **dùng lại bộ máy có sẵn**: cùng kiểm
`accept` / max-size, cùng policy `imageResize`, cùng adapter / hook upload, cùng xử lý trùng như dialog tải lên.

## Quyết định

1. Luồng lưới (`src/feedback/media-picker-drop.js`) gọi **logic thuần** của `td-dropzone`: kiểm file, policy, `UploadQueue`,
   `createAdapterUpload`.
2. Xem trước vẽ lên `<canvas>`, không `<img src="blob:…">` (CSP `default-src 'self'` chặn `blob:`; ADR 0037 không đòi
   `img-src blob:`).
3. Cắt vùng vuông kiểu cover (v0.93.1): đọc kích thước từ đầu file, giải mã **một lần** bằng
   `createImageBitmap(file, { resizeWidth, resizeHeight })` (cả ba engine hiểu theo hướng đã xoay EXIF), rồi `drawImage` vùng
   giữa. Không chắc hướng (PNG / WebP có EXIF) → giữ icon loại file.

## Hướng đã loại

- Một `td-dropzone` ẩn làm động cơ: dính field private của custom element; element tách DOM có `_initialized = false` nên
  không test node được.
- Luồng upload riêng trong picker: trái yêu cầu owner; kiểm tra / policy / retry sẽ lệch dần theo thời gian.
- `createImageBitmap(file, sx, sy, sw, sh)` để cắt: đo trên Chromium 148, Firefox 153, WebKit 26.4 thì Chromium cắt ở hệ toạ độ
  khác Firefox / WebKit khi ảnh có EXIF xoay.

## Hệ quả

- Đổi kiểm tra / policy / retry của dropzone là lưới đổi theo; test node phủ luồng lưới không cần custom element.
- Thẻ chờ không bắt site nới CSP.
