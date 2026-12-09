# ADR 0052 — createSortable: facade công khai trên SortableController nội bộ

Trạng thái: Accepted 2026-12-10. Owner: "public createSortable facade (dsuite), SortableController stays internal" (10/12).
Kết luận codex-think-about 09/12 (đồng thuận), plan được Codex plan review APPROVE (high).
Reference: [sortable.md › createSortable](../../components/sortable.md#create-sortable).

## Bối cảnh

dsuite cần kéo sắp xếp các dòng trong `<table>` riêng (biến thể sản phẩm), giữa các dòng có dòng báo lỗi, ô chứa
td-dropdown và input; muốn đúng hành vi chuột / cảm ứng / bàn phím của td-repeater `sortable`. `<td-sortable>` chèn markup
của nó và đòi mục là con trực tiếp của element, không hợp với một bảng. `SortableController` (src/utils) có hợp đồng
adapter đổi theo nhu cầu của ba component nội bộ; công khai nó là khoá hợp đồng đó.

## Quyết định

1. Công khai một hàm `createSortable(container, opts)` ở subpath sẵn có `./sortable` (cạnh `TdSortable`), không thêm
   subpath `./sortable-controller`. `SortableController` vẫn nội bộ; facade dịch API ổn định sang adapter.
2. API: `item` (selector con trực tiếp), `handle` (nút app in — kit không chèn control), `attached` (các phần tử liền sau
   mục đi cùng mục, không được đếm), `onOrderChange` (một lần khi thả), `enabled`, `nameOf`, `labels`, `live`; trả về
   `{ destroy, cancel, refresh }`. Listener uỷ quyền trên container, mục đọc lại theo selector → app render lại dòng không cần
   tạo lại; thay container thì destroy + tạo lại.
3. Trong một thao tác facade tự dời DOM (adapter `move` của controller), theo đúng hợp đồng "dời hàng xóm": cụm đang nhấc
   không rời DOM, focus ở lại tay nắm. Sau khi thả app được render lại.
4. Controller nhận thêm adapter **riêng** (không công khai): `unitOf` (cụm mục + phần tử đi kèm: snapshot là hợp các hộp,
   transform / trạng thái / dọn dẹp phủ cả cụm), `makePlaceholder` (bảng: `tr > td[colspan]` hợp lệ), `measurePlaceholder`
   (container không chắc là containing block — WebKit không coi `tbody` định vị là containing block — nên mỗi lần đặt khung
   đích đo rồi bù). Mặc định không đổi gì cho td-sortable / td-repeater / td-media-gallery.
5. Đối chiếu: facade giữ thứ tự con mong đợi, cập nhật ngay sau mỗi lần tự dời (trước khi observer giao bản ghi); xả bản
   ghi trước mỗi lần thả và mỗi bước phím; mọi khác biệt cấu trúc khác (thêm / xoá dòng, dòng đi kèm xuất hiện / biến mất)
   huỷ thao tác, không callback, không trả lại.
6. Tay nắm của app nhận class do facade sở hữu `.td-sortable__handle` (controller tìm theo class này, có `touch-action:
   none`), `type="button"` khi thiếu, id hướng dẫn nối vào `aria-describedby`; tên truy cập của app được giữ. `destroy()`
   gỡ đúng những gì facade đã thêm.

## Hướng đã loại

- Công khai `SortableController` (subpath riêng): khoá hợp đồng adapter nội bộ, mọi đổi nhỏ thành breaking.
- Để `<td-sortable>` bọc bảng / thêm chế độ bảng cho element: element chèn markup và đòi mục là con trực tiếp của nó,
  trong khi dsuite giữ `<table>` của mình và render lại tbody.
- Callback ở mỗi bước phím hoặc trả thứ tự cũ khi có thay đổi từ ngoài: thêm vòng lưu / xung đột với render lại của app.

## Hệ quả

- Site có markup riêng (bảng, danh sách) dùng cùng hành vi + trợ năng với một hàm ~10 dòng; kit không cần biết bảng của app.
- CSS: `[data-td-sortable]` (thuộc tính facade đặt trên container) cho transform của mọi thành viên cụm và khung đích dạng
  dòng; cách vẽ bản xem trước không phải hợp đồng.
- Đổi adapter nội bộ của controller vẫn tự do, miễn facade giữ hợp đồng công khai (khoá bằng
  `src/display/td-v1420-create-sortable.engines.browser-test.js` + lane cảm ứng).
