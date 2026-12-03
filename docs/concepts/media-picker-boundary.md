[Tài liệu](../README.md) › [Khái niệm](README.md) › Media picker: ranh giới kit / app

<a id="media-picker-boundary"></a>
# Media picker: ranh giới kit / app

Giải thích vì sao kit và app chia việc như dưới đây. API và hợp đồng nằm ở [Media picker](../components/media-picker.md); quyết định gốc: [ADR 0013](../internal/decisions/0013-media-picker-boundary.md).

<a id="media-picker-ranh-gioi-kit-app"></a>
## Ranh giới kit / app

| Kit lo | App (adapter + server của site) lo |
|---|---|
| Dialog full viewport, focus, Escape theo tầng, khoá cuộn, hộp xác nhận "bỏ thay đổi" / "xoá" | Endpoint, envelope JSON, map DTO → `MediaAsset` |
| Ô tìm (debounce 250ms), facet gọn, phân trang (cursor hoặc số trang); request cũ không bao giờ thắng | Auth, CSRF, 2FA / xác thực lại, **quyền**, audit, rate limit |
| Trạng thái đang tải (skeleton, số thẻ khớp khung lưới; 30 khi chưa đo được) / rỗng / lỗi / "Thử lại" | Chuẩn hoá lỗi thành `MediaAdapterError` (chữ an toàn cho người dùng) |
| Lưới card + panel chi tiết, chọn đơn / nhiều + `maxItems` | Album, brand, tag, bản quyền… (đưa vào qua facet + descriptor; muốn album là **cấp điều hướng** có thẻ + breadcrumb thì cài [`collections`](../guides/media-picker-collections.md#bộ-sưu-tập-0660)) |
| Dialog tải lên: tiến độ, huỷ, "dùng lại ảnh cũ"; ô URL (kiểm cú pháp cho **tiện**, không phải bảo mật) | Kiểm file thật (magic byte, re-encode, dung lượng), dedup SHA-256, **chặn SSRF** khi tải từ URL |
| Nút Xoá + hộp xác nhận + hiển thị danh sách "đang được dùng" do server trả | **Kiểm usage + quyền trước khi xoá** — kit không bao giờ tự kiểm |
| Tải về (`<a download>` tạm, blob không bao giờ mở trong tab), Copy link | URL tải ký / `Content-Disposition`, bảng `media_usages`, chèn vào nội dung |
| Bàn phím, trợ năng, nhãn tiếng Việt, render text an toàn, CSP strict | Validate lại **mọi thứ** ở server |

Adapter là **object callback**, không bao giờ là chuỗi URL endpoint. Kit không đọc HTTP status, không nối URL, không
đoán envelope.
