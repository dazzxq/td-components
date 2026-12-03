[Tài liệu](../README.md) › [Hướng dẫn](README.md) › Bảng dữ liệu: chọn dòng

# Bảng dữ liệu: chọn dòng

Công thức chọn dòng cho [`<td-table>`](../components/table.md): `selectable` + `rowKey`, thanh thao tác hàng loạt, "chọn tất cả N kết quả", gửi form. Tra cứu attribute, property, event, hook, token: [trang `td-table`](../components/table.md).

<a id="td-table-guide-selection"></a>

<a id="td-table-selection"></a>
## 10. Chọn dòng (`selectable` + `rowKey`) — từ 0.37.0

Bật bằng attribute `selectable` và **bắt buộc** cho bảng biết khoá của dòng (`row-key` / `rowKey`). Thiếu khoá → bảng
**không** hiện cột chọn và in một cảnh báo: chọn theo chỉ số dòng là sai ngay khi sort / đổi trang / dữ liệu đổi.

```html
<td-table id="posts" title="Bài viết" selectable row-key="id" per-page="20"></td-table>
```

```js
const table = document.querySelector('#posts');
table.columns = [{ key: 'id', label: 'ID' }, { key: 'title', label: 'Tiêu đề', card: 'primary' }, { key: 'author', label: 'Tác giả' }];
table.data = posts;
table.addEventListener('select-change', (e) => {
  console.log(e.detail); // { keys: [3, 7], added: [7], removed: [], trigger: 'toggle' }
});
```

**Chế độ** — `selectable` (vắng, `none`, `false`, `0`, `off` = tắt):

- `selectable` / `selectable="multiple"` (giá trị lạ cũng là `multiple`): mỗi dòng một ô tick + ô **"Chọn tất cả trên
  trang"** ở đầu header (ba trạng thái: chưa / một phần / tất cả).
- `selectable="single"`: chọn **một** dòng. Vẫn là ô tick (checkbox độc quyền, không phải radio): chọn dòng B khi A đang
  chọn thì A tự bỏ (một `select-change` có cả `added` lẫn `removed`); bấm lại dòng đang chọn → bỏ chọn (0 dòng). Không có
  ô chọn cả trang, không Shift dải, bỏ qua `max-selected`.
- Đổi `multiple → single` giữ khoá chọn **sau cùng**; tắt → bỏ hết. Đổi chế độ bằng code không phát event.

**Khoá dòng** (`rowKey`): tên trường (`row-key="id"` hoặc `table.rowKey = 'id'`) hoặc hàm
(`table.rowKey = (row) => row.shop + ':' + row.id`). Khoá hợp lệ: chuỗi khác rỗng, số hữu hạn, `bigint`. Bảng so khoá theo `String(key)` — số
`1` và chuỗi `"1"` là **một** dòng (API hay trả lẫn kiểu) — nhưng trả lại **đúng giá trị gốc** bạn đưa (lần đầu thấy) trong
`selectedKeys`. Dòng có khoá sai, khoá trùng (dòng thứ hai trở đi — sau khi so bằng `String(key)`, nên `1` và `"1"` là
trùng; chế độ client so trên **toàn bộ** `data`, chế độ server so trong trang) hoặc `rowKey` ném lỗi → ô tick bị khoá +
một cảnh báo mỗi loại. Đổi `rowKey` → bỏ hết lựa chọn (danh tính đổi), không event. Khoá **không** được in ra DOM.

**Thao tác của người dùng** (chỉ trên ô tick — bấm vào chỗ khác của dòng không chọn, để link / nút trong dòng vẫn dùng
được):

| Thao tác | Kết quả |
|---|---|
| Bấm ô tick / Space | Bật / tắt dòng đó (đặt "mốc") |
| Shift + bấm / Shift + Space | Áp **trạng thái mới của dòng đích** cho cả dải từ mốc tới đích, theo thứ tự **đang hiện** (sau sort), bỏ qua dòng khoá: đích được chọn → cả dải chọn; đích bị bỏ → cả dải bỏ. Mốc ở trang khác (đã đổi trang) → chỉ bật / tắt một dòng |
| Enter | Không làm gì (đúng chuẩn checkbox) |
| Ô "Chọn tất cả trên trang" | Chưa chọn hết các dòng chọn được của **trang này** → chọn hết; đã hết → bỏ các dòng đó. Dòng ở trang khác **không bị đụng** |

