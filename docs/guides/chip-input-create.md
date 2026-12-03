[Tài liệu](../README.md) › [Hướng dẫn](README.md) › Chip input: tạo mục mới (allow-create)

# Chip input: tạo mục mới (allow-create)

Công thức tạo mục mới cho [`<td-chip-input>`](../components/chip-input.md). Tra cứu attribute, property, method, event, hook, token: [trang chuẩn](../components/chip-input.md).

<a id="td-chip-create-1"></a>
## 6. Tạo mục mới (`allow-create`, `create`)

Có `allow-create`: khi chữ đã gõ không trùng (không phân biệt dấu) với gợi ý nào hay mục đã chọn nào, cuối danh sách có
dòng `Thêm “{text}”`; `Enter` không có gợi ý active cũng tạo mục. Mặc định mục mới là `{ value: text, label: text }`
(chữ đã gộp khoảng trắng, cắt theo `max-length`).

Muốn lưu lên server trước (lấy id thật), gán `create`:

```js
authors.create = async (text) => {
  const res = await fetch('/api/authors', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: text }),
  });
  if (!res.ok) {
    authors.setError('Không tạo được tác giả');
    return null;                                   // null = từ chối, chữ vẫn giữ trong ô
  }
  const row = await res.json();
  return { value: String(row.id), label: row.name };
};
```

- Trả object (hoặc Promise object) → thêm như người dùng chọn (phát `change`).
- Trả `null` / `undefined` → không thêm gì. `throw` → ghi `console.error`, coi như `null`.
- Trong lúc `create` đang chạy, lần tạo khác bị bỏ qua. `setValue()`, reset form hoặc gỡ phần tử trong lúc chờ → kết
  quả bị huỷ. Người dùng gõ tiếp trong lúc chờ → mục vẫn được thêm nhưng chữ mới không bị xoá.

**Dòng hành động ngoài (`create-label`, 0.117.0).** Muốn vừa cho gõ tự do (chip thường) vừa có lối "tạo bản ghi thật" ở
server, đặt thêm `create-label` cùng `allow-create` (không cần `selection-only`):

```html
<td-chip-input name="but_danh[]" label="Bút danh" allow-create create-label='Tạo bút danh “{text}”'></td-chip-input>
```

```js
penNames.addEventListener('create', async (e) => {
  const row = await api.createPenName(e.detail.query);
  penNames.addItem({ value: String(row.id), label: row.name });
});
```

- Sau dòng `Thêm “{text}”` có thêm một dòng ghim đáy (cùng kiểu dòng `create-label` của multi-select, màu
  `--td-dropdown-create-fg`). Nhãn là `create-label` với **mọi** `{text}` thay bằng chữ đã gõ (đã làm sạch, cắt theo
  `max-length`); nhãn không có `{text}` dùng nguyên văn. Nhãn đặt bằng text, không bao giờ là HTML.
- Hiện khi cùng điều kiện với dòng `Thêm`: có chữ, không trùng (không phân biệt dấu) nhãn / value của mục đã chọn hay
  gợi ý nào, chưa đầy `max-items`, không disabled. Không hiện lúc đang tải / lỗi tìm.
- Gõ không bao giờ làm dòng nào active. `Enter` khi chưa có dòng active vẫn như cũ (khớp đúng → chọn; không thì tạo chip
  thường qua `create` hook). ↑ / ↓ tới được cả hai dòng.
- Bấm / Enter trên dòng này: popup đóng, chữ gõ bị xoá, focus ở lại ô, phát **một** event `create` `{ query }`. **Không**
  thêm chip, **không** gọi hook `create(text)`, **không** phát `change`; app tạo bản ghi rồi gọi `addItem`.

**Dòng hành động khi chưa gõ (`create-empty-label`, 0.127.0).** Muốn một lối "tạo mới" cố định ngay khi mở danh sách mà
chưa gõ gì (thay cho nút rời bên cạnh ô), đặt `create-empty-label` cùng `show-on-focus` (chế độ thường, không cần
`allow-create`):

```html
<td-chip-input name="but_danh[]" label="Bút danh" show-on-focus create-empty-label="Tạo bút danh mới"></td-chip-input>
```

```js
penNames.addEventListener('create', (e) => {
  if (e.detail.query === '') openPenNameForm(); // chưa gõ gì → host tự mở form
});
```

- Khi danh sách mở với ô rỗng, cuối danh sách có một dòng ghim đáy (cùng kiểu dòng `create-label` ở trên: icon `+`,
  `--td-dropdown-create-fg`). Nhãn đặt bằng text, không bao giờ là HTML. Có cả khi không có gợi ý nào (popup chỉ còn dòng
  này, không có "Không có kết quả").
- Bấm / Enter trên dòng này: popup đóng, phát **một** event `create` `{ query: '' }`. **Không** thêm chip, **không** phát
  `change`. Gõ chữ → dòng biến mất, dòng `Thêm “{text}”` / dòng `create-label` như cũ.
- Không hiện khi đã đầy `max-items`, disabled, đang tải / lỗi tìm. Bị bỏ qua ở `selection-only` (ở đó `create-label` đã có dòng
  khi ô rỗng). Đổi / gỡ attribute khi popup đang mở → popup đóng.
- Cỡ ảnh đại diện trong từng dòng gợi ý: kit **không** có token cho cỡ này; dùng `renderOption` và CSS của host.
