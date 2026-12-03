[Tài liệu](../README.md) › [Tra cứu](README.md) › Media picker: giới hạn dữ liệu, facet, form metadata

# Media picker: giới hạn dữ liệu, facet, form metadata

Giới hạn kit áp lên dữ liệu adapter trả về, quy tắc giữ giá trị facet và hợp đồng form metadata của [`TdMediaPicker`](../components/media-picker.md). Tổng quan: [trang `media-picker`](../components/media-picker.md).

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
| `text` / `url` | [`td-input-field`](../components/input-field.md) `type=text` / `url` | chuỗi |
| `textarea` | `td-input-field type=textarea autoresize` | chuỗi |
| `select` | [`td-dropdown`](../components/dropdown.md) (`options`; `loadOptions('')` gọi một lần khi dựng form; `createOption` → dòng "Thêm mới" / "Thêm “{query}”") | `Scalar` giữ kiểu |
| `multiselect` | [`td-chip-input`](../components/chip-input.md) (không `createOption` → `selection-only`; tìm bằng `loadOptions`; có `createOption` → `allow-create`) | `Scalar[]` |
| `date` | [`td-datetime-picker`](../components/datetime-picker.md) `mode=date`, năm 1900–2199 | `'YYYY-MM-DD'` hoặc `null` |
| `readonly` | chữ trong `<dl>` | chỉ hiển thị — không bao giờ có trong `update().fields` |

`helpText` → `helper-text` của `td-input-field`; với control khác là một đoạn `p.td-field__note`. `label`, `helpText`, nhãn
option đều là **text** — descriptor không nhận HTML. Không control nào có `name` (form ảo, không lọt vào `<form>` của trang).
Cùng bộ control này dựng các ô `uploadFields` trong dialog tải lên.
