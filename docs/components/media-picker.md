[Tài liệu](../README.md) › [Components](README.md) › Media picker

# Thư viện media — `TdMediaPicker.open()` / `<td-media-picker>`

Hộp thoại **full viewport** chọn ảnh / video / file từ **thư viện media của chính site**, bố cục và cách dùng giống media
picker của dcms2: thanh công cụ (Tải lên · tìm · facet gọn · phân trang), lưới **card**, panel **chi tiết** luôn mở bên
phải (form metadata, Tải về / Copy link / Xoá / Lưu), dialog **tải lên** lồng trên picker (file hoặc **URL**). Chọn **một**
hoặc **nhiều** (lựa chọn giữ qua các trang và các lần tìm). Kết quả trả về là danh sách `assetId` + ảnh chụp nhanh của
asset — picker **không** tự chèn gì vào trang. Bật option `crop` (chọn một ảnh) → sau "Chèn" có **bước cắt ảnh**, kết quả
kèm toạ độ crop + điểm trọng tâm (0.35.0, không tạo file mới).

Kit **không biết** backend của bạn. Site đưa vào một **adapter** — object gồm vài hàm `async` (`list`, `get`, tuỳ chọn
`facets`, `upload`, `uploadFromUrl`, `update`, `delete`, `download`, `collections`) tự gọi API của mình và trả dữ liệu theo đúng hình
dạng ở mục [Hợp đồng adapter](#hợp-đồng-adapter). Endpoint, envelope JSON, CSRF, **quyền**, lưu trữ, kiểm file, chặn SSRF,
kiểm usage trước khi xoá đều là việc của site ([ADR 0013](../internal/decisions/0013-media-picker-boundary.md)).

Cần **một ô form** "ảnh đại diện" (khung có tỉ lệ, xem trước, Đổi / Gỡ, gửi `assetId` theo form) → dùng
[`<td-media-field>`](media-field.md); field tự mở picker này. Chỉ cần **hiện** một lưới ảnh có sẵn trong trang và cho
chọn → [`<td-media-grid>`](media-grid.md) là đủ.

| | |
|---|---|
| Import | `import '@dazzxq/td-components/media-picker'` (class: `import { TdMediaPicker } from '@dazzxq/td-components'`) |
| Loại | API JS tĩnh (`TdMediaPicker.open()`) + custom element khai báo `<td-media-picker>` |
| Form-associated | không (ô form là [`<td-media-field>`](media-field.md)) |
| Từ phiên bản | 0.32.0 (cần `td.css`); 0.33.0 bố cục dcms2, tải từ URL, xoá, tải về, copy link, phân trang số; 0.35.0 bước cắt ảnh (option [`crop`](#cắt-ảnh--option-crop-0350)); 0.66.0 [bộ sưu tập](#bộ-sưu-tập-0660) (album, tuỳ chọn); 0.75.0 `crop.mode` / `crop.shape` |

## Ví dụ nhanh

```js
import { TdMediaPicker } from '@dazzxq/td-components/media-picker';
import { mediaAdapter } from '/assets/app/media-adapter.js'; // code của site — xem "Ví dụ adapter fetch"

// Một lần trong bootstrap của site:
TdMediaPicker.configureDefaults({
  adapter: mediaAdapter,
  capabilities: { delete: true, downloadOriginal: true, copyLink: true }, // ba nút này mặc định TẮT
});

// Mỗi lần cần chọn:
document.querySelector('#insert-image').addEventListener('click', async () => {
  const outcome = await TdMediaPicker.open({
    selection: { mode: 'multiple', maxItems: 5, kinds: ['image'] },   // tiêu đề mặc định: "Chọn ảnh"
  });
  if (outcome.status !== 'selected') return;            // huỷ: resolve, không reject
  for (const { assetId, asset, usage } of outcome.selection) {
    editor.insertImage({ id: assetId, src: asset.urls.preview, alt: usage.altText }); // app tự chèn
  }
});
```

## Ranh giới kit / app

| Kit lo | App (adapter + server của site) lo |
|---|---|
| Dialog full viewport, focus, Escape theo tầng, khoá cuộn, hộp xác nhận "bỏ thay đổi" / "xoá" | Endpoint, envelope JSON, map DTO → `MediaAsset` |
| Ô tìm (debounce 250ms), facet gọn, phân trang (cursor hoặc số trang); request cũ không bao giờ thắng | Auth, CSRF, 2FA / xác thực lại, **quyền**, audit, rate limit |
| Trạng thái đang tải (skeleton, số thẻ khớp khung lưới; 30 khi chưa đo được) / rỗng / lỗi / "Thử lại" | Chuẩn hoá lỗi thành `MediaAdapterError` (chữ an toàn cho người dùng) |
| Lưới card + panel chi tiết, chọn đơn / nhiều + `maxItems` | Album, brand, tag, bản quyền… (đưa vào qua facet + descriptor; muốn album là **cấp điều hướng** có thẻ + breadcrumb thì cài [`collections`](#bộ-sưu-tập-0660)) |
| Dialog tải lên: tiến độ, huỷ, "dùng lại ảnh cũ"; ô URL (kiểm cú pháp cho **tiện**, không phải bảo mật) | Kiểm file thật (magic byte, re-encode, dung lượng), dedup SHA-256, **chặn SSRF** khi tải từ URL |
| Nút Xoá + hộp xác nhận + hiển thị danh sách "đang được dùng" do server trả | **Kiểm usage + quyền trước khi xoá** — kit không bao giờ tự kiểm |
| Tải về (`<a download>` tạm, blob không bao giờ mở trong tab), Copy link | URL tải ký / `Content-Disposition`, bảng `media_usages`, chèn vào nội dung |
| Bàn phím, trợ năng, nhãn tiếng Việt, render text an toàn, CSP strict | Validate lại **mọi thứ** ở server |

Adapter là **object callback**, không bao giờ là chuỗi URL endpoint. Kit không đọc HTTP status, không nối URL, không
đoán envelope.

## Bố cục

```
┌──────────────────────────────────────────────────────────────────────────────┐
│ Chọn ảnh                                                                   × │  header (viền dưới)
├──────────────────────────────────────────────────────────────────────────────┤
│ [⇪ Tải lên] [🔍 Tìm kiếm media…        ] [Tất cả ▾] [◯ Của tôi]  Hiển thị 1-30 / 60 media ‹ › │  toolbar (1 hàng)
├───────────────────────────────────────────────────────┬──────────────────────┤
│ ┌──────┐ ┌──────┐ ┌──────┐ ┌──────┐                    │ ┌──────────────────┐ │
│ │ 3:2  │ │      │ │      │ │      │   ← chỉ vùng này   │ │   xem trước 1:1  │ │
│ ├──────┤ ├──────┤ ├──────┤ ├──────┤     cuộn           │ └──────────────────┘ │
│ │tên   │ │      │ │      │ │      │                    │ TÊN FILE             │
│ │cỡ•ngày│ │      │ │      │ │      │                    │ form metadata        │
│ └──────┘ └──────┘ └──────┘ └──────┘                    │ ──────────────────── │
│                                                       │ Kích thước: …        │
│                                                       │ ──────────────────── │
│                                                       │ [Tải về][Copy][Xoá][Lưu] │
├───────────────────────────────────────────────────────┴──────────────────────┤
│ [2/5 đã chọn ×]                                                  [Đóng] [Chèn (2)] │  footer (viền trên)
└──────────────────────────────────────────────────────────────────────────────┘
```

- **Full viewport ở mọi kích thước**: root `.td-modal.td-modal--viewport.td-media-picker` (`100% × 100dvh`, không bo
  góc, chỉ fade). Không còn bottom sheet. Header / footer **cộng thêm** `env(safe-area-inset-*)` vào padding gốc (tai thỏ,
  thanh home của iOS); body chỉ nhận inset hai bên.
- **Content** hai cột `[danh sách | chi tiết 25rem]`, cách nhau `1rem`. Chỉ danh sách cuộn; panel chi tiết cuộn riêng khi
  dài. Breakpoint **720px** (0.34.0, [ADR 0014](../internal/decisions/0014-breakpoints-container-queries.md); dcms2 / 0.33.0: 768px). Dialog luôn phủ kín màn hình ở mọi kích thước.
- **Dưới 1024px** (0.36.0): facet rời toolbar vào **sheet "Bộ lọc"**; **dưới 720px** phân trang nằm **dưới lưới**, footer
  một hàng — [Toolbar dưới 1024px](#toolbar-dưới-1024px--sheet-bộ-lọc-0360).
- **Tiêu đề mặc định theo `selection.kinds`**: `['image']` "Chọn ảnh", `['video']` "Chọn video", `['file']` "Chọn tài liệu",
  còn lại "Chọn media". Option `title` của `open()` thắng.

### Thanh công cụ + facet gọn

Mọi control là component kit, theo thứ tự. Từ **1024px** toolbar **luôn một hàng** như dcms2, không xuống dòng: ô tìm giữ
tối thiểu 200px, nhóm facet không đủ chỗ thì **cuộn ngang ngay trong hàng** (focus bằng bàn phím tự cuộn tới facet, vòng
focus không bị cắt; menu dropdown / chip nổi trên lớp popover nên không bị cắt). Dưới 1024px facet chuyển vào sheet "Bộ lọc"
(mục kế tiếp).

| # | Control | Ghi chú |
|---|---|---|
| 1 | `<td-button variant="primary" icon="upload">` "Tải lên" | Mở [dialog tải lên](#dialog-tải-lên). Chỉ hiện khi có `upload` hoặc `uploadFromUrl` (và capability bật) |
| 2 | `<td-input-field type="search">` | Placeholder "Tìm kiếm media…", `aria-label` "Tìm media". Debounce 250ms, Enter = tìm ngay, Escape khi có chữ = xoá chữ |
| 3 | Facet (theo thứ tự descriptor) | **Không nhãn hiển thị** — nhãn descriptor thành `aria-label` / placeholder (bảng dưới) |
| 4 | Phân trang | Đẩy sang phải; ẩn khi chỉ có một trang ([Phân trang](#phân-trang--hai-chế-độ)) |

| `type` facet | Control | Giá trị trong `filters[key]` |
|---|---|---|
| `single` | [`td-dropdown`](dropdown.md) `searchable="false" allow-clear="false"`, `min-width` 150px; option đầu "Tất cả" (giá trị rỗng = bỏ lọc) | `Scalar` (giữ kiểu); "Tất cả" → không có key |
| `toggle` | [`td-toggle`](toggle.md) `size="sm"` inline, nhãn = `label` của descriptor | bật = `options[0].value` (không có → `true`); tắt → không có key |
| `multiple` | [`td-chip-input`](chip-input.md) `selection-only`, `min-width` 200px | `Scalar[]`; rỗng → không có key |

Sắp xếp "Mới nhất / Cũ nhất" = một facet `single` key `sort` do adapter hiểu (kit không có UI sắp xếp riêng).

### Toolbar dưới 1024px + sheet "Bộ lọc" (0.36.0)

Từ 720–1023px facet bị cắt khi cuộn ngang, dưới 720px toolbar cũ chiếm 4 hàng (≈ 250px). Giờ toolbar **một hàng** ở mọi
độ rộng:

| Độ rộng | Toolbar | Phân trang |
|---|---|---|
| ≥ 1024px | Như trên (facet trong hàng, cuộn ngang) | Cuối toolbar |
| 720–1023px | [Tải lên — chỉ icon] [ô tìm] [**Bộ lọc** + badge] | Cuối toolbar |
| < 720px | [Tải lên — chỉ icon, 44px] [ô tìm] [**Bộ lọc** — chỉ icon, 44px + badge] | **Dưới lưới** (cuối vùng cuộn kết quả) |

- Nút "Bộ lọc" (`icon="filter"`, `aria-haspopup="dialog"`) chỉ có khi adapter khai báo facet. Badge số = số bộ lọc **đang
  áp** (ẩn khi 0); tên truy cập "Bộ lọc, {n} đang áp dụng" (`labels.filtersActive`).
- **Sheet bộ lọc** = hộp thoại lồng (cỡ `sm`; dưới 720px là bottom sheet của [modal](modal.md)), chứa **mọi** facet
  adapter khai báo, xếp dọc rộng hết, footer "Xoá lọc" · "Áp dụng". Không thêm facet hay sắp xếp mới.
- Sheet làm trên **bản nháp**: đổi control trong sheet không gọi `list`, không đổi badge. **"Áp dụng"** = một lần commit
  (về trang 1, đúng **một** request `list`; nháp trùng bộ lọc đang áp → không request) rồi đóng, focus về nút. **"Xoá
  lọc"** chỉ xoá nháp (sheet vẫn mở). **× / Escape / đóng picker** = bỏ nháp, bộ lọc đang áp giữ nguyên. Descriptor facet
  tải về trong lúc sheet mở được áp **sau khi** sheet đóng.
- Quay lại ≥ 1024px: facet trong toolbar mang đúng giá trị đã áp từ sheet.

### Card

Mỗi mục là một item [`td-media-grid`](media-grid.md) (`select-mode="tick"`):

```html
<div data-td-media-item data-id="…" class="td-media-picker__card" data-kind="image" data-status="ready" [data-viewing] [data-selected]>
  <button data-td-media-open class="td-media-picker__open">
    <span class="td-media-picker__thumb"><img …></span>            <!-- 3:2, object-fit: contain, nền muted -->
    <span class="td-media-picker__info">
      <span class="td-media-picker__name" title="tên đầy đủ">…</span> <!-- 1 dòng, cắt … -->
      <span class="td-media-picker__meta">241.05 KB • 13/09/2026 15:30</span>
      [<span class="td-media-picker__badges">td-badge…</span>]
    </span>
  </button>
  <button class="td-media-grid__tick td-media-grid__tick--mark" aria-pressed="…">   <!-- góc trên-phải, chỉ ở chế độ nhiều -->
    <span class="td-check td-check--lg td-check--on-media" aria-hidden="true">✓</span>  <!-- 0.36.0: ô tick chung, 20px -->
  </button>
</div>
```

- Ngày định dạng bằng `Intl` theo `locale` (`vi` → `DD/MM/YYYY HH:mm` như dcms2).
- Video: thumb là poster + icon video ở góc. File: icon loại file cỡ lớn. `processing` / `failed`: lớp phủ trạng thái, không
  chọn được.
- Cột lưới tối thiểu 200px (220px ≥ 1280px, 170px ở 720–1023px — cột chi tiết hẹp lại `clamp(15rem, 38vw, 400px)` để lưới giữ hai cột trên iPad dọc / máy gập mở, 150px < 720px).
- Màn hình thấp (≤ 500px — điện thoại xoay ngang): toolbar / header / footer gọn hơn, vẫn thấy ít nhất một hàng card.

**Trạng thái card = màu viền 2px** (token mới, mặc định trỏ token có sẵn):

| Trạng thái | Token | Mặc định |
|---|---|---|
| Hover | `--td-media-picker-card-hover` | `var(--td-media-picker-card-viewing)` |
| Đang xem (`[data-viewing]`) | `--td-media-picker-card-viewing` | `var(--td-accent)` |
| Đã chọn (`[data-selected]`) | `--td-media-picker-card-checked` | `var(--td-color-success)` |

Đã chọn thắng đang xem. Ô tick (0.36.0) là [ô tick chung](checkbox.md#phần-hình-dùng-chung-td-check-0360) — đúng hình
`td-checkbox`, màu `--td-checkbox-color`; `--td-media-picker-card-checked` chỉ còn tô **viền card**. Ở chế độ nhiều, thumb của mục đã chọn mờ `--td-media-picker-checked-opacity` (0.7). Cả ba màu viền
được `test:contrast` kiểm ≥ 3:1 trên nền card — đổi token thì giữ ngưỡng đó. `forced-colors`: viền `Highlight` /
`CanvasText`. Token khác: `--td-media-picker-detail-w` (25rem), `--td-media-picker-col-min`, `--td-media-picker-gap`,
`--td-media-picker-list-bg`, `--td-media-picker-card-radius`, `--td-media-picker-card-shadow` — khai báo trong `src/styles/components/media-picker.css`
(trang [Tuỳ biến giao diện](../customization/theming.md) chỉ liệt kê ba màu viền card).

### Thẻ gọn — `cardMeta` + `nameLines` (0.118.0)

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

### Badge và dòng thông tin do site quyết — `badges` / `detailFacts` (0.132.0)

Khung picker cố định; site chọn **badge nào** và **dòng thông tin nào** được hiện, bằng hai hook đồng bộ chỉ trả dữ liệu
(cả `open()` lẫn `configureDefaults()`; `open()` **thay** hook của defaults, không ghép). Không truyền hook → giữ nguyên
từng byte như cũ. Dữ liệu riêng cho hook đi qua `asset.extra` (xem [Hợp đồng adapter](#hợp-đồng-adapter)).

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

### Thumbnail tải có nhịp — `thumbLoader` (0.111.0)

CDN ảnh của các site có luật WAF đếm cả cache HIT. Lưới 60 ảnh cuộn nhanh là vượt luật, CDN chặn 10s và ảnh hiện icon
vỡ. Từ 0.111.0 picker tải thumbnail qua [thumb loader](thumb-loader.md) (bật mặc định):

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

### Lưới đủ hàng — `columns: 'fixed'` (0.106.0)

Mặc định (`'auto'`) lưới tự xếp theo `--td-media-picker-col-min` nên số cột đổi theo bề rộng (4, 7, 8…) và hàng cuối
của mỗi trang thường thiếu. `columns: 'fixed'` chọn số cột trong **8 / 6 / 4 / 3 / 2 / 1** (ước của 24): N lớn nhất mà
mỗi thẻ vẫn ≥ `--td-media-picker-fixed-card-min` (mặc định `135px`), cột chia đều, thẻ giãn lấp đầy. Đặt
**`pageSize: 24`** (hoặc bội của 24) thì mọi trang trừ trang cuối đều đủ hàng. Khung chờ (skeleton) = N × 2 thẻ, cùng
số cột, tự cập nhật khi đổi bề rộng.

- Số cột tính bằng JS (ResizeObserver trên vùng kết quả), ghi lên gốc `.td-media-picker`: `data-cols="N"` +
  `--td-media-picker-cols` (CSSOM, CSP an toàn). Chỉnh ngưỡng bằng token, không ghi đè class:
  `:root { --td-media-picker-fixed-card-min: 160px }`.

### Panel chi tiết (luôn mở)

Từ trên xuống: **xem trước vuông 1:1** (`contain`; video = poster, không nhúng player; file = icon + tên) → "TÊN FILE" →
**form `assetFields` luôn mở inline** (khi `editMetadata` được phép; không thì field hiện dạng chữ) → các dòng info
("Kích thước", "Độ phân giải", "Loại", "Tải lên", "Bởi"; 0.132.0: site đổi được bằng [`detailFacts`](#badge-và-dòng-thông-tin-do-site-quyết--badges--detailfacts-01320)) → **hàng nút**: ba nút **chỉ icon** ở đầu hàng, "Lưu" (có chữ) ở cuối hàng (0.110.0), mỗi nút chỉ hiện khi được phép:

| # | Nút | Hiện khi |
|---|---|---|
| 1 | "Tải về": `<td-action-button action="download" size="sm">` (0.110.0, chỉ icon; nhãn = tên truy cập + tooltip; đang tải → `loading`) | `canDo('downloadOriginal')` + có `adapter.download` — [Tải về](#tải-về-bản-gốc) |
| 2 | "Copy link" (`<td-copy size="sm">`, chỉ icon) | `capabilities.copyLink` — [Copy link](#copy-link) |
| 3 | "Xoá": `<td-action-button action="delete" size="sm">` (0.110.0, chỉ icon, tone `danger`; nhãn theo `labels.delete`, site đổi thành "Lưu trữ" thì tooltip đổi theo) | `canDo('delete')` + có `adapter.delete` — [Xoá](#xoá) |
| 4 | "Lưu" (success sm, icon `check`) | Có form sửa; **chỉ bật khi form bẩn** |

- **Luôn có xem trước** (0.36.0, từ 720px; thứ tự: mục đang xem nếu còn trong kết quả → mục **đã chọn** đầu tiên có trong
  kết quả → mục đầu tiên; kết quả rỗng → panel về trạng thái trống; không bao giờ đổi lựa chọn): mở picker và sau **mỗi** lần tải danh sách (tìm, lọc, đổi trang, tải lại), nếu
  không có mục nào đang xem (hoặc mục đang xem không còn trong kết quả) thì panel **xem trước asset đầu tiên** (card có
  `data-viewing`) — **không chọn**: "Chèn" vẫn khoá tới khi người dùng chọn. Mục đang xem còn trong kết quả → giữ; form
  đang sửa dở không bị thay. Dưới 720px không tự mở (lưới hiện trước). [ADR 0013 › Bổ sung v0.36](../internal/decisions/0013-media-picker-boundary.md#bổ-sung-v036).
- Chưa xem gì (danh sách rỗng, hoặc < 720px): `td-empty-state` "Chọn một ảnh để xem chi tiết" / "Bấm vào ảnh trong danh
  sách bên trái". Đang tải bản mới (`get`): skeleton theo bố cục panel.
- **Lưới rỗng** (0.89.0): empty state căn giữa ngang + dọc trong pane lưới, cùng kiểu với pane chi tiết (không viền đứt,
  không nền khối; icon 40px trong vòng tròn nền nhạt, tiêu đề, một dòng gợi ý, nút khi có). Ba trường hợp:
  - Có tìm / lọc mà không ra kết quả: "Không tìm thấy ảnh phù hợp", gợi ý nêu các bộ lọc đang bật (`Đang lọc: Từ khoá
    "abc" · Album: Tin tức · Chỉ của tôi`; nhãn lấy từ descriptor facet hiện tại, tối đa 3 mục rồi "và N bộ lọc khác",
    từ khoá quá 40 ký tự thì cắt + "…"), nút **"Xoá bộ lọc"**: xoá ô tìm, đưa mọi facet về mặc định, tải lại trang 1
    bằng **một** request list (+ facet, + dải album nếu có), focus về ô tìm.
  - Thư viện trống: "Chưa có ảnh nào" / "Tải ảnh lên để bắt đầu" + nút **"Tải ảnh lên"** (mở đúng dialog của nút Tải lên
    trên toolbar). Picker không tải lên được (không có `upload` / `uploadFromUrl`) → gợi ý "Ảnh tải lên sẽ hiện ở đây",
    không có nút.
  - Đang tải: skeleton như cũ, không hiện empty state.
- **Lưu tường minh**, không bao giờ autosave: nút "Lưu", **Enter trong ô một dòng** (chỉ trong phạm vi ô), Ctrl/⌘+Enter
  trong textarea. Lưu xong → toast "Đã lưu thay đổi" + live region.
- Đổi sang mục khác khi form đang bẩn → hỏi "Bỏ thay đổi?" trước (dcms2 mất dữ liệu im lặng).

### Footer

Căn phải: "Đóng" (secondary) và "Chèn" / "Chèn ({n})" (primary, disabled khi chưa chọn gì). Bên trái, **chỉ ở chế độ
nhiều**, một **chip "{n} đã chọn ×"** (0.36.0; "{n}/{max} đã chọn" khi có `maxItems`): vừa là số đếm (cho thấy lựa chọn trải
qua nhiều trang — dcms2 không có), vừa là nút "Bỏ chọn tất cả" (tên đọc "Bỏ chọn tất cả ({n} đã chọn)", cập nhật mỗi lần
chọn / bỏ). Không chọn gì → không có chip. Footer luôn **một hàng**. Nhãn: `selectedChip`, `selectedChipMax`,
`clearSelectionChip` (`selected` / `selectedMax` là nhãn cũ trước 0.36.0, footer không dùng nữa).

### Chuyển động mở / đóng (0.62.0)

Picker dùng **cùng chuyển động với [modal](modal.md)**: ≥ 720px vào bằng `scale(0.95) → 1` (lò xo 300ms) + fade 200ms, ra
`scale(0.95)` 200ms + fade 150ms; < 720px (picker toàn màn hình) trượt từ dưới lên như bottom-sheet của modal (không
overshoot, tránh hở mép). Màn chắn (scrim) và `prefers-reduced-motion` (chỉ fade, không scale/trượt) lấy từ `modal.css`,
focus vào ô tìm kiếm vẫn đúng thời điểm cũ. Trước 0.62.0 picker chỉ fade. Site muốn lại kiểu chỉ fade:

```css
:root {
  --td-media-picker-enter-from: none;  /* ≥ 720px */
  --td-media-picker-sheet-from: none;  /* < 720px */
}
```

## Hợp đồng adapter

Typedef JSDoc nằm trong `src/utils/media-picker-core.js` (đúng tên / trường của hợp đồng dsuite). Interface **chốt từ
0.32.0**; 0.33.0 chỉ **thêm** phần tuỳ chọn (`uploadFromUrl`, `capabilities.uploadFromUrl` / `copyLink`,
`MediaListRequest.page`), 0.66.0 thêm `collections` + `collectionId` — adapter 0.32 chạy y nguyên.

```ts
type Scalar = string | number | boolean | null;
type FilterValue = Scalar | Scalar[];

interface MediaListRequest {
  query: string;                          // đã trim
  filters: Record<string, FilterValue>;   // bản sao — adapter sửa cũng không ảnh hưởng picker
  cursor: string | null;                  // opaque với kit (null = trang đầu; luôn null ở pagination 'pages')
  page?: number;                          // 0.33: chỉ ở pagination 'pages' — số trang, bắt đầu từ 1
  limit: number;                          // = pageSize (mặc định 30); 0.110: pageSize 'auto' → đo lại mỗi reset, có thể khác giữa hai lần reset
  collectionId?: string | null;           // 0.66: CHỈ phiên có bộ sưu tập — null = cấp ngoài, id = đang trong bộ sưu tập
  sort?: { key: string; direction: 'asc' | 'desc' };   // kit không đặt (muốn sắp xếp: facet key `sort`)
  context?: unknown;                      // chuyển nguyên từ options.context, kit không đọc
  kinds: ('image' | 'video' | 'file')[] | null;        // từ selection.kinds — adapter NÊN lọc
  signal: AbortSignal;
}

interface MediaAsset {
  id: string;                             // danh tính (opaque, ≤ 512 ký tự)
  version?: string | number;              // gửi lại trong update() để phát hiện xung đột
  kind: 'image' | 'video' | 'file';
  status: 'pending' | 'processing' | 'ready' | 'failed' | 'archived';  // chỉ 'ready' chọn được
  name: string;
  mimeType: string;
  byteSize: number;
  width?: number; height?: number;
  createdAt?: string;                     // ISO, hiển thị theo locale
  uploadedByLabel?: string;
  urls: { thumbnail: string; preview: string };   // CHỈ để hiển thị (và copy link); video: poster
                                                  // 0.35: bật crop ⇒ preview PHẢI là ảnh nguyên, không cắt sẵn (bất kỳ cỡ)
  defaultAltText?: string;
  metadata: Record<string, unknown>;      // giá trị đầu của form assetFields (theo key)
  badges?: { key: string; label: string; tone?: 'neutral' | 'info' | 'success' | 'warning' | 'danger' }[];
  capabilities?: Partial<MediaCapabilities>;      // chỉ được THU HẸP cờ top-level
  extra?: Record<string, string | number | boolean>; // 0.132: dữ liệu riêng của site, phẳng, ≤ 50 key — kit không
                                                  // hiện, không đọc; chỉ chuyển cho hook badges / detailFacts
}

interface MediaPage {
  items: MediaAsset[];
  nextCursor: string | null;              // null = hết (pagination 'pages': bỏ qua)
  previousCursor?: string | null;         // kit không dùng — tự giữ chồng cursor
  total?: number;                         // số nguyên ≥ 0; BẮT BUỘC ở pagination 'pages'
                                          // 0.110: số khớp query + filters (không phải cả kho) — loadMore hiện "n/total"
}

interface FacetOption { value: Scalar; label: string; count?: number; disabled?: boolean }
interface FacetDescriptor { key: string; label: string; type: 'single' | 'multiple' | 'toggle'; options: FacetOption[] }

interface FieldDescriptor {
  key: string;
  label: string;
  scope?: 'upload' | 'asset';
  control: 'text' | 'textarea' | 'url' | 'select' | 'multiselect' | 'date' | 'readonly';
  required?: boolean;                     // gợi ý giao diện — server quyết
  helpText?: string;
  options?: FacetOption[];
  loadOptions?(query: string, o: { signal: AbortSignal }): Promise<FacetOption[]>;
  createOption?(label: string, o: { signal: AbortSignal }): Promise<FacetOption>;
  visibleWhen?(values: Record<string, unknown>, asset?: MediaAsset): boolean;
}

interface MediaCapabilities {
  search: boolean; upload: boolean; editMetadata: boolean;
  delete: boolean; downloadOriginal: boolean;    // mặc định false — site bật tường minh
  uploadFromUrl: boolean;                        // 0.33: suy ra !!adapter.uploadFromUrl
  copyLink: boolean;                             // 0.33: mặc định false
  collections: boolean;                          // 0.66: suy ra !!adapter.collections (cờ của PHIÊN, không đọc từ asset.capabilities)
}

// 0.66 — thẻ bộ sưu tập (album) do adapter.collections() trả về
interface CollectionCard { id: string; label: string; count?: number; coverUrl?: string; description?: string }

interface UploadProgress { loaded: number; total?: number; percent?: number }
interface UploadResult {
  asset: MediaAsset;
  deduplication: { outcome: 'created' } | { outcome: 'exact-reused'; matchedAssetId: string };  // matchedAssetId === asset.id
}

interface UsageSummary { id: string; label: string; kind?: string; href?: string }
type DeleteResult =
  | { status: 'deleted'; id: string }
  | { status: 'blocked'; reason: 'in-use'; usageCount: number; usages: UsageSummary[]; truncated?: boolean };
type DownloadResult = { url: string; filename: string; expiresAt?: string } | { blob: Blob; filename: string };

interface MediaAdapterError extends Error {
  code: 'validation' | 'unauthorized' | 'forbidden' | 'conflict' | 'not-found' | 'rate-limited' | 'network' | 'server';
  userMessage?: string;                   // chữ DUY NHẤT người dùng thấy
  fieldErrors?: Record<string, string[]>; // key = FieldDescriptor.key (tải từ URL: thêm key `url`)
  retryable?: boolean;
}

interface MediaPickerAdapter {
  list(request: MediaListRequest): Promise<MediaPage>;                          // bắt buộc
  get(id: string, o: { context?: unknown; signal: AbortSignal }): Promise<MediaAsset>;   // bắt buộc
  facets?(request: { query: string; filters: Record<string, FilterValue>; context?: unknown; collectionId?: string | null;
    signal: AbortSignal }): Promise<FacetDescriptor[]>;                         // 0.66: collectionId (phiên có bộ sưu tập)
  upload?(file: File, o: { fields: Record<string, unknown>; context?: unknown; collectionId?: string | null;
    signal: AbortSignal; onProgress(p: UploadProgress): void }): Promise<UploadResult>;
  uploadFromUrl?(url: string, o: { fields: Record<string, unknown>; context?: unknown; collectionId?: string | null;
    signal: AbortSignal; onProgress?(p: UploadProgress): void }): Promise<UploadResult>;             // 0.33
  collections?(request: { query: string; filters: Record<string, FilterValue>; context?: unknown; signal: AbortSignal })
    : Promise<{ items: CollectionCard[]; truncated?: boolean }>;                // 0.66 — xem "Bộ sưu tập"

  update?(id: string, patch: { fields: Record<string, unknown>; version?: string | number },
    o: { context?: unknown; signal: AbortSignal }): Promise<MediaAsset>;
  delete?(id: string, o: { context?: unknown; signal: AbortSignal }): Promise<DeleteResult>;
  download?(id: string, o: { rendition: 'original'; context?: unknown; signal: AbortSignal }): Promise<DownloadResult>;
  createCropDerivative?(o: { sourceAssetId: string; crop: { normalized: { x: number; y: number; width: number; height: number } };
    focalPoint: { x: number; y: number } | null; signal: AbortSignal }): Promise<MediaAsset>;   // 0.119 — crop.output 'new-asset'
}
```

**`urls.preview` khi bật crop (0.35.0).** Bước cắt hiển thị `urls.preview` và tính toạ độ trên chính ảnh đó, nên khi
picker mở với `crop.enabled` ảnh preview **phải là toàn bộ ảnh gốc, không cắt sẵn** (bất kỳ cỡ — bản 1600px là đủ;
thumbnail vuông thì không). `width` / `height` (kích thước gốc **sau** khi server chuẩn hoá EXIF) nên có: có thì kết quả
có `pixels` và kit kiểm được tỉ lệ — preview lệch tỉ lệ > 1 % so với `width/height` ⇒ bước cắt báo lỗi, nút "Chèn" khoá
(fail closed, không bao giờ ra toạ độ từ ảnh đã cắt). Không có `width/height` ⇒ kết quả chỉ có `normalized`.

**Kit làm gì với dữ liệu adapter trả về** (an toàn khi adapter sai, không vỡ trang):

- Asset thiếu `id` chuỗi, `kind` / `status` ngoài danh sách, không phải object → bị bỏ (một cảnh báo console). Id trùng
  trong một trang → giữ cái đầu. `list()` trả thứ không phải `{ items: [] }` → coi như lỗi `server`.
- `urls.*` qua cổng URL (`https:`; `http:` chỉ khi trang là `http:`; tương đối) — sai → coi như không có ảnh.
- Mục sai `kinds` (khi có `selection.kinds`) bị **ẩn** dù adapter không lọc; mục `status ≠ 'ready'` hiện nhưng **không
  chọn được** (thông báo `labels.notReady`).
- Facet / descriptor sai kiểu hoặc trùng `key` → bỏ (cái đầu thắng) + cảnh báo.
- 0.66: thẻ bộ sưu tập sai `id` / thiếu `label` / `id` trùng → bỏ; `coverUrl` không qua cổng URL → thẻ hiện icon thay ảnh;
  `collections()` trả thứ không phải `{ items: [] }` → coi như lỗi `server` (chi tiết ở [Bộ sưu tập](#bộ-sưu-tập-0660)).
- Giá trị option là `Scalar` và **giữ đúng kiểu**: `1` khác `"1"`, `null`, `false` đều đến adapter nguyên kiểu (trong
  `filters` và trong `update().fields`).
- `UploadResult` sai hợp đồng (không phải `created`, hoặc `exact-reused` mà `matchedAssetId !== asset.id`), `DeleteResult` /
  `DownloadResult` sai hình dạng → coi như lỗi `server`.

### Kit gọi adapter khi nào, với signal nào

Mỗi "khe" (`list`, `facets`, `collections`, `get` chi tiết, `update`, trang, `delete` theo asset, `download`, `uploadFromUrl`) chỉ có
**một** request còn hiệu lực: gọi mới → abort `signal` cũ; kết quả về muộn bị **bỏ** kể cả khi adapter phớt lờ `signal`
(latest-wins). Đóng picker → abort **mọi** request đang chạy, kể cả upload. Đóng dialog tải lên → abort các tác vụ của nó.

**Không cache trang list**: mỗi lần đổi query / filter / trang, quay lại query cũ hay "Thử lại" đều là một lời gọi `list`
mới. Chỉ **facet** (theo query + filter) và **asset theo id** được giữ trong một lần mở; upload / update / xoá thành công
xoá cache facet; đóng picker xoá hết. Không localStorage, không cache liên phiên.

| Hàm | Kit gọi khi | Signal bị abort khi |
|---|---|---|
| `list` | Mở picker; gõ ô tìm (**debounce 250ms**; Enter = gọi ngay); đổi facet (về trang 1); đổi trang; "Thử lại"; sau upload (trang 1) / update / xoá (trang hiện tại) | Có `list` mới (đổi query / filter; `pages`: bấm trang khác); đóng picker |
| `facets` | Mở picker; cùng nhịp với `list` do đổi query / filter (cùng query + filter đã tải → dùng lại); sau upload / update / xoá | Như `list` |
| `collections` (0.66) | Chỉ khi adapter có hàm này, đang ở **cấp ngoài** và đã gõ tìm (hoặc bật `showWithoutQuery`): sau debounce, mở picker, đổi facet, quay lại từ một bộ sưu tập (nếu không dùng lại được dải cũ) | Có `collections` mới; xoá hết chữ tìm; vào bộ sưu tập; đóng picker |
| `get` (initial) | Mở picker có `selection.initialIds`: song song từng id, chung một signal, tối đa `maxItems`, bỏ id trùng | Người dùng đổi lựa chọn trước khi xong; đóng picker |
| `get` (chi tiết) | Mở chi tiết một mục (trong lúc chờ hiện bản từ lưới); "Tải lại" sau lỗi `conflict` | Mở chi tiết mục khác; đóng picker |
| `upload` | Mỗi file thả / chọn trong dialog tải lên (sau lọc `accept` / `maxSize`) | Bấm xoá dòng file; đóng dialog (sau khi đồng ý huỷ); đóng picker |
| `uploadFromUrl` | Bấm "Tải lên" hoặc Enter trong ô URL (URL qua `validateRemoteUrl`); một tác vụ một lúc | Bấm "Huỷ"; đóng dialog / picker |
| `update` | Bấm "Lưu" / Enter trong ô một dòng / Ctrl/⌘+Enter — không bao giờ tự lưu | Đóng picker (sau khi đồng ý bỏ thay đổi) |
| `delete` | Bấm "Xoá" trong hộp xác nhận (chạy trong lúc hộp còn mở, nút busy) | Đóng picker |
| `download` | Bấm "Tải về" | Bấm lại / mục khác; đóng picker |
| `createCropDerivative` (0.119) | `crop.output: 'new-asset'`: bấm "Chèn" của bước cắt (mỗi lần thử lại là một lời gọi mới) | Escape / × / "Quay lại" của bước cắt; đóng picker |

`initialIds` áp **một lần**, theo thứ tự gốc, khi lời gọi cuối cùng xong; id nào lỗi bị bỏ (cảnh báo). Trong lúc chờ,
footer hiện "Đang tải lựa chọn…" nhưng vẫn chọn / xác nhận được; xác nhận trước khi xong → kết quả theo lựa chọn hiện tại.

## Cấu hình mặc định — `configureDefaults`

```js
TdMediaPicker.configureDefaults({
  adapter,                        // bắt buộc phải có list() + get(), không thì TypeError (giữ mặc định cũ)
  capabilities: { delete: true, downloadOriginal: true, copyLink: true }, // thiếu → suy từ method (xem "Capability ≠ quyền")
  assetFields: [/* FieldDescriptor — form trong panel chi tiết */],
  uploadFields: [/* FieldDescriptor — các ô trên đầu dialog tải lên */],
  messages: { title: 'Kho ảnh' }, // ghi đè nhãn cho mọi lần mở
  context: { siteId: 3 },         // chuyển nguyên vào mọi lời gọi adapter
  upload: { accept: 'image/*', maxSize: '10MB', acceptLabel: 'JPG, PNG, WEBP' }, // 0.90: + imageResize: { … }
  pageSize: 30,                   // 0.110: hoặc 'auto' (+ maxPageSize)
  pagination: 'cursor',           // hoặc 'pages'
  loadMore: false,                // 0.110: true | { trigger: 'auto' | 'button', maxItems }
  thumbLoader: { wafBudget: { limit: 2000 } }, // 0.111: luật WAF của CDN ảnh; false = tắt
  onThumbGate: (info) => {},      // 0.111: CDN đang chặn; trả false = không hiện toast
  beforeApply: async (selection, { signal }) => true, // 0.117: cổng kiểm trước khi "Chèn" kết thúc
  badges: (asset, { defaults, place }) => undefined,  // 0.132: badge do site quyết
  detailFacts: (asset, { defaults }) => undefined,    // 0.132: dòng thông tin chi tiết do site quyết
});
TdMediaPicker.defaults;           // bản sao nông của object đã cấu hình
```

- Registry cấp **module** (không biến `window`). Mỗi lần gọi **thay thế toàn bộ** object (không merge) — gọi một lần
  trong bootstrap. Không có nhiều backend trên một trang.
- Thứ tự resolve **mỗi lần mở** (merge nông theo key, giá trị `undefined` không ghi đè):
  **tham số `open()`** > **`field.pickerOptions`** > **`field.adapter`** > **defaults**.
- `selection` **không bao giờ** lấy từ defaults: luôn do người gọi `open()` hoặc [media field](media-field.md) quyết.
  `initialCollection` (0.66) cũng vậy. `collections: { showWithoutQuery }` và `autoSelectFirst` (0.67) thì lấy được từ defaults (`false` ở defaults tắt cho cả site; `true` ở defaults bật cả picker `multiple`, xem [Tự chọn ảnh đầu](#tự-chọn-ảnh-đầu-khi-mở--autoselectfirst-0670)).
- Không resolve được adapter hợp lệ → `open()` ném `TypeError` đồng bộ (lỗi lập trình).

## Mở picker — `TdMediaPicker.open(options)`

```js
const outcome = await TdMediaPicker.open({
  selection: { mode: 'single', initialIds: ['a_9f2c'], kinds: ['image'] },
  initialQuery: '', initialFilters: { album: 2 },
  title: 'Chọn ảnh đại diện',
});
```

`OpenMediaPickerOptions` (mọi key ngoài `selection` đều có thể đến từ defaults):

| Key | Kiểu | Mặc định | Ghi chú |
|---|---|---|---|
| `adapter` | `MediaPickerAdapter` | defaults | Bắt buộc có `list` + `get` |
| `capabilities` | `Partial<MediaCapabilities>` | suy từ adapter | Xem dưới |
| `assetFields` / `uploadFields` | `FieldDescriptor[]` | `[]` | Form trong chi tiết / ô trên đầu dialog tải lên |
| `selection.mode` | `'single'` \| `'multiple'` | `'single'` | |
| `selection.maxItems` | số ≥ 1 | không giới hạn (đơn = 1) | Đếm **toàn cục**, kể cả mục đã chọn ở trang / lần tìm khác |
| `selection.initialIds` | `string[]` | `[]` | Đã chọn sẵn khi mở (gọi `get`) |
| `selection.kinds` | `('image'\|'video'\|'file')[]` | mọi loại | Chuyển vào `MediaListRequest.kinds`; kit ẩn mục sai loại; quyết định tiêu đề mặc định |
| `selection.minSize` | `{ width?: number, height?: number }` \| `null` | — | 0.117.0: ảnh nhỏ hơn (hoặc thiếu kích thước cần kiểm) vẫn hiện nhưng **không chọn được**. Mỗi trục là số nguyên 1–100000, cần ít nhất một trục; trục chỉ được bỏ khi vắng / `undefined` (`width: null` là sai); sai → `TypeError` lúc `open()`. Chỉ áp cho `kind === 'image'`. **Không** lấy từ defaults — [Kích thước tối thiểu](#kích-thước-tối-thiểu--selectionminsize-01170) |
| `initialQuery` / `initialFilters` | `string` / `Record<string, FilterValue>` | `''` / `{}` | |
| `context` | `unknown` | — | Chuyển nguyên vào mọi lời gọi adapter |
| `locale` | `string` | `vi-VN` | Định dạng ngày (`Intl`) |
| `messages` | `Record<string, string \| (params) => string>` | `{}` | Ghi đè nhãn **cho lần mở này** |
| `themeRoot` | `Element` | — | 0.42.0: hiển thị theo theme của vùng `[data-td-theme]` chứa phần tử này ([theming › Theme theo vùng](../customization/theming.md#popup-mở-từ-trong-vùng), ADR 0020). Không truyền → theme của trang. |
| `title` | `string` | theo `selection.kinds` | "Chọn ảnh" / "Chọn video" / "Chọn tài liệu" / "Chọn media" |
| `pageSize` | số 1–100 \| `'auto'` | `30` | → `limit` (0.32: 40). 0.110.0: `'auto'` = đủ khung lưới + 1 hàng, bội số của số cột, đo **một lần mỗi reset** (mở, đổi query / filter / bộ sưu tập) — [pageSize auto](#pagesize-auto--maxpagesize-01100) |
| `maxPageSize` | số nguyên 1–100 | `72` | 0.110.0: trần của `pageSize: 'auto'`; luôn thắng. Giá trị lạ → `72` |
| `loadMore` | `false` \| `true` \| `{ trigger?: 'auto' \| 'button', maxItems?: 60–2000 }` | `false` | 0.110.0: trang sau **nối thêm** vào lưới thay vì thay trang — [Tải thêm](#tải-thêm--loadmore-01100). `true` = `{ trigger: 'auto', maxItems: 600 }`. Giá trị lạ → tắt + một cảnh báo |
| `pagination` | `'cursor'` \| `'pages'` | `'cursor'` | 0.33 — [Phân trang](#phân-trang--hai-chế-độ) |
| `columns` | `'auto'` \| `'fixed'` | `'auto'` | 0.106.0 — [Lưới đủ hàng](#lưới-đủ-hàng--columns-fixed-01060). Giá trị lạ → `'auto'` + một cảnh báo |
| `cardMeta` | `'absolute'` \| `'relative'` \| `(asset, ctx) => string` | `'absolute'` | 0.118.0: dòng meta của thẻ — [Thẻ gọn](#thẻ-gọn--cardmeta--namelines-01180). Giá trị lạ → `'absolute'` + một cảnh báo |
| `badges` | `(asset, { defaults, place }) => Badge[] \| undefined` | — | 0.132.0: badge của thẻ / chi tiết do site quyết — [Badge và dòng thông tin](#badge-và-dòng-thông-tin-do-site-quyết--badges--detailfacts-01320). Không phải hàm = bỏ qua |
| `detailFacts` | `(asset, { defaults, formatSize, formatDate, now }) => { key, label, value }[] \| undefined` | — | 0.132.0: các dòng thông tin trong panel chi tiết — cùng mục trên. Không phải hàm = bỏ qua |
| `nameLines` | `1` \| `2` \| `3` | `1` | 0.118.0: tên thẻ tối đa N dòng (mặc định 1 dòng + dấu …). Giá trị lạ → `1` + một cảnh báo |
| `upload` | `{ accept?, maxSize?, multiple? = true, acceptLabel?, imageResize? }` | — | Chuyển cho `td-dropzone` ([dropzone](dropzone.md)). `acceptLabel` (0.33) chỉ là **chữ** trên badge / mô tả tab URL, không phải bộ lọc; thiếu thì suy từ `accept`. `imageResize` (0.90.0): policy tối ưu ảnh trước khi upload — xem [Tối ưu ảnh trước khi upload](#tối-ưu-ảnh-trước-khi-upload--uploadimageresize-0900). **Object `upload` của `open()` thay nguyên object `upload` của defaults** (không merge từng key) |
| `initialCollection` | `{ id: string, label: string }` \| `null` | `null` | 0.66.0: mở **thẳng vào** bộ sưu tập này (breadcrumb + `collectionId` ngay từ request đầu). `capabilities: { collections: false }` của site thắng: khi đó `initialCollection` bị bỏ qua và phiên chạy như phiên thường. `id` ≤ 512 ký tự, `label` cắt còn 200 code point; sai hình dạng → `TypeError`; `null` = không có. **Không** lấy từ defaults. Focus vẫn ở ô tìm. Xem [Bộ sưu tập](#bộ-sưu-tập-0660) |
| `collections` | `{ showWithoutQuery?: boolean }` | `{ showWithoutQuery: false }` | 0.66.0: `true` → dải bộ sưu tập hiện cả khi chưa gõ tìm. Không phải object → `TypeError`; `null` = bỏ qua |
| `autoSelectFirst` | `boolean` | theo chế độ | 0.67.0 (opt-in) → bật mặc định từ 0.68.0 → **từ 0.72.0 mặc định chỉ bật cho picker chọn MỘT ảnh (`selection.mode: 'single'`), tắt cho `multiple`**: chọn sẵn asset đầu tiên chọn được của lần tải danh sách đầu — [Tự chọn ảnh đầu](#tự-chọn-ảnh-đầu-khi-mở--autoselectfirst-0670). Giá trị đã đặt thắng ở cả hai chế độ: chỉ boolean `false` mới tắt, mọi giá trị khác có mặt (kể cả `true`) bật; `null` / vắng = mặc định theo chế độ; lấy được từ defaults; `open({ autoSelectFirst: false })` tắt riêng lần mở, `open({ autoSelectFirst: true, selection: { mode: 'multiple' } })` bật cho picker nhiều ảnh |
| `thumbLoader` | `true` \| `false` \| object cấu hình broker | `true` | 0.111.0: thumbnail tải có nhịp qua [thumb loader](thumb-loader.md). Object (ví dụ `{ wafBudget: { limit: 2000 } }`) chuyển cho `configureThumbBudget`. `false` = markup cũ (`src` + `loading="lazy"`) — [Thumbnail tải có nhịp](#thumbnail-tải-có-nhịp--thumbloader-01110) |
| `onThumbGate` | `({ until, remainingMs }) => boolean \| void` | — | 0.111.0: CDN đang chặn ảnh. Trả `false` thì kit không hiện toast |
| `crop` | `{ enabled?, aspectRatio?, allowFocalPoint?, mode?, shape?, focalPoint?, initial?, focalPointOptional?, presets?, ratioLabel?, output?, skipWhenMatching? }` | — | 0.35.0 (`mode` / `shape`: 0.75.0; `mode: 'focal'` + `focalPoint`: 0.113.0; `initial` / `focalPointOptional` / `presets` / `ratioLabel` / `output`: 0.119.0; `focalPointOptional` ở `mode: 'focal'`: 0.120.0): `enabled: true` (hoặc `mode: 'focal'`) + chọn **một** ảnh ⇒ bước cắt sau "Chèn". `aspectRatio` = số `w / h` trong `[0.01, 100]` (khoá tỉ lệ; thiếu ⇒ tự do có preset). `skipWhenMatching` (0.129.0): chỉ `false` mới tắt việc bỏ qua bước cắt khi ảnh đã đúng tỉ lệ khoá. Xem [Cắt ảnh](#cắt-ảnh--option-crop-0350) |
| `beforeApply` | `(selection: SelectedMedia[], { signal }) => boolean \| void \| Promise<boolean \| void>` | — | 0.117.0: gọi **một lần** với đúng lựa chọn cuối (sau bước cắt) trước khi picker kết thúc; `false` / ném lỗi → picker ở lại + thông báo. Lấy được từ defaults; không phải hàm = bỏ qua — [Cổng trước khi chèn](#cổng-trước-khi-chèn--beforeapply-01170) |

- **Một picker một lúc**: gọi `open()` khi đã có picker mở → resolve ngay `{ status: 'cancelled', reason:
  'programmatic' }` + cảnh báo một lần (không chồng picker).
- `TdMediaPicker.open()` tạo host tạm trên `<body>` và gỡ sau khi đóng.
- **Chọn sẵn asset đầu**: picker chọn một ảnh mặc định chọn sẵn asset đầu tiên chọn được của lần tải đầu, picker `multiple` thì không; điều kiện và ngoại lệ đầy đủ ở [`autoSelectFirst`](#tự-chọn-ảnh-đầu-khi-mở--autoselectfirst-0670).

### Kết quả — `PickerOutcome`

```ts
type PickerOutcome =
  | { status: 'selected'; selection: SelectedMedia[] }
  | { status: 'cancelled'; reason: 'close' | 'escape' | 'programmatic'; selection: [] };

interface SelectedMedia {
  assetId: string;
  asset: MediaAsset;            // ảnh chụp nhanh để render ngay — không phải nguồn sự thật
  usage: {
    altText: string;              // = asset.defaultAltText ?? ''
    crop: CropValue | null;       // 0.35: chỉ từ bước cắt; null = không cắt / toàn ảnh / không bật crop
    focalPoint: { x: number; y: number } | null;   // 0.35: chỉ khi crop.allowFocalPoint
    derivedFromAssetId?: string;  // 0.119: chỉ khi crop.output 'new-asset' — id ảnh nguồn (assetId = ảnh đã cắt)
  };
}

interface CropValue {             // xem Cropper
  normalized: { x: number; y: number; width: number; height: number };   // 0..1 theo ảnh gốc
  pixels?: { x: number; y: number; width: number; height: number };      // chỉ khi asset có width/height
  aspectRatio: number;
}
```

- Huỷ **resolve**, không bao giờ reject: `close` = nút × hoặc "Đóng", `escape` = phím Escape, `programmatic` =
  `close()` bằng code / host bị gỡ khỏi DOM / mở chồng.
- `selection` theo **thứ tự người dùng chọn** (mục `initialIds` trước).
- App lưu `assetId`; `asset` chỉ để hiện ngay. Server kiểm lại `assetId` (tồn tại, được phép dùng) khi nhận form.

## Cắt ảnh — option `crop` (0.35.0)

> **⚠ Site phải tự xử lý**: picker chỉ trả toạ độ (`usage.crop`, `usage.focalPoint`); cắt / đổi cỡ ảnh khi render là việc
> của endpoint / CDN của site — checklist **bắt buộc** (URL ký HMAC, giới hạn biến thể, rate limit, ảnh riêng tư):
> [Biến thể ảnh đã cắt](../guides/media-renditions.md).

```js
const outcome = await TdMediaPicker.open({
  selection: { mode: 'single', kinds: ['image'] },
  crop: { enabled: true, aspectRatio: 3 / 2, allowFocalPoint: true },   // kiểu dcms2 post-avatar-thumb
});
if (outcome.status === 'selected') {
  const { assetId, usage } = outcome.selection[0];
  save({ assetId, alt: usage.altText, crop: usage.crop?.normalized ?? null, focal: usage.focalPoint });
}
```

Luồng (giống dcms2: cắt **sau khi chọn**):

1. Người dùng chọn một ảnh, bấm **"Chèn"**. Cổng kết thúc vẫn chạy trước (form chi tiết bẩn → hỏi "Bỏ thay đổi?").
2. `crop.enabled` + chế độ **đơn** + asset `kind === 'image'` ⇒ mở **bước cắt** (hộp thoại lồng trên picker, dùng
   [`<td-cropper>`](cropper.md)): tiêu đề "Cắt ảnh" (+ " · 3:2" khi khoá tỉ lệ), ảnh = `urls.preview`, kích thước gốc = `width/height`, khung ban đầu =
   hình lớn nhất đúng tỉ lệ (căn giữa) hoặc toàn ảnh khi tự do.
3. **"Quay lại"** (hoặc Escape / ×) → về picker, lựa chọn còn nguyên, focus về "Chèn". **"Chèn"** (của bước cắt) →
   picker kết thúc `selected` với `usage.crop` + `usage.focalPoint`. Nút "Chèn" khoá khi ảnh đang tải hoặc lỗi (preview
   lệch tỉ lệ, không tải được).
4. Video / file → không có bước cắt, kết thúc ngay với `crop: null`. Không có URL preview an toàn → bước cắt không mở,
   picker giữ nguyên + thông báo `cropUnavailable` (không bao giờ kết thúc thiếu crop app đã yêu cầu).

- **Toàn ảnh = `null`**: khung phủ toàn ảnh ⇒ `usage.crop = null` ("dùng nguyên ảnh", như dcms2 dùng ảnh gốc khi không
  cắt).
- **`crop.mode` / `crop.shape` (0.75.0)**: `mode: 'pan'` làm bước cắt thành kiểu avatar (khung cố định, kéo / phóng ảnh bên dưới —
  [Cropper › mode](cropper.md#hai-kiểu-thao-tác--mode-0730)); `shape: 'circle'` vẽ khung tròn, chỉ khi `pan` **và** `aspectRatio: 1`
  (ngoài ra cropper cảnh báo một lần và vẽ chữ nhật). `resolveOptions` chuẩn hoá thành `'box' | 'pan'` / `'rect' | 'circle'`:
  cắt khoảng trắng, không phân biệt hoa thường, giá trị lạ hay không phải chuỗi = `box` / `rect`, im lặng. Vắng = như 0.74.0. Kết quả
  (`usage.crop`) vẫn là hình chữ nhật/vuông theo toạ độ ảnh gốc; `circle` chỉ là hình khung. [Media field](media-field.md) tự đặt hai
  key này từ `crop-mode` / `crop-shape`.
- `usage.focalPoint` chỉ có khi `allowFocalPoint: true` và người dùng bật điểm trọng tâm.
- **`crop.mode: 'focal'` (0.113.0) — chỉ điểm trọng tâm**: `crop: { mode: 'focal' }` tự bật bước (vắng `enabled` vẫn bật;
  `enabled: false` tường minh vẫn tắt). Bước là hộp chọn điểm (tiêu đề nhãn `focalTitle` "Chọn điểm trọng tâm", không khung,
  không tỉ lệ — [Cropper › mode focal](cropper.md)); `resolveOptions` ép `allowFocalPoint: true`, `aspectRatio: null` (không
  cảnh báo), `shape: 'rect'`. `crop.focalPoint` (`{ x, y }` 0..1, kẹp + làm tròn như `clampFocal`; sai → bỏ qua im lặng) là
  điểm bắt đầu (chưa có → giữa ảnh), thành `cropResolved.focalPoint`. Kết quả luôn `usage = { crop: null, focalPoint }`.
  [Media field](media-field.md) `crop-mode="focal"` tự đặt key này kèm `focal` hiện có.

  ```js
  const r = await TdMediaPicker.open({ selection: { mode: 'single', kinds: ['image'] },
    crop: { mode: 'focal', focalPoint: saved ?? undefined } });
  if (r.status === 'selected') save({ id: r.selection[0].assetId, focal: r.selection[0].usage.focalPoint }); // crop luôn null
  ```
- **`crop.initial` (0.119.0) — mở lại crop đã lưu**: `{ normalized: { x, y, width, height } }` hoặc hộp trơn `{ x, y, width, height }`
  (0..1, `width` / `height` > 0, nằm trong ảnh); sai → bỏ qua + cảnh báo **một lần**. Chỉ áp khi ảnh vào bước cắt **chính là**
  ảnh chọn sẵn duy nhất (`selection.initialIds` có đúng một id, trùng id đó) — chọn ảnh khác thì khung mặc định. Kiểu `box` /
  `pan` (focal bỏ qua). Cùng luật, `crop.focalPoint` ở kiểu `box` / `pan` (cần `allowFocalPoint: true`) là điểm trọng tâm bắt đầu
  của ảnh đó. Áp dụng mà không sửa gì → kết quả giống hệt toạ độ đã lưu.

  ```js
  TdMediaPicker.open({ selection: { mode: 'single', kinds: ['image'], initialIds: [saved.id] },
    crop: { enabled: true, aspectRatio: 3 / 2, allowFocalPoint: true, initial: saved.crop, focalPoint: saved.focal } });
  ```
- **`crop.focalPointOptional` (0.119.0)**: `true` + `allowFocalPoint` (kiểu `box` / `pan`), hoặc (0.120.0) `mode: 'focal'`
  (không cần `allowFocalPoint`) ⇒ cropper được đặt `focal-optional`: điểm trọng tâm được để trống (`usage.focalPoint = null`).
  Ở `mode: 'focal'` không tự đặt điểm giữa ảnh, `usage.crop` luôn `null`; `crop.focalPoint` đặt sẵn vẫn được đặt trước.
  Vắng → như cũ (focal mode luôn có điểm).
- **`crop.presets` / `crop.ratioLabel` (0.119.0) — theo lần mở**: `presets` = `[{ label, ratio }]` như
  [`TdCropper.presets`](cropper.md) (nhãn trim ≤ 40; `ratio` null = tự do hoặc số trong `(0, 10000]`; mục sai bị bỏ; rỗng → preset
  toàn cục), chỉ cho lần mở này, không sửa `TdCropper.presets`. `ratioLabel` (trim, ≤ 40) thay hậu tố tiêu đề khi khoá tỉ lệ:
  `aspectRatio: 14, ratioLabel: 'Banner 14:1'` → "Cắt ảnh · Banner 14:1" (vắng → "Cắt ảnh · 14:1").
- **Ảnh đã đúng tỉ lệ → bỏ qua bước cắt (0.129.0)**: "Chèn" với một ảnh mà `aspectRatio` đang khoá và `asset.width` / `height` (số nguyên dương) đúng tỉ lệ đó ± 1px → **không mở** hộp cắt, dùng nguyên ảnh (`usage.crop = null`; `beforeApply` / `minSize` như thường). Vẫn mở khi: tự do, `mode: 'focal'`, `allowFocalPoint`, có `crop.initial` của ảnh đang mở lại, thiếu kích thước, hoặc `crop.skipWhenMatching: false` (field: attribute `crop-always`).
- **`crop.output: 'new-asset'` (0.119.0) — site cắt thành ảnh mới**: mặc định `'metadata'` (như cũ: chỉ trả toạ độ). `'new-asset'`
  cần `adapter.createCropDerivative` (thiếu → cảnh báo một lần, dùng `'metadata'`; `mode: 'focal'` → cảnh báo một lần, `'metadata'`).
  Bấm "Chèn" của bước cắt:
  1. nút busy, cropper khoá, footer hiện `cropDerivativeBusy` ("Đang tạo ảnh đã cắt…");
  2. kit gọi `createCropDerivative({ sourceAssetId, crop: { normalized }, focalPoint, signal })`; `focalPoint` là `{ x, y }`
     hoặc null. **0.128.0**: khung phủ toàn ảnh mà không có điểm trọng tâm → **không gọi**, giữ ảnh nguồn như `'metadata'`
     (`usage.crop = null`, không `derivedFromAssetId`; `beforeApply` vẫn chạy) — ảnh đã đúng tỉ lệ khoá thì không sinh bản sao.
     Toàn ảnh **có** điểm trọng tâm vẫn gọi, gửi `{ x: 0, y: 0, width: 1, height: 1 }`;
  3. có `beforeApply` → chạy **sau** đó, trên lựa chọn đã thay bằng ảnh mới, cùng `signal`;
  4. thành công → asset mới (chuẩn hoá như asset của `list`) thay ảnh nguồn **tại cùng vị trí** (id trùng một mục khác → giữ
     một mục), `usage = { altText, crop: null, focalPoint: null, derivedFromAssetId: <id nguồn> }`.

  Reject / ném lỗi / trả không phải asset hợp lệ → bước cắt ở lại với khung + điểm trọng tâm, footer hiện `err.userMessage` (chuỗi; `err.message` thô không bao giờ hiện)
  hoặc `cropDerivativeError`; "Chèn" lần nữa gọi lại adapter (server nên idempotent). Escape / × → abort `signal`, kết quả về
  muộn bị bỏ. **Giao dịch**: chỉ khi cả cổng (ảnh mới rồi `beforeApply`) cho qua kit mới cache asset và thay lựa chọn —
  `beforeApply` từ chối thì lựa chọn vẫn là ảnh nguồn. `selection.minSize` vẫn kiểm theo pixel của khung cắt.
- `selection.mode = 'multiple'` + `crop` → cảnh báo console **một lần**, bỏ crop (như dcms2: chọn nhiều không crop).
- `aspectRatio` không phải số hữu hạn trong `[0.01, 100]` (gồm hai đầu) → bị từ chối + cảnh báo một lần, cắt **tự do**. Muốn nhập `"16:9"` thì tự đổi
  sang `16 / 9` (field làm việc này từ thuộc tính `crop-ratio`).
- `close()` bằng code hoặc host bị gỡ khi bước cắt đang mở → cả bước cắt lẫn picker đóng, `cancelled / programmatic`.
- **Không có nút "Cắt" trong panel chi tiết**: panel là metadata **của asset**; crop là dữ liệu **của chỗ dùng** (một ảnh
  có crop khác nhau ở OG, thẻ, bìa) — một lối vào duy nhất.
- `crop` đặt được qua `configureDefaults` như mọi key khác, nhưng [media field](media-field.md) **luôn** tự đặt `crop`
  ở tham số `open()` (ưu tiên cao nhất): field không `croppable` mở picker với `crop: { enabled: false }`.
- Picker **không** cắt ảnh, không tự tạo file mới (với `output: 'new-asset'` thì **server** cắt qua adapter), không sửa host (ADR 0013 QĐ 3). App lưu toạ độ theo chỗ dùng; server cắt
  thật bằng tham số đã ký — xem [Cropper › Dùng toạ độ ở server](cropper.md#8-dùng-toạ-độ-ở-server-cắt-thật-bằng-tham-số-đã-ký).

## Kích thước tối thiểu — `selection.minSize` (0.117.0)

```js
const r = await TdMediaPicker.open({
  selection: { mode: 'single', kinds: ['image'], minSize: { width: 1200, height: 630 } }, // ảnh OG
  crop: { enabled: true, aspectRatio: 1200 / 630 },
});
```

- Chỉ áp cho ảnh (`kind === 'image'`); video và file không bị ảnh hưởng. Vắng / `null` = như trước (DOM cũ, không thêm gì).
- Điều kiện chọn được, theo kiểu bước cắt:
  - mọi kiểu (không cắt, `mode: 'focal'`, cắt tự do, khoá tỉ lệ): `asset.width` / `asset.height` phải ≥ từng trục đã cho;
  - khoá tỉ lệ (`crop.aspectRatio`, kiểu `box` / `pan`): thêm điều kiện khung lớn nhất đúng tỉ lệ trong ảnh phải ≥ **cả hai**
    trục (ảnh 1200 × 800 với 16:9 chỉ cho khung 1200 × 675);
  - thiếu một kích thước cần kiểm (kể cả cạnh còn lại khi khoá tỉ lệ) → không chọn được, lý do riêng `sizeUnknown`. Kit
    **không** đoán từ thumbnail.
- Thẻ không đủ điều kiện **vẫn hiện**, mở chi tiết được; chỉ khoá phần chọn: tick `aria-disabled`, click / Enter ở chế độ đơn
  mở chi tiết và đọc lý do thay vì chọn; Space, chọn dải (Shift), `autoSelectFirst` và `initialIds` bỏ qua thẻ. Lý do hiện
  trên thẻ (`.td-media-picker__size-reason`) và là `aria-describedby` của nút mở thẻ. Thẻ mang `[data-size-locked]`.
- Bước cắt (tự do / khoá tỉ lệ): nút "Chèn" của bước cắt bị khoá kèm lý do (`.td-crop-dialog__message`) khi vùng cắt (pixel
  gốc) nhỏ hơn mức tối thiểu. `<td-cropper>` chưa có ràng buộc kích thước nhỏ nhất, nên kit **kiểm vùng cắt mỗi lần đổi**
  (`crop-input` / `crop-change`) và khi bấm, chứ không chặn ngay lúc kéo / phóng.
- Mục **đang chọn** mà bản mới (từ `adapter.get()` khi mở chi tiết, lưu, tải lại, tải lên lại) không còn đủ điều kiện → bị
  bỏ chọn (`selection-change`), đọc lý do; đang ở bước cắt / đang chạy `beforeApply` thì bước đó đóng / bị abort. "Chèn" kiểm
  lại lần cuối trước bước cắt và trước khi kết thúc.
- Tải lên vẫn mở. Ảnh vừa tải lên mà nhỏ hơn mức tối thiểu vẫn nằm trong thư viện nhưng không chọn được trong picker này
  (đọc lý do).
- Nhãn: `sizeTooSmall` (hai trục), `sizeTooSmallWidth` / `sizeTooSmallHeight` (chỉ một trục), `sizeUnknown`.
- **Server phải kiểm lại** kích thước ảnh **và** vùng cắt cuối khi nhận form: `minSize` chỉ là ràng buộc giao diện, giá trị
  `width` / `height` đến từ adapter, và request có thể bị sửa.
- `minSize` không liên quan tới `upload.maxSize` (dung lượng file tải lên), hai option độc lập.

## Cổng trước khi chèn — `beforeApply` (0.117.0)

```js
TdMediaPicker.open({
  selection: { mode: 'single', kinds: ['image'] },
  beforeApply: async (selection, { signal }) => {
    const res = await fetch('/api/media/check', { method: 'POST', body: JSON.stringify(selection.map((s) => s.assetId)), signal });
    if (res.status === 409) throw { userMessage: 'Ảnh này đang bị khoá' };
    return res.ok;           // false → "Không thể chèn mục đã chọn"
  },
});
```

- Gọi **một lần** với đúng `selection` mà `PickerOutcome` sẽ trả (sau bước cắt / điểm trọng tâm). Vắng = luồng cũ, không đổi.
- Kết quả: `undefined`, `true` hay mọi giá trị khác `false` → kết thúc như thường (`confirm` + `selected`). `false` → ở lại,
  hiện `applyRejected`. Ném lỗi / reject có `userMessage` (chuỗi) → hiện chuỗi đó (cắt 200 ký tự). Lỗi khác → `console.error`
  + `applyFailed` (không bao giờ hiện chữ lỗi gốc). `AbortError` hoặc `signal` đã abort → im lặng.
- Trong lúc chờ: nút "Chèn" `loading`, dialog `aria-busy="true"`; thanh công cụ, lưới, panel chi tiết và thanh lựa chọn
  `inert` (không đổi lựa chọn, bộ lọc, tải lên, sửa chi tiết; thả file bị bỏ qua). ×, "Đóng", Escape, Back (đầu dialog) và
  `close()` vẫn dùng được và **abort** `signal`. Chỉ một lời gọi một lúc; kết quả về muộn (hook không nghe `signal`) bị bỏ.
- Có bước cắt: cổng chạy trên nút "Chèn" **của bước cắt**: nút busy, cropper khoá, hộp cắt `aria-busy`; `false` / lỗi → bước cắt
  ở lại, lỗi hiện ngay trong footer bước cắt, vùng cắt giữ nguyên để thử lại; "Quay lại" / × / Escape → abort, về picker.
- Không có bước cắt: lỗi hiện qua live region + toast của picker (như lỗi xoá / tải về).
- Chỉ sau khi thành công mới teardown, phát `confirm` và resolve `selected`; `confirm` vẫn chỉ là thông báo (không huỷ được).
- **Server vẫn phải kiểm lại** khi nhận form: `beforeApply` chạy ở trình duyệt, chỉ để báo sớm cho người dùng.

### Thẻ khai báo `<td-media-picker>`

Khi muốn nghe event trên một element cố định (thay vì `await`):

```html
<td-media-picker id="lib"></td-media-picker>
<script type="module">
  import '@dazzxq/td-components/media-picker';
  const lib = document.getElementById('lib');
  lib.options = { selection: { mode: 'multiple', maxItems: 10 } };   // adapter lấy từ defaults
  lib.addEventListener('asset-change', (e) => console.log(e.detail.operation, e.detail.asset?.id ?? e.detail.id));
  document.querySelector('#open-lib').addEventListener('click', async () => {
    const outcome = await lib.open();
  });
</script>
```

| Thành viên | Kiểu / chữ ký | Mô tả |
|---|---|---|
| `options` | `OpenMediaPickerOptions` (property) | Option cho lần `open()` kế tiếp (resolve với defaults như trên) |
| `open()` | `() => Promise<PickerOutcome>` | Mở; `TypeError` đồng bộ khi không có adapter hợp lệ; thẻ chưa gắn vào trang → resolve ngay `cancelled / programmatic` |
| `close(reason = 'programmatic')` | `('close' \| 'escape' \| 'programmatic') => void` | Đóng **ngay** bằng code, **không** hỏi "bỏ thay đổi" (app đã quyết): abort mọi việc đang chạy, resolve `cancelled` với `reason` |
| `isOpen` | `boolean` (chỉ đọc) | |
| `TdMediaPicker.labels` | static | Nhãn (bảng dưới) |
| `TdMediaPicker.fieldLabels` | static | Chữ của control facet / descriptor |
| `TdMediaPicker.configureDefaults()` / `.defaults` | static | Xem trên |

Bản thân thẻ không hiển thị gì (`display: none`); dialog được dựng trên `<body>` khi mở. Gỡ thẻ khỏi DOM trong lúc
đang mở → mọi request bị abort, dialog gỡ ngay (không chờ hiệu ứng), Promise resolve **đúng một lần**
`cancelled / programmatic` + event `cancel`.

## Event

Phát trên host (`<td-media-picker>`, hoặc host tạm của `open()`), `bubbles` + `composed`.

| Event | detail | Khi nào |
|---|---|---|
| `selection-change` | `{ selection: SelectedMedia[], addedIds: string[], removedIds: string[] }` | Người dùng đổi lựa chọn (không phát khi áp `initialIds`, cũng không phát khi `autoSelectFirst` (0.67) chọn sẵn) |
| `asset-change` | `{ operation: 'upload' \| 'upload-url' \| 'update' \| 'delete', asset?, id?, deduplication? }` | Tải lên xong (file / URL; `deduplication` của `UploadResult`), lưu thông tin thành công, xoá thành công (`id`) |
| `confirm` | `{ selection }` | Bấm "Chèn" và picker kết thúc với `selected` (0.117: có `beforeApply` thì chỉ sau khi nó cho qua) |
| `cancel` | `{ reason }` | Picker kết thúc với `cancelled` |
| `collection-change` | `{ collection: { id, label } \| null, reason: 'enter' \| 'initial' \| 'back' }` | 0.66.0: vào bộ sưu tập (`enter`: bấm thẻ; `initial`: mở bằng `initialCollection`, phát ngay sau khi dựng) hoặc quay ra cấp ngoài (`back`, `collection: null`). Chỉ ở phiên có bộ sưu tập |
| `operation-error` | `{ operation: 'list' \| 'facets' \| 'get' \| 'upload' \| 'upload-url' \| 'update' \| 'delete' \| 'download' \| 'collections', code, retryable }` | Lời gọi adapter lỗi (không phát khi abort). **Không** có chữ lỗi — dùng để log / đo |

## Capability ≠ quyền

Capability chỉ quyết định nút nào **hiện ra**. Một action hiện khi **có method trong adapter + cờ top-level bật + cờ
per-asset không tắt**:

| Cờ | Thiếu thì suy ra | Cần method | Điều khiển |
|---|---|---|---|
| `search` | `true` | — | Ô tìm |
| `upload` | `!!adapter.upload` | `upload` | Nút "Tải lên" + tab "Tải file" |
| `uploadFromUrl` | `!!adapter.uploadFromUrl` | `uploadFromUrl` | Tab "Tải từ URL" (đặt `false` để ẩn dù có method) |
| `editMetadata` | `!!adapter.update` | `update` | Form trong chi tiết (per-asset `false` → field chỉ đọc) |
| `delete` | **`false`** | `delete` | Nút "Xoá" |
| `downloadOriginal` | **`false`** | `download` | Nút "Tải về" |
| `copyLink` | **`false`** | — | Nút "Copy link" |
| `collections` (0.66) | `!!adapter.collections` | `collections` | Dải bộ sưu tập + gửi `collectionId`. `capabilities.collections: false` **do site đặt rõ** tắt dù có method, và thắng cả `initialCollection`. Giá trị `false` chỉ vì adapter thiếu method thì **không** chặn `initialCollection`. Cờ của **phiên**: `asset.capabilities.collections` bị bỏ qua |

`asset.capabilities` chỉ **thu hẹp** (đặt `true` không mở được thứ top-level đã tắt). Ẩn nút **không phải** phân quyền:
mọi endpoint mà adapter gọi phải tự kiểm quyền ở server. Lọc file phía trình duyệt (`accept`, `maxSize`) và kiểm URL phía
trình duyệt chỉ là UX.

## Phân trang — hai chế độ

Mặc định mỗi trang **thay** nội dung lưới (muốn nối thêm: [`loadMore`](#tải-thêm--loadmore-01100)); lựa chọn giữ qua các trang (theo id). Có trang mới → danh sách
cuộn lên đầu, focus về tiêu đề vùng kết quả, live region đọc "Trang {n}". Ẩn phân trang khi chỉ có một trang. Đổi query /
filter → về trang 1.

### `'cursor'` (mặc định — hợp đồng dsuite)

- `‹` / `›` (`<td-button>`; từ 0.109.1 trông y hệt nút ‹ › của [`td-pagination`](pagination.md): tròn, cỡ
  `--td-pagination-item-size`, viền `--td-control-border`, mờ khi disabled), chữ "Hiển thị {from}-{to} / {total} media" khi adapter trả
  `total`, không có thì "Trang {n}".
- Kit gửi `cursor = nextCursor` của trang trước và **tự giữ chồng cursor** các trang đã qua để lùi — adapter không cần
  `previousCursor`. Không nhảy trang được (cursor không cho phép).
- **Single-flight**: trong lúc trang đang tải, `‹` / `›` disabled (nút vừa bấm `loading`), bấm thêm bị bỏ qua. Trang chỉ
  tiến / lùi khi request **thành công**; lỗi hoặc abort giữ nguyên trang và chồng cursor.

### `'pages'` (tuỳ chọn — số trang như dcms2)

- Kit gửi `MediaListRequest.page` (bắt đầu từ 1) và `cursor: null`. Adapter **phải** trả `total` (số nguyên ≥ 0). Thiếu
  hoặc sai → cảnh báo console một lần và quay về giao diện cursor (`nextCursor`).
- Dùng [`<td-pagination>`](pagination.md) thật (`total-items`, `items-per-page`, `current-page`, `item-label="media"`):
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
  600), hoặc 3 lần liền không có thẻ mới (adapter trả trùng); nút "Tải thêm" vẫn tải được. **`'button'`**: chỉ nút.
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

### `pageSize: 'auto'` + `maxPageSize` (0.110.0)

`pageSize: 'auto'` đo khung kết quả **một lần mỗi reset** (mở picker, đổi query / filter / bộ sưu tập — không đo lại khi
đổi cỡ cửa sổ hay khi nối trang): `n = cols × (ceil(h / rowH) + 1)` (đủ khung + một hàng), rồi `n = min(n, maxPageSize)`,
rồi nếu `n ≥ cols` làm tròn **xuống** bội số của `cols`. `maxPageSize` (mặc định 72) **luôn thắng**: nhỏ hơn số cột thì
trang = đúng `maxPageSize` (một hàng lẻ). Không đo được (chưa có layout) → `min(30, maxPageSize)`. Adapter nhận `limit`
có thể khác giữa các lần reset; một lần reset thì mọi lần nối cùng `limit`. Ở `'pages'`, `td-pagination` đổi
`items-per-page` theo.

## Chọn: đơn / nhiều

- **Chế độ đơn**: click / Enter / Space trên card = **chọn + xem** chi tiết. Không có tick. Chọn mục khác thay mục đang
  chọn; nếu form chi tiết đang bẩn thì hỏi trước, "Không" → lựa chọn và chi tiết giữ nguyên.
- **Chế độ nhiều** (giống dcms2): click card hoặc Enter = **chỉ xem** chi tiết, không đổi lựa chọn. Tick (góc trên-phải,
  luôn hiện) và phím tắt bên dưới đổi lựa chọn. Vượt `maxItems` → bị chặn + thông báo "Tối đa {max} mục".
- **Mở ra có sẵn một lựa chọn chỉ ở chế độ một ảnh** (từ 0.68.0; picker `multiple` mở ra chưa chọn gì từ 0.72.0): [`autoSelectFirst`](#tự-chọn-ảnh-đầu-khi-mở--autoselectfirst-0670) chọn asset đầu tiên chọn được của lần tải đầu, "Chèn" bật ngay. Chế độ nhiều, hoặc `autoSelectFirst: false`: mở ra chưa chọn gì, "Chèn" tắt, và từ 720px picker chỉ **xem trước** asset đầu ([Panel chi tiết](#panel-chi-tiết-luôn-mở)) — xem, không chọn. Muốn picker nhiều ảnh chọn sẵn ảnh đầu: `autoSelectFirst: true`.

**Phím tắt chọn** (thật bằng chuột + bàn phím, test 3 engine). "Cmd" trên macOS, "Ctrl" trên Windows / Linux — trên macOS
Ctrl+click là menu chuột phải, nên chỉ Cmd dùng được:

| Thao tác | Chế độ nhiều | Chế độ đơn |
|---|---|---|
| Click / Enter trên card | Xem chi tiết (không đổi lựa chọn) | Chọn đúng mục này + xem |
| Cmd / Ctrl + click | Bật / tắt mục, đặt mốc (anchor) | Như click thường |
| Shift + click | **Thêm** cả dải từ mốc tới mục (không bỏ chọn ngoài dải; dừng ở `maxItems`). Mốc không còn trên trang (đã đổi trang / lọc) → bật / tắt một mục | Như click thường |
| Space / Shift + Space | Bật / tắt / thêm dải | Chọn + xem |
| Tick | Bật / tắt | (không có tick) |

Lựa chọn tích luỹ qua nhiều trang. Shift+click không bôi đen chữ trên lưới. Không có Ctrl/Cmd+A (picker phân trang —
"tất cả" mơ hồ) và Ctrl/Cmd+Space (đụng phím đổi bộ gõ / Spotlight).

### Tự chọn ảnh đầu khi mở — `autoSelectFirst` (0.67.0)

```js
TdMediaPicker.open({ adapter });                                                         // chọn MỘT ảnh: tự chọn ảnh đầu (không cần option)
TdMediaPicker.open({ adapter, selection: { mode: 'multiple' } });                        // chọn NHIỀU ảnh (0.72+): không tự chọn
TdMediaPicker.open({ adapter, autoSelectFirst: true, selection: { mode: 'multiple' } }); // …muốn thì bật riêng cho lần mở đó
TdMediaPicker.configureDefaults({ adapter, autoSelectFirst: false });                    // một lần ở bootstrap: TẮT cho cả site, kể cả ô td-media-field
TdMediaPicker.open({ adapter, autoSelectFirst: false });                                 // hoặc tắt riêng một lần mở
```

Picker **chọn sẵn asset đầu tiên chọn được** của danh sách lúc mở: "Chèn" bật ngay và khung chi tiết (≥ 720px) xem trước đúng
asset đó. **Mặc định theo chế độ (0.72.0): bật với picker chọn một ảnh, tắt với picker `multiple`** (album, [`td-media-gallery`](media-gallery.md)): mở picker
nhiều ảnh ra thì chưa chọn gì, "Chèn" tắt, và từ 720px panel chi tiết chỉ xem trước ảnh đầu. Tính theo `selection.mode`, không theo `maxItems`
(picker `multiple` còn một chỗ trống vẫn là `multiple`). Có `selection.initialIds` (không rỗng) thì không chọn sẵn gì thêm.

Lịch sử: 0.36.0 (QĐ 69) cố ý không tự chọn, để một cú bấm "Chèn" vội ở ô logo, banner, SEO… không chèn nhầm ảnh mới nhất;
0.67.0 thêm option này ở dạng opt-in; owner kit đảo lại ở **0.68.0**: bật mặc định, cả `multiple`; **0.72.0** (owner: picker nhiều ảnh thì không)
giữ bật cho picker một ảnh và trả `multiple` về "mở ra chưa chọn gì".

Giá trị đã đặt thắng ở cả hai chế độ: chỉ boolean `false` mới tắt, mọi giá trị khác có mặt (kể cả `true`) bật; `null` / vắng = chưa đặt (rơi
về mặc định theo chế độ; một lớp dưới đã `false` thì `null` không bật lại). **Lưu ý khi nâng lên 0.72:** `configureDefaults({ autoSelectFirst: true })`
(viết từ 0.67.0, khi đó là cách bật; từ 0.68.0 nó thừa với picker một ảnh) giờ bật **cả** picker `multiple` — bỏ dòng đó nếu không muốn.

| Quy tắc | Chi tiết |
|---|---|
| Khi nào | Chỉ **lần tải danh sách đầu tiên** của phiên ("khi mở"). Lần đầu bị lỗi thì "Thử lại" vẫn là lần mở đó (thử lại thành công thì chọn sẵn). Không áp dụng cho tìm kiếm, đổi bộ lọc, phân trang, vào / ra bộ sưu tập, "Thử lại" của một lần tải **khác** lần đầu, hay tải lại sau khi upload |
| Gõ tìm sớm | Gõ tìm trước khi trang đầu về → danh sách đầu bị thay thế, không tự chọn gì |
| Chọn gì | Asset **đầu tiên chọn được** (`status: 'ready'`, đúng `selection.kinds`): ảnh đang xử lý hoặc lỗi bị bỏ qua, lấy ảnh kế tiếp; không có ảnh nào chọn được thì không chọn gì. Cả chế độ đơn lẫn nhiều đều chỉ chọn **một** asset |
| Bỏ qua khi | `selection.initialIds` có phần tử, kể cả khi tải ảnh đó thất bại. Ô [`td-media-field`](media-field.md) đã có ảnh truyền sẵn id của nó, nên chỉ ô còn trống được tự chọn |
| Sự kiện | **Không** phát `selection-change` (sự kiện đó chỉ cho thay đổi của người dùng, như khi áp `initialIds`). Kết quả `confirm` mang selection như thường; đóng picker vẫn trả `selection: []` |
| Trợ năng | Không chuyển focus. Live region đọc **một** thông báo: "{n} kết quả. Đã chọn sẵn: {tên}" (`labels.autoSelected`, tên = `asset.name` hoặc id) |
| Kết hợp | Mở bằng [`initialCollection`](#bộ-sưu-tập-0660) thì "danh sách đầu" là của bộ sưu tập đó |

## Dialog tải lên

Nút "Tải lên" mở một dialog **lồng trên picker** (cùng tầng modal, band promotion đặt nó trên picker; cỡ md): header
"Tải lên media" + ×, footer "Đóng". Dưới 720px (0.36.0) là **bottom sheet cao theo nội dung** của [modal](modal.md) (trước:
full viewport với ≈ 110px trống) và **không có footer** — × ở header đủ để đóng.

- **`uploadFields`** nằm trên cùng, dùng chung cho cả hai nguồn. Giá trị được **chụp lúc mỗi tác vụ bắt đầu** (sửa ô sau đó
  không ảnh hưởng file đang tải). Có `upload.imageResize` (0.90.0): chụp lúc file được **nhận** (trước khi tối ưu), dùng đúng giá trị đó khi upload và khi "Thử lại". Field `required` chưa điền → **khoá cả hai nguồn** kèm gợi ý "Điền các trường bắt buộc
  trước khi tải lên." — muốn dialog dùng được ngay thì đừng đánh dấu `required`, hoặc cho field một option mặc định.
- **Tab** ([`td-tabs`](tabs.md) `size="sm"`): "Tải file" (khi có `upload`) và "Tải từ URL" (khi có `uploadFromUrl` và
  `capabilities.uploadFromUrl !== false`). Chỉ có một nguồn → không hiện tab.
- **Đóng dialog khi còn tác vụ chạy** → hỏi "Huỷ các tệp đang tải?"; "Huỷ tải lên" thì abort toàn bộ. Đóng hẳn picker
  cũng abort.
- **Mở do thả file vào picker** (0.93.0, site có `uploadFields`) → trên dropzone có khối "Tệp đã thả (n)": file được
  **giữ**, chỉ tải khi bấm "Tải lên {n} tệp" (giá trị field chụp lúc bấm). Xem [Thả file vào lưới](#thả-file-vào-lưới-0930).

### Tab file

[`<td-dropzone multiple>`](dropzone.md) dạng xếp chồng (`prompt-title` / `prompt-text` / `hint-style="badges"`): icon
lớn, "Kéo thả file vào đây", "hoặc bấm để chọn file", badge định dạng (`upload.acceptLabel` hoặc suy từ `accept`) và
"Tối đa {maxSize}". Cả zone là vùng bấm; nút "Chọn file" vẫn tới được bằng bàn phím.

- Kit gọi `adapter.upload(file, { fields, context, signal, onProgress })` (0.90.0: có policy `upload.imageResize` thì thêm `optimization`, xem [mục dưới](#tối-ưu-ảnh-trước-khi-upload--uploadimageresize-0900)). Gọi `onProgress({ percent })` hoặc
  `onProgress({ loaded, total })` → thanh tiến độ của dòng file. Chưa gọi lần nào → dòng "Đang chờ…".
- **Huỷ** = nút xoá của dòng file → `signal` bị abort (không báo lỗi). 0.93.0: picker gọi **tối đa 3**
  `adapter.upload` cùng lúc (cả picker dùng chung 3 slot), file chờ slot hiện "Đang chờ…"; tải từ URL không tính vào
  giới hạn. `<td-dropzone>` dùng riêng ngoài picker vẫn không giới hạn.
- **Mỗi file xong**: kiểm hợp đồng (`created`, hoặc `exact-reused` với `matchedAssetId === asset.id`) → nạp lại **trang 1**
  → chọn theo chế độ (đơn: file xong sau cùng thắng; nhiều: thêm nếu còn chỗ) → mở chi tiết. `exact-reused` → không thêm
  mục trùng + chú thích "{name} đã có trong thư viện — dùng lại ảnh cũ". Mục chưa `ready` chỉ hiện, không chọn.
- **Tất cả xong**: toast "Đã tải lên {ok}/{total} tệp"; **không có lỗi thì dialog tự đóng**, có lỗi thì giữ mở để thấy dòng
  đỏ (`userMessage` / `labels.error.{code}`; `fieldErrors` → lỗi trên ô `uploadFields`).
- Phát `asset-change { operation: 'upload', asset, deduplication }`.

### Tối ưu ảnh trước khi upload — `upload.imageResize` (0.90.0)

Opt-in. Đặt policy ở `configureDefaults({ upload: { imageResize } })` hoặc `open({ upload: { imageResize } })`; picker
chuẩn hoá policy rồi đưa xuống `td-dropzone` của tab file, nên ảnh được thu nhỏ / nén lại / lọc metadata ngay trong
trình duyệt trước khi tới `adapter.upload`. Không đặt = y hệt 0.89. **Tất cả key policy, quyết định cho từng file, mã
lỗi và nhãn**: [dropzone › mục 7](dropzone.md#7-tối-ưu-ảnh-trước-khi-upload--imageresize-0900). Công thức thực hành:
[Giới hạn khi upload ảnh](../guides/image-upload-limits.md).

```js
TdMediaPicker.configureDefaults({
  adapter,
  upload: {
    accept: 'image/*',
    maxSize: '5MB', // với ảnh: trần ĐẦU RA (gộp vào maxBytes), không còn chặn ảnh đầu vào lớn
    imageResize: { maxPixels: 12_000_000, maxBytes: 5 * 1024 * 1024, metadata: 'keep-no-gps' },
  },
});
```

- Policy sai → `TypeError` **đồng bộ**: ở `configureDefaults` (defaults cũ giữ nguyên), ở `TdMediaPicker.open()` /
  `picker.open()` (trước khi dựng DOM).
- **`upload` của `open()` thay nguyên `upload` của defaults** (giống `accept` / `maxSize`): `open({ upload: { accept: 'image/png' } })`
  làm mất `imageResize` đặt ở defaults. Muốn giữ, lặp lại `imageResize` trong `open()`.
- **Tự đóng (0.90.0, có hoặc không có policy):** sau lô file và sau khi tải từ URL thành công, dialog chỉ tự đóng khi dropzone
  không còn dòng lỗi (`data-status="error"`). Trước đó một lần tải thành công sau cùng có thể đóng dialog đè lên dòng lỗi cũ.
  Toast `{ok}/{total}` đếm một kết quả cho mỗi file gốc; "Thử lại" thay thế kết quả lỗi của file đó.
- Hộp tải lên: hàng đợi tối ưu dùng chung một slot; picker chỉ tính "xong cả lô" (toast, tự đóng) khi **không còn** dòng
  chờ / đang tối ưu; dòng lỗi tối ưu tính là một file lỗi của lô. Đóng dialog khi còn dòng chờ / đang tối ưu → hỏi xác
  nhận như khi đang tải.
- Trường `uploadFields` được chụp lúc file được nhận (xem [Dialog tải lên](#dialog-tải-lên)).
- **Adapter**: `adapter.upload(file, { fields, context, signal, onProgress, optimization })`. `file` là bản đã tối ưu
  (giữ tên gốc); `optimization` (`changed`, `reasons`, `original`, `output`, `metadata`) có mặt **chỉ khi có policy**
  (`null` với file không phải ảnh); không policy thì key này **không có**. Adapter **không** nhận `originalFile`.
  Dùng `optimization` để ghi nhận kích thước gốc / kết quả ở server. Server vẫn phải tự kiểm file.
- Ảnh đã nén lại có hash khác bản gốc: nếu server dedup theo hash chính xác (`exact-reused`), cùng một ảnh gốc có thể
  ra hai hash khác nhau giữa lần có / không có policy.

### Tải từ URL

```ts
adapter.uploadFromUrl?(url: string, o: { fields: Record<string, unknown>, context?: unknown, signal: AbortSignal,
  onProgress?(p: UploadProgress): void }) => Promise<UploadResult>
```

Giao diện: mô tả "Nhập URL ảnh để tải trực tiếp. Hỗ trợ: {acceptLabel}", ô `<td-input-field type="url">` (placeholder
`https://example.com/image.jpg`), nút "Tải lên" (disabled tới khi URL hợp lệ; **Enter trong ô** cũng gửi). Trong lúc chạy:
nút loading + "Huỷ" (abort) + `td-progress` (indeterminate; có `onProgress` thì hiện số). Mỗi lần **một** tác vụ.

**Kiểm URL ở client chỉ để tiện cho người dùng, không phải bảo mật.** `validateRemoteUrl()` (thuần, trong
`media-picker-core.js`), theo thứ tự: trim → rỗng thì chỉ disabled → dài hơn 2048 "URL quá dài" → `new URL()` hỏng "URL
không hợp lệ" → scheme khác `http:` / `https:` "Chỉ nhận http hoặc https" → có user / password "URL không được chứa
thông tin đăng nhập" → hostname rỗng "URL không hợp lệ". Lỗi hiện khi blur hoặc khi gửi, không hiện lúc đang gõ. Adapter
nhận chuỗi `url.href` **đã chuẩn hoá**.

- Kit **không** chặn host nội bộ / IP riêng ở client: DNS rebinding và redirect vượt qua được, nên chặn ở client chỉ tạo
  cảm giác an toàn giả. Việc chặn thuộc về **server** (checklist dưới).
- Kit **không** xem trước URL ở client (trình duyệt người dùng sẽ phải tải một host tuỳ ý — lộ IP — và `img-src` của site
  cũng chặn). "Xem trước" là asset do server trả về, hiện trong lưới và chi tiết như mọi asset.
- Kết quả đi qua **cùng** bộ kiểm + hậu xử lý như upload file: toast "Đã tải lên từ URL", dialog đóng, nạp trang 1, chọn +
  mở chi tiết, `asset-change { operation: 'upload-url', asset, deduplication }`.
- Lỗi: chỉ `userMessage` hoặc `labels.error.{code}` dưới ô — **không bao giờ** chuỗi thô của host từ xa;
  `fieldErrors.url` hiện ở ô URL, key khác hiện ở `uploadFields`; abort thì im lặng.
- Kit không có logic theo loại media: server muốn từ chối video / file thì trả lỗi `validation`.

#### Trách nhiệm của server khi tải từ URL (SSRF)

Endpoint đứng sau `uploadFromUrl` là một **máy tải URL tuỳ ý theo lệnh người dùng** — kit không bảo đảm điều nào dưới
đây. Server **phải**:

- [ ] **Chặn SSRF**: resolve DNS **một lần** rồi kết nối tới **đúng IP đã kiểm** (không resolve lại);
- [ ] chặn loopback (`127.0.0.0/8`, `::1`), mạng riêng (`10/8`, `172.16/12`, `192.168/16`), link-local (`169.254/16`,
      `fe80::/10`), metadata cloud (`169.254.169.254`, `fd00:ec2::254`), IPv6 ULA (`fc00::/7`), IPv4-mapped IPv6, `0.0.0.0`;
- [ ] kiểm lại **ở mỗi redirect** và giới hạn số redirect (≤ 3);
- [ ] chỉ nhận `http` / `https`, cổng 80 / 443 (trừ khi site cho phép rõ ràng);
- [ ] timeout kết nối + timeout đọc; đọc theo luồng với **trần kích thước** (dừng khi vượt, không tin `Content-Length`);
- [ ] kiểm magic byte, re-encode, áp **cùng** giới hạn loại / kích thước như upload file;
- [ ] kiểm quyền, CSRF, rate limit, ghi audit;
- [ ] không dội lại cho người dùng body / chuỗi lỗi của host từ xa (chỉ `userMessage` đã soạn);
- [ ] dedup SHA-256 như upload (`exact-reused` + `matchedAssetId`).

Site không làm được các điều trên → **đừng** cài `uploadFromUrl` (tab URL sẽ không hiện), hoặc đặt
`capabilities.uploadFromUrl: false`.

## Thả file vào lưới (0.93.0)

Kéo file từ máy (Finder / Explorer) thả **thẳng vào picker đang mở** — không cần bấm "Tải lên". Luôn bật khi adapter có
`upload` (không có option tắt); không có `upload` → con trỏ báo "không thả được", trang không mở file.

- **Khi kéo vào**: vùng kết quả viền nét đứt + nền nhạt (`data-drop="over"` trên `.td-media-picker__results`) và một nhãn
  "Thả tệp để tải lên" dính ở đầu vùng cuộn. Kéo chữ / link, hoặc kéo một thứ **từ trong** picker → không phản ứng gì.
  Thả lên thẻ album → file vào **view hiện tại** (đang ở trong album nào thì vào album đó, `collectionId` như dialog).
- **Site không có `uploadFields`** → tải **tại chỗ**: mỗi file thành một thẻ chờ đứng **đầu lưới** (ảnh: bản xem trước
  vẽ lên `<canvas>` màu xám + lớp phủ mờ, ô vuông kiểu cover — phần giữa ảnh, không méo (0.93.1; kích thước đọc từ đầu
  file: PNG / GIF / WebP / JPEG kể cả ảnh xoay EXIF; định dạng khác, PNG có EXIF xoay hoặc WebP có EXIF → icon); file khác: icon loại), dưới tên là trạng thái ("Đang chờ…", "Đang tối ưu ảnh…",
  "Đang tải lên…") và [`td-progress`](progress.md). Thẻ đang tải **không chọn được** (tick ẩn, Space / Shift-range bỏ
  qua, không báo "chưa sẵn sàng"); nút × huỷ (abort `signal`, không báo lỗi). Lỗi → thẻ hiện thông báo + "Thử lại" +
  "Gỡ". Xong → thẻ thành thẻ thường đã chọn (đơn: file xong sau cùng thắng; nhiều: thêm nếu còn chỗ, hết chỗ thì báo
  giới hạn), mở chi tiết, phát `asset-change { operation: 'upload' }`, rồi trang 1 nạp lại và thẻ thật thế chỗ. Hết lô
  → một toast "Đã tải lên {ok}/{total} tệp". `exact-reused` mà ảnh cũ đang trên trang → thẻ chờ biến mất ngay, ảnh cũ
  được chọn.
- Đang ở **trang 2+** → về trang 1 ngay (giữ ô tìm kiếm / bộ lọc), lưới không nhấp nháy skeleton. Ảnh mới **không khớp
  bộ lọc / thứ tự** hiện tại → sau khi nạp lại thẻ biến mất, vẫn nằm trong lựa chọn, đọc "Đã tải lên {name} — không
  hiện vì bộ lọc hoặc thứ tự hiện tại".
- **Site có `uploadFields`** (kể cả chỉ field tuỳ chọn) → mở [dialog tải lên](#dialog-tải-lên) với file **được giữ**: khối
  "Tệp đã thả (n)" (tên, cỡ, nút "Bỏ {name}") + nút "Tải lên {n} tệp" — **chưa gọi `adapter.upload` nào** cho tới khi bấm
  nút (field `required` chưa điền → nút khoá). Focus vào field đầu tiên. Đóng dialog lúc file còn giữ → bỏ luôn, không hỏi.
- **Kiểm file như dialog**: `upload.accept` / `upload.maxSize` / `upload.imageResize` / `upload.multiple`. File bị loại
  không thành thẻ: một toast "{n} tệp không được nhận" + lý do từng file trong vùng đọc màn hình. Thả **thư mục** → báo
  "Không tải được thư mục" (file đi kèm vẫn nhận). `upload.multiple: false` → giống dropzone của dialog: mỗi lần
  thả chỉ nhận file đầu (các file sau bị loại, lý do "số lượng") và file mới **thay** thẻ đang tải / lỗi của lần thả trước
  (lần trước bị huỷ, không báo lỗi); thẻ đã xong thì ở lại.
- **Tối đa 3 `adapter.upload` cùng lúc trên cả trang** (0.95.0; trước đó: trên cả picker) — lưới, dialog và upload nền
  của mọi adapter dùng chung 3 slot; thẻ chờ slot có `data-waiting` và chữ "Đang chờ…".
- Đang có lớp khác trên picker (dialog tải lên, hộp xác nhận, crop…) → thả vào picker không làm gì.

### Tải hàng loạt: chạy nền, dải lỗi, ảnh trùng (0.95.0)

- **Đóng picker không huỷ upload**: ×, "Đóng", Escape, "Chèn", `close()` hay gỡ host khi file thả vào lưới còn đang tải /
  chờ → **không hỏi**, file tải tiếp ở nền. Mở lại picker với **cùng object adapter** và **cùng `context`** → thẻ đang tải /
  lỗi hiện lại đầu lưới (đọc "{n} tệp đang tải, {k} tệp lỗi"). `context` khác → không thấy thẻ của nhau (vẫn chiếm slot).
  `context` được giữ **theo tham chiếu** (kit không đọc, không sao chép): mỗi site / tenant một object riêng, **đừng sửa
  object `context` tại chỗ** khi đổi tenant (file đang chờ sẽ được gửi với giá trị mới) → tạo object mới.
  File của lần mở trước xong khi picker đang mở → thẻ thành thẻ thường, trang 1 nạp lại, **không** tự chọn, **không**
  `asset-change` (file không thả trong lần mở này). Lô xong khi không picker nào hiện nó → một toast: có lỗi → "{n} tệp
  tải lên lỗi — mở thư viện để thử lại", không lỗi → "Đã tải lên {ok}/{total} tệp". **Tải lại / rời trang thì mất**
  (không lưu bền); dialog tải lên vẫn như cũ (đóng picker là bỏ file của dialog, có hỏi).
- **Dải lỗi**: từ **2 thẻ lỗi** trở lên, một dải `td-alert--danger` ngay trên lưới: "{n} tệp tải lên lỗi" + "Thử lại tất
  cả" (mọi thẻ lỗi do upload; ẩn khi chỉ còn lỗi tối ưu ảnh) + "Gỡ tất cả lỗi". Một thẻ lỗi thì dùng "Thử lại" / "Gỡ"
  trên thẻ. Bấm xong dải biến mất → focus về tiêu đề kết quả.
- **"Đã có trong thư viện"**: kết quả `exact-reused` → asset được gắn chip `td-badge` "Đã có trong thư viện" (và nhãn đọc
  màn hình) trong suốt lần mở này, kể cả thẻ thật trên trang. Asset cũ **không** nằm trên trang hiện tại → thẻ của nó
  được **ghim** đầu lưới qua các lần nạp lại do upload; tìm / lọc / đổi trang / vào album → thẻ ghim rời đi (asset vẫn
  được chọn). Trùng xong khi picker đóng → lần mở sau (cùng adapter + `context`) thấy thẻ ghim, không tự chọn.
- **Giới hạn mỗi adapter**: tối đa **100 file chưa xong** và **256 MiB ước tính** (file có `imageResize` tính theo
  min(cỡ file, `maxBytes`, `maxSize`) tới khi tối ưu xong, rồi theo cỡ bản tối ưu; file không có policy tính 0 — chỉ là
  tham chiếu tới File). Vượt → file bị loại với lý do "số lượng" (`rejectCount`, `{n}` = 100).
- **API trang**: `TdMediaPicker.uploads` → `{ running, waiting, failed }` (gộp mọi adapter; không tính dialog);
  `TdMediaPicker.cancelUploads()` → abort hết (hai pha), bỏ file lỗi, không toast, không event, trả số file đã huỷ.
  **Gọi `cancelUploads()` khi đăng xuất** — adapter có thể đang giữ credential. Kit **không** tự gắn `beforeunload`:

```js
// cảnh báo khi rời trang lúc còn upload nền (code của site)
window.addEventListener('beforeunload', (e) => {
  const u = TdMediaPicker.uploads;
  if (u.running + u.waiting > 0) e.preventDefault();
});
// đăng xuất
logoutButton.addEventListener('click', () => { TdMediaPicker.cancelUploads(); /* … */ });
```

- **Server dedup theo sha256** → trả `deduplication.outcome: 'exact-reused'` (không có alias `reused: true`):

```js
upload: async (file, { signal, onProgress, context }) => {
  const res = await sendFile(file, { signal, onProgress, context }); // code của site
  return { asset: toAsset(res.media), deduplication: res.sha256Existing
    ? { outcome: 'exact-reused', matchedAssetId: String(res.media.id) }
    : { outcome: 'created' } };
},
```

- **Toast cuối lô báo tệp trùng (0.106.0)**: kết quả lô (đối số `onBatch` nội bộ / toast) đếm riêng `created`,
  `reused` (server trả `exact-reused`), `reusedInBatch` (trùng một tệp **vừa tạo trong cùng lô**; trùng ảnh có từ trước
  thì không tính vào đây) và `reusedNames` (≤ 5). Không có trùng → câu cũ `uploadDone`; có trùng →
  `uploadDoneReused` / `uploadAllReused` + `uploadReusedInBatch` + tên tệp. Áp cho cả thả vào lưới (picker mở / đã
  đóng) và hộp thoại tải lên. Site chỉ có ảnh muốn chữ "ảnh" thay "tệp" → ghi đè 5 chuỗi qua `messages` /
  `TdMediaPicker.labels` (bảng [Nhãn](#nhãn--tdmediapickerlabels)).

## Bộ sưu tập (0.66.0)

Site quản lý ảnh theo **album** (bộ sưu tập, thư mục) có thể cho picker một cấp điều hướng thứ hai: gõ "redmi turbo 4" thì
album khớp hiện thành một **dải thẻ** phía trên lưới, ảnh khớp ở dưới; bấm một album thì xem ảnh của album ngay trong picker,
có breadcrumb và nút **Quay lại**. Tính năng **tuỳ chọn hoàn toàn**: adapter không có `collections` và không mở bằng
`initialCollection` thì DOM, request và hành vi giống **từng byte** 0.65. Nguồn: yêu cầu K8 của dsuite; xem
[ADR 0013 › Bổ sung v0.66](../internal/decisions/0013-media-picker-boundary.md) và plan
[v0.66.0](../internal/plans/v0.66.0-media-collections.md).

### Hợp đồng — `adapter.collections`

```ts
interface CollectionCard {
  id: string;            // opaque, 1–512 ký tự; gửi lại nguyên vẹn ở MediaListRequest.collectionId
  label: string;         // bắt buộc; chữ thường (không HTML)
  count?: number;        // số nguyên ≥ 0 — hiện "{n} ảnh"; sai kiểu thì bỏ riêng trường này
  coverUrl?: string;     // ảnh bìa — qua cổng URL như urls.* (không nhận blob:)
  description?: string;  // CHỈ làm tooltip (thuộc tính title) của nút thẻ, không có dòng hiển thị
}

adapter.collections?({ query, filters, context, signal }): Promise<{ items: CollectionCard[]; truncated?: boolean }>
```

- `query` đã trim, `filters` là bản sao (giống `list()`), `context` chuyển nguyên, `signal` bị abort theo latest-wins. Trả các
  album **khớp** `query` + `filters`; thứ tự trả về là thứ tự hiện. Có hàm này thì capability `collections` bật
  (`capabilities.collections: false` tắt lại).
- `truncated: true` (đúng boolean `true`) → hiện dòng gợi ý `labels.collectionsTruncated` "Gõ thêm để thu hẹp" dưới dải. Kit
  cũng tự đặt `truncated` khi phải cắt bớt thẻ hợp lệ vì quá 20.

**Kit chuẩn hoá kết quả** (`normalizeCollections`, trước khi vào DOM; adapter sai không làm vỡ trang):

| Dữ liệu | Quy tắc |
|---|---|
| Kết quả | Không phải `{ items: [] }` → lỗi `server` (dải ẩn + `operation-error`) |
| Số thẻ | Tối đa **20** (duyệt tối đa 4 × 20 phần tử rồi dừng); `id` trùng → giữ cái đầu |
| `id` | Chuỗi không rỗng, ≤ **512** ký tự — sai thì bỏ thẻ |
| `label` | Bắt buộc, không rỗng sau trim — thiếu thì bỏ thẻ; **cắt** còn 200 code point; luôn gán bằng `textContent` |
| `count` | Số nguyên ≥ 0; sai thì bỏ riêng trường |
| `coverUrl` | Qua `safeMediaUrl` (`https:`, tương đối; **không** `blob:`); không an toàn / thiếu → icon thay ảnh |
| `description` | Cắt 200 code point; chỉ gán vào `title` của nút thẻ |
| Key | Chỉ đọc own property; thẻ ném lỗi khi đọc thì bỏ |

### `collectionId` trong request

**Chỉ phiên có bộ sưu tập** (adapter có `collections`, hoặc `open({ initialCollection })`; trừ khi site **đặt rõ** `capabilities: { collections: false }` (khi đó luôn là phiên thường)) mới gửi `collectionId`; phiên thường
**không có key này** ở bất kỳ request nào. Trong phiên có bộ sưu tập:

| Request | `collectionId` |
|---|---|
| `list(request)` | `null` ở cấp ngoài (không lọc), `id` khi đang trong bộ sưu tập |
| `facets(request)` | như `list` — facet tính **trong** bộ sưu tập |
| `upload(file, options)` · `uploadFromUrl(url, options)` | như `list` — album đang xem lúc tải lên; adapter tự quyết có gắn ảnh vào album không. Ảnh được dùng lại (`exact-reused`) hành vi không đổi |
| `collections(request)` | **không có** (luôn chạy ở cấp ngoài) |

Phía server, `collectionId` ánh xạ 1:1 sang bộ lọc "thuộc album này"; `null` nghĩa là không lọc.

### Dải thẻ

- **Khi nào hiện**: adapter có `collections`, đang ở cấp ngoài, và **đã gõ tìm** (query khác rỗng). Muốn hiện cả khi chưa gõ:
  `collections: { showWithoutQuery: true }` (trong `open()` hoặc `configureDefaults`). Có `initialQuery` thì dải hiện ngay lúc mở.
- **Khi nào gọi `collections()`**: sau debounce 250 ms cùng nhịp với `list`; lúc mở; khi đổi facet ở cấp ngoài (dải theo
  `filters`); khi quay lại từ một bộ sưu tập mà không dùng lại được dải cũ. Latest-wins: kết quả về muộn bị bỏ, kể cả khi
  người dùng đã xoá hết chữ, đổi query hoặc vào bộ sưu tập trong lúc chờ. Bắt đầu một request mới thì dải cũ **ẩn ngay**.
- **Lỗi hoặc không có thẻ** → dải ẩn. Lỗi phát `operation-error { operation: 'collections', code, retryable }`; lưới ảnh
  **không bao giờ** bị chặn.
- **Bố cục**: nằm trong vùng kết quả, ngay trước lưới (cuộn cùng lưới). Luôn **một hàng**, tràn thì cuộn ngang ở mọi bề rộng.
  Thẻ rộng 120–160 px kiểu **"chồng ảnh"** (0.74.0): ảnh bìa 4:3 có viền mảnh, `object-fit: contain` (**không cắt** ảnh, ảnh nền
  trắng hay dọc / ngang đều thấy trọn; phần thừa là nền `--td-color-surface-muted`), MỘT lớp mỏng lệch lên trên sau bìa (pseudo-element,
  viền `--td-color-border-strong`), tên một dòng cắt bằng dấu "…" và số ảnh màu phụ nằm **dưới** bìa. Nút `.td-media-picker__coll` không
  còn viền / nền / bóng — viền và bo góc nằm ở `.td-media-picker__coll-cover`. Theo
  [minimal surfaces](../internal/design/liquid-glass.md) và [chuẩn cảm ứng](../guides/touch.md).
- **Tiêu đề hai khu** (0.74.0): khi dải hiện, vùng kết quả có hai tiêu đề `h4` cùng kiểu (chữ `--td-text-sm`, `--td-fw-medium`,
  `--td-color-text`; số đếm `span.td-media-picker__section-count` màu phụ, weight thường): "Album n" phía trên dải và "Ảnh n"
  (`h4.td-media-picker__items-heading`) ngay trước lưới, có đường kẻ mảnh `1px solid var(--td-color-border)` phía trên.
  - Tiêu đề "Ảnh" **chỉ hiện khi dải hiện** (không có album thì lưới đứng một mình như trước; trong một album thì dải ẩn nên cả hai tiêu đề
    ẩn, breadcrumb cho biết vị trí). Lưới rỗng khi dải đang hiện → "Ảnh 0"; lỗi tải list → "Ảnh" không số.
  - Số khu Album = số thẻ đang hiện, hoặc `n+` (`labels.collectionsMore`) khi `truncated`. Số khu Ảnh = `total` của `list()` (cho đúng
    query + bộ lọc, không phải số ảnh của trang); không có `total` thì bằng số ảnh đang hiện nếu chỉ có một trang; còn lại (cursor, không
    `total`, còn trang sau) và lúc đang tải thì **không có số**, tiêu đề vẫn còn.
  - Chữ tiêu đề "Ảnh": picker chỉ `kinds: ['video']` → "Video", chỉ `['file']` → "File"; mọi trường hợp khác (`['image']`, nhiều loại,
    không đặt) → `labels.itemsHeading` ("Ảnh"). Site muốn "Media" thì đặt `messages: { itemsHeading: 'Media' }`.
  - Không đổi live region; `td-media-grid` giữ `label` riêng.
- Bấm một thẻ đã bị gỡ khỏi DOM (thẻ cũ của request trước) thì không làm gì.

### Vào bộ sưu tập và Quay lại

**Vào** (bấm thẻ hoặc `open({ initialCollection })`):

1. Picker cất lại **query chuẩn** (giá trị đang nằm trong ô tìm, đã trim — kể cả khi debounce chưa kịp chốt), các thẻ đang hiện
   và `scrollLeft` của dải.
2. Ô tìm được **xoá** (từ đây ô tìm tìm *bên trong* bộ sưu tập), dải ẩn, breadcrumb hiện, facet và trang 1 tải lại với
   `collectionId`. Bộ lọc (facet) đang chọn giữ nguyên và vẫn áp dụng. **Lựa chọn giữ nguyên** (đơn / nhiều / `maxItems`).
3. Focus chuyển về **tiêu đề vùng kết quả**; live region đọc `labels.collectionEntered` "{label}: {n} kết quả".
4. Phát `collection-change { collection: { id, label }, reason: 'enter' }`.

Form chi tiết đang sửa dở **không** bị hỏi "bỏ thay đổi" khi vào hay ra (giống đổi query).

**Quay lại** (nút "Quay lại", nút "Tất cả" trong breadcrumb, hoặc Esc):

1. Query chuẩn được trả vào ô tìm và chốt ngay; `collectionId` về `null`; facet và **trang 1** tải lại (vị trí trang cũ không
   được nhớ).
2. Dải: nếu còn thẻ đã cất **và** nguồn gốc của chúng (`{ query, filters }` của request đã sinh ra chúng) trùng với
   `{ query, filters }` hiện tại → hiện lại đúng các thẻ đó, khôi phục `scrollLeft`, **không** gọi lại `collections()`. Còn lại
   (đổi bộ lọc khi đang ở trong, hoặc mở bằng `initialCollection` nên chưa có thẻ nào) → gọi `collections()` nếu dải đủ điều
   kiện hiện. Adapter không có `collections` thì không gọi gì và không có dải.
3. Focus về tiêu đề vùng kết quả; live region đọc `labels.collectionLeft` "Tất cả: {n} kết quả".
4. Phát `collection-change { collection: null, reason: 'back' }`.

Mở bằng `initialCollection` thì Quay lại về cấp ngoài với query là `initialQuery`.

**Breadcrumb** `nav.td-media-picker__crumbs` (`aria-label` = `labels.location` "Vị trí"): nút "Tất cả" · dấu `/`
(`aria-hidden`) · tên bộ sưu tập (`aria-current="page"`) · nút "Quay lại". Chỉ hiện khi đang trong một bộ sưu tập.

### Phím Escape trong bộ sưu tập

Thứ tự: popup / dialog lồng (do tầng tự xử lý) → **xoá chữ ở ô tìm** nếu đang ở ô tìm và ô có chữ → **đang trong bộ sưu tập
thì Quay lại** (không đóng picker) → đóng picker (`cancelled / escape`, qua cổng xác nhận nếu có việc dở). Ở cấp ngoài Esc
giữ nguyên cách cũ. Ngoại lệ "Esc = lùi một cấp" này khác quy tắc của lịch trong [ADR 0032](../internal/decisions/0032-calendar-picker.md);
lý do ở ADR 0013 › Bổ sung v0.66.

### `open({ initialCollection })`

```js
await TdMediaPicker.open({
  selection: { mode: 'multiple', kinds: ['image'] },
  initialCollection: { id: 'alb_77', label: 'REDMI Turbo 4' },   // null / bỏ qua = cấp ngoài
});
```

- `{ id, label }` bắt buộc đủ hai trường (`id` ≤ 512 ký tự, `label` cắt còn 200 code point), sai → `TypeError` đồng bộ. **Không**
  lấy từ `configureDefaults`.
- Picker mở **thẳng vào** bộ sưu tập (trừ khi site **đặt rõ** `capabilities: { collections: false }`: khi đó `initialCollection` bị bỏ qua): request `list` / `facets` đầu tiên đã có `collectionId`. **Focus vẫn ở ô tìm** như mở bình
  thường (để tìm ngay trong bộ sưu tập). Phát `collection-change` với `reason: 'initial'`.
- Kit **không** gọi `collections()` để tra tên: `label` do site truyền. Adapter không có `collections` thì vẫn vào / ra được
  bộ sưu tập, nhưng không có dải thẻ.

### Sự kiện và nhãn

`collection-change` — `detail: { collection: { id: string, label: string } | null, reason: 'enter' | 'initial' | 'back' }`,
`bubbles` + `composed` như các event khác của picker; chỉ phát ở phiên có bộ sưu tập. `operation-error` có thêm
`operation: 'collections'`.

| Nhãn | Mặc định | Dùng ở |
|---|---|---|
| `collections` | "Album" | Tiêu đề dải |
| `allItems` | "Tất cả" | Nút đầu breadcrumb |
| `location` | "Vị trí" | `aria-label` của breadcrumb |
| `collectionCount` | "{n} ảnh" | Số ảnh trên thẻ |
| `collectionName` | "{label}, {n} ảnh" | Tên truy cập của nút thẻ (không có `count` → chỉ `label`) |
| `collectionsTruncated` | "Gõ thêm để thu hẹp" | Gợi ý khi `truncated` |
| `collectionsMore` (0.74) | "{n}+" | Số đếm cạnh tiêu đề "Album" khi `truncated` |
| `itemsHeading` (0.74) | "Ảnh" | Tiêu đề khu lưới khi dải hiện (picker chỉ video / chỉ file dùng `kind.video` / `kind.file`) |
| `collectionEntered` | "{label}: {n} kết quả" | Live region khi vào |
| `collectionLeft` | "Tất cả: {n} kết quả" | Live region khi quay lại |

Nút "Quay lại" dùng lại nhãn `back` sẵn có. Class của nó là `.td-media-picker__coll-back`, **khác**
`.td-media-picker__back` (mũi tên đóng pane chi tiết trên điện thoại).

### Trợ năng

- Dải là `role="list"` (tên từ tiêu đề "Album" qua `aria-labelledby`); mỗi thẻ là `role="listitem"` chứa một `<button>` — Tab tới
  thẻ, Enter hoặc Space để vào. Tên truy cập là `labels.collectionName`; chữ và số trong thẻ là `aria-hidden` để không đọc đôi.
- Breadcrumb là `<nav>` có `aria-label` "Vị trí"; mục hiện tại có `aria-current="page"`.
- Vào / ra: focus về tiêu đề vùng kết quả, số kết quả đọc qua live region (gộp với "{n} kết quả" để không bị đè).
- Forced colors: viền thẻ và focus ring vẫn thấy. Ảnh bìa `alt=""` (trang trí), `referrerpolicy="no-referrer"`, tải qua thumb loader (0.111.0).

### Ví dụ (kiểu dsuite)

```js
const mediaAdapter = {
  list: ({ query, filters, collectionId, limit, cursor, signal }) =>
    api('/media', { q: query, ...filters, 'filter[collection]': collectionId ?? undefined, limit, cursor }, signal),
  get: (id, { signal }) => api(`/media/${id}`, {}, signal),
  collections: async ({ query, filters, signal }) => {
    const r = await api('/collections', { q: query, ...filters, limit: 20 }, signal);
    return {
      items: r.data.map((a) => ({
        id: String(a.id), label: a.name, count: a.photoCount, coverUrl: a.coverThumb, description: a.note,
      })),
      truncated: r.meta.total > r.data.length,     // → "Gõ thêm để thu hẹp"
    };
  },
  upload: (file, { fields, collectionId, signal, onProgress }) =>
    uploadFile(file, { ...fields, album: collectionId ?? undefined }, signal, onProgress),
};

TdMediaPicker.configureDefaults({ adapter: mediaAdapter });
TdMediaPicker.open({ selection: { mode: 'multiple', kinds: ['image'] } });   // gõ "redmi turbo 4" → album hiện phía trên
```

### Giới hạn (tóm tắt)

20 thẻ mỗi lần · `id` ≤ 512 · `label` / `description` 200 code point · `count` số nguyên ≥ 0 · `coverUrl` chỉ `https:` /
tương đối (không `blob:`) · dải chỉ ở cấp ngoài · Quay lại luôn về trang 1 · thẻ không có dòng mô tả hiển thị (chỉ `title`).

## Xoá

Nút "Xoá" hiện khi `canDo('delete')`: có `adapter.delete`, `capabilities.delete: true` (mặc định **false**), per-asset
không thu hẹp.

1. Hộp xác nhận `TdModal.confirm`: "Xác nhận xoá" / `Bạn có chắc muốn xoá "{tên}"? Hành động này không thể hoàn tác.`
   (chữ thuần, không HTML) / "Xoá" (danger) · "Huỷ".
2. `adapter.delete(id, { context, signal })` chạy **trong** hộp xác nhận (hộp giữ mở, nút busy). Mỗi asset một slot
   latest-wins; đóng picker thì abort.
3. Kết quả:
   - `{ status: 'deleted', id }` (id khớp) → bỏ khỏi lựa chọn, nạp lại **trang hiện tại** (trang rỗng và không phải trang 1
     → lùi một trang), panel chi tiết về trạng thái rỗng (không tự chọn mục khác), toast "Đã xoá {tên}",
     `asset-change { operation: 'delete', id }`.
   - `{ status: 'blocked', reason: 'in-use', usageCount, usages, truncated? }` → ngay trong panel chi tiết một
     `<td-alert variant="warning" heading="Không xoá được">`: "Media đang được dùng ở {n} nơi." + danh sách usage (tối đa 20
     dòng hiển thị, `usages` nhận tối đa 50; nhãn cắt 200 ký tự). Usage có `href` an toàn (qua `safeLinkUrl`) là link
     `target="_blank" rel="noopener noreferrer"`; `href` không an toàn (`javascript:` …) → chỉ là chữ. Còn nữa hoặc
     `truncated` → "… và {k} nơi khác". Alert tự gỡ khi đổi asset.
   - Hình dạng khác → lỗi `server`. Lỗi (`forbidden`, `conflict`, …) → toast `userMessage`; abort im lặng.

> **Kit không bao giờ tự kiểm usage — server quyết định.** Nút Xoá chỉ hỏi lại người dùng rồi gọi adapter; việc media có
> đang được dùng (bài viết, sản phẩm, banner…) hay không, và người dùng có quyền xoá hay không, **chỉ server biết**.
> **Một `delete` không kiểm usage + quyền ở server là không an toàn** (link chết khắp site, xoá được media của người
> khác). Server trả `blocked` kèm `usages` để kit hiện; xoá mềm / xoá cứng cũng là quyết định của server.

## Tải về bản gốc

Nút "Tải về" hiện khi `canDo('downloadOriginal')` (mặc định **false**) và có `adapter.download`. Kit gọi
`adapter.download(id, { rendition: 'original', context, signal })` (nút loading trong lúc chờ), rồi:

| Kết quả | Kit làm |
|---|---|
| `{ url, filename, expiresAt? }` | `url` qua `safeMediaUrl` và phải là `http(s):` (không `blob:` / `data:` / `javascript:` → lỗi `server`). `expiresAt` đã qua → lỗi "Liên kết tải đã hết hạn". Tạo `<a href download="{filename}" rel="noopener noreferrer">` tạm, click, gỡ. URL **khác origin** → thêm `target="_blank"` (trình duyệt bỏ qua `download` khác origin và mở URL) — **không bao giờ** điều hướng trang hiện tại |
| `{ blob, filename }` | `blob instanceof Blob` bắt buộc. `URL.createObjectURL` → `<a download>` cùng origin → click → `revokeObjectURL` ở macrotask kế tiếp (đóng picker thu hồi mọi URL còn sót). **Không bao giờ mở blob trong tab** — một blob `text/html` mở ra sẽ chạy dưới origin của site |

- `filename`: cắt 200 ký tự, bỏ `/ \ :` và ký tự điều khiển; rỗng thì dùng `asset.name`.
- **CDN khác origin**: `download="{filename}"` **bị bỏ qua**, tên file do header của CDN quyết. Muốn tải về đúng tên thì
  server ký URL kèm `Content-Disposition: attachment; filename="…"` (S3 / R2: `response-content-disposition`), hoặc adapter tự
  `fetch` file (CORS + `connect-src` phải cho phép) rồi trả `{ blob, filename }`.
- Lỗi → toast. Nút "Tải về" có cho mọi loại media (dcms2 chỉ ở chế độ file), miễn capability cho phép.

## Copy link

Bật bằng `capabilities.copyLink: true` (mặc định **false**). Nút là [`<td-copy size="sm">`](copy.md) "Copy link", giá trị là
`asset.urls.preview` sau `safeMediaUrl`, ở dạng **tuyệt đối**.

- Đây là link **hiển thị**, **không phải danh tính** — form vẫn lưu `assetId`. Site muốn copy bản gốc công khai (như dcms2)
  thì map `urls.preview` sang URL đó trong adapter.
- `urls.preview` là URL ký có hạn → **đừng** bật `copyLink` (link copy ra sẽ chết).

## Lỗi: chỉ `userMessage` được hiện

Adapter reject bằng `MediaAdapterError` (hoặc bất cứ thứ gì — kit chuẩn hoá):

- Abort (`AbortError`, hoặc signal đã abort) → im lặng.
- `code` ngoài danh sách → `'server'`. `retryable` mặc định `true` cho `network`, `rate-limited`, `server`.
- Chữ hiện cho người dùng **chỉ** là `userMessage` (trim, cắt 200 ký tự) hoặc nhãn mặc định `labels.error.{code}`.
  **Không bao giờ** hiện `err.message` — đó thường là exception thô, câu SQL, đường dẫn lưu trữ, lỗi của host từ xa.
- `fieldErrors`: chỉ key là own property chuỗi (bỏ `__proto__` / `constructor` / `prototype`), giá trị phải là mảng
  chuỗi (mỗi chuỗi cắt 200, tối đa 5 / key). Key trùng `FieldDescriptor.key` → lỗi hiện **dưới đúng control**; key khác →
  danh sách lỗi chung đầu form. Control lỗi đầu tiên được focus.
- Console chỉ nhận **một chuỗi** dạng `td-media-picker: <thao tác> failed (<code>)` — **không bao giờ** đối tượng lỗi gốc,
  `message`, body response hay URL (có thể mang token / dữ liệu server). Muốn log chi tiết → app tự log trong adapter.
- Lỗi cần hành động **inline**: `list` → khối lỗi `role="alert"` + "Thử lại"; field / URL / file → tại chỗ. Lỗi của hành
  động một lần (xoá, tải về) → toast. Thành công tức thời (lưu, xoá, tải lên) → `TdToast` + live region.

## Giới hạn dữ liệu từ adapter

Trước khi vào DOM, dữ liệu adapter bị chặn trên (`LIMITS` trong `src/utils/media-picker-core.js`); phần thừa bị **bỏ**
kèm **một** `console.warn` chỉ có số lượng (không có dữ liệu thô):

| Dữ liệu | Giới hạn |
|---|---|
| Mục mỗi trang `list()` | `min(limit của request, 100)` (`pageSize` tối đa 100) |
| Chuỗi hiển thị của asset: `name`, `mimeType`, `uploadedByLabel`, `defaultAltText`, nhãn badge | 500 code point (cắt) |
| `badges` mỗi asset | 10 |
| `extra` (0.132) | 50 key (duyệt tối đa 200), giá trị chuỗi (500 code point, cắt) / số hữu hạn / boolean; khác → bỏ im lặng, không cảnh báo |
| Facet (`facets()`) | 20 |
| Option mỗi facet / mỗi field (kể cả kết quả `loadOptions`) | 200; nhãn option 500 code point |
| Field descriptor (`assetFields`, `uploadFields`) | 50; `label` / `helpText` 500 code point |
| `usages` của `DeleteResult` | 50 (hiện 20); `label` 200 code point |
| Thẻ bộ sưu tập (`collections()`, 0.66) | 20 thẻ (duyệt tối đa 4 × 20 phần tử); `id` ≤ 512 ký tự; `label` / `description` 200 code point |
| URL nhập ở tab URL | 2 048 ký tự |

Mảng lớn được **xử lý có giới hạn**: mỗi danh sách chỉ được **duyệt** tối đa 4 × giới hạn ở trên rồi dừng — mảng 1 triệu
phần tử tốn như mảng nhỏ.

`metadata`: asset chỉ giữ **các key trùng `assetFields`**. Giá trị không bao giờ bị cắt (cắt sẽ làm hỏng dữ liệu khi lưu);
giá trị vượt giới hạn theo loại control khiến **trường đó bị khoá** trong form (disabled + chữ
`TdMediaPicker.fieldLabels.tooLarge`), không gán vào control và **không bao giờ gửi** trong `update()`:

| Control | Giới hạn giá trị |
|---|---|
| `text` / `select` | 10 000 ký tự |
| `readonly` | **chỉ scalar**: chuỗi ≤ 10 000 ký tự, số hữu hạn, boolean, `null` — object / mảng → khoá, không bao giờ serialize |
| `textarea` | 100 000 ký tự |
| `url` | 2 048 ký tự |
| `date` | 64 ký tự |
| `multiselect` | mảng ≤ 200 scalar (mỗi chuỗi ≤ 10 000) |

Mọi control trừ `multiselect` chỉ nhận **scalar** (object / mảng / `NaN` → khoá). Kit không bao giờ `JSON.stringify` /
duyệt sâu giá trị metadata của adapter.

## Facet: giữ giá trị khi descriptor tải lại

`count` hiện trong nhãn option ("Album A (12)"). Giá trị đang chọn giữ **nguyên kiểu** khi descriptor tải lại — kể cả khi
danh sách mới không còn option đó (giữ nhãn cũ). Facet đổi `type` khi tải lại → control mới; filter được áp lại nếu control
mới nhận được (vd. `single` 2 → `multiple` [2]), không thì xoá khỏi filter. Facet biến mất → filter của nó bị bỏ. Mỗi khi
đối chiếu làm đổi filter, kit tải lại **cả** facet (không lấy từ cache) **và** list. Toggle đang bật giữ nguyên giá trị đã
bật qua các lần tải lại. Đổi facet → tải lại list + facet **ngay** (không debounce), về trang 1.

Chữ của control facet / descriptor nằm ở `TdMediaPicker.fieldLabels` (đọc lúc dùng): `all` "Tất cả", `create` "Thêm mới"
(`create-label` khi có `createOption`), `generalErrors` "Lỗi", `createError` "Không thêm được lựa chọn.", `tooLarge`.

```js
Object.assign(TdMediaPicker.fieldLabels, { all: 'All', create: 'Add new', generalErrors: 'Errors', createError: 'Could not add.' });
```

## Form metadata (descriptor → control)

- Form dựng từ `assetFields`, giá trị đầu từ `asset.metadata[key]`, gửi
  `update(id, { fields: <mọi field đang hiện, trừ readonly>, version: asset.version }, { context, signal })`.
  Field bị `visibleWhen` ẩn: không gửi, không validate. Field `readonly` **không bao giờ** được gửi.
- `visibleWhen(values, asset)` chạy lại sau mỗi thay đổi; `values` có **mọi** field (kể cả đang ẩn), đúng kiểu. Hàm ném
  lỗi → field hiện + một cảnh báo console.
- Thành công → asset mới thay ở lưới / chi tiết, `asset-change { operation: 'update', asset }`, toast "Đã lưu thay đổi".
- `validation` → map `fieldErrors` như trên. `conflict` (ai đó đã sửa trước) → thông báo + nút **"Tải lại"**: gọi `get` rồi
  ghi đè form **sau khi người dùng bấm** (không tự xoá chữ đang gõ).

| `control` | Control | Giá trị |
|---|---|---|
| `text` / `url` | [`td-input-field`](input-field.md) `type=text` / `url` | chuỗi |
| `textarea` | `td-input-field type=textarea autoresize` | chuỗi |
| `select` | [`td-dropdown`](dropdown.md) (`options`; `loadOptions('')` gọi một lần khi dựng form; `createOption` → dòng "Thêm mới" / "Thêm “{query}”") | `Scalar` giữ kiểu |
| `multiselect` | [`td-chip-input`](chip-input.md) (không `createOption` → `selection-only`; tìm bằng `loadOptions`; có `createOption` → `allow-create`) | `Scalar[]` |
| `date` | [`td-datetime-picker`](datetime-picker.md) `mode=date`, năm 1900–2199 | `'YYYY-MM-DD'` hoặc `null` |
| `readonly` | chữ trong `<dl>` | chỉ hiển thị — không bao giờ có trong `update().fields` |

`helpText` → `helper-text` của `td-input-field`; với control khác là một đoạn `p.td-field__note`. `label`, `helpText`, nhãn
option đều là **text** — descriptor không nhận HTML. Không control nào có `name` (form ảo, không lọt vào `<form>` của trang).
Cùng bộ control này dựng các ô `uploadFields` trong dialog tải lên.

## Đóng khi còn việc dở

Mọi đường kết thúc **của người dùng** (×, "Đóng", Escape, "Chèn") đi qua **một cổng**: nếu form chi tiết đang có thay đổi
chưa lưu hoặc còn upload / lưu đang chạy trong dialog tải lên (0.95.0: file thả vào lưới **không** tính — chúng tải tiếp ở nền) → hộp xác nhận ("Bỏ thay đổi" / "Tiếp tục sửa"). Đồng ý → abort mọi thứ rồi kết
thúc **đúng loại đã yêu cầu** (từ "Chèn" vẫn resolve `selected` với lựa chọn lúc đồng ý). Không → picker giữ nguyên. Lựa
chọn chưa xác nhận **không** tính là việc dở. `close()` bằng code và việc gỡ host khỏi DOM **không** qua cổng này.

## Bàn phím & trợ năng

| Phím | Tác dụng |
|---|---|
| Tab / Shift+Tab | Bị giữ trong dialog; mở picker → focus ô tìm (hoặc card đầu / dialog) |
| Gõ trong ô tìm | Tìm sau 250ms; **Enter = tìm ngay**, không bao giờ là Chèn |
| Escape | Theo tầng: popup (dropdown, chip, lịch) → dialog lồng (tải lên, xác nhận, **bước cắt** = "Quay lại") → ô tìm có chữ (xoá chữ) → **đang trong bộ sưu tập (0.66): Quay lại cấp ngoài** → đóng picker (`cancelled / escape`, qua cổng xác nhận nếu có việc dở) |
| Enter trên card | Đơn: chọn + xem. Nhiều: chỉ xem chi tiết |
| Space trên card | Đơn: chọn + xem. Nhiều: bật / tắt chọn; Shift+Space: chọn dải |
| Ctrl+click card (⌘+click trên macOS) | (nhiều) Bật / tắt chọn; (đơn) như click |
| Shift+click card | (nhiều) Thêm dải từ mốc; (đơn) như click |
| Enter trong ô một dòng của form | Lưu (chỉ trong phạm vi ô) |
| Ctrl/⌘+Enter trong form | Lưu |
| Enter trong ô URL | Gửi tải từ URL |

- **Không có Enter toàn cục = Chèn**: chỉ nút "Chèn" ở footer xác nhận (disabled khi chưa chọn gì).
- Live region của picker đọc: số kết quả, "Trang {n}", tải lên xong / dùng lại, đã lưu, đã xoá; vào / ra bộ sưu tập (0.66). `aria-busy` trên vùng kết
  quả khi đang tải. Đóng → focus về phần tử đã mở picker.
- Facet không nhãn hiển thị vẫn có tên truy cập (`aria-label` = nhãn descriptor); nút "Tải lên" / "Bộ lọc" / "Bỏ chọn tất
  cả" chỉ-icon có `aria-label` (nút Bộ lọc kèm số bộ lọc đang áp).

### Điện thoại (< 720px)

- Picker vẫn full viewport (không còn bottom sheet). Toolbar **một hàng** (0.36.0): "Tải lên" + ô tìm + "Bộ lọc" (chỉ
  icon, 44px); facet trong [sheet Bộ lọc](#toolbar-dưới-1024px--sheet-bộ-lọc-0360); phân trang **dưới lưới**; footer một
  hàng. Không tự mở chi tiết khi tải danh sách.
- Panel chi tiết là **pane full màn hình trượt vào từ phải**; "Quay lại" là **mũi tên 44px trên header hộp thoại** (0.36.0,
  chỉ hiện khi pane đang mở; tên `back`); mở pane → focus tiêu đề pane; Quay lại → focus về card vừa xem. Footer "Đóng /
  Chèn" vẫn hiện bên dưới. Từ 0.110.0 hàng nút luôn hiện đủ (3 icon + "Lưu" vừa mọi bề
  rộng); menu **"Thêm"** đã bỏ (key `detailMore` còn trong `labels` cho tương thích, không dùng). dcms2 không có lối ra này.
- 720–1023px: khi không có mục nào đang xem (kết quả rỗng) cột chi tiết **thu lại**, lưới dùng hết bề ngang; có xem trước
  → cột hiện lại.
- Dialog tải lên là bottom sheet cao theo nội dung, không footer. Header các hộp thoại gọn (≤ 56px, [modal](modal.md)).
  Reduced motion → chỉ fade, không trượt. Forced colors → viền card vẫn thấy.

## Nhãn — `TdMediaPicker.labels`

Đổi toàn trang bằng `Object.assign(TdMediaPicker.labels, {...})`; đổi **theo lần mở** bằng `options.messages` (chuỗi hoặc
hàm `(params) => string`; hàm ném lỗi / trả không phải chuỗi → dùng nhãn mặc định). Placeholder `{n}`, `{max}`,
`{total}`, `{from}`, `{to}`, `{name}`, `{ok}`, `{k}`, `{accept}`, `{label}` (0.66) được điền sẵn. Kết quả **luôn** gán bằng `textContent`.

| Key | Mặc định |
|---|---|
| `title` · `titleImage` · `titleVideo` · `titleFile` | "Chọn media" · "Chọn ảnh" · "Chọn video" · "Chọn tài liệu" (option `title` thắng) |
| `close` · `cancel` · `confirm` · `confirmCount` | "Đóng" · "Đóng" · "Chèn" · "Chèn ({n})" |
| `cropTitle` · `cropBack` · `cropConfirm` · `cropUnavailable` (0.35) | "Cắt ảnh" · "Quay lại" · "Chèn" · "Không mở được ảnh để cắt." (nhãn bên trong vùng cắt: [`TdCropper.labels`](cropper.md#nhãn--tdcropperlabels)) |
| `focalTitle` (0.113) | "Chọn điểm trọng tâm" — tiêu đề bước với `crop.mode: 'focal'` |
| `cropDerivativeBusy` · `cropDerivativeError` (0.119) | "Đang tạo ảnh đã cắt…" · "Không tạo được ảnh đã cắt. Thử lại." — bước cắt với `crop.output: 'new-asset'` |
| `search` · `searchPlaceholder` | "Tìm media" (nhãn ẩn) · "Tìm kiếm media…" |
| `upload` · `results` · `grid` | "Tải lên" · "Kết quả" · "Media" |
| `filters` · `filtersActive` · `filtersTitle` (0.36) | "Bộ lọc" · "Bộ lọc, {n} đang áp dụng" · "Bộ lọc" |
| `filtersApply` · `filtersClear` · `filtersClose` (0.36) | "Áp dụng" · "Xoá lọc" · "Đóng bộ lọc" |
| `pagination` · `pageItem` · `pageInfo` · `page` | "Phân trang media" · "media" · "Hiển thị {from}-{to} / {total} media" · "Trang {n}" |
| `prevPage` · `nextPage` · `resultsCount` | "Trang trước" · "Trang sau" · "{n} kết quả" |
| `loadMore` · `loadMoreError` · `loadedMore` (0.110) | "Tải thêm" · "Không tải được" · "Đã tải thêm {n}" |
| `loadedOf` · `loadedOfLabel` · `loaded` (0.110) | "{n}/{total}" · "Đã tải {n} trên {total} media" · "{n} media" |
| `collections` · `allItems` · `location` (0.66) | "Album" · "Tất cả" · "Vị trí" |
| `collectionCount` · `collectionName` (0.66) | "{n} ảnh" · "{label}, {n} ảnh" |
| `collectionsTruncated` · `collectionEntered` · `collectionLeft` (0.66) | "Gõ thêm để thu hẹp" · "{label}: {n} kết quả" · "Tất cả: {n} kết quả" |
| `collectionsMore` · `itemsHeading` (0.74) | "{n}+" · "Ảnh" |
| `autoSelected` (0.67) | "Đã chọn sẵn: {name}" |
| `emptyFiltered` · `emptyFilteredHint` · `clearFilters` (0.89) | "Không tìm thấy ảnh phù hợp" · "Đang lọc: {filters}" · "Xoá bộ lọc" |
| `emptyFilterKeyword` · `emptyFilterMore` (0.89) | `Từ khoá "{q}"` · "và {n} bộ lọc khác" (các mục của `{filters}`) |
| `emptyLibrary` · `emptyLibraryHint` · `emptyLibraryHintNoUpload` · `uploadAction` (0.89) | "Chưa có ảnh nào" · "Tải ảnh lên để bắt đầu" · "Ảnh tải lên sẽ hiện ở đây" · "Tải ảnh lên" |
| `empty` · `emptyHint` (cũ, trước 0.89) | "Không có media nào" · "Thử từ khoá khác" — xem ghi chú dưới bảng |
| `retry` · `back` | "Thử lại" · "Quay lại" |
| `detail` · `detailEmpty` · `detailEmptyHint` · `fileName` | "Chi tiết" · "Chọn một ảnh để xem chi tiết" · "Bấm vào ảnh trong danh sách bên trái" · "Tên file" |
| `save` · `saved` | "Lưu" · "Đã lưu thay đổi" |
| `discardTitle` · `discardMessage` · `discard` · `keepEditing` | "Bỏ thay đổi?" · "Các thay đổi chưa lưu hoặc file đang tải lên sẽ bị huỷ." · "Bỏ thay đổi" · "Tiếp tục sửa" |
| `limit` · `loadingInitial` | "Tối đa {max} mục" · "Đang tải lựa chọn…" |
| `selected` · `selectedMax` · `clearSelection` | "Đã chọn {n}" · "Đã chọn {n}/{max}" · "Bỏ chọn tất cả" (nhãn cũ, footer không dùng từ 0.36.0) |
| `selectedChip` · `selectedChipMax` · `clearSelectionChip` (0.36) | "{n} đã chọn" · "{n}/{max} đã chọn" · "Bỏ chọn tất cả ({label})" (chip footer chế độ nhiều: nhãn hiển thị + tên truy cập) |
| `selectFirst` · `notReady` | "Hãy chọn ít nhất một mục." · "Mục này chưa sẵn sàng để chọn." |
| `sizeTooSmall` · `sizeTooSmallWidth` · `sizeTooSmallHeight` · `sizeUnknown` | 0.117.0 ([`selection.minSize`](#kích-thước-tối-thiểu--selectionminsize-01170)): "Ảnh phải có kích thước tối thiểu {w} × {h} px" · "Ảnh phải có chiều rộng tối thiểu {w} px" · "Ảnh phải có chiều cao tối thiểu {h} px" · "Không xác định được kích thước ảnh để kiểm tra kích thước tối thiểu" |
| `applyRejected` · `applyFailed` | 0.117.0 ([`beforeApply`](#cổng-trước-khi-chèn--beforeapply-01170)): "Không thể chèn mục đã chọn" · "Không kiểm tra được, thử lại sau" |
| `relativeTime` · `relativeUnits.s` / `.m` / `.h` / `.d` / `.w` / `.mo` / `.y` (0.118) | `cardMeta: 'relative'`: "{n} {unit} trước" · "giây" "phút" "giờ" "ngày" "tuần" "tháng" "năm" (ghi đè từng đơn vị bằng khoá phẳng `'relativeUnits.m': 'phút'` trong `messages`, hoặc đổi cả `TdMediaPicker.labels.relativeUnits`) |
| `conflict` · `reload` · `video` | "Media đã bị thay đổi ở nơi khác." · "Tải lại" · "Video" |
| `download` · `downloadExpired` · `copyLink` | "Tải về" · "Liên kết tải đã hết hạn" · "Copy link" |
| `delete` · `deleteTitle` · `deleteMessage` | "Xoá" · "Xác nhận xoá" · `Bạn có chắc muốn xoá "{name}"? Hành động này không thể hoàn tác.` |
| `deleteConfirm` · `deleteCancel` · `deleted` | "Xoá" · "Huỷ" · "Đã xoá {name}" |
| `blockedHeading` · `blockedText` · `blockedMore` | "Không xoá được" · "Media đang được dùng ở {n} nơi." · "… và {k} nơi khác" |
| `uploadTitle` · `uploadClose` · `uploadSources` | "Tải lên media" · "Đóng" · "Nguồn tải lên" |
| `uploadTabFile` · `uploadTabUrl` | "Tải file" · "Tải từ URL" |
| `uploadDropTitle` · `uploadDropText` | "Kéo thả file vào đây" · "hoặc bấm để chọn file" |
| `uploadNeedsFields` · `uploadDone` | "Điền các trường bắt buộc trước khi tải lên." · "Đã tải lên {ok}/{total} tệp" (lô không có tệp trùng) |
| `uploadDoneReused` · `uploadAllReused` (0.106.0) | "Đã tải lên {created} tệp mới. {reused} tệp trùng với tệp đã có nên dùng lại." · "{reused} tệp đã có trong thư viện, đã dùng lại." |
| `uploadReusedInBatch` · `uploadReusedNames` · `uploadReusedMore` (0.106.0) | "({n} tệp trùng nhau trong lần tải này.)" · "Trùng: {names}" (≤ 5 tên) · " và {n} tệp khác" |
| `uploaded` · `reused` · `uploadError` | "Đã tải lên {name}" · "{name} đã có trong thư viện — dùng lại ảnh cũ" · "Tải lên thất bại" |
| `dropHint` · `dropStarted` · `dropRejected` · `dropFolder` (0.93.0) | "Thả tệp để tải lên" · "Đang tải lên {n} tệp" · "{n} tệp không được nhận" · "Không tải được thư mục" |
| `dropCancel` · `dropRemove` · `dropRetry` · `dropRetryLabel` (0.93.0) | "Huỷ tải {name}" · "Gỡ {name}" · "Thử lại" · "Thử lại {name}" |
| `dropFailed` · `uploadedHidden` · `uploadProgressLabel` (0.93.0) | "Tải lên {name} thất bại" · "Đã tải lên {name} — không hiện vì bộ lọc hoặc thứ tự hiện tại" · "Đang tải {name}" |
| `uploadFailedStrip` · `retryAll` · `removeAllFailed` (0.95.0) | "{n} tệp tải lên lỗi" · "Thử lại tất cả" · "Gỡ tất cả lỗi" |
| `retryAllStarted` · `removedFailed` · `reusedBadge` (0.95.0) | "Đang thử lại {n} tệp" · "Đã gỡ {n} tệp lỗi" · "Đã có trong thư viện" |
| `uploadsResumed` · `uploadFailedClosed` (0.95.0) | "{n} tệp đang tải, {k} tệp lỗi" · "{n} tệp tải lên lỗi — mở thư viện để thử lại" (toast khi picker đã đóng: dùng `messages` của lần mở gần nhất) |
| `uploadHeld` · `uploadHeldSubmit` · `uploadHeldRemove` (0.93.0, dialog tải lên) | "Tệp đã thả ({n})" · "Tải lên {n} tệp" · "Bỏ {name}" |
| `uploadCancelTitle` · `uploadCancelMessage` | "Huỷ các tệp đang tải?" · "Các tệp đang tải lên sẽ bị huỷ." |
| `uploadCancelConfirm` · `uploadCancelKeep` | "Huỷ tải lên" · "Tiếp tục tải" |
| `urlDescription` · `urlDescriptionAny` | "Nhập URL ảnh để tải trực tiếp. Hỗ trợ: {accept}" · "Nhập URL ảnh để tải trực tiếp." |
| `urlLabel` · `urlPlaceholder` | "URL ảnh" · "https://example.com/image.jpg" |
| `urlSubmit` · `urlAbort` · `urlProgress` · `urlDone` | "Tải lên" · "Huỷ" · "Đang tải từ URL" · "Đã tải lên từ URL" |
| `urlError.{too-long\|invalid\|scheme\|credentials}` | "URL quá dài" · "URL không hợp lệ" · "Chỉ nhận http hoặc https" · "URL không được chứa thông tin đăng nhập" |
| `kind.{image\|video\|file}` | "Ảnh" · "Video" · "File" |
| `status.{pending\|processing\|failed\|archived}` | "Đang chờ" · "Đang xử lý" · "Lỗi" · "Đã lưu trữ" |
| `meta.{size\|dimensions\|type\|date\|uploadedBy\|status}` | "Kích thước" · "Độ phân giải" · "Loại" · "Tải lên" · "Bởi" · "Trạng thái" (`meta.dimensionsValue` "{w} × {h}px") |
| `error.network` | "Không kết nối được. Kiểm tra mạng rồi thử lại." |
| `error.unauthorized` | "Phiên đăng nhập đã hết. Hãy đăng nhập lại." |
| `error.forbidden` | "Bạn không có quyền thực hiện thao tác này." |
| `error.not-found` · `error.conflict` | "Không tìm thấy media." · "Media đã bị thay đổi ở nơi khác." |
| `error.rate-limited` | "Thao tác quá nhanh. Thử lại sau giây lát." |
| `error.validation` · `error.server` | "Dữ liệu chưa hợp lệ." · "Có lỗi xảy ra. Thử lại sau." |
| `thumbGate` | "Bạn thao tác quá nhanh, chờ một chút nhé" (0.111.0: toast khi CDN đang chặn thumbnail) |

`error.*` chỉ dùng khi adapter không có `userMessage`. Key lồng nhau (`error`, `kind`, `status`, `meta`, `urlError`) đè
bằng `messages: { 'error.network': '…' }` theo lần mở, hoặc thay cả object con trên `TdMediaPicker.labels`. Đổi nhãn so với
0.32 ("Chọn (n)" → "Chèn (n)", "Huỷ" → "Đóng", …): [Nâng cấp](../upgrading/README.md).

**Nhãn rỗng cũ (0.89.0).** `empty` / `emptyHint` không còn là chữ mặc định, nhưng site đã đè chúng vẫn thấy chữ của
mình: `empty` → tiêu đề "thư viện trống", `emptyHint` → gợi ý "đang lọc" (dùng nguyên văn nếu không có `{filters}`).
Thứ tự ưu tiên: `messages` của lần mở (khoá mới rồi khoá cũ) → `TdMediaPicker.labels` (khoá mới nếu khác mặc định, rồi
khoá cũ nếu khác mặc định) → mặc định của khoá mới. Tiêu đề "đang lọc" và gợi ý "thư viện trống" chỉ đọc khoá mới.

```js
Object.assign(TdMediaPicker.labels, { title: 'Media library', confirmCount: 'Insert ({n})' });
TdMediaPicker.labels.error = { ...TdMediaPicker.labels.error, network: 'Connection lost.' };
TdMediaPicker.open({ selection: { mode: 'single' }, messages: { limit: ({ max }) => `Chỉ chọn ${max} ảnh` } });
```

## CSP, ảnh và referrer

- Kit không dùng `style="…"`, không chèn `<style>`, không handler inline — chạy dưới CSP strict như mọi component (giá trị
  riêng từng ô của lưới đặt bằng CSSOM, CSP không chặn).
- **`img-src` của CSP phải cho phép origin ảnh mà adapter trả về** (CDN, bucket R2 / S3, domain ảnh ký). Ví dụ
  `img-src 'self' https://cdn.example.com`. Thiếu → thumbnail trống, console báo vi phạm CSP.
- `blob:` trong `img-src` chỉ cần nếu muốn dropzone hiện thumbnail xem trước của file **đang chọn để tải**; thiếu thì dòng
  file không có thumbnail, upload vẫn chạy. Thẻ thả vào lưới (0.93.0) vẽ bản xem trước lên `<canvas>`, **không** dùng
  URL `blob:` — không cần mở thêm gì.
- **Tải về**: nhánh `{ url }` khác origin mở **tab mới** (không phải fetch, không cần `connect-src`); nhánh `{ blob }` là
  `<a download>` cùng origin (không cần directive thêm). Nếu adapter tự `fetch` file gốc để trả blob thì `connect-src` phải
  cho phép origin đó, và CDN phải trả header CORS.
- **Tải từ URL**: trình duyệt **không** chạm vào URL người dùng nhập (chỉ gửi chuỗi cho adapter) — không cần mở CSP cho
  host lạ.
- Mọi `<img>` của picker / field có `referrerpolicy="no-referrer"` cố định và `decoding="async"`. Thumbnail, ảnh bìa bộ sưu tập
  và ảnh xem trước của picker đi qua [thumb loader](thumb-loader.md) (0.111.0, không `loading="lazy"`); với `thumbLoader: false`
  hoặc ở field thì là `loading="lazy"`. **CDN có
  chống hotlink phải chấp nhận referer rỗng**, không thì ảnh trong picker bị chặn.
- URL ảnh chỉ nhận `https:` (`http:` khi trang là `http:`) hoặc đường dẫn tương đối; `javascript:`, `data:`, `file:`…
  → coi như không có ảnh. Link usage qua `safeLinkUrl` (chỉ `http(s):` / tương đối).

## Ví dụ adapter `fetch` (code của app, không phải API kit)

Đây là **một ví dụ** cho backend trả envelope `{ data, meta }` và lỗi `{ message, code, errors }` (kiểu Laravel). Site
khác envelope thì sửa hàm map — kit không bao giờ đoán envelope. Giữ adapter trong code của site.

```js
// /assets/app/media-adapter.js — CODE CỦA SITE
const CSRF = document.querySelector('meta[name="csrf-token"]')?.content ?? '';
const CODES = { 401: 'unauthorized', 403: 'forbidden', 404: 'not-found', 409: 'conflict', 422: 'validation', 429: 'rate-limited' };

async function call(path, { method = 'GET', body, signal } = {}) {
  let res;
  try {
    res = await fetch(path, {
      method, signal, credentials: 'same-origin',
      headers: { Accept: 'application/json', 'X-CSRF-TOKEN': CSRF, ...(body && !(body instanceof FormData) ? { 'Content-Type': 'application/json' } : {}) },
      body: body instanceof FormData ? body : body && JSON.stringify(body),
    });
  } catch (e) {
    if (e.name === 'AbortError') throw e;                   // abort → để kit im lặng
    throw Object.assign(new Error(String(e)), { code: 'network', userMessage: 'Mất kết nối, thử lại sau.' });
  }
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw Object.assign(new Error(`HTTP ${res.status}`), {
      code: CODES[res.status] ?? 'server',
      userMessage: res.status < 500 && typeof json.message === 'string' ? json.message : undefined, // server đã viết chữ an toàn
      fieldErrors: res.status === 422 ? json.errors : undefined,  // { license: ['…'], url: ['…'] }
    });
  }
  return json;
}

const toAsset = (d) => ({
  id: String(d.id), version: d.updated_at, kind: d.kind, status: d.status,
  name: d.original_name, mimeType: d.mime, byteSize: d.size, width: d.width, height: d.height,
  createdAt: d.created_at, uploadedByLabel: d.uploader?.name,
  urls: { thumbnail: d.thumb_url, preview: d.preview_url },
  defaultAltText: d.alt ?? '', metadata: d.meta ?? {},
  capabilities: { editMetadata: d.can_edit, delete: d.can_delete },
});
const toUpload = ({ data, dedup }) => ({
  asset: toAsset(data),
  deduplication: dedup?.reused ? { outcome: 'exact-reused', matchedAssetId: String(data.id) } : { outcome: 'created' },
});

export const mediaAdapter = {
  async list({ query, filters, cursor, limit, kinds, signal }) {
    const qs = new URLSearchParams({ q: query, limit: String(limit) });
    if (cursor) qs.set('cursor', cursor);
    for (const k of kinds ?? []) qs.append('kind[]', k);
    for (const [key, v] of Object.entries(filters)) for (const x of [].concat(v)) qs.append(`f[${key}][]`, String(x));
    const { data, meta } = await call(`/admin/api/media?${qs}`, { signal });
    return { items: data.map(toAsset), nextCursor: meta.next_cursor ?? null, total: meta.total };
  },
  async get(id, { signal }) {
    return toAsset((await call(`/admin/api/media/${encodeURIComponent(id)}`, { signal })).data);
  },
  async facets({ signal }) {
    return (await call('/admin/api/media/facets', { signal })).data;   // server trả sẵn FacetDescriptor[]
  },
  async upload(file, { fields, signal, onProgress }) {
    const body = new FormData();
    body.append('file', file);
    for (const [k, v] of Object.entries(fields)) body.append(k, v == null ? '' : String(v));
    onProgress({ percent: 0 });                 // fetch không có tiến độ upload; cần % thật thì dùng XMLHttpRequest
    const json = await call('/admin/api/media', { method: 'POST', body, signal });
    onProgress({ percent: 100 });
    return toUpload(json);
  },
  // Server PHẢI chặn SSRF (xem checklist "Trách nhiệm của server khi tải từ URL").
  async uploadFromUrl(url, { fields, signal }) {
    return toUpload(await call('/admin/api/media/import-url', { method: 'POST', body: { url, ...fields }, signal }));
  },
  async update(id, { fields, version }, { signal }) {
    const { data } = await call(`/admin/api/media/${encodeURIComponent(id)}`,
      { method: 'PATCH', body: { ...fields, version }, signal });
    return toAsset(data);
  },
  // Server kiểm quyền + usage; đang dùng → 200 { status: 'blocked', usage_count, usages: [{ id, label, kind, url }] }.
  async delete(id, { signal }) {
    const r = await call(`/admin/api/media/${encodeURIComponent(id)}`, { method: 'DELETE', signal });
    if (r.status === 'blocked') {
      return { status: 'blocked', reason: 'in-use', usageCount: r.usage_count,
        usages: r.usages.map((u) => ({ id: String(u.id), label: u.label, kind: u.kind, href: u.url })), truncated: r.truncated };
    }
    return { status: 'deleted', id };
  },
  // Server trả URL ký ngắn hạn kèm Content-Disposition: attachment.
  async download(id, { signal }) {
    const { data } = await call(`/admin/api/media/${encodeURIComponent(id)}/download`, { signal });
    return { url: data.url, filename: data.filename, expiresAt: data.expires_at };
  },
};
```

Ghi nhớ khi viết adapter:

- Luôn truyền `signal` vào `fetch` (và rethrow `AbortError` nguyên dạng).
- `userMessage` phải là chữ **đã duyệt** cho người dùng; đừng gán `error.message` của server 500 hay của host từ xa vào đó.
- Server vẫn kiểm quyền cho từng request — adapter chạy trong trình duyệt, ai cũng sửa được.
- `capabilities` per-asset chỉ để ẩn nút; `PATCH` / `DELETE` vẫn phải trả 403 nếu không có quyền.

## Cấu trúc DOM & class

```html
<div class="td-modal td-modal--viewport td-media-picker" data-state="open" data-view="grid|detail" data-mode="single|multiple">
  <div class="td-modal__backdrop" aria-hidden="true"></div>
  <div class="td-modal__dialog td-media-picker__dialog" role="dialog" aria-modal="true" aria-labelledby="…-title" tabindex="-1">
    <div class="td-modal__header"><h2 class="td-modal__title">Chọn ảnh</h2><button class="td-modal__close">×</button></div>
    <div class="td-modal__body td-media-picker__body">
      <div class="td-media-picker__toolbar">
        <td-button class="td-media-picker__upload-btn"> <td-input-field class="td-media-picker__search">
        <span class="td-media-picker__filter" [hidden]>              <!-- 0.36.0: hiện < 1024px khi có facet -->
          <td-button class="td-media-picker__filter-btn" aria-haspopup="dialog"> <span class="td-badge td-media-picker__filter-count">
        </span>
        <div class="td-media-picker__filters">
          <div class="td-media-picker__facets"><div class="td-media-picker__facet" data-key data-type>…</div></div>
          <div class="td-media-picker__pager[ td-media-picker__pager--below]">   <!-- < 720px: JS dời node xuống cuối __results -->
            <div class="td-media-picker__cursor"><p class="td-media-picker__page-info"> .td-media-picker__prev .td-media-picker__next</div>
            | <td-pagination>
            <!-- 0.110.0, chỉ loadMore (cursor + td-pagination ẩn): -->
            <p class="td-media-picker__count"><span aria-hidden="true">20/60</span><span class="td-sr-only">Đã tải 20 trên 60 media</span></p>
          </div>
        </div>
      </div>
      <div class="td-media-picker__content">
        <section class="td-media-picker__results" aria-busy><h3 class="td-media-picker__results-heading td-sr-only">
          <!-- 0.66.0, CHỈ phiên có bộ sưu tập (adapter.collections hoặc initialCollection): hai khối sau nằm trước lưới -->
          <nav class="td-media-picker__crumbs" aria-label="Vị trí" hidden>     <!-- chỉ hiện khi đang trong bộ sưu tập -->
            td-button.td-media-picker__crumb-all ("Tất cả") · span.td-media-picker__crumb-sep[aria-hidden] "/" ·
            span.td-media-picker__crumb-current[aria-current=page] · td-button.td-media-picker__coll-back ("Quay lại")
          </nav>
          <div class="td-media-picker__colls" hidden>
            <h4 class="td-media-picker__colls-heading">Album <span class="td-media-picker__section-count">4</span></h4>
            <div class="td-media-picker__collections" role="list" aria-labelledby="…-ch">
              <div class="td-media-picker__coll-item" role="listitem">
                <button class="td-media-picker__coll" data-id aria-label="REDMI Turbo 4, 12 ảnh" [title=description]>
                  <span class="td-media-picker__coll-cover" aria-hidden>   <!-- 0.74: viền + ::before (lớp lệch) -->
                    <img> | <span class="td-media-picker__coll-icon"></span></span>
                  <span class="td-media-picker__coll-name" aria-hidden> · <span class="td-media-picker__coll-count" aria-hidden>
                </button>
              </div> …
            </div>
            <p class="td-media-picker__colls-hint" hidden>Gõ thêm để thu hẹp</p>
          </div>
          <h4 class="td-media-picker__items-heading" hidden>Ảnh <span class="td-media-picker__section-count">50</span></h4>  <!-- 0.74, chỉ khi dải hiện -->
          <div class="td-media-picker__upload-failed td-alert td-alert--danger" hidden>  <!-- 0.95.0: ≥ 2 thẻ thả lỗi -->
            span.td-alert__icon.td-media-picker__upload-failed-icon · span.td-media-picker__upload-failed-text ·
            span.td-media-picker__upload-failed-actions > .td-media-picker__upload-retry-all · .td-media-picker__upload-remove-all
          </div>
          <td-media-grid class="td-media-picker__grid" select-mode="tick">.td-media-picker__card[data-reused] …</td-media-grid>
          <!-- 0.110.0, chỉ loadMore (gốc picker có [data-load-more="auto|button"]): -->
          <div class="td-media-picker__more" hidden>
            div.td-media-picker__sentinel[aria-hidden] · p.td-media-picker__more-error[hidden] · td-button.td-media-picker__more-btn
          </div>
          <!-- 0.95.0: [data-reused] → span.td-badge.td-media-picker__reused "Đã có trong thư viện" trong __info -->
          .td-media-picker__skeleton | td-empty-state.td-media-picker__empty | .td-media-picker__error[role=alert] + .td-media-picker__retry
        </section>
        <aside class="td-media-picker__detail" data-state="empty|ready" aria-label="Chi tiết">
          .td-media-picker__back · .td-media-picker__preview · .td-media-picker__label + .td-media-picker__detail-name ·
          .td-media-picker__form · .td-media-picker__facts · .td-media-picker__detail-actions
          (.td-media-picker__download · td-copy.td-media-picker__copy · .td-media-picker__delete · .td-media-picker__save) ·
          td-alert.td-media-picker__blocked > ul.td-media-picker__usages
        </aside>
      </div>
    </div>
    <div class="td-modal__footer td-media-picker__footer">
      <div class="td-media-picker__selbar">chip "{n} đã chọn ×" (nút bỏ chọn tất cả, chỉ ở chế độ nhiều)</div>
      <div class="td-media-picker__actions">.td-media-picker__cancel · .td-media-picker__confirm</div>
    </div>
  </div>
</div>

<!-- sheet bộ lọc (0.36.0), lồng trên picker -->
<div class="td-modal td-modal--sm td-media-picker-filters">
  … .td-media-picker-filters__body > .td-media-picker-filters__facet (control facet, rộng hết)
  · .td-media-picker-filters__footer > .td-media-picker-filters__clear · .td-media-picker-filters__apply
</div>

<!-- dialog tải lên, lồng trên picker -->
<div class="td-modal td-modal--md td-media-picker-upload">
  … .td-media-picker-upload__fields · td-tabs.td-media-picker-upload__tabs
  · .td-media-picker-upload__panels (một ô grid chung cho hai panel → dialog giữ nguyên chiều cao khi đổi tab, như dcms2)
    > .td-media-picker-upload__panel (td-dropzone.td-media-picker-upload__dropzone
      | .td-media-picker-upload__url-row > .td-media-picker-upload__url, rồi .td-media-picker-upload__url-actions
        > __submit · __abort (nút nằm DƯỚI ô URL, như dcms2), rồi __progress)
  · __footer
</div>
```

Vỏ dùng lại class / CSS của [modal](modal.md) (`.td-modal--viewport`, chuyển động, reduced motion). Lưới dùng
`--td-media-grid-*` của [media grid](media-grid.md) cộng các token `--td-media-picker-*` ở trên. Trạng thái qua `data-*` /
`aria-*` — đè CSS theo [Styling](../customization/styling.md).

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
| Kiểm tỉ lệ ảnh | `validateRatio` | Kích thước tối thiểu: [`selection.minSize`](#kích-thước-tối-thiểu--selectionminsize-01170) (0.117.0; thẻ nhỏ hơn khoá chọn, tính cả khung lớn nhất đúng `crop.aspectRatio`); server vẫn kiểm lại | khác cách (chặn ở giao diện, không lọc) |
| Giá trị form | URL | `assetId` | cố ý khác |
| CSP | `<style>` chèn lúc chạy, `style.cssText`, z-index 100000 | CSP strict, CSSOM, tầng modal của kit | cố ý khác |

## Cảm ứng

- Khi bàn phím ảo mở (ô tìm, trường chi tiết, hộp tải lên / URL, sheet lọc), lớp phủ co theo vùng nhìn thấy; vùng cuộn chứa ô đang nhập tự cuộn tới nó. Card, thẻ bộ sưu tập (0.66), nút quay lại có hình nhấn (opener ảnh tối nhẹ); hover viền chỉ trên con trỏ mịn.
- Bước cắt (crop dialog) không theo bàn phím (không có ô gõ chữ).

Chuẩn chung: [Cảm ứng](../guides/touch.md).

## Lưu ý & lỗi thường gặp

- **`TypeError: … adapter must implement list() and get()`** → chưa `configureDefaults({ adapter })`, hoặc adapter thiếu
  `list` / `get`.
- **Thumbnail trống, console báo CSP** → thêm origin ảnh vào `img-src`. Ảnh trống, không lỗi CSP → CDN chặn hotlink khi
  referer rỗng, hoặc URL không phải `https:`.
- **Nút Xoá / Tải về / Copy link không hiện** → ba capability này mặc định **tắt**: bật `capabilities.delete` /
  `downloadOriginal` / `copyLink` (và cài `delete` / `download`). Per-asset `capabilities.x: false` ẩn riêng mục đó.
- **Tab "Tải từ URL" không hiện** → adapter không có `uploadFromUrl`, hoặc `capabilities.uploadFromUrl: false`.
- **Dialog tải lên khoá cả hai nguồn** → có `uploadFields` `required` chưa điền.
- **Chế độ `pages` vẫn hiện ‹ › + cảnh báo console** → `list()` không trả `total` số nguyên ≥ 0.
- **Tải về mở tab mới thay vì lưu file** → URL khác origin: trình duyệt bỏ qua `download`. Cho CDN trả
  `Content-Disposition: attachment`, hoặc trả `{ blob, filename }`.
- **Lỗi chỉ hiện câu chung chung (`labels.error.{code}`)** → adapter không đặt `userMessage` (cố ý: kit không hiện
  `message`).
- **Mục không chọn được** → `status` khác `'ready'`, hoặc sai `selection.kinds` (bị ẩn).
- **`open()` resolve ngay `cancelled / programmatic`** → đã có một picker đang mở.
- **Bật `crop` mà "Chèn" kết thúc ngay** → đang chọn nhiều, asset là video / file, hoặc picker do một
  [media field](media-field.md) không `croppable` mở (field luôn gửi `crop: { enabled: false }`).
- **Bước cắt báo lỗi tỉ lệ, "Chèn" khoá** → `urls.preview` là ảnh đã cắt sẵn (thumbnail) trong khi `width/height` là của
  ảnh gốc. Trả preview là ảnh nguyên.
- **`usage.crop` không có `pixels`** → asset thiếu `width` / `height`.
- **Dải bộ sưu tập không hiện** → adapter không có `collections` (hoặc `capabilities.collections: false`); chưa gõ tìm (bật
  `collections: { showWithoutQuery: true }` nếu muốn hiện sẵn); `collections()` trả rỗng / lỗi (lỗi → `operation-error`
  `collections`, lưới vẫn chạy); đang ở trong một bộ sưu tập (dải chỉ có ở cấp ngoài).
- **Bấm Esc trong album không đóng picker** → đúng thiết kế từ 0.66: Esc đầu xoá chữ tìm (nếu có), Esc tiếp theo lùi ra cấp
  ngoài, Esc ở cấp ngoài mới đóng.

## Xem thêm

- [Media field](media-field.md) · [Cropper](cropper.md) · [Media grid](media-grid.md) · [Dropzone](dropzone.md) · [Modal](modal.md) ·
  [Pagination](pagination.md) · [Copy](copy.md) · [Giới hạn khi upload ảnh](../guides/image-upload-limits.md)
- [Hook › TdMediaPicker](../customization/hooks.md#tdmediapicker) · [CSP](../guides/csp.md) · [Bảo mật](../guides/security.md)
- [ADR 0013](../internal/decisions/0013-media-picker-boundary.md) (kèm "Bổ sung v0.33", "Bổ sung v0.35", "Bổ sung v0.66") · plan
  [v0.33.0](../internal/plans/v0.33.0-media-picker-dcms-parity.md) ·
  [v0.66.0](../internal/plans/v0.66.0-media-collections.md) ·
  [security-model › Media picker](../internal/security-model.md#6-media-picker--media-field)
