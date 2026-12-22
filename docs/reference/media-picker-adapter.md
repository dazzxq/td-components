[Tài liệu](../README.md) › [Tra cứu](README.md) › Media picker: hợp đồng adapter

# Media picker: hợp đồng adapter

Hợp đồng adapter của [`TdMediaPicker`](../components/media-picker.md): các hàm site phải cung cấp, hình dạng request / response, và khi nào kit gọi hàm nào. Tổng quan, option `open()`, event: [trang `media-picker`](../components/media-picker.md).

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
  urls: { thumbnail: string; preview: string; video?: string };   // CHỈ để hiển thị (và copy link); video: poster
                                                  // 0.159: `video` (tuỳ chọn, chỉ kind 'video') = FILE video: chi tiết phát <video controls>,
                                                  // Copy link copy nó; thiếu → poster + copy `preview` như cũ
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
  editImage: boolean;                            // 0.161: suy ra !!adapter.createDerivative — nút "Sửa ảnh" (per-asset false thu hẹp)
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
  createDerivative?(o: { sourceAssetId: string; edits: ImageEdits; signal: AbortSignal; context?: unknown })
    : Promise<MediaAsset>;                                                     // 0.161 — "Sửa ảnh" (ADR 0060)
}

// 0.161 — công thức sửa ảnh; SERVER làm ra ảnh mới theo đúng thứ tự: rotate → flip → crop → adjustments
interface ImageEdits {
  v: 1;
  rotate: 0 | 90 | 180 | 270;                          // tuyệt đối, theo chiều kim đồng hồ
  flip: { horizontal: boolean; vertical: boolean };    // sau khi xoay
  crop: { normalized: { x: number; y: number; width: number; height: number } } | null;  // trên ảnh ĐÃ xoay + lật; null = cả ảnh
  adjustments: { brightness: number; contrast: number; saturation: number };              // hệ số 0–2, 1 = giữ nguyên
}
```

**`createDerivative` (0.161).** Kết quả phải là asset **mới**: `kind: 'image'`, `width` / `height` là số nguyên dương và
`id !== sourceAssetId`. Sai một điều → kit coi như lỗi (hiện `labels.editError`, một cảnh báo console, không đổi lưới / lựa
chọn). `id` đã có trong lưới → cập nhật thẻ đó, không thêm bản trùng. `derivedFromAssetId` (chuỗi, tuỳ chọn) trên kết quả được giữ
trong asset; `usage.derivedFromAssetId` của lựa chọn do kit tự đặt, không phụ thuộc nó. Ảnh gốc không bao giờ bị ghi đè. Xem trước trong
trình soạn chỉ là CSS (ADR 0015: kit không tạo pixel) — kết quả thật luôn là ảnh server trả về. Hướng dẫn đủ:
[Sửa ảnh](../guides/media-picker-image-edit.md), quyết định: [ADR 0060](../internal/decisions/0060-media-picker-image-edit.md).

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
| `createDerivative` (0.161) | Bấm "Lưu thành ảnh mới" trong trình sửa ảnh (mỗi lần thử lại là một lời gọi mới; `context` của phiên kèm theo) | "Huỷ" / Escape của trình sửa (sau khi đồng ý bỏ thay đổi); đóng picker |

`initialIds` áp **một lần**, theo thứ tự gốc, khi lời gọi cuối cùng xong; id nào lỗi bị bỏ (cảnh báo). Trong lúc chờ,
footer hiện "Đang tải lựa chọn…" nhưng vẫn chọn / xác nhận được; xác nhận trước khi xong → kết quả theo lựa chọn hiện tại.
