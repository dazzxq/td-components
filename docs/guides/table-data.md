[Tài liệu](../README.md) › [Hướng dẫn](README.md) › Bảng dữ liệu: client, server, bộ lọc ngoài và URL

# Bảng dữ liệu: client, server, bộ lọc ngoài và URL

Công thức nạp dữ liệu cho [`<td-table>`](../components/table.md): chế độ client, chế độ server, bảng ngắn một trang, bộ lọc ngoài + đồng bộ URL. Tra cứu attribute, property, event, hook, token: [trang `td-table`](../components/table.md).

<a id="td-table-guide-data"></a>

<a id="td-table-client"></a>
## 1. Chế độ client (mặc định): đưa hết dữ liệu, bảng tự sort + phân trang

```js
const table = document.querySelector('td-table');
table.columns = [
  { key: 'name', label: 'Tên', sortable: true },
  { key: 'age', label: 'Tuổi', sortable: true, align: 'right' },
];
table.data = rows;          // mảng object; gán lại → quay về trang 1
```

- Bấm tiêu đề cột `sortable` → sort theo vòng **tăng → giảm → bỏ sort**. Mỗi lần đổi sort bảng quay về trang 1.
- Cách so sánh: nếu cả hai giá trị là `number` → so số; còn lại so chuỗi bằng
  `Intl.Collator('vi', { numeric: true, sensitivity: 'base' })` (chữ có dấu đứng cạnh chữ gốc, "item 9" trước
  "item 10", không phân biệt hoa thường). Giá trị `null`/`undefined` đứng **đầu** khi tăng dần, **cuối** khi giảm dần.
- Cột có `render` vẫn sort theo `row[key]` (giá trị gốc), không theo nội dung đã render.

<a id="td-table-server"></a>
## 2. Chế độ server: mỗi lần chỉ đưa một trang

```html
<td-table id="orders" title="Đơn hàng" server-mode per-page="20" total-items="0"></td-table>
```

```js
const table = document.getElementById('orders');
table.columns = [
  { key: 'code', label: 'Mã', sortable: true },
  { key: 'total', label: 'Tổng tiền', sortable: true, align: 'right' },
];

let sort = { key: null, direction: null };

async function load(page) {
  table.setLoading(true);
  try {
    const res = await fetch(`/api/orders?page=${page}&sort=${sort.key ?? ''}&dir=${sort.direction ?? ''}`);
    const json = await res.json();
    table.setAttribute('total-items', String(json.total)); // BẮT BUỘC trong server mode
    table.data = json.items;                               // server mode: giữ nguyên trang hiện tại
  } finally {
    table.setLoading(false);
  }
}

table.onPageChange = (page) => load(page);
table.onSort = (s) => {
  sort = s;                 // { key, direction }; direction null = bỏ sort
  table.setPage(1);         // không tự quay về trang 1 trong server mode
  load(1);
};

load(1);
```

Khác biệt so với chế độ client:

- Bảng **không** tự sort và **không** cắt trang: `data` được hiển thị nguyên như bạn đưa.
- Gán `data` **không** đưa về trang 1 (giữ trang hiện tại).
- `total-items` là **bắt buộc**. Thiếu nó thì hàng vẫn hiện nhưng cả hai thanh phân trang bị ẩn và console in đúng
  một cảnh báo `td-table: server-mode needs \`total-items\`…`.
