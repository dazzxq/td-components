[Tài liệu](../README.md) › [Hướng dẫn](README.md) › Media picker: phân trang

# Media picker: phân trang (cursor, số trang, tải thêm)

Công thức chọn chế độ phân trang cho [`TdMediaPicker`](../components/media-picker.md): `cursor`, `pages`, `loadMore`, `pageSize: 'auto'`. Tra cứu option và adapter: [trang `media-picker`](../components/media-picker.md).

<a id="media-picker-pagination"></a>
## Phân trang — hai chế độ

Mặc định mỗi trang **thay** nội dung lưới (muốn nối thêm: [`loadMore`](#tải-thêm--loadmore-01100)); lựa chọn giữ qua các trang (theo id). Có trang mới → danh sách
cuộn lên đầu, focus về tiêu đề vùng kết quả, live region đọc "Trang {n}". Ẩn phân trang khi chỉ có một trang. Đổi query /
filter → về trang 1.

### `'cursor'` (mặc định — hợp đồng dsuite)

- `‹` / `›` (`<td-button>`; từ 0.109.1 trông y hệt nút ‹ › của [`td-pagination`](../components/pagination.md): tròn, cỡ
  `--td-pagination-item-size`, viền `--td-control-border`, mờ khi disabled), chữ "Hiển thị {from}-{to} / {total} media" khi adapter trả
  `total`, không có thì "Trang {n}".
- Kit gửi `cursor = nextCursor` của trang trước và **tự giữ chồng cursor** các trang đã qua để lùi — adapter không cần
  `previousCursor`. Không nhảy trang được (cursor không cho phép).
- **Single-flight**: trong lúc trang đang tải, `‹` / `›` disabled (nút vừa bấm `loading`), bấm thêm bị bỏ qua. Trang chỉ
  tiến / lùi khi request **thành công**; lỗi hoặc abort giữ nguyên trang và chồng cursor.

### `'pages'` (tuỳ chọn — số trang như dcms2)

- Kit gửi `MediaListRequest.page` (bắt đầu từ 1) và `cursor: null`. Adapter **phải** trả `total` (số nguyên ≥ 0). Thiếu
  hoặc sai → cảnh báo console một lần và quay về giao diện cursor (`nextCursor`).
- Dùng [`<td-pagination>`](../components/pagination.md) thật (`total-items`, `items-per-page`, `current-page`, `item-label="media"`):
  "Hiển thị 1-30 / 60 media" + các nút số trang.
- **Latest-wins**: mỗi số trang là một request độc lập; bấm trang khác thì abort request cũ.

Adapter cho chế độ `pages` (backend phân trang theo offset / số trang):

```js
// CODE CỦA SITE — backend trả { data: [...], meta: { total, current_page } }
export const mediaAdapter = {
  async list({ query, filters, page, limit, kinds, signal }) {
    const qs = new URLSearchParams({ q: query, page: String(page ?? 1), per_page: String(limit) });
    for (const k of kinds ?? []) qs.append('kind[]', k);
    for (const [key, v] of Object.entries(filters)) for (const x of [].concat(v)) qs.append(`f[${key}][]`, String(x));
    const { data, meta } = await call(`/admin/api/media?${qs}`, { signal });
    return { items: data.map(toAsset), nextCursor: null, total: meta.total };   // total BẮT BUỘC
  },
  // get, facets, upload, … như "Ví dụ adapter fetch"
};

TdMediaPicker.configureDefaults({ adapter: mediaAdapter, pagination: 'pages' });
```

### Tải thêm — `loadMore` (0.110.0)

Bật `loadMore` thì trang sau **nối vào cuối lưới** thay vì thay trang; dùng được với cả `'cursor'` lẫn `'pages'` (kit
gửi `cursor` / `page` kế tiếp như thường). Hợp với màn lớn, kho nhiều ảnh.

```js
TdMediaPicker.configureDefaults({ adapter: mediaAdapter, loadMore: true, pageSize: 'auto' });
// hoặc chỉ nút, không tự tải khi cuộn; trần tự tải 300 thẻ
TdMediaPicker.open({ loadMore: { trigger: 'button', maxItems: 300 } });
```

- **Giao diện**: ‹ › / `td-pagination` ẩn; vị trí đó hiện số gọn `"{n}/{total}"` (đọc "Đã tải {n} trên {total} media";
  adapter không trả `total` → `"{n} media"`). `total` là số **khớp query + filter** của adapter. Cuối lưới: một sentinel
  (`aria-hidden`) và nút **"Tải thêm"** (`td-button` ghost sm) — nút luôn có khi còn trang (bàn phím, trình duyệt không có
  IntersectionObserver). Hết trang → khối ẩn, không có chữ "đã hết".
- **`trigger: 'auto'`** (mặc định): sentinel đến gần đáy vùng cuộn (cách nửa chiều cao) → tự tải. Sau mỗi lần nối, kit
  kiểm tra lại: sentinel vẫn trong vùng (trang ngắn hơn khung) → tải tiếp. Tự tải dừng khi đủ `maxItems` thẻ (mặc định
  600; số nguyên 60–2000; 0.143.0: `0` hoặc `Infinity` = không trần), hoặc 3 lần liền không có thẻ mới (adapter trả trùng); nút "Tải thêm" vẫn tải được. **`'button'`**: chỉ nút.
- **Single-flight**: trong lúc nối, nút `loading`, sentinel / bấm thêm bị bỏ qua. **Reset thắng**: đổi query / filter /
  bộ sưu tập (hay "Thử lại" lỗi toàn lưới) abort lần nối đang chạy, kết quả muộn bị bỏ; lưới về trang 1, cuộn về đầu.
- **Trùng id** giữa các trang (dữ liệu chèn mới giữa hai lần tải) → chỉ thẻ mới được thêm. Live region đọc
  "Đã tải thêm {n}"; focus không đổi.
- **Lỗi khi nối**: thẻ đã có **giữ nguyên**; dưới lưới hiện "Không tải được" + nút đổi thành "Thử lại" (tải lại đúng trang đó).
  Event `operation-error` `{ operation: 'list' }` như lỗi list thường.
- **Xoá / lưu không tải lại danh sách**: xoá → thẻ rời khỏi lưới tại chỗ, `total` −1, vị trí cuộn giữ nguyên; lưu →
  thẻ vẽ lại tại chỗ. Xoá hết thẻ đang hiện → tải lại trang 1. Ở `'pages'`, xoá làm offset phía server lùi một: lần nối
  sau có thể **bỏ sót một** mục (mục đó hiện lại khi reset) — chấp nhận để không phải tải lại.
- **Hiệu năng**: ở chế độ này ảnh và phần chữ của thẻ dùng `content-visibility: auto` — trình duyệt bỏ qua vẽ thẻ ngoài
  màn hình. Lưới dài vẫn là DOM thật (không ảo hoá); `maxItems` là cái chặn chính.
  Bỏ trần (`maxItems: 0` / `Infinity`) thì lưới cứ lớn dần khi người dùng cuộn: vài nghìn thẻ vẫn ổn trên máy tính, điện
  thoại / máy yếu sẽ chậm và tốn bộ nhớ. Chỉ bỏ trần khi kho thật sự lớn và người dùng hay cuộn tới cuối.

### `pageSize: 'auto'` + `maxPageSize` (0.110.0)

`pageSize: 'auto'` đo khung kết quả **một lần mỗi reset** (mở picker, đổi query / filter / bộ sưu tập — không đo lại khi
đổi cỡ cửa sổ hay khi nối trang): `n = cols × (ceil(h / rowH) + 1)` (đủ khung + một hàng), rồi `n = min(n, maxPageSize)`,
rồi nếu `n ≥ cols` làm tròn **xuống** bội số của `cols`. `maxPageSize` (mặc định 72) **luôn thắng**: nhỏ hơn số cột thì
trang = đúng `maxPageSize` (một hàng lẻ). Không đo được (chưa có layout) → `min(30, maxPageSize)`. Adapter nhận `limit`
có thể khác giữa các lần reset; một lần reset thì mọi lần nối cùng `limit`. Ở `'pages'`, `td-pagination` đổi
`items-per-page` theo.
