[Tài liệu](../README.md) › [Components](README.md) › Media picker

<a id="media-picker-overview"></a>
# Thư viện media — `TdMediaPicker.open()` / `<td-media-picker>`

Hộp thoại **full viewport** chọn ảnh / video / file từ **thư viện media của chính site**, bố cục và cách dùng giống media
picker của dcms2: thanh công cụ (Tải lên · tìm · facet gọn · phân trang), lưới **card**, panel **chi tiết** luôn mở bên
phải (form metadata, Tải về / Copy link / Xoá / Lưu), dialog **tải lên** lồng trên picker (file hoặc **URL**). Chọn **một**
hoặc **nhiều** (lựa chọn giữ qua các trang và các lần tìm). Kết quả trả về là danh sách `assetId` + ảnh chụp nhanh của
asset — picker **không** tự chèn gì vào trang. Bật option `crop` (chọn một ảnh) → sau "Chèn" có **bước cắt ảnh**, kết quả
kèm toạ độ crop + điểm trọng tâm (0.35.0, không tạo file mới).

Kit **không biết** backend của bạn. Site đưa vào một **adapter** — object gồm vài hàm `async` (`list`, `get`, tuỳ chọn
`facets`, `upload`, `uploadFromUrl`, `update`, `delete`, `download`, `collections`) tự gọi API của mình và trả dữ liệu theo đúng hình
dạng ở mục [Hợp đồng adapter](../reference/media-picker-adapter.md#hợp-đồng-adapter). Endpoint, envelope JSON, CSRF, **quyền**, lưu trữ, kiểm file, chặn SSRF,
kiểm usage trước khi xoá đều là việc của site ([ADR 0013](../internal/decisions/0013-media-picker-boundary.md)).

Cần **một ô form** "ảnh đại diện" (khung có tỉ lệ, xem trước, Đổi / Gỡ, gửi `assetId` theo form) → dùng
[`<td-media-field>`](media-field.md); field tự mở picker này. Chỉ cần **hiện** một lưới ảnh có sẵn trong trang và cho
chọn → [`<td-media-grid>`](media-grid.md) là đủ.

| | |
|---|---|
| Import | `import '@dazzxq/td-components/media-picker'` (class: `import { TdMediaPicker } from '@dazzxq/td-components'`) |
| Loại | API JS tĩnh (`TdMediaPicker.open()`) + custom element khai báo `<td-media-picker>` |
| Form-associated | không (ô form là [`<td-media-field>`](media-field.md)) |
| Từ phiên bản | 0.32.0 (cần `td.css`); 0.33.0 bố cục dcms2, tải từ URL, xoá, tải về, copy link, phân trang số; 0.35.0 bước cắt ảnh (option [`crop`](../guides/media-picker-crop-and-gates.md#cắt-ảnh--option-crop-0350)); 0.66.0 [bộ sưu tập](../guides/media-picker-collections.md#bộ-sưu-tập-0660) (album, tuỳ chọn); 0.75.0 `crop.mode` / `crop.shape` |

<a id="media-picker-example"></a>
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

<a id="media-picker-card"></a>
## Card

Mỗi mục là một item [`td-media-grid`](media-grid.md) (`select-mode="tick"`):

```html
<div data-td-media-item data-id="…" class="td-media-picker__card" data-kind="image" data-status="ready" [data-viewing] [data-selected]>
  <button data-td-media-open class="td-media-picker__open">
    <span class="td-media-picker__thumb"><img …></span>            <!-- 3:2, object-fit: contain, nền muted -->
    <span class="td-media-picker__info">
      <span class="td-media-picker__name" title="tên đầy đủ">…</span> <!-- 1 dòng, cắt … -->
      <span class="td-media-picker__meta">241.05 KB · 13/09/2026 15:30</span>
      [<span class="td-media-picker__badges">td-badge…</span>]
    </span>
  </button>
  <button class="td-media-grid__tick td-media-grid__tick--mark" aria-pressed="…">   <!-- góc trên-phải, chỉ ở chế độ nhiều -->
    <span class="td-check td-check--lg td-check--on-media" aria-hidden="true">✓</span>  <!-- 0.36.0: ô tick chung, 20px -->
  </button>
</div>
```

- Ngày định dạng bằng `Intl` theo `locale` (`vi` → `DD/MM/YYYY HH:mm` như dcms2).
- Video: thumb là poster + icon video ở góc. Cột chi tiết: mặc định chỉ poster; adapter trả thêm `urls.video` (URL file video, cùng
  cổng URL với `urls.preview`) → khung xem trước là `<video controls preload="metadata" playsinline poster="…">` (vừa khung như ảnh,
  không `style="…"`), bỏ icon góc. Đổi mục / đóng / gỡ picker thì video `pause()` + bỏ `src` + `load()` để nhả media. Copy link của
  video cũng copy `urls.video` (không có → `urls.preview` như trước). Công thức:
  `urls: { thumbnail: d.poster_thumb, preview: d.poster, video: d.file_url }` (chỉ `kind: 'video'`; ảnh / file bỏ qua). File: icon loại file cỡ lớn. `processing` / `failed`: lớp phủ trạng thái, không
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

**Đã chuyển sang [Media picker: hợp đồng adapter](../reference/media-picker-adapter.md):**

- <a id="media-picker-adapter-contract"></a><a id="hợp-đồng-adapter"></a>→ Chuyển sang [Hợp đồng adapter](../reference/media-picker-adapter.md#media-picker-adapter-contract).
- <a id="kit-gọi-adapter-khi-nào-với-signal-nào"></a>→ Chuyển sang [Kit gọi adapter khi nào, với signal nào](../reference/media-picker-adapter.md#kit-gọi-adapter-khi-nào-với-signal-nào).

<a id="media-picker-configure-defaults"></a>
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
  `initialCollection` (0.66) cũng vậy. `collections: { showWithoutQuery }` và `autoSelectFirst` (0.67) thì lấy được từ defaults (`false` ở defaults tắt cho cả site; `true` ở defaults bật cả picker `multiple`, xem [Tự chọn ảnh đầu](../guides/media-picker-selection-actions.md#tự-chọn-ảnh-đầu-khi-mở--autoselectfirst-0670)).
- Không resolve được adapter hợp lệ → `open()` ném `TypeError` đồng bộ (lỗi lập trình).

<a id="media-picker-open"></a>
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
| `selection.aspectRatio` | số 0.01–100 \| vắng | — | 0.161.0: tỉ lệ (rộng / cao) mà site cần. Ảnh lệch > 1 % → ghi chú trong chi tiết + nút "Cắt thành {ratio}" (mở trình sửa ảnh với tỉ lệ đó); **không** chặn chọn. Ảnh thiếu kích thước → "Chưa kiểm được tỉ lệ". Sai → `TypeError` lúc `open()`. **Không** lấy từ defaults — [Sửa ảnh](../guides/media-picker-image-edit.md) |
| `selection.minSize` | `{ width?: number, height?: number }` \| `null` | — | 0.117.0: ảnh nhỏ hơn (hoặc thiếu kích thước cần kiểm) vẫn hiện nhưng **không chọn được**. Mỗi trục là số nguyên 1–100000, cần ít nhất một trục; trục chỉ được bỏ khi vắng / `undefined` (`width: null` là sai); sai → `TypeError` lúc `open()`. Chỉ áp cho `kind === 'image'`. **Không** lấy từ defaults — [Kích thước tối thiểu](../guides/media-picker-crop-and-gates.md#kích-thước-tối-thiểu--selectionminsize-01170) |
| `initialQuery` / `initialFilters` | `string` / `Record<string, FilterValue>` | `''` / `{}` | |
| `context` | `unknown` | — | Chuyển nguyên vào mọi lời gọi adapter |
| `locale` | `string` | `vi-VN` | Định dạng ngày (`Intl`) |
| `messages` | `Record<string, string \| (params) => string>` | `{}` | Ghi đè nhãn **cho lần mở này** |
| `themeRoot` | `Element` | — | 0.42.0: hiển thị theo theme của vùng `[data-td-theme]` chứa phần tử này ([theming › Theme theo vùng](../customization/theming.md#popup-mở-từ-trong-vùng), ADR 0020). Không truyền → theme của trang. |
| `title` | `string` | theo `selection.kinds` | "Chọn ảnh" / "Chọn video" / "Chọn tài liệu" / "Chọn media" |
| `pageSize` | số 1–100 \| `'auto'` | `30` | → `limit` (0.32: 40). 0.110.0: `'auto'` = đủ khung lưới + 1 hàng, bội số của số cột, đo **một lần mỗi reset** (mở, đổi query / filter / bộ sưu tập) — [pageSize auto](../guides/media-picker-pagination.md#pagesize-auto--maxpagesize-01100) |
| `maxPageSize` | số nguyên 1–100 | `72` | 0.110.0: trần của `pageSize: 'auto'`; luôn thắng. Giá trị lạ → `72` |
| `loadMore` | `false` \| `true` \| `{ trigger?: 'auto' \| 'button', maxItems?: 60–2000 \| 0 \| Infinity }` | `false` | 0.110.0: trang sau **nối thêm** vào lưới thay vì thay trang — [Tải thêm](../guides/media-picker-pagination.md#tải-thêm--loadmore-01100). `true` = `{ trigger: 'auto', maxItems: 600 }`. 0.143.0: `maxItems` `0` hoặc `Infinity` = tự tải không trần (xem cảnh báo hiệu năng ở trang Tải thêm); số khác ngoài 60–2000 → 600. Giá trị lạ → tắt + một cảnh báo |
| `pagination` | `'cursor'` \| `'pages'` | `'cursor'` | 0.33 — [Phân trang](../guides/media-picker-pagination.md#phân-trang--hai-chế-độ) |
| `columns` | `'auto'` \| `'fixed'` | `'auto'` | 0.106.0 — [Lưới đủ hàng](../guides/media-picker-card-options.md#lưới-đủ-hàng--columns-fixed-01060). Giá trị lạ → `'auto'` + một cảnh báo |
| `cardMeta` | `'absolute'` \| `'relative'` \| `(asset, ctx) => string` | `'absolute'` | 0.118.0: dòng meta của thẻ — [Thẻ gọn](../guides/media-picker-card-options.md#thẻ-gọn--cardmeta--namelines-01180). Giá trị lạ → `'absolute'` + một cảnh báo |
| `badges` | `(asset, { defaults, place }) => Badge[] \| undefined` | — | 0.132.0: badge của thẻ / chi tiết do site quyết — [Badge và dòng thông tin](../guides/media-picker-card-options.md#badge-và-dòng-thông-tin-do-site-quyết--badges--detailfacts-01320). Không phải hàm = bỏ qua |
| `detailFacts` | `(asset, { defaults, formatSize, formatDate, now }) => { key, label, value }[] \| undefined` | — | 0.132.0: các dòng thông tin trong panel chi tiết — cùng mục trên. Không phải hàm = bỏ qua |
| `focalPreviews` | `[{ label: string, ratio: number }]` (≤ 4) | — | 0.146.0: chỉ với `crop.mode: 'focal'` — dải khung xem trước theo tỉ lệ dưới ảnh ở bước chọn điểm (cùng option `focalPreviews` của hộp cắt, [Cropper](cropper.md)); qua cả `configureDefaults`. Mục sai / thừa bị bỏ + một cảnh báo; `null` / vắng / `[]` = không dải; kiểu `box` / `pan` bỏ qua. Xem [Cắt ảnh](../guides/media-picker-crop-and-gates.md#cắt-ảnh--option-crop-0350) |
| `nameLines` | `1` \| `2` \| `3` | `1` | 0.118.0: tên thẻ tối đa N dòng (mặc định 1 dòng + dấu …). Giá trị lạ → `1` + một cảnh báo |
| `upload` | `{ accept?, maxSize?, multiple? = true, acceptLabel?, imageResize? }` | — | Chuyển cho `td-dropzone` ([dropzone](dropzone.md)). `acceptLabel` (0.33) chỉ là **chữ** trên badge / mô tả tab URL, không phải bộ lọc; thiếu thì suy từ `accept`. `imageResize` (0.90.0): policy tối ưu ảnh trước khi upload — xem [Tối ưu ảnh trước khi upload](../guides/media-picker-upload.md#tối-ưu-ảnh-trước-khi-upload--uploadimageresize-0900). **Object `upload` của `open()` thay nguyên object `upload` của defaults** (không merge từng key) |
| `initialCollection` | `{ id: string, label: string }` \| `null` | `null` | 0.66.0: mở **thẳng vào** bộ sưu tập này (breadcrumb + `collectionId` ngay từ request đầu). `capabilities: { collections: false }` của site thắng: khi đó `initialCollection` bị bỏ qua và phiên chạy như phiên thường. `id` ≤ 512 ký tự, `label` cắt còn 200 code point; sai hình dạng → `TypeError`; `null` = không có. **Không** lấy từ defaults. Focus vẫn ở ô tìm. Xem [Bộ sưu tập](../guides/media-picker-collections.md#bộ-sưu-tập-0660) |
| `collections` | `{ showWithoutQuery?: boolean }` | `{ showWithoutQuery: false }` | 0.66.0: `true` → dải bộ sưu tập hiện cả khi chưa gõ tìm. Không phải object → `TypeError`; `null` = bỏ qua |
| `autoSelectFirst` | `boolean` | theo chế độ | 0.67.0 (opt-in) → bật mặc định từ 0.68.0 → **từ 0.72.0 mặc định chỉ bật cho picker chọn MỘT ảnh (`selection.mode: 'single'`), tắt cho `multiple`**: chọn sẵn asset đầu tiên chọn được của lần tải danh sách đầu — [Tự chọn ảnh đầu](../guides/media-picker-selection-actions.md#tự-chọn-ảnh-đầu-khi-mở--autoselectfirst-0670). Giá trị đã đặt thắng ở cả hai chế độ: chỉ boolean `false` mới tắt, mọi giá trị khác có mặt (kể cả `true`) bật; `null` / vắng = mặc định theo chế độ; lấy được từ defaults; `open({ autoSelectFirst: false })` tắt riêng lần mở, `open({ autoSelectFirst: true, selection: { mode: 'multiple' } })` bật cho picker nhiều ảnh |
| `thumbLoader` | `true` \| `false` \| object cấu hình broker | `true` | 0.111.0: thumbnail tải có nhịp qua [thumb loader](thumb-loader.md). Object (ví dụ `{ wafBudget: { limit: 2000 } }`) chuyển cho `configureThumbBudget`. `false` = markup cũ (`src` + `loading="lazy"`) — [Thumbnail tải có nhịp](../guides/media-picker-card-options.md#thumbnail-tải-có-nhịp--thumbloader-01110) |
| `onThumbGate` | `({ until, remainingMs }) => boolean \| void` | — | 0.111.0: CDN đang chặn ảnh. Trả `false` thì kit không hiện toast |
| `crop` | `{ enabled?, aspectRatio?, allowFocalPoint?, mode?, shape?, focalPoint?, initial?, focalPointOptional?, presets?, ratioLabel?, output?, skipWhenMatching? }` | — | 0.35.0 (`mode` / `shape`: 0.75.0; `mode: 'focal'` + `focalPoint`: 0.113.0; `initial` / `focalPointOptional` / `presets` / `ratioLabel` / `output`: 0.119.0; `focalPointOptional` ở `mode: 'focal'`: 0.120.0): `enabled: true` (hoặc `mode: 'focal'`) + chọn **một** ảnh ⇒ bước cắt sau "Chèn". `aspectRatio` = số `w / h` trong `[0.01, 100]` (khoá tỉ lệ; thiếu ⇒ tự do có preset). `skipWhenMatching` (0.129.0): chỉ `false` mới tắt việc bỏ qua bước cắt khi ảnh đã đúng tỉ lệ khoá. Xem [Cắt ảnh](../guides/media-picker-crop-and-gates.md#cắt-ảnh--option-crop-0350) |
| `beforeApply` | `(selection: SelectedMedia[], { signal }) => boolean \| void \| Promise<boolean \| void>` | — | 0.117.0: gọi **một lần** với đúng lựa chọn cuối (sau bước cắt) trước khi picker kết thúc; `false` / ném lỗi → picker ở lại + thông báo. Lấy được từ defaults; không phải hàm = bỏ qua — [Cổng trước khi chèn](../guides/media-picker-crop-and-gates.md#cổng-trước-khi-chèn--beforeapply-01170) |

- **Một picker một lúc**: gọi `open()` khi đã có picker mở → resolve ngay `{ status: 'cancelled', reason:
  'programmatic' }` + cảnh báo một lần (không chồng picker).
- `TdMediaPicker.open()` tạo host tạm trên `<body>` và gỡ sau khi đóng.
- **Chọn sẵn asset đầu**: picker chọn một ảnh mặc định chọn sẵn asset đầu tiên chọn được của lần tải đầu, picker `multiple` thì không; điều kiện và ngoại lệ đầy đủ ở [`autoSelectFirst`](../guides/media-picker-selection-actions.md#tự-chọn-ảnh-đầu-khi-mở--autoselectfirst-0670). Từ 0.138.0, ở chế độ một ảnh lựa chọn tự chọn là tạm (đổi bộ lọc thì chọn lại), và asset đang chọn không có trong lưới hiện (kể cả `initialIds` nằm ở trang sau / bị bộ lọc loại) hiện thành dải "Đang chọn: {tên} ×" (thumbnail + nút bỏ chọn) phía trên lưới (từ 0.160.1; 0.138.0 đặt chip này ở footer) — [chi tiết](../guides/media-picker-selection-actions.md#media-picker-single-chip).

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
    derivedFromAssetId?: string;  // 0.119: chỉ khi crop.output 'new-asset' — id ảnh nguồn (assetId = ảnh đã cắt);
                                  // 0.161: cả ảnh tạo bằng "Sửa ảnh" trong phiên này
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
| `TdMediaPicker.labels` | static | Nhãn (bảng dưới; từ 0.161.1 nhãn nêu tên loại media đổi theo `selection.kinds`: ảnh / video / tệp / media — [Nhãn theo loại media](../reference/media-picker-labels-dom.md#nhãn-theo-loại-media)) |
| `TdMediaPicker.fieldLabels` | static | Chữ của control facet / descriptor |
| `TdMediaPicker.configureDefaults()` / `.defaults` | static | Xem trên |

Bản thân thẻ không hiển thị gì (`display: none`); dialog được dựng trên `<body>` khi mở. Gỡ thẻ khỏi DOM trong lúc
đang mở → mọi request bị abort, dialog gỡ ngay (không chờ hiệu ứng), Promise resolve **đúng một lần**
`cancelled / programmatic` + event `cancel`.

<a id="media-picker-events"></a>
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

<a id="media-picker-capabilities"></a>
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
| `editImage` (0.161) | `!!adapter.createDerivative` | `createDerivative` | Nút "Sửa ảnh" trong chi tiết (chỉ ảnh sẵn sàng có `urls.preview` an toàn; không cho SVG / GIF). Per-asset `false` ẩn riêng ảnh đó — [Sửa ảnh](../guides/media-picker-image-edit.md) |
| `collections` (0.66) | `!!adapter.collections` | `collections` | Dải bộ sưu tập + gửi `collectionId`. `capabilities.collections: false` **do site đặt rõ** tắt dù có method, và thắng cả `initialCollection`. Giá trị `false` chỉ vì adapter thiếu method thì **không** chặn `initialCollection`. Cờ của **phiên**: `asset.capabilities.collections` bị bỏ qua |

`asset.capabilities` chỉ **thu hẹp** (đặt `true` không mở được thứ top-level đã tắt). Ẩn nút **không phải** phân quyền:
mọi endpoint mà adapter gọi phải tự kiểm quyền ở server. Lọc file phía trình duyệt (`accept`, `maxSize`) và kiểm URL phía
trình duyệt chỉ là UX.

**Đã chuyển sang [Media picker: phân trang](../guides/media-picker-pagination.md):**

- <a id="media-picker-pagination"></a><a id="phân-trang--hai-chế-độ"></a>→ Chuyển sang [Phân trang — hai chế độ](../guides/media-picker-pagination.md#media-picker-pagination).
- <a id="cursor-mặc-định--hợp-đồng-dsuite"></a>→ Chuyển sang ['cursor' (mặc định — hợp đồng dsuite)](../guides/media-picker-pagination.md#cursor-mặc-định--hợp-đồng-dsuite).
- <a id="pages-tuỳ-chọn--số-trang-như-dcms2"></a>→ Chuyển sang ['pages' (tuỳ chọn — số trang như dcms2)](../guides/media-picker-pagination.md#pages-tuỳ-chọn--số-trang-như-dcms2).
- <a id="tải-thêm--loadmore-01100"></a>→ Chuyển sang [Tải thêm — loadMore (0.110.0)](../guides/media-picker-pagination.md#tải-thêm--loadmore-01100).
- <a id="pagesize-auto--maxpagesize-01100"></a>→ Chuyển sang [pageSize: 'auto' + maxPageSize (0.110.0)](../guides/media-picker-pagination.md#pagesize-auto--maxpagesize-01100).

**Đã chuyển sang [Media picker: chọn, xoá, tải về, copy link](../guides/media-picker-selection-actions.md):**

- <a id="media-picker-selection"></a><a id="chọn-đơn--nhiều"></a>→ Chuyển sang [Chọn: đơn / nhiều](../guides/media-picker-selection-actions.md#media-picker-selection).
- <a id="media-picker-delete"></a><a id="xoá"></a>→ Chuyển sang [Xoá](../guides/media-picker-selection-actions.md#media-picker-delete).
- <a id="media-picker-download"></a><a id="tải-về-bản-gốc"></a>→ Chuyển sang [Tải về bản gốc](../guides/media-picker-selection-actions.md#media-picker-download).
- <a id="media-picker-copy-link"></a><a id="copy-link"></a>→ Chuyển sang [Copy link](../guides/media-picker-selection-actions.md#media-picker-copy-link).
- <a id="tự-chọn-ảnh-đầu-khi-mở--autoselectfirst-0670"></a>→ Chuyển sang [Tự chọn ảnh đầu khi mở — autoSelectFirst (0.67.0)](../guides/media-picker-selection-actions.md#tự-chọn-ảnh-đầu-khi-mở--autoselectfirst-0670).

<a id="media-picker-errors"></a>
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

**Đã chuyển sang [Media picker: giới hạn dữ liệu, facet, form metadata](../reference/media-picker-data-limits.md):**

- <a id="media-picker-data-limits"></a><a id="giới-hạn-dữ-liệu-từ-adapter"></a>→ Chuyển sang [Giới hạn dữ liệu từ adapter](../reference/media-picker-data-limits.md#media-picker-data-limits).
- <a id="media-picker-facets"></a><a id="facet-giữ-giá-trị-khi-descriptor-tải-lại"></a>→ Chuyển sang [Facet: giữ giá trị khi descriptor tải lại](../reference/media-picker-data-limits.md#media-picker-facets).
- <a id="media-picker-form-metadata"></a><a id="form-metadata-descriptor--control"></a>→ Chuyển sang [Form metadata (descriptor → control)](../reference/media-picker-data-limits.md#media-picker-form-metadata).

<a id="media-picker-close-guard"></a>
## Đóng khi còn việc dở

Mọi đường kết thúc **của người dùng** (×, "Đóng", Escape, "Chèn") đi qua **một cổng**: nếu form chi tiết đang có thay đổi
chưa lưu hoặc còn upload / lưu đang chạy trong dialog tải lên (0.95.0: file thả vào lưới **không** tính — chúng tải tiếp ở nền) → hộp xác nhận ("Bỏ thay đổi" / "Tiếp tục sửa"). Đồng ý → abort mọi thứ rồi kết
thúc **đúng loại đã yêu cầu** (từ "Chèn" vẫn resolve `selected` với lựa chọn lúc đồng ý). Không → picker giữ nguyên. Lựa
chọn chưa xác nhận **không** tính là việc dở. `close()` bằng code và việc gỡ host khỏi DOM **không** qua cổng này.

<a id="media-picker-a11y"></a>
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
  icon, 44px); facet trong [sheet Bộ lọc](../concepts/media-picker-layout.md#toolbar-dưới-1024px--sheet-bộ-lọc-0360); phân trang **dưới lưới**; footer một
  hàng. Không tự mở chi tiết khi tải danh sách.
- Panel chi tiết là **pane full màn hình trượt vào từ phải**; "Quay lại" là **mũi tên 44px trên header hộp thoại** (0.36.0,
  chỉ hiện khi pane đang mở; tên `back`); mở pane → focus tiêu đề pane; Quay lại → focus về card vừa xem. Footer "Đóng /
  Chèn" vẫn hiện bên dưới. Từ 0.110.0 hàng nút luôn hiện đủ (3 icon + "Lưu" vừa mọi bề
  rộng); menu **"Thêm"** đã bỏ (key `detailMore` còn trong `labels` cho tương thích, không dùng). dcms2 không có lối ra này.
- 720–1023px: khi không có mục nào đang xem (kết quả rỗng) cột chi tiết **thu lại**, lưới dùng hết bề ngang; có xem trước
  → cột hiện lại.
- Dialog tải lên là bottom sheet cao theo nội dung, không footer. Header các hộp thoại gọn (≤ 56px, [modal](modal.md)).
  Reduced motion → chỉ fade, không trượt. Forced colors → viền card vẫn thấy.

**Đã chuyển sang [Media picker: nhãn, cấu trúc DOM và class](../reference/media-picker-labels-dom.md):**

- <a id="media-picker-labels"></a><a id="nhãn--tdmediapickerlabels"></a>→ Chuyển sang [Nhãn — TdMediaPicker.labels](../reference/media-picker-labels-dom.md#media-picker-labels).

<a id="media-picker-csp"></a>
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

**Đã chuyển sang [Media picker: nhãn, cấu trúc DOM và class](../reference/media-picker-labels-dom.md):**

- <a id="media-picker-dom"></a><a id="cấu-trúc-dom--class"></a>→ Chuyển sang [Cấu trúc DOM & class](../reference/media-picker-labels-dom.md#media-picker-dom).

<a id="media-picker-touch"></a>
## Cảm ứng

- Khi bàn phím ảo mở (ô tìm, trường chi tiết, hộp tải lên / URL, sheet lọc), lớp phủ co theo vùng nhìn thấy; vùng cuộn chứa ô đang nhập tự cuộn tới nó. Card, thẻ bộ sưu tập (0.66), nút quay lại có hình nhấn (opener ảnh tối nhẹ); hover viền chỉ trên con trỏ mịn.
- Bước cắt (crop dialog) không theo bàn phím (không có ô gõ chữ).

Chuẩn chung: [Cảm ứng](../guides/touch.md).

<a id="media-picker-troubleshooting"></a>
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

<a id="media-picker-related"></a>
Link usage trong chi tiết asset (`a.td-media-picker__usage`) đọc `--td-inline-link-decoration` / `-hover-decoration` / `-hover-fg` / `-focus-fg` / `-transition` (0.152.0, 0.154.0; mặc định không đổi), xem [Link trong dòng chữ](../customization/styling.md#link-trong-dòng-chữ).

## Hướng dẫn và giải thích liên quan

Các mục dưới đây đã chuyển khỏi trang tra cứu này (mỗi sự thật một chỗ). Anchor cũ vẫn dùng được và trỏ tới trang mới.

**[Ranh giới kit / app (giải thích)](../concepts/media-picker-boundary.md)**

- <a id="ranh-giới-kit--app"></a>→ Chuyển sang [Ranh giới kit / app](../concepts/media-picker-boundary.md#ranh-giới-kit--app).

**[Bố cục, toolbar, panel chi tiết, footer, chuyển động (giải thích)](../concepts/media-picker-layout.md)**

- <a id="bố-cục"></a>→ Chuyển sang [Bố cục](../concepts/media-picker-layout.md#bố-cục).
- <a id="thanh-công-cụ--facet-gọn"></a>→ Chuyển sang [Thanh công cụ + facet gọn](../concepts/media-picker-layout.md#thanh-công-cụ--facet-gọn).
- <a id="toolbar-dưới-1024px--sheet-bộ-lọc-0360"></a>→ Chuyển sang [Toolbar dưới 1024px + sheet "Bộ lọc" (0.36.0)](../concepts/media-picker-layout.md#toolbar-dưới-1024px--sheet-bộ-lọc-0360).
- <a id="panel-chi-tiết-luôn-mở"></a>→ Chuyển sang [Panel chi tiết (luôn mở)](../concepts/media-picker-layout.md#panel-chi-tiết-luôn-mở).
- <a id="footer"></a>→ Chuyển sang [Footer](../concepts/media-picker-layout.md#footer).
- <a id="chuyển-động-mở--đóng-0620"></a>→ Chuyển sang [Chuyển động mở / đóng (0.62.0)](../concepts/media-picker-layout.md#chuyển-động-mở--đóng-0620).

**[Tuỳ biến thẻ và lưới: cardMeta, nameLines, badges, detailFacts, thumbLoader, columns](../guides/media-picker-card-options.md)**

- <a id="thẻ-gọn--cardmeta--namelines-01180"></a>→ Chuyển sang [Thẻ gọn — cardMeta + nameLines (0.118.0)](../guides/media-picker-card-options.md#thẻ-gọn--cardmeta--namelines-01180).
- <a id="badge-và-dòng-thông-tin-do-site-quyết--badges--detailfacts-01320"></a>→ Chuyển sang [Badge và dòng thông tin do site quyết — badges / detailFacts (0.132.0)](../guides/media-picker-card-options.md#badge-và-dòng-thông-tin-do-site-quyết--badges--detailfacts-01320).
- <a id="thumbnail-tải-có-nhịp--thumbloader-01110"></a>→ Chuyển sang [Thumbnail tải có nhịp — thumbLoader (0.111.0)](../guides/media-picker-card-options.md#thumbnail-tải-có-nhịp--thumbloader-01110).
- <a id="lưới-đủ-hàng--columns-fixed-01060"></a>→ Chuyển sang [Lưới đủ hàng — columns: 'fixed' (0.106.0)](../guides/media-picker-card-options.md#lưới-đủ-hàng--columns-fixed-01060).

**[Cắt ảnh (`crop`), `selection.minSize`, `beforeApply`](../guides/media-picker-crop-and-gates.md)**

- <a id="cắt-ảnh--option-crop-0350"></a>→ Chuyển sang [Cắt ảnh — option crop (0.35.0)](../guides/media-picker-crop-and-gates.md#cắt-ảnh--option-crop-0350).
- <a id="kích-thước-tối-thiểu--selectionminsize-01170"></a>→ Chuyển sang [Kích thước tối thiểu — selection.minSize (0.117.0)](../guides/media-picker-crop-and-gates.md#kích-thước-tối-thiểu--selectionminsize-01170).
- <a id="cổng-trước-khi-chèn--beforeapply-01170"></a>→ Chuyển sang [Cổng trước khi chèn — beforeApply (0.117.0)](../guides/media-picker-crop-and-gates.md#cổng-trước-khi-chèn--beforeapply-01170).

**[Dialog tải lên, tối ưu ảnh, tải từ URL (SSRF), thả file, tải hàng loạt](../guides/media-picker-upload.md)**

- <a id="dialog-tải-lên"></a>→ Chuyển sang [Dialog tải lên](../guides/media-picker-upload.md#dialog-tải-lên).
- <a id="tab-file"></a>→ Chuyển sang [Tab file](../guides/media-picker-upload.md#tab-file).
- <a id="tối-ưu-ảnh-trước-khi-upload--uploadimageresize-0900"></a>→ Chuyển sang [Tối ưu ảnh trước khi upload — upload.imageResize (0.90.0)](../guides/media-picker-upload.md#tối-ưu-ảnh-trước-khi-upload--uploadimageresize-0900).
- <a id="tải-từ-url"></a>→ Chuyển sang [Tải từ URL](../guides/media-picker-upload.md#tải-từ-url).
- <a id="trách-nhiệm-của-server-khi-tải-từ-url-ssrf"></a>→ Chuyển sang [Trách nhiệm của server khi tải từ URL (SSRF)](../guides/media-picker-upload.md#trách-nhiệm-của-server-khi-tải-từ-url-ssrf).
- <a id="thả-file-vào-lưới-0930"></a>→ Chuyển sang [Thả file vào lưới (0.93.0)](../guides/media-picker-upload.md#thả-file-vào-lưới-0930).
- <a id="tải-hàng-loạt-chạy-nền-dải-lỗi-ảnh-trùng-0950"></a>→ Chuyển sang [Tải hàng loạt: chạy nền, dải lỗi, ảnh trùng (0.95.0)](../guides/media-picker-upload.md#tải-hàng-loạt-chạy-nền-dải-lỗi-ảnh-trùng-0950).

**[Bộ sưu tập (album): `adapter.collections`, dải thẻ, `initialCollection`](../guides/media-picker-collections.md)**

- <a id="bộ-sưu-tập-0660"></a>→ Chuyển sang [Bộ sưu tập (0.66.0)](../guides/media-picker-collections.md#bộ-sưu-tập-0660).
- <a id="hợp-đồng--adaptercollections"></a>→ Chuyển sang [Hợp đồng — adapter.collections](../guides/media-picker-collections.md#hợp-đồng--adaptercollections).
- <a id="collectionid-trong-request"></a>→ Chuyển sang [collectionId trong request](../guides/media-picker-collections.md#collectionid-trong-request).
- <a id="dải-thẻ"></a>→ Chuyển sang [Dải thẻ](../guides/media-picker-collections.md#dải-thẻ).
- <a id="vào-bộ-sưu-tập-và-quay-lại"></a>→ Chuyển sang [Vào bộ sưu tập và Quay lại](../guides/media-picker-collections.md#vào-bộ-sưu-tập-và-quay-lại).
- <a id="phím-escape-trong-bộ-sưu-tập"></a>→ Chuyển sang [Phím Escape trong bộ sưu tập](../guides/media-picker-collections.md#phím-escape-trong-bộ-sưu-tập).
- <a id="open-initialcollection-"></a>→ Chuyển sang [open({ initialCollection })](../guides/media-picker-collections.md#open-initialcollection-).
- <a id="sự-kiện-và-nhãn"></a>→ Chuyển sang [Sự kiện và nhãn](../guides/media-picker-collections.md#sự-kiện-và-nhãn).
- <a id="trợ-năng"></a>→ Chuyển sang [Trợ năng](../guides/media-picker-collections.md#trợ-năng).
- <a id="ví-dụ-kiểu-dsuite"></a>→ Chuyển sang [Ví dụ (kiểu dsuite)](../guides/media-picker-collections.md#ví-dụ-kiểu-dsuite).
- <a id="giới-hạn-tóm-tắt"></a>→ Chuyển sang [Giới hạn (tóm tắt)](../guides/media-picker-collections.md#giới-hạn-tóm-tắt).

**[Ví dụ adapter `fetch`](../guides/media-picker-adapter-example.md)**

- <a id="ví-dụ-adapter-fetch-code-của-app-không-phải-api-kit"></a>→ Chuyển sang [Ví dụ adapter fetch (code của app, không phải API kit)](../guides/media-picker-adapter-example.md#ví-dụ-adapter-fetch-code-của-app-không-phải-api-kit).

**[dcms2 → td: giống gì, khác gì](../guides/media-picker-from-dcms2.md)**

- <a id="dcms2--td-giống-gì-khác-gì"></a>→ Chuyển sang [dcms2 → td: giống gì, khác gì](../guides/media-picker-from-dcms2.md#dcms2--td-giống-gì-khác-gì).

<a id="media-picker-see-also"></a>
**Class chỉ dùng làm hook JS (0.150.0):** `td-crop-dialog--nested`, `td-crop-dialog__cancel`, `td-crop-dialog__confirm`, `td-crop-dialog__dialog`, `td-media-picker-filters`, `td-media-picker-filters__apply`, `td-media-picker-filters__clear`, `td-media-picker-filters__dialog`, `td-media-picker-filters__footer`, `td-media-picker-upload__close`, `td-media-picker-upload__confirm-text`, `td-media-picker-upload__dialog`, `td-media-picker-upload__dropzone`, `td-media-picker-upload__fields`, `td-media-picker-upload__held-submit`, `td-media-picker-upload__live`, `td-media-picker-upload__note`, `td-media-picker-upload__submit`, `td-media-picker__cancel`, `td-media-picker__confirm`, `td-media-picker__copy`, `td-media-picker__crumb-all`, `td-media-picker__delete`, `td-media-picker__download`, `td-media-picker__download-link`, `td-media-picker__live`, `td-media-picker__more-btn`, `td-media-picker__next`, `td-media-picker__prev`, `td-media-picker__reload`, `td-media-picker__retry`, `td-media-picker__upload-failed-icon`, `td-media-picker__upload-remove-all`, `td-media-picker__upload-retry`, `td-media-picker__upload-retry-all`, `td-media-picker__usage-more`. JS gắn các class này; chúng cố ý không có rule trong `td.css` (phần tử được style bằng class khác, là giá trị mặc định, hoặc không cần style) nên không có trong `td-classes.json`. Xem [Tên class › Hook JS](../guides/class-names.md#class-names-js-hooks).

## Xem thêm

- [Media field](media-field.md) · [Cropper](cropper.md) · [Media grid](media-grid.md) · [Dropzone](dropzone.md) · [Modal](modal.md) ·
  [Pagination](pagination.md) · [Copy](copy.md) · [Giới hạn khi upload ảnh](../guides/image-upload-limits.md)
- [Sửa ảnh trước khi chèn + công thức server](../guides/media-picker-image-edit.md)
- [Hook › TdMediaPicker](../customization/hooks.md#tdmediapicker) · [CSP](../guides/csp.md) · [Bảo mật](../guides/security.md)
- [ADR 0013](../internal/decisions/0013-media-picker-boundary.md) (kèm "Bổ sung v0.33", "Bổ sung v0.35", "Bổ sung v0.66") ·
  [security-model › Media picker](../internal/security-model.md#6-media-picker--media-field)
