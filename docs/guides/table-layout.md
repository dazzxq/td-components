[Tài liệu](../README.md) › [Hướng dẫn](README.md) › Bảng dữ liệu: ô, cột, header dính, card, thao tác theo hàng

# Bảng dữ liệu: ô, cột, header dính, card, thao tác theo hàng

Công thức hiển thị cho [`<td-table>`](../components/table.md): ô tuỳ biến, cột rộng cố định, header / cột dính, trạng thái tải và rỗng, khoảng đệm, nút theo hàng, card khi hẹp, ẩn / hiện cột. Tra cứu attribute, property, event, hook, token: [trang `td-table`](../components/table.md).

<a id="td-table-guide-layout"></a>

<a id="td-table-render"></a>
## 3. Ô tuỳ biến bằng `render` (nút, badge, link)

```js
table.columns = [
  { key: 'name', label: 'Tên', sortable: true },
  {
    key: 'actions',
    label: 'Thao tác',
    align: 'right',
    render: (row) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'td-btn td-btn--secondary td-btn--sm';
      btn.textContent = 'Sửa';
      btn.addEventListener('click', () => openEditor(row.id));
      return btn; // trả về Node: cách được khuyến nghị
    },
  },
];
```

`render(row, rowIdxInPage)` nhận object của hàng và **chỉ số hàng trong trang hiện tại** (0-based, không phải chỉ số
trong toàn bộ `data`). Giá trị trả về:

