[Tài liệu](../README.md) › [Components](README.md) › Table

# Bảng dữ liệu — `<td-table>`

Bảng dữ liệu có sắp xếp theo cột, phân trang (trên + dưới), trạng thái đang tải (skeleton), trạng thái rỗng, header dính khi cuộn, nút thao tác theo hàng, **dạng card tự động khi chỗ đặt hẹp** (từ 0.34.0) và **chọn dòng** theo khoá (một / nhiều, chọn cả trang, Shift chọn dải, giữ qua trang — từ 0.37.0), **bộ lọc ngoài + chế độ `controlled`** cho đồng bộ URL, **ẩn / hiện cột** (từ 0.39.0), **bảng cây** — dòng lồng nhau, mở / đóng, tải con chậm (từ 0.57.0) — và **liên kết cả dòng** (opt-in, từ 0.163.0).
Cột và dữ liệu đưa vào bằng **JS property** (`columns`, `data`), hỗ trợ cả chế độ client (bảng tự sort + cắt trang) lẫn chế độ server (bạn tự gọi API mỗi trang). Dùng cho danh sách dạng hàng/cột; **không** dùng để dàn layout (dùng CSS grid) và không dùng cho bảng tĩnh vài dòng không cần sort/phân trang (viết `<table>` thường).

| | |
|---|---|
| Import | `import '@dazzxq/td-components/table'` (class: `import { TdTable } from '@dazzxq/td-components'`) |
| Loại | Custom element |
| Form-associated | có từ 0.37.0, **chỉ để gửi khoá đã chọn** khi có `name` (không phải control nhập liệu: không `value` / validation) |
| Từ phiên bản | 0.1.0 (token-native từ 0.10.0: cần `td.css`) |

Import `table` tự import luôn `td-pagination`, `td-empty-state` và `TdMenu` (bảng dùng chúng bên trong), bạn không
cần import riêng.

<a id="td-table-example"></a>
## Ví dụ nhanh

```html
<td-table id="users" title="Danh sách người dùng" per-page="10"></td-table>

<script type="module">
  import '@dazzxq/td-components/table';

  const table = document.getElementById('users');
  table.columns = [
    { key: 'id', label: 'ID', sortable: true, width: '80px', widthType: 'fixed', align: 'right' },
    { key: 'name', label: 'Tên', sortable: true },
    { key: 'email', label: 'Email' },
  ];
  table.data = [
    { id: 1, name: 'An', email: 'an@example.com' },
    { id: 2, name: 'Bình', email: 'binh@example.com' },
  ];
</script>
```

Thứ tự gán `columns` / `data` trước hay sau khi element vào trang đều được: nếu element chưa render, bảng giữ lại giá
trị và dùng khi render lần đầu.

<a id="td-table-usage"></a>
## Cách dùng

Công thức theo việc nằm ở các trang hướng dẫn:

- [Bảng dữ liệu: client, server, bộ lọc ngoài và URL](../guides/table-data.md): nạp dữ liệu cho [`<td-table>`](../components/table.md): chế độ client, chế độ server, bảng ngắn một trang, bộ lọc ngoài + đồng bộ URL.
- [Bảng dữ liệu: ô, cột, header dính, card, thao tác theo hàng](../guides/table-layout.md): hiển thị cho [`<td-table>`](../components/table.md): ô tuỳ biến, cột rộng cố định, header / cột dính, trạng thái tải và rỗng, khoảng đệm, nút theo hàng, card khi hẹp, ẩn / hiện cột, liên kết cả dòng.
- [Bảng dữ liệu: chọn dòng](../guides/table-selection.md): chọn dòng cho [`<td-table>`](../components/table.md): `selectable` + `rowKey`, thanh thao tác hàng loạt, "chọn tất cả N kết quả", gửi form.
- [Bảng dữ liệu: bảng cây](../guides/table-tree.md): bảng cây (dòng lồng nhau, mở / đóng, tải con chậm, kéo thả) cho [`<td-table>`](../components/table.md).

