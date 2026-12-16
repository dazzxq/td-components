[Tài liệu](../README.md) › [Hướng dẫn](README.md) › Bảng dữ liệu: bảng cây

# Bảng dữ liệu: bảng cây

Công thức bảng cây (dòng lồng nhau, mở / đóng, tải con chậm, kéo thả) cho [`<td-table>`](../components/table.md). Tra cứu attribute, property, event, hook, token: [trang `td-table`](../components/table.md).

<a id="td-table-guide-tree"></a>

<a id="td-table-tree"></a>
## 13. Bảng cây — dòng lồng nhau (`tree`) — từ 0.57.0

Danh mục, phòng ban, menu nhiều cấp… mà **mỗi dòng vẫn cần cột "Thao tác", toggle trạng thái, chọn dòng, sort, phân
trang**: bật `tree` (cần `row-key`). Mọi tính năng của bảng chạy trên từng dòng, ở mọi cấp.

```html
<td-table id="cats" tree row-key="id" title="Danh mục" selectable></td-table>
```

```js
cats.columns = [
  { key: 'name', label: 'Tên', sortable: true },                 // cột cây = cột primary (thụt lề + nút mở / đóng)
  { key: 'on', label: 'Trạng thái', render: (row, i, ctx) => {    // ctx = { level, parentKey, hasChildren, expanded }
    const t = document.createElement('td-toggle');
    t.setAttribute('label', `Hiện ${row.name}`);
    t.toggleAttribute('checked', row.active);
    return t;
  } },
  { key: 'act', label: 'Thao tác', actions: [{ id: 'edit', label: 'Sửa', icon: 'pencil' }, { id: 'move', label: 'Chuyển vào…' }] },
];
// Dữ liệu LỒNG (mặc định: mảng con ở `children`, đổi bằng children-key)…
cats.data = [
  { id: 1, name: 'Áo', active: true, children: [{ id: 2, name: 'Áo thun', active: true }, { id: 3, name: 'Áo khoác', active: false }] },
  { id: 4, name: 'Quần', active: true, hasChildren: true },       // nhánh tải chậm (xem dưới)
];
cats.expandedKeys = [1];                                          // mở sẵn (im lặng); mặc định tất cả đóng
```

**Hai hình dữ liệu, một cây.**

- **Lồng** (mặc định): mảng con ở trường `children` (attribute `children-key` đổi tên trường).
- **Phẳng**: `parent-key="parentId"` → `data` là danh sách phẳng, cha = dòng có khoá `String(row.parentId)`. `null` /
  `undefined` / `''` = gốc; khoá cha không có trong `data` (mồ côi) → gốc + một cảnh báo; vòng lặp cha → các dòng trong
  vòng thành gốc + một cảnh báo. Thứ tự anh em = thứ tự trong `data`. Có `parent-key` thì mảng `children` bị bỏ qua.
