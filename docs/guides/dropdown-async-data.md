[Tài liệu](../README.md) › [Hướng dẫn](README.md) › Dropdown: nạp danh sách bất đồng bộ và tìm phía server

# Dropdown: nạp danh sách bất đồng bộ và tìm phía server

Công thức nạp danh sách từ server cho [`<td-dropdown>`](../components/dropdown.md): `load` và `search`. Tra cứu attribute / property / event: [trang Dropdown](../components/dropdown.md).

<a id="td-dropdown-async-data-12"></a>
## 12. Nạp danh sách bất đồng bộ (`load`, 0.86.0)

Danh sách lớn hoặc lấy từ API: gán một hàm trả `Promise` của mảng option. Dropdown gọi nó **một lần**, ở lần mở menu đầu
tiên; trong lúc chờ, menu hiện "Đang tải…".

```js
const dd = document.querySelector('#customer');
dd.load = async () => {
  const res = await fetch('/api/customers');
  if (!res.ok) throw new Error(res.statusText);
  return res.json();           // mảng option như mục 1 / 1b
};
// danh sách đổi ở server → nạp lại (menu mở hay đóng đều được)
const ok = await dd.reload();  // true = đã gán options; false = lỗi / bị lần nạp mới hơn thay / không có load
```

- **Chỉ tự gọi một lần.** Nạp xong thì các lần mở sau không gọi lại; muốn nạp lại dùng `reload()` hoặc gán `load` mới.
- **Lỗi** (promise reject, hàm ném lỗi, kết quả không phải mảng hoặc có phần tử không phải object): menu hiện "Không tải được" và nút "Thử lại". Bấm nút
  hoặc nhấn Enter (khi không có dòng nào đang active) để nạp lại. Focus vẫn ở trigger / ô tìm, menu không đóng. Lỗi được
  ghi `console.warn('td-dropdown: load failed', err)`. Đóng rồi mở lại sau lỗi **không** tự gọi lại: menu vẫn hiện lỗi và
  nút.
- **Chỉ lần nạp mới nhất có hiệu lực.** Gọi `reload()` chồng nhau, gán `load` mới (kể cả `null`) hoặc `destroy()` → kết
  quả của lần cũ bị bỏ (lần cũ trả `false`). Gán `load = null` xoá ngay chữ "Đang tải…" / lỗi.
- Kết quả đi qua `options` như gán tay: attribute `value` hoặc `setValue()` gọi trước đó được áp khi danh sách về. Menu
  đang mở thì giữ chữ tìm; chưa có dòng active thì đặt như lúc mở (↓ mở → dòng đầu, End → dòng cuối…).
- Option đã có sẵn (gán trước `load`) vẫn hiện trong lúc tải.
- Chữ: `TdDropdown.labels.loading`, `loadError`, `retry`. Dòng trạng thái là `role="status"` sẵn có của menu (trình đọc
  màn hình đọc "Đang tải…" rồi kết quả), listbox mang `aria-busy="true"` khi đang tải.
- Không có trong adapter PHP: muốn có danh sách khi không JS thì in `<select>` (mục 9).

**Danh sách lớn (0.86.0).** Hơn 200 option (sau khi lọc) → trình duyệt bỏ qua dàn trang các dòng ngoài màn hình
(`content-visibility: auto`); mọi dòng vẫn có trong DOM nên bàn phím, `aria-activedescendant` và tìm kiếm không đổi.
2000 option có icon + mô tả + nhóm: mở menu và gõ tìm đều dưới mức người dùng thấy giật (số đo ở CHANGELOG 0.86.0).
Trình duyệt cũ (Firefox < 125, Safari < 18) vẫn đúng, chỉ chậm hơn.

<a id="td-dropdown-async-data-12b"></a>
## 12b. Tìm phía server (`search`, 0.108.0)

Danh sách quá lớn để nạp hết (sản phẩm, khách hàng), cần tìm theo SKU / tên ngắn ở server mỗi lần gõ: gán `search` là hàm
`(query, { signal }) => Promise<option[]>`. Không gán `search` → lọc cục bộ như cũ.

