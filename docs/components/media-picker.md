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

<a id="media-picker-adapter-contract"></a>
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
  `collections()` trả thứ không phải `{ items: [] }` → coi như lỗi `server` (chi tiết ở [Bộ sưu tập](../guides/media-picker-collections.md#bộ-sưu-tập-0660)).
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
  `initialCollection` (0.66) cũng vậy. `collections: { showWithoutQuery }` và `autoSelectFirst` (0.67) thì lấy được từ defaults (`false` ở defaults tắt cho cả site; `true` ở defaults bật cả picker `multiple`, xem [Tự chọn ảnh đầu](#tự-chọn-ảnh-đầu-khi-mở--autoselectfirst-0670)).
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
| `selection.minSize` | `{ width?: number, height?: number }` \| `null` | — | 0.117.0: ảnh nhỏ hơn (hoặc thiếu kích thước cần kiểm) vẫn hiện nhưng **không chọn được**. Mỗi trục là số nguyên 1–100000, cần ít nhất một trục; trục chỉ được bỏ khi vắng / `undefined` (`width: null` là sai); sai → `TypeError` lúc `open()`. Chỉ áp cho `kind === 'image'`. **Không** lấy từ defaults — [Kích thước tối thiểu](../guides/media-picker-crop-and-gates.md#kích-thước-tối-thiểu--selectionminsize-01170) |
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
| `columns` | `'auto'` \| `'fixed'` | `'auto'` | 0.106.0 — [Lưới đủ hàng](../guides/media-picker-card-options.md#lưới-đủ-hàng--columns-fixed-01060). Giá trị lạ → `'auto'` + một cảnh báo |
| `cardMeta` | `'absolute'` \| `'relative'` \| `(asset, ctx) => string` | `'absolute'` | 0.118.0: dòng meta của thẻ — [Thẻ gọn](../guides/media-picker-card-options.md#thẻ-gọn--cardmeta--namelines-01180). Giá trị lạ → `'absolute'` + một cảnh báo |
| `badges` | `(asset, { defaults, place }) => Badge[] \| undefined` | — | 0.132.0: badge của thẻ / chi tiết do site quyết — [Badge và dòng thông tin](../guides/media-picker-card-options.md#badge-và-dòng-thông-tin-do-site-quyết--badges--detailfacts-01320). Không phải hàm = bỏ qua |
| `detailFacts` | `(asset, { defaults, formatSize, formatDate, now }) => { key, label, value }[] \| undefined` | — | 0.132.0: các dòng thông tin trong panel chi tiết — cùng mục trên. Không phải hàm = bỏ qua |
| `nameLines` | `1` \| `2` \| `3` | `1` | 0.118.0: tên thẻ tối đa N dòng (mặc định 1 dòng + dấu …). Giá trị lạ → `1` + một cảnh báo |
| `upload` | `{ accept?, maxSize?, multiple? = true, acceptLabel?, imageResize? }` | — | Chuyển cho `td-dropzone` ([dropzone](dropzone.md)). `acceptLabel` (0.33) chỉ là **chữ** trên badge / mô tả tab URL, không phải bộ lọc; thiếu thì suy từ `accept`. `imageResize` (0.90.0): policy tối ưu ảnh trước khi upload — xem [Tối ưu ảnh trước khi upload](../guides/media-picker-upload.md#tối-ưu-ảnh-trước-khi-upload--uploadimageresize-0900). **Object `upload` của `open()` thay nguyên object `upload` của defaults** (không merge từng key) |
| `initialCollection` | `{ id: string, label: string }` \| `null` | `null` | 0.66.0: mở **thẳng vào** bộ sưu tập này (breadcrumb + `collectionId` ngay từ request đầu). `capabilities: { collections: false }` của site thắng: khi đó `initialCollection` bị bỏ qua và phiên chạy như phiên thường. `id` ≤ 512 ký tự, `label` cắt còn 200 code point; sai hình dạng → `TypeError`; `null` = không có. **Không** lấy từ defaults. Focus vẫn ở ô tìm. Xem [Bộ sưu tập](../guides/media-picker-collections.md#bộ-sưu-tập-0660) |
| `collections` | `{ showWithoutQuery?: boolean }` | `{ showWithoutQuery: false }` | 0.66.0: `true` → dải bộ sưu tập hiện cả khi chưa gõ tìm. Không phải object → `TypeError`; `null` = bỏ qua |
| `autoSelectFirst` | `boolean` | theo chế độ | 0.67.0 (opt-in) → bật mặc định từ 0.68.0 → **từ 0.72.0 mặc định chỉ bật cho picker chọn MỘT ảnh (`selection.mode: 'single'`), tắt cho `multiple`**: chọn sẵn asset đầu tiên chọn được của lần tải danh sách đầu — [Tự chọn ảnh đầu](#tự-chọn-ảnh-đầu-khi-mở--autoselectfirst-0670). Giá trị đã đặt thắng ở cả hai chế độ: chỉ boolean `false` mới tắt, mọi giá trị khác có mặt (kể cả `true`) bật; `null` / vắng = mặc định theo chế độ; lấy được từ defaults; `open({ autoSelectFirst: false })` tắt riêng lần mở, `open({ autoSelectFirst: true, selection: { mode: 'multiple' } })` bật cho picker nhiều ảnh |
| `thumbLoader` | `true` \| `false` \| object cấu hình broker | `true` | 0.111.0: thumbnail tải có nhịp qua [thumb loader](thumb-loader.md). Object (ví dụ `{ wafBudget: { limit: 2000 } }`) chuyển cho `configureThumbBudget`. `false` = markup cũ (`src` + `loading="lazy"`) — [Thumbnail tải có nhịp](../guides/media-picker-card-options.md#thumbnail-tải-có-nhịp--thumbloader-01110) |
| `onThumbGate` | `({ until, remainingMs }) => boolean \| void` | — | 0.111.0: CDN đang chặn ảnh. Trả `false` thì kit không hiện toast |
| `crop` | `{ enabled?, aspectRatio?, allowFocalPoint?, mode?, shape?, focalPoint?, initial?, focalPointOptional?, presets?, ratioLabel?, output?, skipWhenMatching? }` | — | 0.35.0 (`mode` / `shape`: 0.75.0; `mode: 'focal'` + `focalPoint`: 0.113.0; `initial` / `focalPointOptional` / `presets` / `ratioLabel` / `output`: 0.119.0; `focalPointOptional` ở `mode: 'focal'`: 0.120.0): `enabled: true` (hoặc `mode: 'focal'`) + chọn **một** ảnh ⇒ bước cắt sau "Chèn". `aspectRatio` = số `w / h` trong `[0.01, 100]` (khoá tỉ lệ; thiếu ⇒ tự do có preset). `skipWhenMatching` (0.129.0): chỉ `false` mới tắt việc bỏ qua bước cắt khi ảnh đã đúng tỉ lệ khoá. Xem [Cắt ảnh](../guides/media-picker-crop-and-gates.md#cắt-ảnh--option-crop-0350) |
| `beforeApply` | `(selection: SelectedMedia[], { signal }) => boolean \| void \| Promise<boolean \| void>` | — | 0.117.0: gọi **một lần** với đúng lựa chọn cuối (sau bước cắt) trước khi picker kết thúc; `false` / ném lỗi → picker ở lại + thông báo. Lấy được từ defaults; không phải hàm = bỏ qua — [Cổng trước khi chèn](../guides/media-picker-crop-and-gates.md#cổng-trước-khi-chèn--beforeapply-01170) |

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
| `collections` (0.66) | `!!adapter.collections` | `collections` | Dải bộ sưu tập + gửi `collectionId`. `capabilities.collections: false` **do site đặt rõ** tắt dù có method, và thắng cả `initialCollection`. Giá trị `false` chỉ vì adapter thiếu method thì **không** chặn `initialCollection`. Cờ của **phiên**: `asset.capabilities.collections` bị bỏ qua |

`asset.capabilities` chỉ **thu hẹp** (đặt `true` không mở được thứ top-level đã tắt). Ẩn nút **không phải** phân quyền:
mọi endpoint mà adapter gọi phải tự kiểm quyền ở server. Lọc file phía trình duyệt (`accept`, `maxSize`) và kiểm URL phía
trình duyệt chỉ là UX.

<a id="media-picker-pagination"></a>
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

<a id="media-picker-selection"></a>
## Chọn: đơn / nhiều

- **Chế độ đơn**: click / Enter / Space trên card = **chọn + xem** chi tiết. Không có tick. Chọn mục khác thay mục đang
  chọn; nếu form chi tiết đang bẩn thì hỏi trước, "Không" → lựa chọn và chi tiết giữ nguyên.
- **Chế độ nhiều** (giống dcms2): click card hoặc Enter = **chỉ xem** chi tiết, không đổi lựa chọn. Tick (góc trên-phải,
  luôn hiện) và phím tắt bên dưới đổi lựa chọn. Vượt `maxItems` → bị chặn + thông báo "Tối đa {max} mục".
- **Mở ra có sẵn một lựa chọn chỉ ở chế độ một ảnh** (từ 0.68.0; picker `multiple` mở ra chưa chọn gì từ 0.72.0): [`autoSelectFirst`](#tự-chọn-ảnh-đầu-khi-mở--autoselectfirst-0670) chọn asset đầu tiên chọn được của lần tải đầu, "Chèn" bật ngay. Chế độ nhiều, hoặc `autoSelectFirst: false`: mở ra chưa chọn gì, "Chèn" tắt, và từ 720px picker chỉ **xem trước** asset đầu ([Panel chi tiết](../concepts/media-picker-layout.md#panel-chi-tiết-luôn-mở)) — xem, không chọn. Muốn picker nhiều ảnh chọn sẵn ảnh đầu: `autoSelectFirst: true`.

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
| Kết hợp | Mở bằng [`initialCollection`](../guides/media-picker-collections.md#bộ-sưu-tập-0660) thì "danh sách đầu" là của bộ sưu tập đó |

<a id="media-picker-delete"></a>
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

<a id="media-picker-download"></a>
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

<a id="media-picker-copy-link"></a>
## Copy link

Bật bằng `capabilities.copyLink: true` (mặc định **false**). Nút là [`<td-copy size="sm">`](copy.md) "Copy link", giá trị là
`asset.urls.preview` sau `safeMediaUrl`, ở dạng **tuyệt đối**.

- Đây là link **hiển thị**, **không phải danh tính** — form vẫn lưu `assetId`. Site muốn copy bản gốc công khai (như dcms2)
  thì map `urls.preview` sang URL đó trong adapter.
- `urls.preview` là URL ký có hạn → **đừng** bật `copyLink` (link copy ra sẽ chết).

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

<a id="media-picker-data-limits"></a>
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

<a id="media-picker-facets"></a>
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

<a id="media-picker-form-metadata"></a>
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

<a id="media-picker-labels"></a>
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
| `sizeTooSmall` · `sizeTooSmallWidth` · `sizeTooSmallHeight` · `sizeUnknown` | 0.117.0 ([`selection.minSize`](../guides/media-picker-crop-and-gates.md#kích-thước-tối-thiểu--selectionminsize-01170)): "Ảnh phải có kích thước tối thiểu {w} × {h} px" · "Ảnh phải có chiều rộng tối thiểu {w} px" · "Ảnh phải có chiều cao tối thiểu {h} px" · "Không xác định được kích thước ảnh để kiểm tra kích thước tối thiểu" |
| `applyRejected` · `applyFailed` | 0.117.0 ([`beforeApply`](../guides/media-picker-crop-and-gates.md#cổng-trước-khi-chèn--beforeapply-01170)): "Không thể chèn mục đã chọn" · "Không kiểm tra được, thử lại sau" |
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

<a id="media-picker-dom"></a>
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
## Xem thêm

- [Media field](media-field.md) · [Cropper](cropper.md) · [Media grid](media-grid.md) · [Dropzone](dropzone.md) · [Modal](modal.md) ·
  [Pagination](pagination.md) · [Copy](copy.md) · [Giới hạn khi upload ảnh](../guides/image-upload-limits.md)
- [Hook › TdMediaPicker](../customization/hooks.md#tdmediapicker) · [CSP](../guides/csp.md) · [Bảo mật](../guides/security.md)
- [ADR 0013](../internal/decisions/0013-media-picker-boundary.md) (kèm "Bổ sung v0.33", "Bổ sung v0.35", "Bổ sung v0.66") ·
  [security-model › Media picker](../internal/security-model.md#6-media-picker--media-field)