<a id="1-chế-độ-client-mặc-định-đưa-hết-dữ-liệu-bảng-tự-sort--phân-trang"></a>
→ Chuyển sang [1. Chế độ client (mặc định): đưa hết dữ liệu, bảng tự sort + phân trang](../guides/table-data.md#td-table-client).

<a id="2-chế-độ-server-mỗi-lần-chỉ-đưa-một-trang"></a>
→ Chuyển sang [2. Chế độ server: mỗi lần chỉ đưa một trang](../guides/table-data.md#td-table-server).

<a id="2b-bảng-ngắn--một-dòng-đếm-thay-vì-hai-thanh-hide-single-page-0590"></a>
→ Chuyển sang [2b. Bảng ngắn — một dòng đếm thay vì hai thanh (hide-single-page, 0.59.0)](../guides/table-data.md#td-table-single-page).

<a id="3-ô-tuỳ-biến-bằng-render-nút-badge-link"></a>
→ Chuyển sang [3. Ô tuỳ biến bằng render (nút, badge, link)](../guides/table-layout.md#td-table-render).

<a id="4-cột-rộng-cố-định-cắt-chữ-dài-ellipsis"></a>
→ Chuyển sang [4. Cột rộng cố định, cắt chữ dài (ellipsis)](../guides/table-layout.md#td-table-ellipsis).

<a id="5-header-dính-khi-cuộn-sticky-header"></a>
→ Chuyển sang [5. Header dính khi cuộn (sticky header)](../guides/table-layout.md#td-table-sticky).

<a id="6-đang-tải-và-rỗng"></a>
→ Chuyển sang [6. Đang tải và rỗng](../guides/table-layout.md#td-table-loading-empty).

<a id="7-đổi-khoảng-đệm-ngang-của-ô-cellpaddingclass"></a>
→ Chuyển sang [7. Đổi khoảng đệm ngang của ô (cellPaddingClass)](../guides/table-layout.md#td-table-cell-padding).

<a id="8-nút-thao-tác-theo-hàng-actions--row-action"></a>
→ Chuyển sang [8. Nút thao tác theo hàng (actions + row-action)](../guides/table-layout.md#td-table-actions).

<a id="9-responsive-bảng-thành-card-khi-chỗ-đặt-hẹp"></a>
→ Chuyển sang [9. Responsive: bảng thành card khi chỗ đặt hẹp](../guides/table-layout.md#td-table-cards).

<a id="10-chọn-dòng-selectable--rowkey--từ-0370"></a>
→ Chuyển sang [10. Chọn dòng (selectable + rowKey) — từ 0.37.0](../guides/table-selection.md#td-table-selection).

<a id="11-bộ-lọc-ngoài--url-request-change-controlled--từ-0390"></a>
→ Chuyển sang [11. Bộ lọc ngoài + URL (request-change, controlled) — từ 0.39.0](../guides/table-data.md#td-table-filters-url).

<a id="12-ẩn--hiện-cột-column-menu-hiddencolumns--từ-0390"></a>
→ Chuyển sang [12. Ẩn / hiện cột (column-menu, hiddenColumns) — từ 0.39.0](../guides/table-layout.md#td-table-column-menu).

<a id="13-bảng-cây--dòng-lồng-nhau-tree--từ-0570"></a>
→ Chuyển sang [13. Bảng cây — dòng lồng nhau (tree) — từ 0.57.0](../guides/table-tree.md#td-table-tree).

<a id="ghim-cột-cuối-sticky-end--từ-01230"></a>
→ Chuyển sang [Ghim cột cuối (sticky end)](../guides/table-layout.md#td-table-sticky-end).

<a id="thanh-thao-tác-hàng-loạt-công-thức-không-phải-component"></a>
→ Chuyển sang [Thanh thao tác hàng loạt](../guides/table-selection.md#td-table-bulk-bar).

<a id="chọn-tất-cả-n-kết-quả-server-kiểu-gmail--công-thức"></a>
→ Chuyển sang [Chọn tất cả N kết quả (server)](../guides/table-selection.md#td-table-select-all).

<a id="gửi-form-name"></a>
→ Chuyển sang [Gửi form (name)](../guides/table-selection.md#td-table-form-submit).

<a id="td-table-attributes"></a>
## Attribute

| Attribute | Kiểu | Mặc định | Mô tả |
|---|---|---|---|
| `title` | string | — | Tiêu đề bảng, render thành heading và đặt tên cho bảng (`aria-labelledby`). Vì `title` cũng là attribute HTML toàn cục, trình duyệt hiện nó thành tooltip khi hover lên component. |
| `heading-level` | number | `3` | Cấp heading của tiêu đề, 2–6; ngoài khoảng → 3. |
| `aria-label` | string | — | Tên của bảng khi **không** có `title`. Không có cả hai → `TdTable.labels.table` ("Bảng dữ liệu"). |
| `per-page` | number | `10` | Số hàng mỗi trang, kẹp trong 1–10000. |
| `active-color` | string (màu) | token của td-pagination | Màu nút trang hiện tại, chuyển cho cả hai `td-pagination`. Qua `safeColor`; giá trị không an toàn bị bỏ. |
| `zebra` | tri-state | bật | Kẻ sọc hàng chẵn. **Không phải** boolean: vắng mặt = bật; tắt bằng `zebra="false"`, `"0"` hoặc `"off"`. |
| `max-height` | CSS `max-height` | — | Bảng cuộn bên trong, header dính ([xem hướng dẫn](../guides/table-layout.md#td-table-sticky)). |
| `loading` | boolean | vắng | Trạng thái đang tải. |
| `loading-rows` | number | `5` | Số hàng skeleton, kẹp 1–50. 0.164.0: `loading-reserve-pagination` (boolean) giữ chỗ thanh phân trang khi tải, cột `skeleton: { lead, width }`, token `--td-table-skeleton-row-size` / `-lead-size`: [công thức](../guides/table-layout.md#td-table-skeleton-shape). |
| `empty-title` | string | `TdTable.labels.emptyTitle` | Tiêu đề trạng thái rỗng. |
| `empty-text` | string | `TdTable.labels.emptyText` (`''`: chỉ tiêu đề) | Nội dung trạng thái rỗng. |
| `server-mode` | boolean | vắng | Chế độ server: không sort/cắt trang ở client, `data` giữ trang. |
| `total-items` | number | — | Tổng số mục phía server. **Bắt buộc** khi `server-mode`. Bảng cây: số **gốc**. |
| `hide-single-page` | boolean | vắng | 0.59.0: một trang → ẩn thanh trên, thanh dưới chỉ còn dòng đếm ([mục 2b](../guides/table-data.md#td-table-single-page)). Property `hideSinglePage`. |
| `total-rows` | number | — | Server mode, tuỳ chọn: tổng số dòng dữ liệu (bảng cây: gốc + mọi con cháu) → `ctx.totalRows` của `formatPageInfo`; không phân trang theo nó. Client mode bỏ qua. Từ 0.57.2. |
| `layout` | `auto` \| `table` \| `cards` | `auto` | Dạng hiển thị (xem [Responsive](../guides/table-layout.md#9-responsive-bảng-thành-card-khi-chỗ-đặt-hẹp)). Từ 0.34.0. |
| `nowrap-header` | boolean | vắng | Mọi tiêu đề cột giữ **một dòng** (`white-space: nowrap`); nhãn dài làm cột rộng ra và bảng cuộn ngang. Cột lẻ tắt bằng `nowrapHeader: false`. Property `nowrapHeader`. Vắng = không đổi gì. Xem [tiêu đề một dòng](../guides/table-layout.md#td-table-ellipsis). |
| `card-below` | `sm` \| `md` \| `lg` | `md` | Ngưỡng bề rộng bảng (480 / 720 / 1024px) dưới đó `auto` thành card. Từ 0.34.0. |
| `selectable` | `multiple` \| `single` | vắng (tắt) | Chọn dòng ([mục 10](../guides/table-selection.md#td-table-selection)). Có attribute mà rỗng / giá trị lạ = `multiple`; `none` / `false` / `0` / `off` = tắt. Cần `row-key` / `rowKey`. Từ 0.37.0. |
| `row-key` | string | — | Tên trường khoá của dòng (hoặc property `rowKey`). Đổi → bỏ hết lựa chọn. Từ 0.37.0. |
| `max-selected` | number | — | Trần (số nguyên ≥ 1) cho thao tác **người dùng** ở `multiple`; sai → bỏ qua + cảnh báo. API không bị chặn. Từ 0.37.0. |
| `name` | string | — | Tên field form: gửi mỗi khoá đã chọn một mục. Từ 0.37.0. |
| `disabled` | boolean | vắng | Khoá ô tick (lựa chọn giữ, không gửi form). Trình duyệt còn chặn mọi cú bấm chuột trong bảng (control form bị khoá). Từ 0.37.0. |
| `controlled` | boolean | vắng | Chỉ với `server-mode`: bảng không tự áp đổi trang / sort — phát `request-change`, bật skeleton, chờ `setState()` ([mục 11](../guides/table-data.md#td-table-filters-url)). Thiếu `server-mode` → cảnh báo, bỏ qua. Từ 0.39.0. |
| `column-menu` | boolean | vắng | Nút "Cột" ở header mở menu ẩn / hiện cột ([mục 12](../guides/table-layout.md#td-table-column-menu)). Từ 0.39.0. |
| `min-visible` | number | `1` | Số cột đang hiện tối thiểu (≥ 1). Từ 0.39.0. |
| `tree` | boolean | vắng | Bảng cây ([mục 13](../guides/table-tree.md#td-table-tree)): dòng lồng nhau, `role="treegrid"`. Cần `row-key` / `rowKey`. Từ 0.57.0. |
| `children-key` | string | `children` | Trường mảng con (dữ liệu lồng). Từ 0.57.0. |
| `parent-key` | string | — | Dữ liệu phẳng: tên trường khoá cha (có thì bỏ qua `children-key`). Từ 0.57.0. |
| `tree-column` | string | cột `primary` | `key` của cột chứa thụt lề + nút mở / đóng. Từ 0.57.0. |
| `tree-lines` | boolean | vắng | Chỉ với `tree` ở dạng bảng: vẽ **đường nối** cha – con (trang trí) trong ô cây; màu `--td-table-tree-line`, rộng cố định 1px. Dạng card bỏ qua. Công thức: [Đường nối cây](../guides/table-tree.md#td-table-tree-lines). Từ 0.160.0. |
| `max-depth` | number | `16` | Số cấp tối đa mà `moveRow` được tạo ra (không cắt dữ liệu bạn đưa). Từ 0.57.0. |

Các attribute `title`, `heading-level`, `zebra`, `max-height`, `selectable`, `row-key`, `column-menu`, `tree`,
`children-key`, `parent-key`, `tree-column` khi đổi sẽ dựng lại cấu trúc bảng; `layout` /
`card-below` / `nowrap-header` chỉ đổi CSS (không render lại); mọi attribute khác cập nhật tại chỗ (focus được giữ).

<a id="td-table-properties"></a>
## Property & method

| Thành viên | Kiểu / chữ ký | Mô tả |
|---|---|---|
| `columns` | `Array<ColumnDef>` | Định nghĩa cột (bảng dưới). Giá trị không phải mảng → `[]`. Gán lại → dựng lại cấu trúc; nếu cột đang sort không còn `sortable` ở cùng vị trí thì sort bị bỏ. |
| `data` | `Array<object>` | Các hàng. Setter gọi `setData()`. |
| `cellPaddingClass` | `string` | `'px-0'`…`'px-6'` hoặc `''` để bỏ. |
| `zebra` | `boolean` | Getter trả trạng thái thực. `el.zebra = false` ghi `zebra="false"`; `true` xoá attribute (về mặc định bật). |
| `onSort` | `({ key, direction }) => void` | Xem [Hook](#hook--tuỳ-chọn). |
| `onPageChange` | `(page: number) => void` | Xem [Hook](#hook--tuỳ-chọn). |
| `onRowAction` | `({ id, row, rowIndex }) => void` | Gọi sau event `row-action` (cả hai chế độ). Từ 0.34.0. |
| `layout` | `'auto' \| 'table' \| 'cards'` | Phản chiếu attribute `layout` (giá trị lạ → `'auto'`; gán `'auto'` xoá attribute). |
| `cardBelow` | `'sm' \| 'md' \| 'lg'` | Phản chiếu attribute `card-below` (mặc định `'md'`). |
| `setData(data)` | `(Array) => void` | Thay dữ liệu. Client: về trang 1. Server: giữ trang. |
| `setPage(page)` | `(number) => void` | Chuyển trang (kẹp vào khoảng hợp lệ khi hiển thị). **Không** gọi `onPageChange`, không phát `page-change`. |
| `setLoading(bool)` | `(boolean) => void` | Bật/tắt attribute `loading`. |
| `getState()` | `() => { columns, data, page, perPage, sort: { key, direction }, filters, totalItems, requestId, selection: { mode, keys }, expandedKeys }` | Trạng thái hiện tại; `sort.key` là `key` gốc của cột. `selection` từ 0.37.0 (`mode`: `'none' \| 'multiple' \| 'single'`). 0.39.0: `filters` (đóng băng), `totalItems` (server: `total-items` hoặc `null`; client: số dòng — bảng cây: số **gốc**), `requestId` (của `request-change` mới nhất, 0 khi chưa có). 0.57.0: `expandedKeys`. |
| `setState(state)` | `({ page?, perPage?, sort?, filters?, data?, totalItems?, requestId?, expandedKeys? }) => boolean` | Áp một lần, im lặng; `requestId` cũ → bỏ qua, trả `false`; có `data` → tắt `loading`. Gọi được trước khi gắn vào trang ([mục 11](../guides/table-data.md#td-table-filters-url)). Từ 0.39.0. |
| `setFilters(filters, { resetPage })` | `(object, { resetPage?: boolean }) => void` | Phát `request-change` reason `filters` (trang 1 trừ khi `resetPage: false`); không `controlled` → bảng giữ `filters` + về trang đó. Từ 0.39.0. |
| `hiddenColumns` | `string[] \| null` | `key` các cột đang ẩn (get / set im lặng; `null` = theo `hidden` của cột). Từ 0.39.0. |
| `update(opts)` | `({ columns?, data?, page?, onSort?, onPageChange?, rowKey?, rowSelectable?, selectedKeys?, expandedKeys?, loadChildren?, rowHref? }) => void` | Gộp nhiều thay đổi một lần. `columns`/`data` không phải mảng bị bỏ qua (không throw). `data` theo quy tắc trang của `setData`, sau đó `page` (nếu có) được áp. `rowKey` áp trước (nó bỏ lựa chọn), rồi `selectedKeys` (0.37.0). `expandedKeys` / `loadChildren` từ 0.57.0. |
| `rowHref` | `(row, rowIndex) => string \| null` | Liên kết cả dòng, opt-in ([liên kết cả dòng](../guides/table-layout.md#td-table-row-link)). Gán lại → vẽ lại các dòng; không phải function → `null` + một cảnh báo. Từ 0.163.0. |
| `rowKey` | `string \| (row) => key` | Khoá của dòng ([mục 10](../guides/table-selection.md#td-table-selection)). Chuỗi = phản chiếu `row-key`. Từ 0.37.0. |
| `rowSelectable` | `(row) => boolean` | `false` / ném lỗi → dòng không chọn được bởi người dùng. Từ 0.37.0. |
| `selectedKeys` | `Array` | Khoá đã chọn (mọi trang, thứ tự chọn, kiểu gốc). Gán = thay toàn bộ (lọc khoá sai, bỏ trùng; `single` giữ cái cuối), **không** event. Từ 0.37.0. |
| `selectedRows` | `Array<object>` (chỉ đọc) | Dòng **đã biết** của các khoá đang chọn (thứ tự chọn); khoá chưa từng thấy bị bỏ qua. Từ 0.37.0. |
| `onSelectChange` | `(keys) => void` | Chạy trước `select-change` (ném → `console.error`, event vẫn phát). Từ 0.37.0. |
| `select(keys, { emit })` / `deselect(keys, { emit })` | `(key \| key[], { emit?: boolean }) => void` | Thêm / bớt khoá. Mặc định im lặng; `{ emit: true }` → hook + event `trigger: 'api'` + thông báo. **Không** áp `max-selected`. Từ 0.37.0. |
| `toggle(key, { emit })` | | Đảo một khoá. Từ 0.37.0. |
| `clearSelection({ emit })` | | Bỏ hết (mọi trang). Tên không phải `clear` để khỏi nhầm "xoá dữ liệu". Từ 0.37.0. |
| `isSelected(key)` | `(key) => boolean` | `1` và `"1"` là một. Từ 0.37.0. |
| `expandedKeys` | `Array` | Bảng cây: khoá đang mở (thứ tự cây, rồi khoá đang nhớ mà chưa hiện). Gán = thay, **im lặng**. Từ 0.57.0. |
| `expand(key)` / `collapse(key)` / `toggleExpanded(key)` | `(key) => void` | Mở / đóng một nhánh (nhánh tải chậm thì tải). Im lặng. Khoá chưa có → được nhớ. (Không tên `toggle`: `toggle` là API chọn dòng.) Từ 0.57.0. |
| `expandAll()` / `collapseAll()` | `() => void` | Mở mọi nhánh **đã tải** / đóng hết (và quên khoá đang nhớ). Im lặng. Từ 0.57.0. |
| `loadChildren` | `(row, { signal }) => Promise<Array> \| Array` | Con của nhánh tải chậm ([mục 13](../guides/table-tree.md#td-table-tree)). Từ 0.57.0. |
| `rowHasChildren` | `(row) => boolean` | Dòng chưa có con trong dữ liệu mà tải được (mặc định `row.hasChildren === true`). Từ 0.57.0. |
| `canDrop` | `({ key, row, parentKey, parentRow, index, level }) => boolean` | `moveRow` có được đặt dòng vào đó không; `false` / ném → từ chối. Từ 0.57.0. |
| `formatPageInfo` | `(ctx) => string` | Chữ thông tin phân trang của bảng này (hai thanh); khoá `ctx` và luật giá trị trả về: [mục 13](../guides/table-tree.md#td-table-tree). Gán trước khi upgrade được. Từ 0.57.2. |
| `moveRow(key, parentKey, index)` | `(key, key \| null, number) => boolean` | Chuyển dòng (cùng nhánh con) sang cha mới ở vị trí cuối `index` ([mục 13](../guides/table-tree.md#td-table-tree)). Im lặng. Từ 0.57.0. |
| `getTree()` | `() => Array<{ key, row, children: Array \| null }>` | Ảnh chụp cây theo thứ tự của bảng (`null` = nhánh tải chậm chưa tải). Từ 0.57.0. |
| `TdTable.labels` | static object | Chuỗi hiển thị, site ghi đè được (xem dưới). |

### `ColumnDef`

| Khoá | Kiểu | Mặc định | Mô tả |
|---|---|---|---|
| `key` | string \| number | — | Khoá lấy giá trị `row[key]`. Có thể trùng, là số (kể cả `0`) hoặc thiếu: cột được xác định theo **vị trí (index)**, không theo `key`. |
| `label` | string | `''` | Tiêu đề cột, luôn được escape. |
| `sortable` | boolean | `false` | Tiêu đề thành nút sort. |
| `width` | CSS dimension | — | Chỉ áp làm độ rộng khi `widthType: 'fixed'`. |
| `widthType` | `'fixed'` \| `'flexible'` | `'flexible'` | Xem [cột rộng cố định](../guides/table-layout.md#td-table-ellipsis). Mọi cột `'fixed'` → `table-layout: fixed`. |
| `minWidth` / `maxWidth` | CSS dimension | — | Chỉ áp khi flexible. |
| `align` | `'left'` \| `'center'` \| `'right'` \| `'justify'` | — | `text-align` cho cả `th` và `td` của cột. Giá trị khác bị bỏ. |
| `ellipsis` | boolean | `false` | Một dòng, cắt `…` ở `maxWidth` hoặc `--td-table-ellipsis-max`, toàn văn trong `title`. |
| `nowrap` | boolean | `true` nếu `align: 'right'`, còn lại `false` | Giá trị không xuống dòng (class `td-table__cell--nowrap`). Từ 0.34.0. |
| `nowrapHeader` | boolean | không đặt (theo `nowrap-header` của bảng; vắng thì tiêu đề xuống dòng như cũ) | Tiêu đề của cột này: `true` = một dòng (class `td-table__th--nowrap`), `false` = vẫn xuống dòng dù bảng có `nowrap-header` (class `td-table__th--wrap`). Xem [tiêu đề một dòng](../guides/table-layout.md#td-table-ellipsis). |
| `card` | `'lead'` \| `'primary'` \| `'secondary'` \| `'meta'` \| `'actions'` \| `false` | cột đầu `primary` (hoặc `lead` khi cột khác khai báo `primary` — 0.36.1), cột có `actions` → `actions`, còn lại `secondary` | Vai trò trên card (xem [card khi hẹp](../guides/table-layout.md#td-table-cards)). Từ 0.34.0; `lead` từ 0.36.1. |
| `actions` | `Array<{ id, label, icon?, variant?, hidden?, disabled? }>` | — | Nút thao tác theo hàng (xem [nút theo hàng](../guides/table-layout.md#td-table-actions)). Từ 0.34.0. |
| `render` | `(row, rowIdxInPage, ctx?) => Node \| string \| any` | — | Ô tuỳ biến (xem [ô tuỳ biến](../guides/table-layout.md#td-table-render)). Nội dung được **nối sau** nhãn card của ô. 0.57.0, bảng cây: tham số 3 `ctx = { level, parentKey, hasChildren, expanded }` (lúc vẽ dòng đó); ở bảng cây dùng `row`, đừng dựa vào `rowIdxInPage` (vị trí đổi khi mở / đóng nhánh phía trên). |
| `hideable` | boolean | `true` (`false` cho cột `primary`, cột `actions` và cột cây của [bảng cây](../guides/table-tree.md)) | Cho phép ẩn cột (menu "Cột", `hiddenColumns`). Cần `key` duy nhất khác rỗng. Từ 0.39.0. |
| `hidden` | boolean | `false` | Ẩn lúc đầu (và khi "Khôi phục mặc định" / `hiddenColumns = null`). Từ 0.39.0. |
| `stickyMax` | number `(0, 1]` | `0.5` | Chỉ trên cột ghim: phần tối đa của khung cuộn mà cột được chiếm khi vẫn ghim; rộng hơn thì cột cuộn như thường. Từ 0.125.0. |
| `stickyMinFrame` | number (px, `> 0`) | tắt | Chỉ trên cột ghim: khi khung cuộn **hẹp hơn** giá trị này (đo theo khung thật, không theo viewport) cột không ghim, đi cùng đường bỏ ghim của `stickyMax`. Không đặt = hành vi cũ; giá trị sai → bỏ qua + một cảnh báo. Xem [ghim theo bề rộng khung](../guides/table-layout.md#td-table-sticky-end). |
| `rowLink` | boolean | `false` | Ô của cột này chứa link cả dòng khi có `rowHref` ([liên kết cả dòng](../guides/table-layout.md#td-table-row-link)); không cột nào đặt → cột đầu đang hiện. Cột `actions` bỏ qua. Từ 0.163.0. |
| `sticky` | `'end'` | — | Ghim cột vào mép cuối khung cuộn ngang. Chỉ có hiệu lực trên cột **cuối cùng**; `'start'`, giá trị khác hoặc cột không cuối bị bỏ qua + một cảnh báo. Xem [ghim cột cuối](../guides/table-layout.md#td-table-sticky-end). Từ 0.123.0. |

"CSS dimension" = số kèm đơn vị tuỳ chọn trong `px`, `em`, `rem`, `%`, `vh`, `vw`, `ch`, `fr` (ví dụ `120px`, `20%`,
`12rem`). Giá trị khác (có `calc()`, `;`…) bị bỏ qua. Mọi style cột được áp bằng CSSOM, không có `style="…"`.

### `TdTable.labels`

```js
import { TdTable } from '@dazzxq/td-components';
Object.assign(TdTable.labels, {
  emptyTitle: 'No data',
  emptyText: 'Nothing to show yet.',
  selectRow: 'Select {label}',
  // … đủ khoá và mặc định tiếng Việt: bảng bên dưới
});
```

| Khoá | Mặc định | Dùng ở |
|---|---|---|
| `table` | `Bảng dữ liệu` | Tên bảng khi không có `title` / `aria-label` |
| `loading` | `Đang tải dữ liệu…` | Thông báo `role="status"` khi loading |
| `paginationTop` | `Phân trang (trên)` | `aria-label` của phân trang trên |
| `paginationBottom` | `Phân trang (dưới)` | `aria-label` của phân trang dưới |
| `itemLabel` | `mục` | `item-label` của hai phân trang ("Hiển thị 1-10 / 47 mục") |
| `emptyTitle` | `Không có dữ liệu` | Tiêu đề rỗng khi không có `empty-title` |
| `emptyText` | `''` | Nội dung rỗng khi không có `empty-text`. 0.163.0: mặc định rỗng = chỉ hiện tiêu đề (trước đó "Chưa có dữ liệu để hiển thị."); đặt chuỗi để hiện lại |
| `actions` | `Thao tác` | Nhãn nút mở menu thao tác ở dạng card (khi > 2 action) |
| `selectRow` | `Chọn {label}` | Tên ô tick mỗi dòng; `{label}` = chữ của ô `primary` (bỏ nhãn card, gọn khoảng trắng, ≤ 80 ký tự), không có thì `rowFallback` (0.37.0) |
| `rowFallback` | `dòng {n}` | Tên dòng khi ô `primary` rỗng (`{n}` = vị trí trong trang) (0.37.0) |
| `selectAll` | `Chọn tất cả trên trang` | Ô chọn cả trang (ẩn kiểu sr-only ở dạng bảng, hiện ở chip card) (0.37.0) |
| `selectColumn` | `Chọn` | Tên cột chọn ở `single` (chỉ cho trình đọc màn hình) (0.37.0) |
| `selectedCount` | `Đã chọn {n} dòng` | Thông báo sau thao tác (`multiple`) (0.37.0) |
| `selectedRow` / `deselected` | `Đã chọn {label}` / `Đã bỏ chọn` | Thông báo sau thao tác (`single`) (0.37.0) |
| `columns` | `Cột` | Nhãn nút `column-menu` (0.39.0) |
| `columnsReset` | `Khôi phục mặc định` | Mục cuối của menu cột (0.39.0) |
| `columnsMin` | `Cần ít nhất {n} cột` | Gợi ý trên mục bị khoá bởi `min-visible` (0.39.0) |
| `selectLimit` | `Tối đa {max} dòng` | Thông báo khi chạm `max-selected` (0.37.0) |
| `expandRow` / `collapseRow` | `Mở {label}` / `Thu gọn {label}` | Tên nút mở / đóng của bảng cây (`{label}` như `selectRow`) (0.57.0) |
| `treeLoading` | `Đang tải…` | Dòng trạng thái khi nhánh tải chậm > 400 ms (0.57.0) |
| `treeLoadError` / `treeRetry` | `Không tải được các dòng con` / `Thử lại` | Dòng lỗi + nút thử lại (0.57.0) |
| `treeLoadingRow` / `treeLoaded` / `treeLoadErrorRow` / `treeRetrying` | `Đang tải các dòng con của {label}…` / `Đã tải {n} dòng con của {label}` / `Không tải được các dòng con của {label}` / `Đang tải lại…` | Thông báo `role="status"` của tải chậm (0.57.0) |
| `treeItemLabel` | `nhóm` | `item-label` của hai phân trang ở bảng cây (danh từ của **gốc**) (0.57.2) |
| `rowLink` | `Mở dòng {n}` | Tên link cả dòng khi ô link không có chữ (`{n}` = vị trí trong trang) (0.163.0) |
| `treePageInfo` | `{info} · {rows} dòng` | Chữ thông tin phân trang của bảng cây: `{info}` = chữ của `td-pagination`, `{rows}` = số dòng đang hiện trên trang (0.57.2) |

Đổi `labels` trước khi bảng render (ngay sau import). Các nhãn bên trong `td-pagination` ("Trang trước", "Trang N",
"Hiển thị …") đổi qua `TdPagination.labels`, xem [pagination.md](pagination.md#tdpaginationlabels).

<a id="td-table-events"></a>
## Event

| Event | detail | Khi nào | bubbles? |
|---|---|---|---|
| `sort-change` | `{ key, direction }` — `direction` là `'asc'`, `'desc'` hoặc `null`; `key` là `null` khi bỏ sort | Người dùng bấm nút sort (cả hai chế độ). Phát **trước** `onSort`. | có (composed) |
| `page-change` | `{ page }` | Người dùng đổi trang ở một trong hai `td-pagination` bên trong. Event này phát từ `td-pagination` và nổi bọt qua host, nên nghe trên `td-table` được; `e.target` là phần tử `td-pagination`. | có (composed) |
| `select-change` | `{ keys, added, removed, trigger }` — `keys` = toàn bộ lựa chọn (mọi trang, thứ tự chọn, kiểu gốc); `trigger`: `toggle` \| `range` \| `page` \| `reset` \| `api` | Người dùng đổi lựa chọn (bấm, Space, Shift dải, ô header), `form.reset()`, hoặc API với `{ emit: true }`. **Không** phát khi gán `selectedKeys`, `select()` mặc định, đổi `data` / trang / sort / `selectable` / `rowKey`. Sau `onSelectChange`. Cùng tên với `td-media-grid`. Từ 0.37.0. | có (composed) |
| `select-limit` | `{ max }` | Một thao tác **người dùng** dừng ở `max-selected` (không bao giờ từ API). Từ 0.37.0. | có (composed) |
| `request-change` | `{ state: { page, perPage, sort: { key, direction }, filters }, reason: 'page' \| 'sort' \| 'filters', requestId }` — `state` đóng băng | Người dùng đổi trang / sort (mọi chế độ) hoặc `setFilters()`. Sau `sort-change` / `page-change`, trước `onSort` / `onPageChange` ([mục 11](../guides/table-data.md#td-table-filters-url)). Từ 0.39.0. | có (composed) |
| `columns-change` | `{ hidden: string[], reason: 'toggle' \| 'reset' }` | Người dùng bật / tắt cột hoặc "Khôi phục mặc định" trong menu "Cột". **Không** phát khi gán `hiddenColumns`. Từ 0.39.0. | có (composed) |
| `row-action` | `{ id, row, rowIndex }` — `id` của action, `row` là chính object hàng trong `data`, `rowIndex` là chỉ số hàng **trong trang hiện tại** (như tham số thứ hai của `render`; bảng cây: vị trí **lúc bấm** trong các dòng đang hiện) | Người dùng bấm một nút action (dạng bảng) hoặc chọn một mục trong menu "Thao tác" (dạng card). Phát **trước** `onRowAction`. Từ 0.34.0. 0.57.0: menu "Thao tác" đọc dòng **lúc mở** và kiểm lại **lúc chọn** — dòng đã rời bảng (trang đổi, `data` mới, nhánh đóng) → không phát. | có (composed) |
| `row-link` | `{ id, row, rowIndex, href }` — `id` = khoá dòng (`rowKey` / `row-key`, cùng luật kiểm như chọn dòng; `null` khi không có khoá), `rowIndex` như `row-action`, `href` = giá trị đã kiểm | Người dùng bấm link cả dòng bằng chuột trái không phím bổ trợ, hoặc Enter trên link. **Huỷ được**: `preventDefault()` → không điều hướng. Từ 0.163.0. | có (composed, cancelable) |
| `expanded-change` | `{ key, row, expanded }` | **Người dùng** mở / đóng một dòng của bảng cây (chuột, chạm, →, ←, `*`). **Không** phát với API (`expand`, `expandedKeys`…). Cùng tên với `td-tree`. Từ 0.57.0. | có (composed) |
| `load-error` | `{ key, row, error }` | `loadChildren` ném / từ chối / trả không phải mảng. Cùng tên với `td-tree`. Từ 0.57.0. | có (composed) |

```js
table.addEventListener('sort-change', (e) => console.log(e.detail)); // { key: 'name', direction: 'asc' }
table.addEventListener('page-change', (e) => console.log(e.detail.page));
```

<a id="td-table-hooks"></a>
## Hook & tuỳ chọn

| Hook | Chữ ký | Được gọi khi |
|---|---|---|
| `onSort` | `({ key, direction }) => void` | **Chỉ trong `server-mode`**, sau mỗi lần đổi sort (sau event `sort-change`). Ở chế độ client bảng tự sort và **không** gọi `onSort`; muốn biết sort đổi thì nghe `sort-change`. |
| `onPageChange` | `(page) => void` | **Chỉ trong `server-mode`**, khi người dùng đổi trang. Bảng đồng bộ số trang cho thanh còn lại rồi chờ bạn gán `data` mới. Ở chế độ client, nghe event `page-change`. |
| `onRowAction` | `({ id, row, rowIndex }) => void` | Mọi chế độ, sau event `row-action`. |
| `formatPageInfo` | `(ctx) => string` | Mỗi lần chữ thông tin phân trang được dựng (đổi trang, `data`, mở / đóng nhánh…). **Khác các hook trên:** giá trị trả về được dùng (làm text). Khoá `ctx` và luật giá trị trả về: [mục 13](../guides/table-tree.md#td-table-tree). Từ 0.57.2. |

Gán giá trị không phải function → hook bị xoá (`null`). Giá trị trả về bị bỏ qua. Hook ném lỗi → lỗi được ghi
`console.error`, bảng vẫn giữ trạng thái đúng (sort đã đổi, hai thanh phân trang đồng bộ) (từ 0.16.0). Cũng có thể đặt
cả hai qua `update({ onSort, onPageChange })`.

<a id="td-table-css"></a>
## Tuỳ biến giao diện

Token (khai báo trong `@layer td.tokens`, override bằng CSS không layer của site):

| Token | Mặc định | Tác dụng |
|---|---|---|
| `--td-table-bg` | `var(--td-color-surface)` | Nền thẻ bảng |
| `--td-table-fg` | `var(--td-color-text)` | Màu chữ |
| `--td-table-border` | `var(--td-color-border)` | Viền thẻ, viền header/footer |
| `--td-table-radius` | `var(--td-radius-lg)` | Bo góc thẻ |
| `--td-table-shadow` | `var(--td-shadow-1)` | Bóng thẻ |
| `--td-table-head-bg` | `var(--td-color-surface-muted)` | Nền hàng tiêu đề |
| `--td-table-head-fg` | `var(--td-color-text-muted)` | Chữ tiêu đề cột |
| `--td-table-head-sticky-bg` | `var(--td-color-surface-muted)` | Nền tiêu đề khi sticky (cố ý đặc) |
| `--td-table-sticky-col-bg` | `var(--td-table-bg)` | Nền đặc của ô thân cột ghim (`sticky: 'end'`, 0.123.0); phủ thêm màu zebra / hover / chọn của dòng |
| `--td-table-sort-icon` | `var(--td-color-text-subtle)` | Màu icon sort khi cột chưa sort |
| `--td-table-row-border` | `var(--td-color-border)` | Đường kẻ giữa các hàng |
| `--td-table-row-hover` | `var(--td-color-hover)` | Nền hàng khi hover / focus-within |
| `--td-table-zebra` | `rgb(0 0 0 / 2%)` (dark: `rgb(255 255 255 / 3%)`) | Nền hàng chẵn khi zebra |
| `--td-table-cell-px` | `1.5rem` | Padding ngang ô |
| `--td-table-cell-py` | `1rem` | Padding dọc ô dữ liệu |
| `--td-table-cell-overflow-wrap` | không khai báo (ô giữ `overflow-wrap` thừa hưởng, thường `normal`) | Opt-in (0.157.0): kiểu ngắt chữ liền không dấu cách trong ô dữ liệu và mọi phần tử con không tự đặt `overflow-wrap`. Đặt `anywhere` để mã / URL dài không làm cột rộng ra. Xem [công thức](#td-table-cell-wrap) |
| `--td-table-head-py` | `0.75rem` | Padding dọc ô tiêu đề |
| `--td-table-skeleton` | `var(--td-skeleton-bg)` | Màu thanh skeleton |
| `--td-table-sheen` | `var(--td-skeleton-shine)` | Vệt sáng shimmer |
| `--td-table-ellipsis-max` | `18rem` | Bề rộng tối đa nội dung ô `ellipsis` (khi cột không có `maxWidth`) |
| `--td-table-edge-shadow` | `rgb(0 0 0 / 14%)` (dark: `/ 55%`) | Bóng mép khi bảng cuộn ngang |
| `--td-table-card-bg` | `var(--td-table-bg)` | Nền card (dạng card) |
| `--td-table-card-border` | `var(--td-table-border)` | Viền card + viền chip sort |
| `--td-table-card-radius` | `var(--td-radius-md)` | Bo góc card |
| `--td-table-card-gap` | `var(--td-space-xs)` | Khoảng cách giữa các card và quanh danh sách card (0.36.1: trước là `--td-space-sm`) |
| `--td-table-card-px` / `--td-table-card-py` | `var(--td-space-sm)` / `var(--td-space-xs)` | Padding trong card (0.36.1: trước là `md` / `sm`) |
| `--td-table-card-cell-py` | `2px` | Padding dọc của mỗi ô trên card (0.36.1) |
| `--td-table-card-pair-min` | `0px` | Bề rộng tối thiểu một cặp `secondary` (0 = theo nội dung; `100%` = một cặp mỗi dòng như trước 0.36.1) (0.36.1) |
| `--td-table-label-fg` | `var(--td-color-text-muted)` | Nhãn "nhãn:", dòng meta và `lead` trên card |
| `--td-table-select-w` | `3rem` | Bề rộng cột chọn (0.37.0) |
| `--td-table-check-border` | `var(--td-checkbox-border)` | 0.41.0: viền lúc nghỉ của ô chọn dòng = viền checkbox chung (sửa hồi quy 0.37: viền từng bị vẽ `--td-color-border`, 1.27:1 trên trắng) |
| `--td-table-row-selected` | accent 8 % (`color-mix`; fallback `rgb(37 99 235 / 8%)`) | Nền dòng / card đã chọn; hover chồng `--td-table-row-hover` lên (0.37.0) |
| `--td-table-card-selected-border` | `var(--td-accent)` | Viền card đã chọn (≥ 3:1 với nền trang — contrast gate) (0.37.0) |
| `--td-table-tree-indent` | `1.25rem` | Thụt lề mỗi cấp của ô cây (dạng bảng) (0.57.0) |
| `--td-table-tree-toggle-size` | `1.5rem` | Nút mở / đóng + khoảng trống của dòng lá (44px với con trỏ thô) (0.57.0) |
| `--td-table-tree-card-indent` | `0.75rem` | Thụt mỗi cấp của card con (0.57.0) |
| `--td-table-tree-card-levels` | `3` | Card sâu hơn số cấp này không thụt thêm (0.57.0) |
| `--td-table-tree-guide` / `--td-table-tree-line` | `var(--td-color-border-strong)` / `var(--td-table-tree-guide)` | Vạch dẫn ở mép đầu card con (0.57.0) / màu đường nối của `tree-lines` — cố định 1px, `forced-colors`: `CanvasText` (0.160.0). Cả hai trang trí (cấp nằm ở `aria-level`) |

Từ 0.27.0, hàng skeleton của bảng dùng chung token với class [`.td-skeleton`](loading.md#skeleton-khối-giữ-chỗ-thuần-css):
`--td-table-skeleton` / `--td-table-sheen` mặc định trỏ vào `--td-skeleton-bg` / `--td-skeleton-shine`, còn bo góc và chu
kỳ lướt đọc thẳng `--td-skeleton-radius` / `--td-skeleton-dur`. Đổi `--td-skeleton-*` trên `:root` là bảng và skeleton
của site khớp nhau; ghi đè `--td-table-skeleton` / `--td-table-sheen` vẫn chỉ đổi riêng bảng. Markup không đổi.

`--td-table-max-h` do JS đặt (CSSOM) từ attribute `max-height`; `--td-table-tree-level` (0 cho gốc) do JS đặt trên mỗi
`tr` của bảng cây; không đặt tay.

```css
/* CSS của site — không bọc trong @layer để thắng td.tokens */
:root {
  --td-table-cell-py: 0.625rem;     /* bảng gọn hơn */
  --td-table-radius: 8px;
}
#orders { --td-table-zebra: transparent; } /* chỉ bảng này */
```

<a id="td-table-cell-wrap"></a>
**Chữ dài liền không dấu cách làm cột rộng ra (0.157.0, opt-in).** Một mã đơn / URL dài trong ô đặt min-content của cột, nên cột (và cả bảng, rồi khung cuộn ngang) rộng theo. Đặt `--td-table-cell-overflow-wrap: anywhere` — `anywhere` cũng hạ min-content, nên chuỗi dài xuống dòng thay vì đẩy cột:

```css
/* mọi bảng của site */
:root { --td-table-cell-overflow-wrap: anywhere; }
/* hoặc chỉ một bảng */
#orders { --td-table-cell-overflow-wrap: anywhere; }
```

- Không đặt token = không đổi gì: khai báo của kit tự rút khỏi cascade (`revert-layer`), ô vẫn dùng `overflow-wrap` thừa hưởng hoặc rule của site ở layer thấp hơn (kể cả khi trang đặt `overflow-wrap` trên `body`).
- Áp lên ô dữ liệu `td.td-table__cell` và mọi phần tử con **không tự đặt** `overflow-wrap` (`span`, `a`, `code`, nội dung `render`…). Ô tiêu đề không bị đổi.
- Thành phần kit tự đặt giá trị riêng thì giữ giá trị đó: ví dụ nút `td-button` luôn là `break-word` (để hàng nút flex không co min-content). Muốn đổi, đổi ở chính thành phần.
- Dạng card (`layout="cards"`) vốn đã `overflow-wrap: anywhere` cho mọi ô; rule của card thắng token nên không đổi.
- Không dùng cho ô `ellipsis` / `nowrap` (chúng không xuống dòng).

Bảng hẹp tự thành card (xem [Responsive](../guides/table-layout.md#9-responsive-bảng-thành-card-khi-chỗ-đặt-hẹp)) — không cần CSS ẩn
cột theo viewport như trước. Muốn bỏ một cột khỏi card thì đặt `card: false` trong `ColumnDef`. Vẫn nhắm được từng
cột bằng `data-col-key` (có trên mọi `th`/`td`) và vai trò bằng `data-card`, ví dụ:

```css
#orders td[data-card="meta"] { font-style: italic; }
```

<a id="td-table-dom"></a>
## Cấu trúc DOM & class

Cấu trúc được render **một lần**; dữ liệu, sort, trang, loading và số đếm được cập nhật tại chỗ.

```html
<td-table [layout="auto|table|cards"] [card-below="sm|md|lg"]>
  <div class="td-table td-table--zebra [td-table--fixed] [td-table--scroll-y] [td-table--sticky-end]" data-state="ready|loading|empty">
    <div class="td-table__header" [hidden]>
      <h3 class="td-table__title" id="{host-id}-title">…</h3>
      <!-- 0.39.0, chỉ khi column-menu: nút mở TdMenu (mục checkbox mỗi cột ẩn được + "Khôi phục mặc định") -->
      [<button type="button" class="td-btn td-btn--ghost td-btn--sm td-table__columns" aria-haspopup="menu" aria-expanded="false|true">
        <span class="td-table__columns-icon" data-td-icon="columns" aria-hidden="true"><svg…></span>
        <span class="td-table__columns-label">Cột</span></button>]
      <div class="td-table__pagination" [hidden]><td-pagination quiet aria-label="Phân trang (trên)"></td-pagination></div>
    </div>
    <div class="td-table__scroll" [tabindex="0" role="region" aria-labelledby|aria-label]>
      <table class="td-table__table" role="table" aria-labelledby="{host-id}-title" | aria-label="…" [aria-busy="true"]>
        <thead class="td-table__head" role="rowgroup"><tr role="row">
          <!-- 0.37.0, chỉ khi selectable + rowKey: cột chọn (không data-col; cột dữ liệu giữ 0..n−1) -->
          [<th class="td-table__th td-table__th--select td-table__th--select-all" role="columnheader" scope="col" data-card="select">
            <button type="button" class="td-table__select-all" role="checkbox" aria-checked="false|true|mixed" [disabled]>
              <span class="td-check td-check--md" aria-hidden="true">…</span>
              <span class="td-table__select-all-label">Chọn tất cả trên trang</span>
            </button></th>]  <!-- single: th.td-table__th--select > span.td-sr-only "Chọn" -->
          <th class="td-table__th [td-table__th--sortable] [td-table__th--nowrap|td-table__th--wrap]" role="columnheader" scope="col" data-col="0" data-col-key="name"
              data-card="lead|primary|secondary|meta|actions|false" [aria-sort="ascending|descending"] [hidden]>  <!-- hidden: cột ẩn (0.39.0) -->
            <button type="button" class="td-table__sort" data-sort-col="0">
              <span class="td-table__sort-label">Tên</span>
              <span class="td-table__sort-icon" aria-hidden="true" data-sort-icon="sort"><svg width="14" height="14" class="td-icon" data-icon="sort" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m7 15 5 5 5-5"/><path d="m7 9 5-5 5 5"/></svg></span>  <!-- up / down khi đang sort -->
            </button>
          </th>
        </tr></thead>
        <tbody class="td-table__body" role="rowgroup">
          <tr class="td-table__row" role="row" data-row-idx="0" [data-selected]>
            [<td class="td-table__cell td-table__cell--select td-table__card-select" role="cell" data-card="select">
              <button type="button" class="td-table__select" role="checkbox" aria-checked="true|false" aria-label="Chọn …" [disabled]>
                <span class="td-check td-check--md" aria-hidden="true">…</span></button></td>]
            <td class="td-table__cell [td-table__cell--ellipsis] [td-table__cell--nowrap] [td-table__cell--px-N]"
                role="cell" data-col="0" data-col-key="name" data-card="primary">
              <span class="td-table__cell-label" aria-hidden="true">Tên</span>…giá trị…
            </td>
            <td class="td-table__cell td-table__cell--actions" role="cell" data-col="3" data-col-key="act" data-card="actions">
              <span class="td-table__cell-label" aria-hidden="true">Thao tác</span>
              <div class="td-table__actions [td-table__actions--menu]">
                <!-- td-table__action--icon (0.36.1): action có icon hợp lệ → chỉ icon ở dạng card -->
                <button type="button" class="td-btn td-btn--sm td-btn--secondary td-table__action [td-table__action--icon]" data-action-idx="0" [disabled]>
                  [<span class="td-table__action-icon" data-td-icon="pencil" aria-hidden="true"><svg…></span>]
                  <span class="td-table__action-label">Sửa</span>
                </button>
                <!-- chỉ khi > 2 action hiện: nút menu, chỉ hiện ở dạng card -->
                <button type="button" class="td-btn td-btn--sm td-btn--secondary td-table__actions-menu td-table__action--icon" aria-haspopup="menu" aria-expanded="false">…Thao tác</button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <div class="td-table__footer" [hidden]>
      <!-- 0.59.0 hide-single-page: thanh dưới nhận [hide-single-page]; một trang → thanh trên [hidden] -->
      <div class="td-table__pagination td-table__pagination--bottom"><td-pagination aria-label="Phân trang (dưới)" [hide-single-page]></td-pagination></div>
    </div>
    <p class="td-sr-only" role="status"></p>
  </div>
</td-table>
```

- Modifier của khối: `td-table--zebra`, `td-table--fixed` (table-layout fixed — chỉ khi mọi cột fixed), `td-table--scroll-y` (có `max-height`).
- `role` tường minh trên `table` / `thead` / `tbody` / `tr` / `th` / `td` (từ 0.34.0): dạng card đổi `display` của
  phần tử bảng, mà WebKit / Chromium bỏ ngữ nghĩa bảng khi đó — role giữ cây `table > rowgroup > row > columnheader /
  cell` ở cả hai dạng.
- `span.td-table__cell-label` (nhãn cột, `aria-hidden`) nằm đầu **mọi ô dữ liệu**, chỉ hiện ở dạng card. Vì vậy
  `td.textContent` gồm cả nhãn; đọc giá trị thì lấy nội dung trừ `.td-table__cell-label` (hoặc đọc từ `data`).
- Trạng thái: `data-state` trên `.td-table`, `aria-busy` trên `table`, `aria-sort` trên `th`, `[hidden]` trên các khung.
- Chọn dòng (0.37.0): trạng thái nằm ở `aria-checked` của nút (mark `.td-check` dùng chung đọc từ đó — ADR 0017);
  `tr[data-selected]` **chỉ để CSS** (không `aria-selected`: ARIA không có nghĩa đó trong `table`). Hàng skeleton có ô
  chọn trống; hàng rỗng `colspan` = số cột + 1.
- Ẩn cột (0.39.0): thuộc tính `hidden` trên `th` / `td` / ô skeleton có `data-col` của cột đó (không bao giờ trên cột
  chọn); hàng rỗng `colspan` = số cột **đang hiện** (+ 1 khi có cột chọn). Đổi tại chỗ, không render lại.
- Hàng skeleton: `tr.td-table__row.td-table__row--skeleton[aria-hidden="true"]` > `td > span.td-table__skeleton`.
- **Bảng cây (0.57.0)**: `.td-table.td-table--tree` > `table[role="treegrid"]`; mỗi dòng
  `tr.td-table__row[role="row"][data-row-idx][aria-level][aria-setsize][aria-posinset][aria-expanded (chỉ dòng có con)]
  [aria-busy (đang tải con)][tabindex="0|-1"]` (CSSOM `--td-table-tree-level`); ô `td[role="gridcell"]`; ô cây
  `td.td-table__cell--tree > span.td-table__cell-label + button.td-table__tree-toggle[type="button"][tabindex="-1"]
  [aria-label="Mở …|Thu gọn …"] > span.td-table__tree-icon` (lá: `span.td-table__tree-spacer[aria-hidden]`) + giá trị.
  Dòng trạng thái tải chậm: `tr.td-table__row.td-table__row--tree-status[role="row"][aria-level="n+1"][aria-setsize="1"]
  [aria-posinset="1"] > td.td-table__tree-status[role="gridcell"][colspan][data-state="loading|error"] >
  span.td-table__tree-status-text [+ button.td-btn.td-btn--sm.td-btn--secondary.td-table__tree-retry]` (không
  `data-row-idx`). Dòng đang đóng **không** có trong DOM. Khoá không in ra DOM.
- Hàng rỗng: `tr.td-table__empty-row > td.td-table__empty[colspan] > td-empty-state`.
- Ô ellipsis: `td.td-table__cell--ellipsis > span.td-table__cell-label + div.td-table__truncate[title]`.
- Liên kết cả dòng (0.163.0, chỉ khi có `rowHref` và URL hợp lệ): `tr.td-table__row.td-table__row--link`; ô link `td > a.td-table__row-link[href][aria-labelledby="td-table-rl-{n}"|aria-label]` (rỗng, con đầu) + nhãn card + giá trị trong `span.td-table__row-link-text#td-table-rl-{n}` (ô ellipsis: `div.td-table__truncate` mang id; ô `render`: kết quả `render` nằm trong span đó). Trợ năng, bảo mật, cảm ứng: [liên kết cả dòng](../guides/table-layout.md#td-table-row-link).
- Id tiêu đề: `{id của host}-title`, host không có id thì `td-table-{n}-title`.
- Markup chuẩn là khối ở trên (bảng luôn do JS render từ `columns` / `data`; không có helper PHP). Fixture
  `test/contracts/table.html` trong repo kit chỉ dùng cho test (không nằm trong gói npm).

<a id="td-table-a11y"></a>
**Class chỉ dùng làm hook JS (0.150.0):** `td-table__cell--actions`, `td-table__cell--px`, `td-table__columns-label`, `td-table__pagination--bottom`, `td-table__row--tree-status`, `td-table__sort-label`, `td-table__tree-status-text`. JS gắn các class này; chúng cố ý không có rule trong `td.css` (phần tử được style bằng class khác, là giá trị mặc định, hoặc không cần style) nên không có trong `td-classes.json`. Xem [Tên class › Hook JS](../guides/class-names.md#class-names-js-hooks).

## Bàn phím & trợ năng

- Nút sort là `<button>` thật: Tab tới, Enter/Space để sort. Sau khi sort, **focus ở lại đúng nút** vừa bấm (`thead`
  không bị dựng lại). Cột đang sort có `aria-sort` trên `th`.
- Đổi trang cũng giữ focus trên nút trang; nếu phân trang bị ẩn tạm (loading) rồi hiện lại, focus trả về nút trang
  hiện tại.
- Chỉ phân trang **dưới** có vùng `aria-live`; phân trang trên là `quiet`, nên mỗi lần đổi trang chỉ được đọc một lần.
  0.59.0 `hide-single-page`: thanh dưới (live region) không bao giờ bị ẩn hẳn — một trang chỉ ẩn phần nút của nó.
- Khi bảng rộng/cao hơn khung, `.td-table__scroll` thành `role="region"` có tên và `tabindex="0"` để người dùng bàn
  phím cuộn được (WCAG 2.1.1); hết tràn thì bỏ các attribute đó. Theo dõi bằng `ResizeObserver`.
- Tên bảng: `title` → `aria-labelledby`; không có thì `aria-label` của host; không có nữa thì `TdTable.labels.table`.
- Dạng card (0.34.0): bảng vẫn đọc như bảng (role tường minh), nhãn trên card `aria-hidden` nên không đọc trùng (ô
  được đặt tên qua `columnheader`). Thanh sắp xếp dùng chính các nút sort của `thead`.
- Menu "Thao tác" là APG menu button (`aria-haspopup="menu"`, `aria-expanded`): Enter / Space / ↓ mở và focus mục đầu,
  ↑ mở và focus mục cuối, Esc đóng và trả focus về nút. Mục bị `disabled(row)` có `aria-disabled` (focus được, không chọn được).
- Loading: `aria-busy="true"` + một thông báo trạng thái; skeleton `aria-hidden`.
- **Bảng cây (0.57.0)** — `tree` → `role="treegrid"` (chỉ bảng cây; bảng phẳng vẫn `table` — ADR 0030): dòng có
  `aria-level` / `aria-setsize` / `aria-posinset` (gốc khi có phân trang: vị trí toàn cục, tổng số gốc), `aria-expanded`
  trên dòng có con. Focus **theo dòng** (roving tabindex, một điểm Tab cho thân bảng) — phím: [mục 13](../guides/table-tree.md#td-table-tree). Nút mở / đóng là
  `button` thật có tên (người dùng VoiceOver / TalkBack chạm đúp vào nó), không là điểm Tab. Không `aria-selected` (chọn
  qua ô tick như bảng phẳng). Dòng "Đang tải…" / lỗi là một dòng của cây (↓ / → từ cha tới được, Tab tới "Thử lại").
- **Chọn dòng (0.37.0)** — vẫn là `role="table"` (bảng phẳng), **không** chuyển sang `grid`: grid buộc mô hình phím theo ô (mũi tên
  giữa ô, Enter / F2 vào nội dung) xung đột với link / nút / `render` tự do trong ô và với dạng card. Mỗi dòng **một**
  `button[role="checkbox"]` có tên ("Chọn {tên dòng}"), một điểm Tab mỗi dòng (như cột thao tác), không roving. Space
  bật / tắt, Shift+Space chọn dải, Enter không làm gì, mũi tên không làm gì. `single` cũng là checkbox (độc quyền) — không
  dùng `radio` vì radio ngoài `radiogroup` và thiếu phím mũi tên là ARIA sai. Ô "Chọn tất cả trên trang" là
  `columnheader` chứa checkbox ba trạng thái (`aria-checked="mixed"`). Sau mỗi thao tác, `p[role=status]` của bảng đọc
  "Đã chọn {n} dòng" (`single`: "Đã chọn {tên dòng}" / "Đã bỏ chọn"; chạm trần: "Tối đa {max} dòng"); không đè chữ "Đang
  tải". Cảm ứng: ô tick 44 × 44px thật; chuột ≥ 24px. Forced colors: dòng chọn có `outline` Highlight.
- **Controlled (0.39.0)**: bấm sort / trang khi chờ `setState` → skeleton + `aria-busy` + "Đang tải dữ liệu…", focus ở lại
  đúng nút vừa bấm (hai phân trang không bị ẩn trong lúc chờ), `aria-sort` / trang hiện tại chỉ đổi khi `setState` áp.
- **Menu "Cột" (0.39.0)** là APG menu button như menu "Thao tác"; mục là `menuitemcheckbox` (`aria-checked`), Space /
  Enter bật / tắt và menu **không đóng**; mục bị khoá bởi `min-visible` có `aria-disabled` + gợi ý (`aria-describedby`).
  Cột ẩn mang `hidden` → không còn `columnheader` / `cell` trong cây trợ năng.
- Tôn trọng `prefers-reduced-motion` (tắt shimmer, transition) và forced colors (viền `CanvasText`, hover outline).

<a id="td-table-security"></a>
## Bảo mật

- `label`, `key`, giá trị ô thường, `title`, `empty-title`, `empty-text`, `actions[].label` và
  `TdTable.labels.actions` **luôn được escape** (nhãn action trong menu là `textContent`). `actions[].variant` qua
  whitelist, `actions[].icon` chỉ nhận tên có trong registry. Dữ liệu người dùng đưa vào
  `data` hiển thị an toàn khi không dùng `render`.
- `render` trả **chuỗi** = cửa sau HTML tin cậy: chuỗi được gán `innerHTML` nguyên văn. Chỉ trả chuỗi do chính bạn viết;
  nếu phải chèn dữ liệu người dùng vào chuỗi thì tự escape từng giá trị. Cách an toàn nhất là **trả về Node**
  (`textContent`, `createElement`). Chuỗi HTML chứa `style="…"` hay `<script>` cũng là trách nhiệm tuân thủ CSP của bạn.
- **Chọn dòng (0.37.0)**: khoá chọn là trạng thái **phía client** — form gửi lên được mọi chuỗi, server **luôn** kiểm quyền
  từng khoá. Khoá không in ra DOM (dòng ↔ khoá qua `data-row-idx`). Tên ô tick lấy từ chữ của ô `primary` và được đặt
  bằng `setAttribute` (không đi qua HTML); thông báo dùng `textContent`. `rowKey` / `rowSelectable` / `onSelectChange` là
  callback của dev: ném lỗi → dòng bị khoá (fail closed) / lỗi được ghi, bảng vẫn chạy.
- **Bộ lọc / URL (0.39.0)**: kit **không** đọc / ghi `location`, không render `filters` ở đâu cả, chỉ sao nông + đóng
  băng object bạn đưa. Giá trị lấy từ URL là dữ liệu người dùng: parse bằng `URLSearchParams`, gửi lên server qua
  `URLSearchParams` (không tự ghép chuỗi), server whitelist cột sort / kiểm kiểu + độ dài từng tham số. `requestId` +
  `AbortController` chống phản hồi cũ ghi đè phản hồi mới; `setState` với `requestId` cũ bị bỏ (kể cả khi app quên abort).
  Nhãn cột trong menu "Cột" là `textContent`.
- **Bảng cây (0.57.0)**: dòng con (lồng, phẳng hay từ `loadChildren`) đi cùng luật escape của cột như dòng gốc;
  `render` vẫn là cửa tin cậy. `loadChildren` nhận `signal` — huỷ request khi `data` đổi. Kit không ghi vào `data` /
  object dòng của bạn. `moveRow` chỉ đổi cây trong bảng: server **luôn** kiểm quyền + ràng buộc cha khi lưu.
- `width` / `minWidth` / `maxWidth` qua whitelist dimension, `align` qua whitelist, `max-height` qua `CSS.supports` +
  cấm `url()`/`var()`; `active-color` qua `safeColor`. Chi tiết: [guides/security.md](../guides/security.md).

<a id="td-table-touch"></a>
## Cảm ứng

- Nút sắp xếp có hình nhấn; hover hàng chỉ trên con trỏ mịn (hàng không kích hoạt được nên không có hình nhấn). Vuốt ngang bảng cuộn (dạng bảng) không sắp xếp / không chọn.
- Bảng cây (0.57.0): nút mở / đóng 44 × 44px với con trỏ thô (24px chuột), có hình nhấn; chạm vào thân dòng **không**
  mở / đóng.
- Dòng tiêu đề: với chuột, mọi nhãn (cột thường và cột sắp xếp) cùng nằm ở đáy ô (0.137.1). Với con trỏ thô, nút sắp xếp là ô
  44 × 44px **thật** (không mở rộng vùng chạm bằng `::before`), padding trên / dưới của ô tiêu đề còn
  `max(2px, --td-table-head-py − 10px)` và mọi nhãn căn giữa, nên dòng tiêu đề gần như cao bằng khi dùng chuột (0.137.2).
  Nhãn xuống nhiều dòng thì dòng tiêu đề cao thêm như thường.

Chuẩn chung: [Cảm ứng](../guides/touch.md).

<a id="td-table-pitfalls"></a>
## Lưu ý & lỗi thường gặp

- **Bảng cây: mở / đóng không gọi lại `render` cho dòng cũ** (0.57.0) — chỉ dòng mới. Đừng dựa vào `rowIndex` của
  `render` / thứ tự lời gọi để định danh dòng; dùng `row` (hoặc khoá).
- **Bảng cây: ít điểm Tab hơn** (0.57.0): Tab vào một dòng rồi đi mũi tên ([mục 13](../guides/table-tree.md#td-table-tree)). Test tự động duyệt bằng Tab phải
  đổi theo.
- **`render` chạy lại mỗi lần cập nhật** (đổi trang, sort, tắt loading, gán `data`…): `tbody` được dựng mới. Vì vậy hàm
  `render` phải tạo Node **mới** mỗi lần gọi (trả về cùng một Node sẽ bị "chuyển" giữa các ô) và nên rẻ.
- **`width` không có tác dụng** nếu thiếu `widthType: 'fixed'`. Xem [cột rộng cố định](../guides/table-layout.md#td-table-ellipsis).
- **Bảng co về gần 0 / biến mất** (0.34.0): host là container `inline-size`, cần bề rộng từ cha — xem "Host cần bề rộng
  từ cha" ở [mục 9](../guides/table-layout.md#td-table-cards). Thường gặp khi bảng là con của flex `align-items: flex-start` hoặc hàng flex không có `flex: 1`.
- **Bảng thành card trên trang cũ** (0.34.0): bảng hẹp hơn 720px giờ là card. Giữ dạng bảng: `layout="table"`.
- **`td.textContent` có thêm nhãn cột** (0.34.0): mỗi ô dữ liệu bắt đầu bằng `span.td-table__cell-label`.
- **`onSort` / `onPageChange` im lặng ở chế độ client**: đó là thiết kế, hãy nghe event `sort-change` / `page-change`.
- **Server mode quên `total-items`**: phân trang bị ẩn + cảnh báo. Đặt attribute sau mỗi lần tải.
- **Server mode đổi sort không về trang 1**: tự gọi `setPage(1)` rồi tải lại (như ví dụ trên).
- **`zebra="true"` hay `zebra=""` vẫn là bật**; chỉ `false` / `0` / `off` tắt.
- `setPage()` chỉ đổi hiển thị; ở server mode nó **không** gọi `onPageChange`, bạn phải tự tải trang đó.
- `per-page` đổi lớn hơn làm số trang giảm: trang hiện tại được kẹp lại, không rơi vào trạng thái rỗng.
- **`selectable` mà không có cột chọn** (0.37.0): thiếu `row-key` / `rowKey` — xem cảnh báo trong console.
- **Header "Chọn tất cả" không chọn trang khác**: đúng thiết kế (chỉ trang này); "tất cả kết quả trên server" là công thức
  phía app ([mục 10](../guides/table-selection.md#td-table-selection)).
- **Lựa chọn còn khoá đã xoá / đã lọc**: bảng không tự bỏ — gọi `deselect(ids)` / `clearSelection()` ([mục 10](../guides/table-selection.md#td-table-selection)).
- **`<td-table disabled>` chặn cả sort / phân trang bằng chuột** (0.37.0): bảng là form-associated nên trình duyệt coi nó
  là control bị khoá. Chỉ khoá việc chọn: `rowSelectable = () => false`.
- **Chọn dòng ≠ ma trận tick** (0.47.0): bảng chọn **dòng** (≤ 1 control mỗi dòng, ô là nội dung tự do). Tick theo
  **hàng × cột** (quyền × vai trò) là [`<td-check-matrix>`](check-matrix.md) — lưới APG một tab stop, FormData theo cột.
- **Không cần `td-table { position: relative }` ở trang host** (0.157.0): `.td-table` là containing block của mọi nội dung ẩn bằng `.td-sr-only`
  (`position: absolute`: nhãn "Chọn tất cả", vùng `role=status` ở chân bảng…), nên khung `overflow` cắt chúng và bảng rộng trong trang hẹp
  chỉ cuộn bên trong khung, không làm cả trang cuộn ngang. Giao diện mặc định không đổi (hộp `relative` không offset, không `z-index`, không tạo
  stacking context). Nếu trang host từng vá bằng `td-table { position: relative }`, có thể xoá.
- `title` hiện tooltip trình duyệt khi hover lên cả bảng (hành vi của attribute HTML toàn cục). Nếu không muốn,
  dùng `aria-label` và tự viết heading ngoài bảng.

<a id="td-table-see-also"></a>
## Xem thêm

- [Pagination](pagination.md), [Empty state](empty-state.md), [Menu](menu.md) (menu "Thao tác"), [Icons](icons.md) (icon `up` / `down` / `sort` / `more`)
- [ADR 0014 — breakpoint + container query](../internal/decisions/0014-breakpoints-container-queries.md)
- [ADR 0018 — `td-table` chọn dòng](../internal/decisions/0018-table-row-selection.md) · [Ô tick chung (ADR 0017)](../internal/decisions/0017-shared-check-mark.md)
- [ADR 0030 — bảng cây: treegrid chỉ khi `tree`](../internal/decisions/0030-tree-table-treegrid.md) · [Tree](tree.md) / [Tree select](tree-select.md) (chọn giá trị trong cây)
- [Theming](../customization/theming.md) · [Styling](../customization/styling.md) · [Hooks](../customization/hooks.md)
- [Bảo mật](../guides/security.md) · [Trợ năng](../guides/accessibility.md)