- **Khoá** như chọn dòng ([mục 10](table-selection.md#td-table-selection)): `rowKey` / `row-key`. Khoá trùng → lần sau là **lá** (không mở, không chọn, nhánh
  con của nó không hiện) + một cảnh báo. Thiếu `rowKey` → bảng phẳng **chỉ cấp gốc** + một cảnh báo.
- Tối đa 16 cấp (sâu hơn bị bỏ + cảnh báo); > 5000 dòng → một cảnh báo gợi ý tải chậm.
- **Kit không bao giờ sửa `data` của bạn** (kể cả sau `moveRow`): `data` trả lại đúng mảng bạn gán; thứ tự / cha mới
  chỉ sống trong bảng — đọc bằng `getTree()`.

**Mở / đóng.** Nút mở / đóng (`button.td-table__tree-toggle`, tên "Mở {tên dòng}" / "Thu gọn {tên dòng}") đứng đầu ô
cây; dòng lá có khoảng trống cùng bề rộng (thẳng cột). Bấm vào **thân dòng không** mở / đóng (thân dòng chứa nút, toggle
của bạn). Trạng thái mở theo **khoá**, sống qua sort / trang / `data` mới / loading (khoá còn thì còn mở; khoá biến mất
vẫn được nhớ — `collapseAll()` để quên):

```js
cats.expand(1); cats.collapse(1); cats.toggleExpanded(1);
cats.expandAll();          // chỉ các nhánh ĐÃ tải (không bắn hàng loạt request)
cats.collapseAll();
cats.expandedKeys;         // get: khoá đang mở (thứ tự cây, rồi khoá đang nhớ) — set: thay, im lặng
cats.addEventListener('expanded-change', (e) => save(e.detail)); // { key, row, expanded } — CHỈ khi người dùng mở / đóng
// URL / khôi phục: getState().expandedKeys, setState({ expandedKeys }), update({ expandedKeys })
```

Mở / đóng **tăng dần**: chỉ các dòng con được chèn / gỡ, dòng khác giữ nguyên node (focus, trạng thái toggle của bạn
không mất), `render` chỉ chạy cho dòng mới. Sort / đổi trang / `data` mới vẫn vẽ lại cả trang như trước.

**Tải con chậm.** Dòng có `hasChildren: true` (đổi bằng property `rowHasChildren(row) => boolean`) và chưa có con →
có nút mở; mở lần đầu gọi `loadChildren`:

```js
cats.loadChildren = async (row, { signal }) => {
  const res = await fetch(`/api/categories?parent=${encodeURIComponent(row.id)}`, { signal });
  if (!res.ok) throw new Error(res.statusText);
  return res.json();       // mảng dòng con (dạng lồng; với parent-key: mảng phẳng MỘT cấp con)
};
cats.addEventListener('load-error', (e) => console.warn(e.detail)); // { key, row, error }
```

- Mới nhất thắng: `data` mới / ngắt khỏi trang → request đang chạy bị `abort()`, kết quả muộn bị bỏ; nhánh còn mở thì
  tải lại. Đóng nhánh khi đang tải **không** huỷ (kết quả được nhớ, mở lại không tải lại).
- Đang tải: `tr[aria-busy="true"]`; **sau 400 ms** mới hiện dòng "Đang tải…" (tải nhanh không nháy) và đọc "Đang tải các
  dòng con của {tên}…", xong thì đọc "Đã tải {n} dòng con của {tên}".
- Lỗi: dòng "Không tải được các dòng con" + nút **Thử lại** (đọc ngay, nhánh vẫn mở); trả `[]` → dòng thành lá; kết quả
  không phải mảng = lỗi.

**Bàn phím (APG treegrid, focus theo dòng).** Thân bảng là **một điểm Tab**: Tab vào dòng đang hoạt động (mặc định
dòng đầu trang), ↓ / ↑ dòng kế / trước, Home / End đầu / cuối trang, → mở (đang mở: tới con đầu), ← đóng (đã đóng: về
cha), `*` mở mọi anh em đã tải, Space chọn dòng (Shift+Space chọn dải), Enter **để dành cho app** (không làm gì). RTL đảo
← / →. Từ dòng, Tab đi qua **control của chính dòng đó** (ô tick, nút thao tác, toggle của bạn…) rồi ra khỏi bảng; control
của các dòng khác tạm `tabindex="-1"`. Bấm / focus vào control của dòng khác → dòng đó thành dòng hoạt động. Mũi tên
khi đang gõ trong ô nhập của dòng **không** bị bắt. **Khác bảng phẳng:** ít điểm Tab hơn (một cho thân bảng + control của
một dòng, thay vì mọi nút của mọi dòng).

**Chọn dòng với cây.** Như [mục 10](table-selection.md#td-table-selection), tra theo khoá tới đúng dòng ở mọi cấp (`selectedRows` có cả dòng con). "Chọn tất cả
trên trang" = các dòng **đang hiện** (gồm con đang mở). Shift chọn dải theo thứ tự hiện. Đóng nhánh **giữ** lựa chọn của
con. Không chọn kiểu "chọn cha = chọn cả nhánh".

**Sort, phân trang.** Sort trong **từng nhóm anh em** (cha luôn trước con). Phân trang **theo gốc**: `per-page` = số
gốc mỗi trang, gốc đi cùng mọi con cháu đang mở (mở nhánh không đẩy dòng sang trang khác); `total-items` /
`getState().totalItems` = số gốc. Server mode: `data` = một trang gốc (con lồng sẵn hoặc tải chậm), `total-items` = tổng
số gốc. Nhược: một gốc có 500 con đang mở = trang dài — dùng `max-height`.

**Dòng thông tin phân trang (từ 0.57.2).** Vì trang tính theo **gốc**, bảng cây gọi gốc là "nhóm" và thêm số dòng đang
hiện trên trang (gốc + con cháu đang mở; **không** tính dòng "Đang tải…" / lỗi):

```text
Hiển thị 1-3 / 3 nhóm · 6 dòng
```

Chữ tự cập nhật khi số dòng trên trang đổi mà trang không đổi: mở / đóng nhánh, con tải chậm về, `moveRow`, `data` mới.
Hai thanh phân trang luôn cùng chữ; thanh dưới là live region (đọc một lần, kể cả khi chỉ số dòng đổi), thanh trên `quiet`.
Đổi chữ cho cả site: `TdTable.labels.treeItemLabel` (danh từ của gốc, mặc định `nhóm`) và `TdTable.labels.treePageInfo`
(mặc định `{info} · {rows} dòng` — `{info}` = chữ của `td-pagination` theo `TdPagination.labels.info`). Bảng phẳng
**không đổi** ("Hiển thị 1-10 / 47 mục").

Đổi chữ cho **một bảng** — hook `formatPageInfo(ctx) => string` (chạy cả với bảng phẳng):

```js
cats.formatPageInfo = ({ total, rows, totalRows }) =>
  `${total} nhóm · ${rows} dòng` + (totalRows !== null ? ` (tổng ${totalRows} dòng)` : '');
// → "3 nhóm · 6 dòng (tổng 7 dòng)"
```

| `ctx` | Nghĩa |
|---|---|
| `from`, `to`, `total` | Khoảng + tổng **mục của phân trang** (bảng cây: **gốc**) |
| `item` | Danh từ (`treeItemLabel` ở bảng cây, `itemLabel` ở bảng phẳng) |
| `rows` | Số dòng dữ liệu đang hiện trên trang (bảng cây: gốc + con cháu đang mở; không tính dòng trạng thái) |
| `totalRows` | Tổng số dòng dữ liệu khi biết: client = toàn bộ dòng của cây (đã tải) / `data.length`; server = attribute `total-rows`, không có → `null` |
| `tree` | `true` khi là bảng cây (`tree` + `row-key`) |
| `page`, `perPage` | Trang hiện tại, số mục (gốc) mỗi trang |
| `text` | Chữ mặc định (để nối thêm) |

Giá trị trả về là **TEXT** (không bao giờ thành HTML — có thể đưa dữ liệu vào an toàn). Trả không phải chuỗi / ném lỗi →
dùng chữ mặc định + **một** cảnh báo console. `null` → bỏ hook.

**Hợp đồng server mode cho bảng cây** (bắt buộc — sai là trang lệch):

- Một trang = **danh sách gốc kèm TOÀN BỘ con cháu của chúng** (lồng sẵn trong `children`, hoặc tải chậm qua
  `loadChildren`). `per-page` / `perPage` của request = số **gốc**.
- **Không bao giờ cắt trang theo dòng phẳng** (ví dụ `LIMIT 10` trên bảng đã nối cha-con): một nhánh bị cắt đôi sẽ mất
  con ở trang sau, và gốc ở trang sau thành "mồ côi".
- `total-items` = **số gốc** (đếm `WHERE parent_id IS NULL`, áp cùng bộ lọc), không phải số dòng.
- Tuỳ chọn `total-rows` = tổng số dòng (gốc + mọi con cháu) nếu server biết rẻ → `ctx.totalRows` của `formatPageInfo`.
  Bảng không dùng nó để phân trang.

```js
cats.setState({ data: page.roots, totalItems: page.rootCount });   // roots kèm children
cats.setAttribute('total-rows', String(page.rowCount));            // tuỳ chọn
```

**Cột cây.** Mặc định là cột `primary` (cột đầu, hoặc cột `card: 'primary'`); đổi bằng `tree-column="key"`. Cột cây
**không ẩn được** (`hideable` / `hidden` bị bỏ + cảnh báo); cột `actions` không làm cột cây được. `ellipsis` trên cột cây:
nút + thụt lề nằm ngoài phần bị cắt.

**Card (màn hẹp).** Mỗi dòng một card; card con thụt `0.75rem` mỗi cấp, **tối đa 3 cấp** (`--td-table-tree-card-levels`
— 320px không tràn), có vạch dẫn ở mép đầu; nút mở / đóng đứng đầu dòng primary. Dòng "Đang tải…" / lỗi là một card gọn.

<a id="td-table-tree-lines"></a>

**Đường nối cây — `tree-lines` (từ 0.159.0).** Mặc định bảng cây chỉ thụt lề + nút mở / đóng. Thêm `tree-lines` để vẽ
đường nối cha – con (├ └ │) trong ô cây, thay cho CSS tự vẽ của site:

```html
<td-table tree tree-lines row-key="id" title="Danh mục"></td-table>
```

```css
/* tuỳ chọn: đổi màu đường nối (mặc định = --td-table-tree-guide); bề rộng cố định 1px */
.categories { --td-table-tree-line: var(--td-color-border-strong); }
```

- Chỉ **dạng bảng** của bảng cây. Dạng card (`layout="cards"` hoặc màn hẹp) giữ vạch dẫn riêng của card và bỏ qua `tree-lines`;
  không có `tree` thì `tree-lines` không làm gì.
- **Trang trí:** các `span` đường nối là `aria-hidden`, không nhận chuột, không đổi tên dòng / ô, không đổi bảng cây
  accessibility (cấp vẫn ở `aria-level`). Ở `forced-colors` đường nối là `CanvasText`. Đường nối đảo theo hướng chữ (RTL) vì dùng thuộc tính logic.
- Hình học theo token có sẵn: cột của cấp *n* nằm giữa nút mở / đóng của cấp đó (`--td-table-tree-indent`,
  `--td-table-tree-toggle-size`; 44px với con trỏ thô). Không có token độ dày thứ hai.
- Đổi lúc chạy được (`el.treeLines = true`); mở / đóng, tải con chậm, `moveRow`, sort đều giữ đường nối đúng (kể cả dòng "Đang tải…").
- Mặc định (vắng attribute): không có thêm phần tử nào trong DOM, CSS không đổi.
- DOM (chỉ khi có attribute): `span.td-table__tree-guides[aria-hidden="true"]` là con đầu của ô cây (và của ô "Đang tải…" / lỗi), chứa mỗi cấp tổ tiên một `span.td-table__tree-guide` (modifier `--rail` / `--tee` / `--elbow`; cột trống = không modifier), `--leaf` trên khung cho dòng lá. Dạng card ẩn khung (`display: none`).

**Đổi cha / thứ tự bằng code — `moveRow(key, parentKey, index)`** (im lặng, không event; kit **không** có kéo thả: `tree-lines` chỉ vẽ đường nối, không có `reorderable`, tay kéo hay event `move`).

```js
cats.setAttribute('max-depth', '3'); // số cấp tối đa sau khi chuyển (mặc định 16)
cats.canDrop = ({ key, row, parentKey, parentRow, index, level }) => level <= 3 && !parentRow?.locked; // ném = false
cats.moveRow(3, null, 0);           // "Áo khoác" thành gốc đầu tiên → true
cats.moveRow(3, 4, Number.MAX_SAFE_INTEGER); // vào cuối "Quần" (con của nó đã tải)
```

- `index` = vị trí **cuối cùng** (từ 0) trong nhóm anh em mới, **đếm sau khi gỡ dòng ra** (`getTree()` sau lời gọi có
  `children[index].key === key`). Anh em `[a, b, c, d]`: `moveRow('a', P, 2)` → `[b, c, a, d]`, `moveRow('d', P, 1)` →
  `[a, d, b, c]`, `moveRow('b', P, 1)` → không đổi (trả `true`, không vẽ lại). `index` âm / không nguyên / `NaN` /
  `Infinity` → từ chối; quá lớn → cuối.
- Trả `false` + một cảnh báo (không đổi gì) khi: khoá / cha không biết, con của cha **chưa tải** (nhánh tải chậm), vào
  chính nó / con cháu của nó, vượt `max-depth`, `canDrop` trả `false` / ném lỗi.
- Bảng đồng bộ DOM, ARIA (cấp, vị trí, mở / đóng của cả cha cũ và cha mới), lựa chọn, phân trang, focus (dòng đang focus
  vào một nhánh đóng → focus về cha mới). Đang sort theo cột thì thứ tự hiển thị vẫn theo sort.
- **Server mode:** số gốc hiệu lực = `total-items` ± các lần chuyển gốc ↔ con, dùng cho số trang + `aria-setsize`, tới khi
  bạn gửi lại sự thật (`setState({ data, totalItems })` / `data` / `total-items`). Bảng không tự cắt lại / đổi trang.
- **Host tự làm kéo thả** thì: (1) gọi `canDrop` để hỏi được thả không, và `moveRow(key, parentKey, index)` để đổi (bảng giữ ARIA, focus, lựa chọn đúng); (2) **giữ action "Chuyển vào…" bên dưới** làm lối thay thế bằng một con trỏ, không kéo (WCAG 2.5.7 Dragging Movements; bàn phím: 2.1.1) — kéo chỉ là đường tắt, không được là cách duy nhất; (3) tay kéo / vạch thả / trạng thái đang kéo do host vẽ bằng class của host + token `--*` (không `style="…"`, CSP), không đè class `.td-table__*`.
- **Công thức "Chuyển vào…"** (lối thay thế kéo thả, một con trỏ — WCAG 2.5.7): action `move` mở modal có
  [`td-tree-select`](../components/tree-select.md) chọn cha mới → `cats.moveRow(row.id, parentId, Number.MAX_SAFE_INTEGER)` → lưu lên
  server (lỗi thì `moveRow` ngược lại về vị trí cũ, lấy từ `getTree()` trước khi chuyển).

**Khi nào dùng `td-tree` thay vì bảng cây?** Chọn giá trị trong cây (form, bộ lọc, chọn cha), không có cột / thao tác
mỗi dòng → [`td-tree`](../components/tree.md) / [`td-tree-select`](../components/tree-select.md). Danh sách quản trị dạng bảng có cấp bậc → bảng cây.