Ô header tính trên các dòng **chọn được của trang hiện tại**; bị khoá khi trang rỗng / đang tải / không dòng nào chọn
được. Header không phản ánh lựa chọn ở trang khác — tổng số nằm ở thanh hàng loạt của bạn (dưới).

**Dòng khoá**: `table.rowSelectable = (row) => row.status !== 'locked'` (ném lỗi = khoá). Người dùng không đổi được dòng
khoá; code (API) **vẫn** chọn được (app là nguồn quyền) → dòng hiện "đã chọn + khoá".

**Tối đa** (`max-selected="50"`, số nguyên ≥ 1, chỉ `multiple`): chặn **thao tác của người dùng** (bấm, Shift dải, ô
header) — dừng ở trần, phát `select-limit` + thông báo "Tối đa 50 dòng". **API không bao giờ bị chặn**, kể cả
`{ emit: true }`: lựa chọn đặt bằng code vượt trần được giữ nguyên; khi đó người dùng chỉ bỏ chọn được cho tới khi dưới trần.

**Lựa chọn sống qua** đổi trang, sort, gán `data` (client lẫn server), `columns`, `loading`. Bảng **không** tự bỏ khoá
không còn trong `data` (không phân biệt "bị lọc ẩn" với "đã xoá") — bạn quyết:

```js
// sau khi xoá trên server
table.data = rows; table.deselect(deletedIds);
// đổi bộ lọc → bỏ chọn (nếu muốn)
filter.addEventListener('change', () => { table.clearSelection(); reload(); });
// chỉ giữ lựa chọn trong một trang
table.addEventListener('page-change', () => table.clearSelection({ emit: true }));
```

**Khoá phải duy nhất toàn cục.** Ở server mode bảng chỉ thấy một trang nên không phát hiện được khoá trùng giữa các
trang — hai dòng khác nhau cùng khoá sẽ bị coi là một (lựa chọn, `selectedRows`, form). Dữ liệu nhiều nguồn / nhiều tenant:
dùng khoá ghép, ví dụ `table.rowKey = (r) => \`${r.tenantId}:${r.id}\``. Khoá field chỉ đọc thuộc tính **của chính dòng**
(hoặc getter của class), không bao giờ từ `Object.prototype`.

**Server mode**: bảng chỉ biết trang đang có. Khoá ở trang khác vẫn nằm trong `selectedKeys`; `selectedRows` trả các dòng
**đã từng hiện** của khoá đang chọn (khoá chưa thấy bao giờ bị bỏ qua — dùng `selectedKeys`).

**Sự kiện**: `select-change` chỉ khi **người dùng** đổi (hoặc API với `{ emit: true }`); gán `selectedKeys`,
`select()`… mặc định im lặng. `onSelectChange(keys)` chạy trước event.

<a id="td-table-bulk-bar"></a>
### Thanh thao tác hàng loạt (công thức, không phải component)

Nội dung (hành động, quyền, xác nhận) là của app, nên bảng không có slot — đặt `div` của bạn **trên** bảng:

```html
<div id="bulk" hidden><strong id="bulk-count"></strong>
  <button type="button" class="td-btn td-btn--sm td-btn--danger" id="bulk-delete">Xoá đã chọn</button>
  <button type="button" class="td-btn td-btn--sm td-btn--ghost" id="bulk-clear">Bỏ chọn</button></div>
<td-table id="posts" selectable row-key="id"></td-table>
```

```js
table.addEventListener('select-change', (e) => {
  bulk.hidden = e.detail.keys.length === 0;
  bulkCount.textContent = `${e.detail.keys.length} đã chọn`;
});
bulkClear.addEventListener('click', () => table.clearSelection({ emit: true }));
```

<a id="td-table-select-all"></a>
### "Chọn tất cả N kết quả" (server, kiểu Gmail — công thức)

Ô header chỉ chọn **trang này**. Chỉ khi `select-change` có `trigger: 'page'` **và** ô header thành
`aria-checked="true"` **và** `total-items` lớn hơn số dòng trang → hiện nút "Chọn tất cả {total} kết quả", ghi lại **khung
nhìn** lúc đó (`getState()`: trang, `perPage`, sort; bộ lọc; mảng `data`). Ẩn nút (và bỏ cờ) khi: mọi `select-change`
khác, `page-change`, `sort-change`, đổi bộ lọc / tải lại, gán `data` mới, `setPage()` hay đổi lựa chọn bằng API im lặng
(hai việc cuối không có event — app tự bỏ cờ khi gọi). Trong handler của nút, **kiểm lại** (ô header vẫn `"true"`, cùng
khung nhìn) trước khi bật cờ; không khớp → ẩn nút, không làm gì. Bấm → app giữ cờ `allMatching` + **bộ lọc hiện tại** và gửi **bộ
lọc** (không gửi danh sách khoá) lên server; mọi `select-change` sau đó → bỏ cờ. Bảng không biết cờ này. Demo có ví dụ.

