[Tài liệu](../README.md) › [Khái niệm](README.md) › Modal: vì sao không đóng khi click nền hoặc Escape

# Modal: vì sao không đóng khi click nền hoặc Escape

Lý do thiết kế của [`TdModal`](../components/modal.md). Tra cứu tuỳ chọn `backdropCloses` / `escapeCloses`: [trang chuẩn](../components/modal.md).

<a id="td-modal-closing-1"></a>
## Vì sao không đóng khi click nền hoặc Escape

Đây là lựa chọn có chủ đích ([ADR 0006](../internal/decisions/0006-modal-no-backdrop-close.md)): modal thường chứa form
đang nhập dở, và một cú click nhầm ra ngoài hay một lần bấm Escape sẽ làm mất dữ liệu. Vì vậy modal chỉ đóng qua nút X,
nút footer, hoặc `close` / `closeById` / `closeAll`. `escapeCloses` là ngoại lệ cho những hộp thoại mà đóng không mất gì
(bộ chọn ngày giờ dùng nó). Từ 0.78.0, `backdropCloses: true` là ngoại lệ tương tự cho click nền (ví dụ hộp đăng nhập,
hộp xem ảnh); không bật thì click nền **không bao giờ** đóng modal, kể cả khi bật `escapeCloses`. Ngược lại,
[lightbox](../components/lightbox.md) đóng khi click nền vì nó chỉ là trình xem ảnh.