| Trả về | Bảng làm gì |
|---|---|
| `Node` (Element, Text, DocumentFragment…) | `appendChild` vào ô. **Khuyến nghị**: dữ liệu hàng không bao giờ thành markup. |
| `string` | Gán `innerHTML` — coi là **HTML tin cậy do developer viết** (xem [Bảo mật](../components/table.md#bảo-mật)). |
| giá trị khác (`number`, `null`…) | Hiển thị dạng text (`textContent`), `null`/`undefined` → ô trống. |
| (ném lỗi) | Ô đó để trống, lỗi ghi `console.error`; các ô và hàng khác vẫn render (từ 0.16.0). |

Nếu chỉ cần hiện text đã định dạng, trả về chuỗi qua một Text node để tránh HTML:
`render: (row) => document.createTextNode(formatMoney(row.total))`.

<a id="td-table-ellipsis"></a>
## 4. Cột rộng cố định, cắt chữ dài (ellipsis)

```js
table.columns = [
  { key: 'id', label: 'ID', width: '64px', widthType: 'fixed', align: 'right' },
  { key: 'name', label: 'Tên', minWidth: '160px' },
  { key: 'note', label: 'Ghi chú', ellipsis: true },
];
```

- `widthType: 'fixed'` + `width` → ô có `width`, `min-width`, `max-width` bằng nhau.
- Mặc định `widthType` là `'flexible'`: `width` bị bỏ qua, chỉ `minWidth` / `maxWidth` được áp.
- `table-layout: fixed` (class `td-table--fixed`) **chỉ bật khi MỌI cột** là `widthType: 'fixed'` có `width` hợp lệ
  (từ 0.34.0; trước đó chỉ cần một cột có `width` hoặc `ellipsis` → cả bảng chia đều cột, chữ bị cắt "iPh…").
- `ellipsis: true` → nội dung một dòng, cắt bằng `…`, toàn văn nằm trong `title` (hover thấy). Nội dung bị giới hạn
  bằng `max-inline-size`: `maxWidth` của cột nếu có, không thì token `--td-table-ellipsis-max` (mặc định `18rem`).
- `nowrap: true` → giá trị không xuống dòng. **Mặc định bật cho `align: 'right'`** (số tiền không rớt "₫" xuống
  dòng); tắt bằng `nowrap: false`.
- **Tiêu đề một dòng (K-DSU-10, tuỳ chọn):** `nowrap` ở trên chỉ áp cho ô dữ liệu. Muốn tiêu đề không xuống 2–3 dòng, đặt attribute
  `nowrap-header` lên `<td-table>` (hoặc `nowrapHeader: true` trên từng cột; `nowrapHeader: false` để một cột vẫn xuống dòng).
  Không đặt gì thì tiêu đề xuống dòng như trước. Lưu ý: nhãn dài làm cột rộng ra → bảng cuộn ngang trong khung của nó; với
  `table-layout: fixed` (mọi cột `widthType: 'fixed'`) nhãn dài hơn `width` bị cắt (trừ tiêu đề của cột ghim cuối: không cắt, để bóng mép cột ghim vẫn hiện), nên đặt `nowrapHeader: false` hoặc dùng
  `minWidth` thay vì `width`. Với cột ghim cuối (`sticky: 'end'`), nhãn một dòng dài làm cột rộng hơn `stickyMax` thì cột tự bỏ ghim
  (đúng như cột rộng bình thường), vẫn cuộn ngang được. Chế độ card: tiêu đề vốn ẩn thị giác, không đổi.

  ```html
  <td-table nowrap-header></td-table>
  ```

<a id="td-table-sticky"></a>
## 5. Header dính khi cuộn (sticky header)

```html
<td-table title="Nhật ký" max-height="320px" per-page="50"></td-table>
```

`max-height` nhận **bất kỳ giá trị CSS `max-height` hợp lệ** (`320px`, `50vh`, `min(60vh, 480px)`…). Bảng cuộn bên trong
khung thẻ, hàng tiêu đề dính trên cùng với nền đặc. Giá trị được kiểm bằng `CSS.supports('max-height', v)`, dài tối đa
200 ký tự, cấm `url(`, `var(`, `image-set(`, `;`, `{`, `}`. Giá trị bị từ chối → không sticky + một cảnh báo console.

<a id="td-table-sticky-end"></a>
### Ghim cột cuối (`sticky: 'end'`) — từ 0.123.0

Bảng nhiều cột phải cuộn ngang thì cột "Thao tác" cuối bị đẩy ra khỏi tầm nhìn. Đặt `sticky: 'end'` trên **cột cuối cùng**
của `columns` để ô tiêu đề + các ô thân của cột đó dính ở mép cuối (bên phải, trong giao diện LTR) của khung cuộn ngang:

```js
table.columns = [
  { key: 'name', label: 'Tên', minWidth: '16rem' },
  { key: 'email', label: 'Email', minWidth: '18rem' },
  // … nhiều cột …
  { key: 'ops', label: 'Thao tác', actions: [{ id: 'edit', label: 'Sửa' }], sticky: 'end' },
];
```

- **Chỉ cột cuối.** `sticky: 'end'` trên cột không phải cột cuối, `'start'` (chưa hỗ trợ) hay giá trị khác → bỏ qua và
  một cảnh báo console cho mỗi loại. Không hỗ trợ nhiều cột ghim. Cột ghim bị ẩn (`hidden` / menu cột) thì không có gì
  được ghim; cột đứng trước nó **không** được ghim thay. Lý do chỉ cột cuối: ghim cột giữa làm các cột sau trượt dưới nó
  (khó hiểu), nhiều cột ghim phải cộng dồn offset, còn `'start'` vướng cột chọn dòng đứng trước; dsuite (bên yêu cầu) chỉ
  cần cột cuối.
- **Nền đặc.** Ô thân dùng token `--td-table-sticky-col-bg` (mặc định `var(--td-table-bg)`) và phủ thêm đúng màu của
  dòng (zebra, hover / focus-within, dòng được chọn, chọn + hover) nên nhìn giống hệt ô thường cùng dòng. Ô tiêu đề luôn
  dùng `--td-table-head-sticky-bg`, có hay không `max-height`.
  Từ 0.130.1 ô ghim đổi màu **cùng nhịp** với dòng khi hover / focus / chọn (cùng chuyển dần `--td-dur-fast`).
- **Đường ngăn + bóng chỉ khi có nội dung bị che.** Khi phía sau cột ghim còn nội dung chưa cuộn tới, `.td-table` có
  attribute `data-sticky-covered`: cột ghim hiện đường ngăn `--td-table-border` + bóng mềm (`--td-table-edge-shadow`) ở mép
  bên kia. Cuộn tới hết thì attribute biến mất. Site đọc được attribute này (ví dụ để đổi nền).
- **Focus không bị che.** Khung cuộn có `scroll-padding-inline-end` bằng bề rộng cột ghim; thêm một bước dự phòng bằng JS
  để ô đang focus (Tab) luôn nằm hẳn bên trái cột ghim, mọi trình duyệt. Chỉ tính cho LTR.
- **Cùng tiêu đề dính (`max-height`).** Thứ tự chồng: ô góc (tiêu đề × cột ghim) trên tiêu đề khác, tiêu đề trên ô thân ghim.
- **Cột quá rộng thì không ghim (0.124.0).** Khi cột ghim rộng hơn **một nửa** khung cuộn (thường gặp trên điện thoại: cột
  nhiều nút chiếm gần hết khung, che cột "Tên"), bảng tự bỏ ghim: cột cuộn như cột thường, không đường ngăn / bóng, không
  `data-sticky-covered`. Khung rộng ra (xoay máy, kéo cửa sổ) để cột còn ≤ một nửa → ghim lại. Ngưỡng đo theo khung thật,
  không theo viewport, nên bảng nằm trong cột hẹp ở desktop cũng được xử lý. Đang ghim hay không: `.td-table` có class
  `td-table--sticky-end` khi đang ghim. **Đổi ngưỡng (0.125.0):** đặt `stickyMax` trên chính cột ghim, là phần tối đa của
  khung (số trong `(0, 1]`) mà cột được chiếm khi vẫn ghim. Ví dụ `{ key: 'ops', sticky: 'end', stickyMax: 0.35 }` bỏ ghim
  sớm hơn, `stickyMax: 1` gần như luôn ghim (chỉ bỏ khi cột rộng hơn cả khung). Giá trị sai (không phải số, ≤ 0, > 1) → dùng
  0.5 + một cảnh báo.
- **Chỉ ghim khi khung đủ rộng (`stickyMinFrame`).** `stickyMax` là tỉ lệ nên không diễn đạt được "chỉ ghim khi khung ≥ 720px".
  Đặt `stickyMinFrame` (px, số `> 0`) trên cột ghim: khung cuộn hẹp hơn giá trị này → cột không ghim (cùng đường bỏ ghim như
  trên: không nền / đường ngăn / bóng, `scroll-padding` 0, không `data-sticky-covered`); khung `≥` giá trị → ghim như thường.
  Ví dụ `{ key: 'ops', sticky: 'end', stickyMinFrame: 720 }`. Đo theo khung thật nên bảng đổi khổ (xoay máy, kéo cửa sổ) tự cập
  nhật. Không đặt = hành vi cũ; giá trị sai (không phải số, ≤ 0, `NaN`, `Infinity`) → bỏ qua + một cảnh báo. Dùng chung với
  `stickyMax`: bỏ ghim khi bất kỳ điều kiện nào đúng.
- **Chế độ card không ghim.** Ở dạng card (`layout="cards"` hoặc tự chuyển khi chỗ đặt hẹp) cột cuối chỉ là một trường
  của card; `layout="table"` giữ ghim ở mọi khổ (trừ khi cột rộng hơn nửa khung, như trên).
- **Không bật thì không đổi gì:** không class, không attribute, không listener mới.
- **Giới hạn:** chỉ `'end'`, một cột; không có helper PHP (`<td-table>` dựng bằng JS từ property `columns`).

Cấu trúc khi bật: `.td-table--sticky-end` trên `.td-table`; class `td-table__sticky-end` trên `th`, `td` và ô skeleton của cột
cuối; `data-sticky-covered` trên `.td-table` khi còn nội dung bị che; biến CSSOM `--td-table-sticky-end-w` (bề rộng cột
ghim, px) trên `.td-table__scroll` — chỉ để dùng nội bộ, đừng ghi đè.

<a id="td-table-loading-empty"></a>
## 6. Đang tải và rỗng

```js
table.setLoading(true);           // = table.setAttribute('loading', '')
const rows = await fetchRows();
table.data = rows;
table.setLoading(false);
```

- Khi `loading`: `<table aria-busy="true">`, hiện `loading-rows` hàng skeleton (mặc định 5, tối đa 50, `aria-hidden`),
  ẩn hai thanh phân trang (hoặc giữ chỗ: [`loading-reserve-pagination`](#td-table-skeleton-shape)), vùng `role="status"` ẩn đọc "Đang tải dữ liệu…". `thead` giữ nguyên nên focus trên nút sort
  không mất.
- Khi không loading và không có hàng: hiện `<td-empty-state compact size="sm">` trong một ô trải hết số cột, với
  `empty-title` / `empty-text` (mặc định "Không có dữ liệu" / không có dòng nội dung từ 0.163.0). Heading của empty state
  lấy cấp `heading-level + 1` nếu bảng có `title`, ngược lại là `h3`.
- Bảng **cuộn ngang** (vd `layout="table"` trên điện thoại): từ 0.71.0 thông báo rỗng canh giữa theo **vùng đang nhìn thấy** và bám mép đầu khi cuộn,
  thay vì canh theo bề rộng cuộn (nơi không ai nhìn). Bảng không cuộn và chế độ thẻ không đổi. Muốn đổi khoảng đệm quanh thông báo, đổi `--td-space-lg`
  (ô rỗng và vị trí bám dùng chung token này; đừng ghi đè riêng `padding` của `.td-table__empty`).

```html
<td-table title="Đơn hàng" empty-title="Chưa có đơn hàng" empty-text="Đơn hàng mới sẽ xuất hiện ở đây."></td-table>
```

<a id="td-table-skeleton-shape"></a>

### Skeleton giống hàng thật (từ 0.164.0)

Mặc định skeleton là các thanh xám trong hàng thấp, và hai thanh phân trang biến mất khi tải nên chân bảng nhảy chiều cao khi dữ liệu về.
Ba tuỳ chọn opt-in (không đặt = markup và giao diện y như cũ):

| Tuỳ chọn | Tác dụng |
|---|---|
| Token `--td-table-skeleton-row-size` | `block-size` của ô skeleton: đặt bằng chiều cao hàng thật. Không khai báo mặc định (= cao theo nội dung như cũ). Site đặt theo breakpoint trong CSS của mình, ví dụ `@media (min-width: 48rem) { td-table { --td-table-skeleton-row-size: 4rem; } }` |
| Cột `skeleton: { lead, width }` | `lead: 'circle' \| 'square'` in một khối tròn / vuông (avatar, ảnh nhỏ) trước thanh, cỡ theo token `--td-table-skeleton-lead-size` (mặc định `2rem`, không khai báo); `width`: độ rộng thanh của cột đó (chiều dài hoặc %, đặt qua CSSOM, thắng độ rộng mặc định). Giá trị sai bị bỏ qua + một cảnh báo. Dùng cả ở chế độ card |
| `loading-reserve-pagination` (property `loadingReservePagination`) | Khi `loading`, hai thanh phân trang vẫn **chiếm chỗ** nhưng `visibility: hidden` + `inert` (không focus, không đọc). Lần tải đầu chưa có tổng, kể cả `server-mode` chưa có `total-items`: thanh giữ chỗ hiện một trang. Tải xong mà vẫn không có tổng thì ẩn + cảnh báo như cũ |

```html
<td-table server-mode controlled loading loading-reserve-pagination per-page="10"></td-table>
```
```js
table.columns = [
  { key: 'name', label: 'Sản phẩm', skeleton: { lead: 'square', width: '60%' } },
  { key: 'price', label: 'Giá', skeleton: { width: '5rem' } },
];
```

<a id="td-table-cell-padding"></a>
## 7. Đổi khoảng đệm ngang của ô (`cellPaddingClass`)

```js
table.cellPaddingClass = 'px-2'; // px-0 … px-6
```

Chỉ nhận đúng 7 giá trị `px-0`…`px-6` (từ vựng cũ của DCMS/Tailwind). Bảng **không** gắn chuỗi `px-2` làm class; nó đổi
thành modifier `td-table__cell--px-2` trên mọi `th`, `td` và ô skeleton. Giá trị khác bị bỏ qua + một cảnh báo.

| Giá trị | Padding ngang |
|---|---|
| `px-0` | `0` |
| `px-1` | `0.25rem` |
| `px-2` | `0.5rem` |
| `px-3` | `0.75rem` |
| `px-4` | `1rem` |
| `px-5` | `1.25rem` |
| `px-6` | `1.5rem` (bằng mặc định `--td-table-cell-px`) |

Muốn giá trị khác, override token `--td-table-cell-px` (xem [Tuỳ biến giao diện](../components/table.md#tuỳ-biến-giao-diện)).

<a id="td-table-actions"></a>
## 8. Nút thao tác theo hàng (`actions` + `row-action`)

```js
table.columns = [
  { key: 'code', label: 'Mã đơn', sortable: true },
  { key: 'total', label: 'Tổng tiền', align: 'right' },
  {
    key: 'act',
    label: 'Thao tác',
    actions: [
      { id: 'edit', label: 'Sửa', icon: 'pencil' },
      { id: 'print', label: 'In hoá đơn', hidden: (row) => !row.paid },
      { id: 'delete', label: 'Xoá', variant: 'danger', disabled: (row) => row.locked },
    ],
  },
];
table.addEventListener('row-action', (e) => {
  const { id, row, rowIndex } = e.detail; // id của action, object hàng, chỉ số hàng trong trang hiện tại
  if (id === 'edit') openEditor(row.code);
});
// hoặc: table.onRowAction = ({ id, row }) => { … };
```

- Mỗi action là một nút nhỏ `td-btn td-btn--sm td-btn--{variant}`. `variant` qua whitelist (`primary`, `secondary`,
  `success`, `danger`, `warning`, `info`, `ghost`; khác → `secondary`). `icon` là tên icon trong registry (không có → bỏ
  qua). `label` luôn là **text** (escape), không nhận HTML.
- `hidden(row)` true → action không render cho hàng đó; `disabled(row)` true → nút `disabled` (không phát sự kiện).
  Cũng nhận boolean. Hàm ném lỗi → coi là `true` (ẩn / khoá) + `console.error`.
- Chế độ bảng: các nút nằm inline trong ô. Chế độ card: **≤ 2** action hiện thẳng ở chân card; **> 2** → một nút
  "Thao tác" (icon `more`, nhãn `TdTable.labels.actions`) mở [`TdMenu`](../components/menu.md) (APG menu button: Enter / Space / ↓
  mở, phím mũi tên chọn, Esc đóng); chọn một mục → `row-action` phát **đúng một lần**, focus trở về nút "Thao tác".
  Cả hai bộ nút cùng nằm trong DOM, CSS chỉ hiện một bộ theo chế độ (bộ kia `display: none` → không trùng tab stop).
- Cột có `actions` mặc định có vai trò card `actions` (chân card); `render` và giá trị `row[key]` của cột đó bị bỏ qua.
- Cột `render` tự viết nút vẫn dùng được; ở card nó nằm nguyên trong ô (đặt `card: 'actions'` để nằm ở chân card).
  Kit không đổi được node tuỳ ý của bạn thành menu.
- **Nút chỉ icon ở card** (0.36.1): ở dạng card, action có `icon` hợp lệ (và nút "Thao tác") chỉ hiện icon — nút
  vuông 32px (chuột) / 44 × 44px (cảm ứng), cách nhau 4px / 8px. Chữ vẫn nằm trong DOM (ẩn kiểu `td-sr-only`) nên tên
  đọc của nút **không đổi**, không cần `aria-label`. Dạng bảng giữ icon + chữ. Không có tooltip: icon phải **tự rõ
  nghĩa** (`pencil` = sửa, `trash` = xoá…); không thì bỏ `icon` để nút giữ chữ ở card.

<a id="td-table-cards"></a>
## 9. Responsive: bảng thành card khi chỗ đặt hẹp

Từ 0.34.0 `td-table` tự chuyển thành **dạng card** khi **chính nó** hẹp (container query trên host, không phải theo
viewport): đặt bảng trong cột hẹp 320px của trang desktop cũng thành card, đặt full màn hình điện thoại cũng vậy.
Card là CSS thuần trên **cùng một DOM** — đổi độ rộng không render lại, không mất focus, sort / phân trang / loading /
empty / server mode / `max-height` giữ nguyên.

```html
<td-table title="Đơn hàng"></td-table>                     <!-- auto: card khi bảng < 720px -->
<td-table title="Đơn hàng" card-below="sm"></td-table>     <!-- card khi < 480px -->
<td-table title="Đơn hàng" card-below="lg"></td-table>     <!-- card khi < 1024px -->
<td-table title="Đơn hàng" layout="table"></td-table>      <!-- luôn là bảng (cuộn ngang) — hành vi cũ -->
<td-table title="Đơn hàng" layout="cards"></td-table>      <!-- luôn là card -->
```

| `layout` | Hành vi |
|---|---|
| `auto` (mặc định, cả giá trị lạ) | Card khi bề rộng của **bảng** nhỏ hơn ngưỡng `card-below`: `sm` = 480, `md` = 720 (mặc định, cả giá trị lạ), `lg` = 1024 (breakpoint của kit, [ADR 0014](../internal/decisions/0014-breakpoints-container-queries.md)). |
| `table` | Luôn là bảng: cuộn ngang bên trong `.td-table__scroll` (vùng cuộn focus được khi tràn), như trước 0.34. |
| `cards` | Luôn là card ở mọi độ rộng. |

**Vai trò cột trên card** (`card` trong `ColumnDef`, in ra `data-card` trên `th` / `td`):

| `card` | Trên card | Mặc định cho |
|---|---|---|
| `'lead'` (0.36.1) | Định danh ngắn (ID, mã, số thứ tự) **trước** primary trên dòng đầu: chữ nhỏ màu nhạt, số đều (`tabular-nums`), không nhãn; 12px chuột / 14px cảm ứng. Nhiều cột `lead` → nối nhau | cột **đầu tiên** khi một cột khác khai báo `card: 'primary'` |
| `'primary'` | Dòng đầu, chữ đậm (dài thì xuống dòng, không đẩy `lead`) | cột **đầu tiên** (khi không cột nào khai báo `primary`) |
| `'secondary'` | Cặp "nhãn: giá trị", xếp theo **độ dài nội dung**: cặp ngắn đứng chung dòng, cặp dài chiếm cả dòng (0.36.1; trước đó 1 cặp / dòng dưới 480px, 2 cặp từ 480px) | các cột còn lại |
| `'meta'` | Dòng chữ phụ (nhỏ, màu nhạt), các cột meta nối bằng " · " | — |
| `'actions'` | Cuối dòng meta, căn cuối (không đủ chỗ thì xuống dòng, vẫn căn cuối; không có meta → dòng riêng sau các cặp) | cột có `actions` |
| `false` | Không hiện trên card (vẫn ở DOM, vẫn hiện ở dạng bảng) | — |

**Suy luận vai trò** (0.36.1): bảng kiểu "ID trước" — cột ID đầu tiên không khai báo `card`, cột tiêu đề khai báo
`card: 'primary'` → ID tự thành `lead`, nằm trước tiêu đề trên cùng dòng (trước đây thành cặp "ID: 1" một dòng riêng).
Bảng không khai báo `card` nào giữ nguyên như 0.34 (cột đầu là `primary`). Kit không đoán "cột hẹp = ID".

```js
table.columns = [
  { key: 'id', label: 'ID', sortable: true },                  // → lead (vì title là primary)
  { key: 'title', label: 'Tiêu đề', sortable: true, card: 'primary' },
  { key: 'author', label: 'Tác giả' },                          // → secondary
  { key: 'date', label: 'Ngày', card: 'meta' },
  { key: 'act', label: 'Thao tác', actions: [{ id: 'edit', label: 'Sửa', icon: 'pencil' }] },
];
// Card: "1  Hướng dẫn Web Components" / "Tác giả: Duyệt" / "01/10/2026 ······ [✎]"
```

Muốn cột đầu vẫn là cặp như cũ: `card: 'secondary'` trên cột đó.

Ở dạng card:

- Hàng tiêu đề thành **thanh sắp xếp một hàng** (0.36.1): chỉ cột `sortable` hiện thành chip (cùng
  `button.td-table__sort`, `aria-sort` giữ nguyên, Enter / Space sort, focus ở lại nút); nhiều chip thì thanh **cuộn
  ngang** (ẩn thanh cuộn, bóng mờ ở mép còn chip; Tab tới chip bị khuất tự cuộn vào). Tiêu đề không sort được ẩn kiểu
  `td-sr-only` (vẫn là `columnheader` cho trình đọc màn hình, **không** `display: none`).
- Giá trị `ellipsis` nằm cùng dòng với nhãn của nó, cắt "…" ở mép card (0.36.1; trước đó rơi xuống dòng dưới nhãn).
- Mỗi hàng là một card nền đặc, một đường viền mảnh, không bóng, không kính (minimal surfaces). Zebra tắt; hover /
  focus-within giữ. Skeleton loading cũng có dạng card; empty-state trải hết chiều ngang.
- **Chọn dòng** (0.37.0): ô chọn (`.td-table__card-select`, `order: 0`) đứng đầu dòng đầu của card —
  `[chọn][lead][primary]`; "Chọn tất cả trên trang" là **chip đầu** của thanh sắp xếp (chữ hiện). Xem [mục 10](table-selection.md#td-table-selection).

**Host cần bề rộng từ cha.** Host là `container: td-table / inline-size`: bề rộng của nó không còn phụ thuộc nội dung,
nên đặt bảng ở chỗ "co theo nội dung" (flex item `flex: 0 1 auto` trong hàng flex, `inline-block`, `float`, cột flex
`align-items: flex-start`) sẽ làm bảng co về gần 0. Đặt bảng là block bình thường, item grid, hoặc flex item có
`flex: 1` / `align-self: stretch` / `width: 100%`. Nhờ containment, bảng **không bao giờ đẩy rộng trang**: bảng rộng
cuộn bên trong (cả với `layout="table"`).

**Trình duyệt không có container query** (Chrome / Edge 102–104): `td.css` có sẵn fallback sinh tự động — card bật theo
**viewport** (cùng ngưỡng) thay vì theo bề rộng bảng. Đúng cho trang một cột trên điện thoại; trong cột hẹp trên
desktop thì bảng vẫn là bảng cuộn ngang như trước.

**Bóng mép cuộn ngang** (mọi chế độ): khi bảng rộng hơn khung, mép bị cắt có bóng mờ báo còn nội dung (CSS thuần
`background-attachment: local`, không JS, CSP an toàn). Màu: token `--td-table-edge-shadow`.

**Cảm ứng** (`pointer: coarse`): nút sort (cả chip ở card) và nút thao tác chỉ icon ở card tối thiểu 44 × 44px;
chuột: tối thiểu 24px (chip 32px).

Muốn giữ hành vi cũ ở mọi nơi: `layout="table"`.

<a id="td-table-row-link"></a>
## Liên kết cả dòng (`rowHref`) — từ 0.163.0

Opt-in: cả dòng (cả card) mở một trang khi bấm. Không đặt `rowHref` → markup giữ y như cũ. API:
[`rowHref`, `rowLink`, `row-link`, `labels.rowLink`](../components/table.md#td-table-events).

```js
table.rowKey = (row) => row.id;
table.rowHref = (row) => `/don-hang/${encodeURIComponent(row.id)}`; // null / undefined / '' = dòng này không có link
// SPA: chặn điều hướng, tự route
table.addEventListener('row-link', (e) => {
  e.preventDefault();
  router.go(e.detail.href); // e.detail = { id, row, rowIndex, href }
});
```

- **Một link mỗi dòng**: một `<a>` **rỗng**, con đầu của ô link; `::after` của nó phủ cả dòng. Nội dung ô (kể cả `render`,
  nút mở / đóng của bảng cây) không bị bọc trong link. Tên link = chữ của ô link (`aria-labelledby`); ô rỗng → `aria-label` =
  `TdTable.labels.rowLink` ("Mở dòng {n}").
- **Ô link**: cột có `rowLink: true`, không có thì cột đầu tiên đang hiện (bỏ cột `actions`, ưu tiên cột hiện trên card).
  Ẩn cột đó → link chuyển sang cột kế.
- **Control trong dòng vẫn bấm được**: ô tick chọn, nút `actions`, nút mở / đóng cây, link / nút / input trả từ `render` nằm
  **trên** lớp phủ. Cột ghim (`sticky: 'end'`): phần trống của ô mở link, nút trong ô vẫn nhận click.
- **Bấm dòng không chọn dòng**: chọn vẫn chỉ qua ô tick.
- **URL**: chỉ http(s) (http chỉ khi trang là http), tương đối, `#…`: cùng luật với `TdMenu`. `javascript:`, `data:`,
  `mailto:`… bị từ chối (fail closed) → dòng đó không có link + một cảnh báo; callback ném lỗi / trả không phải chuỗi → như vậy.
  Giá trị được escape khi in vào `href`; tên link đặt bằng `aria-labelledby` / `setAttribute`, không qua HTML.
- **Event `row-link`** (huỷ được) chỉ phát khi bấm chuột trái **không** phím bổ trợ, hoặc Enter trên link. Ctrl / ⌘ / Shift /
  Alt / chuột giữa giữ hành vi trình duyệt (mở tab mới), không có event.
- `href` được tính lại mỗi lần dòng được vẽ (`data`, sort, trang, mở nhánh cây); `rowIndex` = vị trí trong trang lúc vẽ.
- **Trợ năng**: Tab tới link (bảng cây: theo roving của dòng); focus vẽ vòng quanh cả dòng / card và tô dòng như hover.
  `role="table"` / `row` / `cell`, ô tick và nút trong dòng không đổi.
- **Cảm ứng**: chạm thân dòng / card mở link; khi ngón còn đặt, lớp phủ có hình nhấn (`--td-color-pressed`).
- **Giới hạn**: với `tree-lines`, ô cây là khối định vị của các đường nối, nên nếu ô link là ô cây thì vùng bấm chỉ là ô đó;
  muốn cả dòng thì đặt `rowLink: true` trên cột khác. Lớp phủ nằm trên chữ nên bôi chọn chữ trong dòng khó hơn (đánh đổi
  của mẫu "cả dòng là link").

<a id="td-table-column-menu"></a>
## 12. Ẩn / hiện cột (`column-menu`, `hiddenColumns`) — từ 0.39.0

```html
<td-table id="orders" title="Đơn hàng" column-menu min-visible="2"></td-table>
```

```js
table.columns = [
  { key: 'code', label: 'Mã đơn', card: 'primary' },          // primary: mặc định KHÔNG ẩn được
  { key: 'customer', label: 'Khách hàng' },
  { key: 'phone', label: 'Số điện thoại', hidden: true },     // ẩn lúc đầu ("Khôi phục mặc định" về đây)
  { key: 'note', label: 'Ghi chú', hideable: false },         // luôn hiện
  { key: 'act', label: 'Thao tác', actions: [/* … */] },      // cột actions: mặc định không ẩn được
];
// app lưu (kit không ghi storage) và gán lại TRƯỚC lần render đầu
table.hiddenColumns = JSON.parse(localStorage.getItem('orders.cols') || 'null'); // null = theo `hidden` của cột
table.addEventListener('columns-change', (e) => {
  localStorage.setItem('orders.cols', JSON.stringify(e.detail.hidden)); // { hidden: ['phone'], reason: 'toggle' | 'reset' }
});
```

- **`column-menu`** → nút **"Cột"** (`td-btn` ghost nhỏ, icon `columns`) ở header, giữa tiêu đề và phân trang trên
  (header hiện cả khi không có tiêu đề). Mở menu (Enter / Space / ↓ / chuột) gồm một mục **checkbox** cho mỗi cột ẩn
  được: Space / Enter / bấm → bật / tắt **tại chỗ, menu không đóng**; phân cách; **"Khôi phục mặc định"** (về `hidden`
  của `columns`, `columns-change` reason `reset`, menu đóng, focus về nút). Ở card: cùng nút, trường của cột ẩn biến
  khỏi card, chip sort của cột ẩn biến khỏi thanh sort.
- **`hideable`** (mặc định `true`; `false` cho cột `card: 'primary'` — kể cả primary mặc định — và cột `actions`) và
  **`hidden`** (trạng thái ban đầu). Cột ẩn được phải có `key` **duy nhất, khác rỗng**; không → cột đó không ẩn được +
  một cảnh báo.
- **`hiddenColumns`** (mảng `key`, thứ tự cột): get / set **im lặng**; `null` = theo `hidden` của `columns`. Key lạ /
  cột không ẩn được bị bỏ qua.
- **`min-visible`** (mặc định 1): số cột **đang hiện** (tính cả cột không ẩn được, không tính cột chọn dòng) không bao giờ
  dưới mức này. Mục cuối còn được phép tắt chuyển `aria-disabled` + gợi ý "Cần ít nhất {n} cột"; bật lại cột khác → mở
  khoá ngay khi menu còn mở. Gán `hiddenColumns` vi phạm → các cột cuối danh sách vẫn hiện + một cảnh báo.
- **Ẩn = thuộc tính `hidden`** trên `th` / `td` / ô skeleton của cột (ra khỏi cây trợ năng, `display: none` cả ở card);
  đổi **tại chỗ**, không dựng lại bảng → focus trong menu giữ nguyên, lựa chọn dòng giữ nguyên. Cột đang sort bị ẩn →
  sort giữ (state không đổi); hiện lại → `aria-sort` đúng. `table-layout: fixed` tính trên các cột **đang hiện**.