<a id="td-table-form-submit"></a>
### Gửi form (`name`)

Có `name` → bảng gửi mỗi khoá đã chọn thành **một mục** form (`String(key)`, thứ tự chọn, **gồm cả khoá ở trang khác**),
không cần tự đồng bộ `<input hidden>`:

```php
<?php
// Trang có form: mở phiên và TẠO token trước khi render (token ngẫu nhiên 256 bit, gắn với phiên).
session_start();
$_SESSION['csrf'] ??= bin2hex(random_bytes(32));
?>
<form method="post" action="/posts/bulk-delete">
  <!-- CSRF: token gắn với phiên, server kiểm trước khi làm gì -->
  <input type="hidden" name="csrf" value="<?= htmlspecialchars($_SESSION['csrf'], ENT_QUOTES) ?>">
  <td-table selectable row-key="id" name="ids[]"></td-table>
  <button type="submit">Xoá đã chọn</button>
</form>
```

```php
<?php
// Mọi chuỗi đều gửi lên được (sửa DOM / tự POST): kiểm CSRF, kiểm hình dạng dữ liệu, rồi kiểm quyền NGAY TRONG câu xoá.
session_start();
$stored = $_SESSION['csrf'] ?? null;
$sent = $_POST['csrf'] ?? null;
// cả hai phải là chuỗi KHÁC RỖNG (phiên chưa có token → hash_equals('', '') sẽ "đúng" — chặn trước)
if ($_SERVER['REQUEST_METHOD'] !== 'POST'
    || !is_string($stored) || $stored === ''
    || !is_string($sent) || $sent === ''
    || !hash_equals($stored, $sent)) {
    http_response_code(403); exit;
}

// 1. Hình dạng: mảng, ≤ 500 phần tử, mỗi phần tử là chuỗi số thập phân, trong khoảng hợp lệ; sai → từ chối cả request.
$raw = $_POST['ids'] ?? null;
if (!is_array($raw) || count($raw) === 0 || count($raw) > 500) { http_response_code(422); exit; }
$ids = [];
foreach ($raw as $v) {
    if (!is_string($v) || !preg_match('/^[1-9][0-9]{0,17}$/', $v)) { http_response_code(422); exit; }
    $ids[$v] = (int) $v; // khoá mảng = bỏ trùng
}
$ids = array_values($ids);

// 2. Quyền + xoá trong MỘT câu, một transaction: điều kiện chủ sở hữu / tenant nằm trong WHERE
//    (không "kiểm từng id rồi xoá" — tránh TOCTOU). Số dòng xoá được ≠ số id → huỷ cả lô.
$in = implode(',', array_fill(0, count($ids), '?'));
$pdo->beginTransaction();
$stmt = $pdo->prepare("DELETE FROM posts WHERE tenant_id = ? AND owner_id = ? AND id IN ($in)");
$stmt->execute([$tenantId, $userId, ...$ids]);
if ($stmt->rowCount() !== count($ids)) { $pdo->rollBack(); http_response_code(403); exit; }
$pdo->commit();
```

Thêm lớp phòng thủ (không thay CSRF token): cookie phiên `SameSite=Lax` / `Strict`, và kiểm header `Origin` (hoặc
`Sec-Fetch-Site: same-origin`) với request đổi dữ liệu.

- Không `name` (hoặc `selectable` tắt / chưa chọn gì) → không gửi gì.
- `form.reset()` → bỏ hết + **một** `select-change` `trigger: 'reset'` (khác input thường vốn im lặng — để thanh hàng
  loạt không lệch).
- `<fieldset disabled>` hoặc `disabled` trên bảng → ô tick bị khoá, lựa chọn giữ nguyên, **không gửi**. Lưu ý: bảng giờ
  là form-associated, nên trình duyệt coi `<td-table disabled>` là **control bị khoá**: mọi cú bấm chuột bên trong (sort,
  phân trang, nút thao tác) cũng bị chặn (đo ở Chromium / Firefox / WebKit). Chỉ muốn khoá việc chọn thì dùng
  `rowSelectable = () => false`.
- Back / bfcache **không** khôi phục lựa chọn (dữ liệu bảng có thể chưa tải lại) — tự đặt `selectedKeys` nếu cần.
