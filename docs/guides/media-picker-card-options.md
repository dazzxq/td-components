[Tài liệu](../README.md) › [Hướng dẫn](README.md) › Media picker: tuỳ biến thẻ và lưới

<a id="media-picker-card-options"></a>
# Media picker: tuỳ biến thẻ và lưới

Công thức chỉnh thẻ và lưới bằng option / hook của site (`cardMeta`, `nameLines`, `badges`, `detailFacts`, `thumbLoader`, `columns`). Bảng option đầy đủ: [Media picker › Mở picker](../components/media-picker.md#mở-picker--tdmediapickeropenoptions).

<a id="media-picker-the-gon-cardmeta-namelines"></a>
## Thẻ gọn — `cardMeta` + `nameLines` (0.118.0)

Thẻ hẹp thì dòng "174.32 KB • 17/11/2026 02:02" bị gập thành 2 dòng. Hai option (cả `open()` lẫn `configureDefaults()`,
mặc định giữ nguyên từng byte):

- `cardMeta: 'relative'` — `{dung lượng ngắn} · {thời gian tương đối}` trên **đúng 1 dòng** (`174 KB · 5 phút trước`). Dung
  lượng ngắn: `B` / `KB` / `MB` / `GB` / `TB`, tối đa 3 chữ số có nghĩa (`12.3 KB`, `1.2 MB`). Thời gian tính từ `createdAt`
  lúc vẽ thẻ (không tự nhảy): `giây phút giờ ngày tuần tháng năm` (khoá `s m h d w mo y`) (1w = 7d, 1mo = 30d, 1y = 365d); ngày ở tương lai → `0 giây`; thiếu một phần thì
  chỉ hiện phần kia. Không có tooltip; panel chi tiết vẫn hiện ngày tuyệt đối. Dòng meta là tên trợ năng của nút mở thẻ.
- `cardMeta: (asset, ctx) => string` — chữ của app (đặt bằng `textContent`). `ctx = { formatSize, formatShortSize,
  formatDate, formatRelative, now }`. Trả về chuỗi rỗng / không phải chuỗi / ném lỗi → quay về chữ `'absolute'` (lỗi ghi
  `console.error` một lần mỗi lần mở). Cũng là một dòng.
- `nameLines: 2` (hoặc `3`) — tên thẻ gập tối đa N dòng rồi cắt bằng `…` (`data-name-lines` trên gốc, CSS thuần).

```js
// card meta ngắn gọn
TdMediaPicker.configureDefaults({ cardMeta: 'relative', nameLines: 2 });
```

<a id="media-picker-badge-va-dong-thong-tin-do-site-quyet-badges-detailfacts"></a>
## Badge và dòng thông tin do site quyết — `badges` / `detailFacts` (0.132.0)

Khung picker cố định; site chọn **badge nào** và **dòng thông tin nào** được hiện, bằng hai hook đồng bộ chỉ trả dữ liệu
(cả `open()` lẫn `configureDefaults()`; `open()` **thay** hook của defaults, không ghép). Không truyền hook → giữ nguyên
từng byte như cũ. Dữ liệu riêng cho hook đi qua `asset.extra` (xem [Hợp đồng adapter](../components/media-picker.md#hợp-đồng-adapter)).

- `badges(asset, { defaults, place })` → mảng badge hoặc `undefined`. `place` = `'card'` (thẻ lưới) | `'detail'` (panel chi
  tiết). `defaults` = badge của asset đã chuẩn hoá (bản sao; `[]` khi không có). `undefined` → `defaults`; `[]` → không có
  hàng badge. Mỗi phần tử chuẩn hoá như badge của adapter (`key`, `label` bắt buộc, `tone` lạ → `neutral`; phần tử thiếu
  `label` bị bỏ im lặng). Chip "Đã có trong thư viện", nhãn trạng thái, lý do khoá kích thước, dấu video **không** phải
  badge: luôn hiện như cũ.
- `detailFacts(asset, { defaults, formatSize, formatDate, now })` → mảng `{ key, label, value }` hoặc `undefined`.
  `defaults` = các dòng có sẵn theo thứ tự `size`, `dimensions`, `type`, `date`, `uploadedBy`, `status` (chỉ dòng có giá trị),
  `label` đã lấy từ nhãn `meta.*` (không kèm dấu `:` — kit tự thêm `:` sau mọi nhãn), `value` là chuỗi đã định dạng.
  `key` chuỗi khác rỗng, `label` chuỗi, `value` chuỗi hoặc số hữu hạn; `value` rỗng → dòng bị bỏ. Vẽ bằng `textContent`
  trong đúng `<dl class="td-media-picker__facts">` cũ. `formatSize(bytes)` / `formatDate(iso)` = cách kit định dạng; `now` =
  `Date.now()` lúc vẽ.
- Hai hook **đồng bộ**, chỉ dữ liệu (không trả Node). Hook ném lỗi, trả thứ không phải mảng (ngoài `undefined`), trả
  Promise / thenable, trùng `key` (badge: key khác rỗng), quá giới hạn (badge: > 10; dòng: > 20, `label` / `value` > 500 code
  point; dòng sai hình dạng) → kit vẽ `defaults` và `console.error` **một lần mỗi hook mỗi lần mở**.
- Badge của thẻ được tính lại mỗi lần vẽ thẻ (cả khi asset đổi) — giữ hook nhẹ, không gọi mạng.

```js
TdMediaPicker.configureDefaults({
  adapter,
  // ẩn badge "nháp" ở lưới, vẫn hiện trong chi tiết
  badges: (asset, { defaults, place }) => (place === 'card' ? defaults.filter((b) => b.key !== 'draft') : undefined),
  // bỏ dòng "Bởi", thêm "Người đăng" + một dòng riêng lấy từ extra
  detailFacts: (asset, { defaults }) => {
    const rows = defaults.filter((r) => r.key !== 'uploadedBy');
    if (asset.extra?.uploader) rows.push({ key: 'uploader', label: 'Người đăng', value: asset.extra.uploader });
    if (asset.extra?.views !== undefined) rows.push({ key: 'views', label: 'Lượt xem', value: asset.extra.views });
    return rows;
  },
});
// adapter trả thêm: { id, kind, …, extra: { uploader: 'Lan', views: 120 } }
```

<a id="media-picker-thumbnail-tai-co-nhip-thumbloader"></a>
## Thumbnail tải có nhịp — `thumbLoader` (0.111.0)

CDN ảnh của các site có luật WAF đếm cả cache HIT. Lưới 60 ảnh cuộn nhanh là vượt luật, CDN chặn 10s và ảnh hiện icon
vỡ. Từ 0.111.0 picker tải thumbnail qua [thumb loader](../components/thumb-loader.md) (bật mặc định):

- Thumbnail thẻ, ảnh bìa bộ sưu tập và ảnh xem trước của panel chi tiết in dưới dạng `<img data-td-src="…">` (không
  `src`, không `loading="lazy"`). Ô `.td-media-picker__thumb` có `data-td-thumb-cell` và `data-id` = id asset.
- Ảnh chỉ tải khi lại gần khung cuộn, theo nhịp chung cả trang (mọi lưới khác dùng loader trên cùng host chia nhịp).
- **Placeholder:** khi chờ, ô hiện ánh lướt của skeleton. Tải xong thì ảnh hiện dần (150ms). Lỗi thì thử lại sau 1,5s;
  sau 3 lần, ô hiện khung ảnh mờ ở giữa, **không bao giờ là icon vỡ**. `prefers-reduced-motion` tắt ánh lướt và hiệu ứng.
- Nút "Thử lại" của lưới và **mở lại picker** thử lại các ô đã hỏng.
- Khi CDN đang chặn, picker hiện một toast cảnh báo `labels.thumbGate` ("Bạn thao tác quá nhanh, chờ một chút nhé"),
  thời gian `max(4000ms, thời gian chặn còn lại)`. Hook `onThumbGate({ until, remainingMs })` trả `false` thì không hiện.
- Khai luật WAF: `thumbLoader: { wafBudget: { limit, windowSeconds } }` (mặc định `{ 500, 10 }`) ở `open()` hoặc
  `configureDefaults`. Object này áp cho broker cả trang.
- `thumbLoader: false`: markup cũ (`src` + `loading="lazy"`), không placeholder, không thử lại.

<a id="media-picker-luoi-du-hang-columns-fixed"></a>
## Lưới đủ hàng — `columns: 'fixed'` (0.106.0)

Mặc định (`'auto'`) lưới tự xếp theo `--td-media-picker-col-min` nên số cột đổi theo bề rộng (4, 7, 8…) và hàng cuối
của mỗi trang thường thiếu. `columns: 'fixed'` chọn số cột trong **8 / 6 / 4 / 3 / 2 / 1** (ước của 24): N lớn nhất mà
mỗi thẻ vẫn ≥ `--td-media-picker-fixed-card-min` (mặc định `135px`), cột chia đều, thẻ giãn lấp đầy. Đặt
**`pageSize: 24`** (hoặc bội của 24) thì mọi trang trừ trang cuối đều đủ hàng. Khung chờ (skeleton) = N × 2 thẻ, cùng
số cột, tự cập nhật khi đổi bề rộng.

- Số cột tính bằng JS (ResizeObserver trên vùng kết quả), ghi lên gốc `.td-media-picker`: `data-cols="N"` +
  `--td-media-picker-cols` (CSSOM, CSP an toàn). Chỉnh ngưỡng bằng token, không ghi đè class:
  `:root { --td-media-picker-fixed-card-min: 160px }`.
