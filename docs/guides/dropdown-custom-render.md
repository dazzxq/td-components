[Tài liệu](../README.md) › [Hướng dẫn](README.md) › Dropdown: tự vẽ dòng và giá trị

# Dropdown: tự vẽ dòng và giá trị

Công thức tự vẽ nhãn dòng (`renderOption`) và giá trị trên trigger (`renderValue`) của [`<td-dropdown>`](../components/dropdown.md). Tra cứu attribute / property / event: [trang Dropdown](../components/dropdown.md).

<a id="td-dropdown-custom-render-13"></a>
## 13. Tự vẽ nhãn dòng (`renderOption`, 0.87.0)

`renderOption(item, { query, selected })` trả nội dung cho phần **nhãn** của mỗi dòng option (dòng thường và dòng giàu
thông tin). Icon, mô tả, trạng thái, meta, dấu tích vẫn dựng từ field như cũ.

```js
dd.renderOption = (item, { query }) => {
  const i = query ? item.label.toLowerCase().indexOf(query.toLowerCase()) : -1;
  if (i < 0) return null; // nhãn chữ mặc định
  const span = document.createElement('span');
  const mark = document.createElement('mark');
  mark.textContent = item.label.slice(i, i + query.length);
  span.append(item.label.slice(0, i), mark, item.label.slice(i + query.length));
  return span;
};
```

- Trả **Node** → chèn vào nhãn; trả **chuỗi** → chèn dạng chữ (không bao giờ là HTML); `null` / `''` / ném lỗi → nhãn chữ
  mặc định (lỗi ghi `console.error`).
- Không áp cho trigger (trigger dùng `renderValue`, [mục 13b](#13b-tự-vẽ-giá-trị-trên-trigger-rendervalue-01340)), dòng "Không chọn", dòng "Thêm mới". Tìm kiếm, type-ahead và tên đọc cho trình đọc màn hình vẫn
  theo `label` / `keywords`.
- Node **không được chứa phần tử nhận focus** (link, nút, input): cả dòng là một `option`. Site chịu trách nhiệm nội dung
  Node của mình (dựng bằng DOM API, đừng gán `innerHTML` từ dữ liệu người dùng).
- Có `renderOption` thì chiều cao menu luôn đo thật (Node có thể cao hơn dòng chuẩn).

<a id="td-dropdown-custom-render-13b"></a>
## 13b. Tự vẽ giá trị trên trigger (`renderValue`, 0.134.0)

`renderValue(item, { label })` trả nội dung cho **giá trị đang chọn** trên trigger (`label` = chữ mặc định, đã theo
`label-key`). Ví dụ "Tình trạng" dùng cùng một huy hiệu màu ở dòng menu và trên trigger:

```js
const TONE = { new: '#16a34a', used: '#ca8a04', broken: '#dc2626' }; // màu do site quyết

function statusBadge(item) {
  const b = document.createElement('span');
  b.className = 'site-status-badge'; // padding / bo góc: CSS của site
  b.textContent = item.label;
  b.style.backgroundColor = TONE[item.value] || '#6b7280'; // CSSOM: hợp lệ dưới CSP strict
  b.style.color = '#fff';
  return b; // mỗi lần gọi một Node MỚI
}

dd.renderOption = (item) => statusBadge(item);
dd.renderValue = (item) => statusBadge(item);
```

- Trả **Node** → chèn vào giá trị; trả **chuỗi** → chèn dạng chữ (không bao giờ là HTML); `null` / `''` / ném lỗi → chữ
  mặc định (lỗi ghi `console.error`).
- Chỉ áp khi **đang chọn một option** ở chế độ chọn. Placeholder (chưa chọn) và `mode="action"` vẫn là chữ. Dropdown chỉ
  chọn một giá trị (`<select multiple>` không được nâng cấp), nên không có trigger nhiều giá trị.
- Ảnh / chấm màu / icon đầu trigger vẫn giữ (tắt bằng `trigger-icon="none"` nếu huy hiệu đã đủ). Nội dung của site được
  `aria-hidden`; một bản chữ ẩn (`td-sr-only`) của nhãn giữ nguyên giá trị trình đọc màn hình đọc, và `title` khi bị
  cắt `…` vẫn là nhãn. Tên của trigger (`<label>` / `aria-label`) không đổi.
- Màu và kích thước của Node: chỉ qua CSSOM (`el.style.x = …`) hoặc class + CSS của site — không `style="…"`, không
  `innerHTML` từ dữ liệu. Node **không được chứa phần tử nhận focus** (trigger là một nút). Giữ Node cao một dòng: trigger
  không tự cao lên cho vừa; phần rộng quá bị cắt.
- Mỗi lần gọi trả một Node mới: một Node chỉ nằm được một chỗ (dùng chung một Node cho dòng menu và trigger thì nó bị
  chuyển đi).
- Được gọi lại khi giá trị đổi (người dùng chọn, `setValue`, `options` / `updateData`), khi vẽ lại và khi gán / gỡ hàm.
  Gán trước khi define vẫn nhận.