- `onSort` và `onPageChange` chỉ được gọi trong chế độ server (xem [Hook & tuỳ chọn](../components/table.md#hook--tuỳ-chọn)).

<a id="td-table-single-page"></a>
## 2b. Bảng ngắn — một dòng đếm thay vì hai thanh (`hide-single-page`, 0.59.0)

Bảng chỉ có **một** trang vẫn hiện hai thanh "Hiển thị 1-4 / 4 mục" (trên + dưới). Bật `hide-single-page`:

```html
<td-table title="Kho" hide-single-page></td-table>
```

- Một trang → **ẩn thanh trên**; thanh dưới chỉ còn **dòng đếm** (không nút) — vẫn là vùng `aria-live`, cùng node khi
  số trang đổi qua lại. Nhiều trang → hai thanh như cũ. Header ẩn luôn nếu không có `title` / nút cột.
- Client: số trang = `ceil(data / per-page)`; server: `ceil(total-items / per-page)` (thiếu `total-items` / tổng 0 → như
  cũ: ẩn cả hai).
- Bảng cây: dòng còn lại vẫn là câu đếm cây 0.57.2 ("Hiển thị 1-3 / 3 nhóm · 6 dòng") và `formatPageInfo`.
- Focus đang ở một nút của thanh bị ẩn → chuyển sang dòng đếm của thanh dưới (không rơi về `<body>`).
- Opt-in (không đổi mặc định — mọi site đang có hai thanh). Property `hideSinglePage`.

<a id="td-table-filters-url"></a>
## 11. Bộ lọc ngoài + URL (`request-change`, `controlled`) — từ 0.39.0

Bảng **không có** giao diện lọc và **không bao giờ tự lọc dữ liệu** (kể cả chế độ client — app lọc rồi gán `data`).
Thanh lọc là form / component của bạn (thường kèm [`<td-filter-chips>`](../components/filter-chips.md)); bảng chỉ **giữ state** và
**phát yêu cầu**:

- **State** = `{ page, perPage, sort: { key, direction }, filters }`. `filters` là object của app (chuỗi / số / boolean /
  mảng…) — bảng chỉ sao nông + đóng băng, không hiểu nội dung.
- **Event `request-change`** `{ state, reason, requestId }` ở **mọi** chế độ, mỗi khi người dùng đổi trang / sort hoặc
  bạn gọi `setFilters()`. `state` là state **được yêu cầu** (sau thay đổi; sort mới → `page: 1`), đóng băng.
  `reason`: `'page'` | `'sort'` | `'filters'` (`'per-page'` dành sẵn — kit chưa có UI chọn số dòng; tự đổi bằng
  `setState({ perPage })`). `requestId` tăng dần theo từng bảng.
- **`setState({ page?, perPage?, sort?, filters?, data?, totalItems?, requestId? })`** — áp **một lần**, **im lặng**
  (không event). Có `data` → tắt `loading`. `requestId` **nhỏ hơn** yêu cầu mới nhất → bỏ qua, trả `false` (phản hồi về
  muộn không ghi đè phản hồi mới — race khi gõ lọc nhanh). `sort` theo `key` của cột (không có / không `sortable` → bỏ
  sort + một cảnh báo). Gọi được **trước khi** bảng vào trang (khôi phục từ URL lúc tải).
- **`setFilters(filters, { resetPage = true })`** — phát `request-change` reason `filters` (về trang 1 trừ khi
  `resetPage: false`). Không `controlled`: bảng giữ luôn `filters` (đọc qua `getState()`) và về trang 1.
- **`controlled`** (chỉ có nghĩa cùng `server-mode`; thiếu `server-mode` → một cảnh báo, bỏ qua): bảng **không tự áp**
  đổi trang / sort. Bấm sort / trang → phát `request-change`, bật skeleton (`loading`, `aria-busy`), **giữ** hai phân
  trang và focus ở đúng nút vừa bấm (aria-sort / trang hiện tại chưa đổi) rồi chờ bạn gọi `setState()`. Yêu cầu mới
  trong lúc chờ được dựng trên **yêu cầu gần nhất** (bấm sort rồi gõ lọc trước khi có kết quả → yêu cầu lọc giữ sort vừa
  bấm; bấm sort lần hai đi tiếp vòng asc → desc → bỏ từ sort đã yêu cầu). Không `controlled` (mặc định) = hành vi cũ +
  event mới.

**Thứ tự event** (thứ tự cũ giữ nguyên, `request-change` chen vào):

| Thao tác | Thứ tự |
|---|---|
| Bấm sort | `sort-change` → `request-change` (reason `sort`) → `onSort` (server mode) |
| Đổi trang | `page-change` (từ `td-pagination`, nổi bọt hết) → `request-change` (reason `page`) → `onPageChange` (server mode) |
| `setFilters()` | `request-change` (reason `filters`) |
| `setState()` / `data =` / `setPage()` | không event |

`controlled` vẫn phát `sort-change` / `page-change` và vẫn gọi `onSort` / `onPageChange` (nếu bạn đặt) — đừng dùng song
song với `request-change` kẻo tải hai lần.

**Công thức đồng bộ URL** (của app — kit không đọc / ghi `location` / `history`):

```html
<form id="filters" role="search">
  <td-input-field id="f-q" name="q" label="Tìm"></td-input-field>
  <td-dropdown id="f-status" name="status" label="Trạng thái"></td-dropdown>
</form>
<td-filter-chips id="chips" empty-focus="f-q"></td-filter-chips>
<td-table id="orders" title="Đơn hàng" server-mode controlled column-menu per-page="20"></td-table>
```

```js
const table = document.querySelector('#orders');
table.columns = columns;

// URL ⇄ state (kiểu giá trị của bộ lọc là của bạn)
const fromUrl = () => {
  const u = new URLSearchParams(location.search);
  return {
    page: Number(u.get('page')) || 1,
    sort: u.get('sort') ? { key: u.get('sort'), direction: u.get('dir') === 'desc' ? 'desc' : 'asc' } : null,
    filters: { q: u.get('q') || '', status: u.get('status') || '' },
  };
};
const toUrl = ({ page, sort, filters }) => {
  const u = new URLSearchParams();
  for (const [k, v] of Object.entries(filters)) if (v !== '' && v != null) u.set(k, v);
  if (sort.key) { u.set('sort', sort.key); u.set('dir', sort.direction); }
  if (page > 1) u.set('page', page);
  return `?${u}`;
};

let ctrl = null;
async function load(state, requestId) {
  ctrl?.abort();
  ctrl = new AbortController();
  try {
    const res = await fetch(`/api/orders${toUrl(state)}`, { signal: ctrl.signal });
    const { rows, total } = await res.json();
    table.setState({ ...state, data: rows, totalItems: total, requestId }); // về muộn → tự bỏ qua
  } catch (e) {
    if (e.name !== 'AbortError') table.setState({ ...state, data: [], totalItems: 0, requestId });
  }
}

table.addEventListener('request-change', (e) => {
  const { state, reason, requestId } = e.detail;
  // lọc / sort: thay URL; đổi trang: thêm vào lịch sử (nút Back quay lại trang trước)
  history[reason === 'page' ? 'pushState' : 'replaceState'](null, '', toUrl(state));
  load(state, requestId);
});

addEventListener('popstate', () => {
  const s = fromUrl();
  table.setState(s);               // giao diện theo URL ngay (im lặng)
  load({ ...table.getState(), ...s }, table.getState().requestId);
});

// lúc tải trang: khôi phục từ URL rồi tải
const first = fromUrl();
table.setState(first);
load({ ...table.getState(), ...first }, 0);

// form của bạn → bảng (debounce ô tìm 300 ms là việc của form)
let t;
document.querySelector('#filters').addEventListener('input', () => {
  clearTimeout(t);
  t = setTimeout(() => table.setFilters(readForm()), 300);
});
```

- Giá trị lọc đến từ **URL** (người dùng sửa được): chỉ đưa vào `setState` / `fetch` qua `URLSearchParams`; server
  kiểm lại từng tham số (whitelist cột sort, kiểu, độ dài). Kit không render `filters` ở đâu cả.
- **Lựa chọn dòng (0.37) không bị đụng** khi lọc / đổi trang (đúng quy tắc [mục 10](table-selection.md#td-table-selection)) — muốn bỏ chọn khi đổi bộ lọc:
  gọi `table.clearSelection()` trong handler `request-change` khi `reason === 'filters'`.
- Chip bộ lọc: `<td-filter-chips>` phát `filter-remove` / `filter-clear` → cập nhật form → `table.setFilters()` (xem
  [filter-chips.md](../components/filter-chips.md#3-nối-với-bảng)).
