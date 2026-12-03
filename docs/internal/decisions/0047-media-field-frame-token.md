# ADR 0047 — td-media-field: token bề rộng khung ảnh, không làm kiểu gọn

Trạng thái: Accepted 2026-10-12 (v0.71.0). Rút từ plan v0.71.0-field-frame-table-empty 03/12/2026.
Liên quan: [media-field › Khung nhỏ trong ô rộng](../../components/media-field.md#khung-nhỏ-trong-ô-rộng---td-media-field-frame-w-0710).

## Bối cảnh

dsuite (K10) cần ô logo có khung ảnh nhỏ (~120px) nhưng nhãn, gợi ý và dòng lỗi vẫn rộng đủ đọc. Thu cả ô bằng
`--td-media-field-w` ép nhãn và lỗi vào cùng bề rộng đó.

## Quyết định

1. Thêm token `--td-media-field-frame-w` (mặc định `100%`, tối đa bằng host): bề rộng của **riêng khung ảnh**.
2. Không đổi markup, không đổi mặc định.

## Hướng đã loại

- Kiểu gọn (khung nhỏ, nút / gợi ý / lỗi nằm cạnh khung; đã báo owner): đổi bố cục cho mọi site, lớn hơn nhu cầu cụ thể
  của dsuite.

## Hệ quả

- Token phủ đúng nhu cầu, tương thích ngược; site cũ giữ nguyên hình.
- Kiểu gọn vẫn làm được sau này trên nền token, nếu có site cần và owner chốt.
