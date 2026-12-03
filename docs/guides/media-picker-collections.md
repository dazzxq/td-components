[Tài liệu](../README.md) › [Hướng dẫn](README.md) › Media picker: bộ sưu tập (album)

<a id="media-picker-collections"></a>
# Media picker: bộ sưu tập (album)

Bật bộ sưu tập (album) làm cấp điều hướng: hợp đồng `adapter.collections`, dải thẻ, Escape, `initialCollection`. Hợp đồng adapter chung: [Media picker](../components/media-picker.md#hợp-đồng-adapter).

<a id="media-picker-bo-suu-tap"></a>
## Bộ sưu tập (0.66.0)

Site quản lý ảnh theo **album** (bộ sưu tập, thư mục) có thể cho picker một cấp điều hướng thứ hai: gõ "redmi turbo 4" thì
album khớp hiện thành một **dải thẻ** phía trên lưới, ảnh khớp ở dưới; bấm một album thì xem ảnh của album ngay trong picker,
có breadcrumb và nút **Quay lại**. Tính năng **tuỳ chọn hoàn toàn**: adapter không có `collections` và không mở bằng
`initialCollection` thì DOM, request và hành vi giống **từng byte** 0.65. Nguồn: yêu cầu K8 của dsuite; xem
[ADR 0013 › Bổ sung v0.66](../internal/decisions/0013-media-picker-boundary.md).

<a id="media-picker-hop-dong-adapter-collections"></a>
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

<a id="media-picker-collectionid-trong-request"></a>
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

<a id="media-picker-dai-the"></a>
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

<a id="media-picker-vao-bo-suu-tap-va-quay-lai"></a>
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

<a id="media-picker-phim-escape-trong-bo-suu-tap"></a>
### Phím Escape trong bộ sưu tập

Thứ tự: popup / dialog lồng (do tầng tự xử lý) → **xoá chữ ở ô tìm** nếu đang ở ô tìm và ô có chữ → **đang trong bộ sưu tập
thì Quay lại** (không đóng picker) → đóng picker (`cancelled / escape`, qua cổng xác nhận nếu có việc dở). Ở cấp ngoài Esc
giữ nguyên cách cũ. Ngoại lệ "Esc = lùi một cấp" này khác quy tắc của lịch trong [ADR 0032](../internal/decisions/0032-calendar-picker.md);
lý do ở ADR 0013 › Bổ sung v0.66.

<a id="media-picker-open"></a>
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

<a id="media-picker-su-kien-va-nhan"></a>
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

<a id="media-picker-tro-nang"></a>
### Trợ năng

- Dải là `role="list"` (tên từ tiêu đề "Album" qua `aria-labelledby`); mỗi thẻ là `role="listitem"` chứa một `<button>` — Tab tới
  thẻ, Enter hoặc Space để vào. Tên truy cập là `labels.collectionName`; chữ và số trong thẻ là `aria-hidden` để không đọc đôi.
- Breadcrumb là `<nav>` có `aria-label` "Vị trí"; mục hiện tại có `aria-current="page"`.
- Vào / ra: focus về tiêu đề vùng kết quả, số kết quả đọc qua live region (gộp với "{n} kết quả" để không bị đè).
- Forced colors: viền thẻ và focus ring vẫn thấy. Ảnh bìa `alt=""` (trang trí), `referrerpolicy="no-referrer"`, tải qua thumb loader (0.111.0).

<a id="media-picker-vi-du"></a>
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

<a id="media-picker-gioi-han"></a>
### Giới hạn (tóm tắt)

20 thẻ mỗi lần · `id` ≤ 512 · `label` / `description` 200 code point · `count` số nguyên ≥ 0 · `coverUrl` chỉ `https:` /
tương đối (không `blob:`) · dải chỉ ở cấp ngoài · Quay lại luôn về trang 1 · thẻ không có dòng mô tả hiển thị (chỉ `title`).