```js
const dd = document.querySelector('#related');   // <td-dropdown mode="action" keep-open min-chars="2" search-delay="250">
dd.search = async (query, { signal }) => {
  const res = await fetch(`/api/products?q=${encodeURIComponent(query)}`, { signal });
  if (!res.ok) throw new Error(res.statusText);
  return res.json();                              // mảng option như mục 1 / 1b (image, description, meta, disabled…)
};
dd.options = recentProducts;                      // tuỳ chọn: danh sách gốc hiện khi chưa gõ đủ ký tự
```

- **Khi nào gọi.** Mỗi lần gõ: chữ đã trim dài ≥ `min-chars` (mặc định 1) → gọi sau `search-delay` ms (mặc định 250)
  kể từ phím cuối, với chữ đã trim. Gõ tiếp, `close()`, gán `search` mới, `destroy()` hay gỡ khỏi DOM → huỷ debounce và
  `abort()` request đang chạy (`signal`); kết quả về muộn (kể cả khi hàm lờ `signal`) bị bỏ.
- **Dưới ngưỡng** (kể cả chữ rỗng khi vừa mở): không gọi server; menu hiện **danh sách gốc** (`options` / `<select>` /
  `load`, đúng thứ tự nhóm, không lọc; không đưa thì rỗng) và dòng gợi ý `labels.searchMinChars` (dòng `role="status"`,
  trình đọc màn hình đọc). `min-chars="0"` → mở menu là gọi `search('')` ngay.
- **Kết quả** hiện đúng thứ tự server trả: **không** lọc cục bộ, **không** chia nhóm (kể cả khi có `groups`), không dùng
  `search-fields`. Kết quả **không** vào `options` (`el.options` giữ nguyên danh sách gốc). Dòng active = dòng bật đầu tiên.
- **Trong lúc chờ.** Đang hiện kết quả của chữ trước → giữ các dòng đó tới khi kết quả mới về; quá 400 ms thì hiện
  "Đang tìm…" + `aria-busy`. Vừa vượt ngưỡng (chưa có kết quả nào) → danh sách trống và "Đang tìm…" ngay (danh sách gốc
  không bao giờ được hiện như kết quả của một chữ tìm).
- **Lỗi** (reject, ném lỗi, kết quả không phải mảng object): "Không tìm được." + nút "Thử lại" (bấm, hoặc Enter khi không
  có dòng active → chạy lại chữ hiện tại, không debounce) + event `search-error` `{ query, error }` + `console.warn`.
  Trạng thái của `load` không bị đụng tới.
- **Chọn ở chế độ select:** chọn một kết quả → nó là mục đang chọn (chữ trigger + giá trị form lấy từ nó) dù không có
  trong `options`. Lưu ý: giá trị ban đầu (`value`, `setValue()`) vẫn tra trong `options`, và gán `options` mới vẫn bỏ
  lựa chọn không còn trong danh sách → muốn có giá trị sẵn thì đưa mục đó vào `options` / `<select>`.
- **`mode="action"` + `keep-open`:** chọn xong menu vẫn mở, giữ chữ tìm và kết quả (không gọi lại server), dòng active
  nhảy sang dòng kế. Option `disabled: true` trong kết quả hiện mờ, không chọn được.
- **Công thức: đánh dấu dòng đã chọn** — đặt `item.disabled = true` trong `onPick` (hoặc listener `pick`). Với kết quả
  server, sau khi `onPick` + `pick` chạy xong dropdown vẽ lại các dòng từ **chính** các object đó (giữ vị trí cuộn), nên
  dòng vừa chọn mờ ngay; dòng active nhảy sang dòng chọn được kế tiếp (không có thì dòng trước, không có nữa thì không
  dòng nào), tính theo trạng thái sau handler.

  ```js
  dd.onPick = (item) => { item.disabled = true; addRelated(item.value); };
  ```
- **Ô tìm luôn có** khi gán `search`, kể cả `searchable="false"`. Gán / gỡ `search` lúc menu đang mở: ô tìm hiện / biến
  mất tại chỗ (menu vẫn mở, focus vào ô tìm / về trigger); gỡ `search` → lọc cục bộ lại theo chữ đang gõ.
- Type-ahead trên trigger đóng giữ nguyên (chạy trên các dòng đang có, không gọi server). Gán trước khi define vẫn nhận.
- Chữ: `TdDropdown.labels.searchMinChars` (`{n}` = `min-chars`), `searching`, `searchError`; nút dùng `retry`.
