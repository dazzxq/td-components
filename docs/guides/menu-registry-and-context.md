[Tài liệu](../README.md) › [Hướng dẫn](README.md) › Menu: registry tuỳ chọn và ngữ cảnh ctx

# Menu: registry tuỳ chọn và ngữ cảnh ctx

Công thức registry mục và ctx cho [`TdMenu`](../components/menu.md). Tra cứu attribute, property, method, event, hook, token: [trang chuẩn](../components/menu.md).

<a id="td-menu-registry-1"></a>
## 5. Registry tuỳ chọn: lõi định nghĩa, module/site thêm mục (0.14.0)

Đây là cơ chế "lõi nhỏ + hook" của menu: một module định nghĩa menu **theo tên**, module khác (plugin, site) chèn
thêm mục mà không phải sửa code của module gốc.

```js
// Module bài viết (lõi)
TdMenu.define('post-actions', (ctx) => [
  { label: 'Sửa', onSelect: (c) => editPost(c.postId) },                 // order mặc định 0
  { label: 'Chia sẻ', onSelect: (c) => sharePost(c.postId) },             // order 10
  { label: 'Xoá', danger: true, order: 2000,                              // luôn cuối
    when: (c) => c.canDelete === '1', onSelect: (c) => deletePost(c.postId) },
]);

// Plugin thống kê (file khác, có thể chạy TRƯỚC hoặc SAU define)
const unregister = TdMenu.register('post-actions', [
  { label: 'Xem thống kê', icon: 'info', onSelect: (c) => openStats(c.postId) },
], { group: 'stats', order: 500 });

TdMenu.has('post-actions'); // true
```

Mở menu theo tên:

```js
TdMenu.open(anchor, 'post-actions', { ctx: { postId: 7, canDelete: '1' } });
TdMenu.bind(trigger, 'post-actions', { ctx: { postId: 7 } });
```

Hoặc **khai báo trong HTML** (hợp với trang render server-side như dwp/135) và gọi `bindAll()` **một lần**:

```html
<button type="button" class="td-menu-btn" aria-label="Thao tác"
        data-td-menu="post-actions" data-td-menu-post-id="7" data-td-menu-can-delete="1">···</button>
```

```js
const unbindAll = TdMenu.bindAll();          // root mặc định = document
// hoặc giới hạn trong một vùng: TdMenu.bindAll(document.querySelector('#feed'))
```

Quy tắc sắp xếp và nhóm:

| Quy tắc | Chi tiết |
|---|---|
| `order` của mục base (`define`) | mặc định `vị trí × 10` (0, 10, 20…) nếu item không tự khai `order` |
| `order` của mục `register` | `item.order` → `opts.order` → mặc định `1000` (nối cuối) |
| Bằng `order` | giữ thứ tự khai báo/đăng ký |
| `group` (tuỳ chọn của `register`) | đổi nhóm giữa hai mục liền nhau → tự chèn separator. Mục base và mục đăng ký không có `group` chung một nhóm mặc định |
| `when(ctx)` | trả `false` → ẩn mục. `when` throw → ẩn mục + `console.warn`. Áp dụng cho **mọi** danh sách, kể cả mảng thường |
| Separator | tự gộp: không có separator ở đầu, cuối, hay hai cái liền nhau |
| `define` lần hai cùng tên | **thay** danh sách base (các mục `register` vẫn giữ) |
| Tên chưa có gì | `open()` → `console.warn` + trả `null` (menu đang mở, nếu có, vẫn mở) |
| Mọi mục bị ẩn | `open()` trả `null` |

Mảng truyền vào `define`/`register` được **sao chép** tại thời điểm gọi; sửa mảng gốc sau đó không ảnh hưởng.
`undefine()` / `unregister()` chỉ gỡ đúng phần đóng góp của chính nó (một `undefine` cũ không gỡ được định nghĩa mới
hơn).

<a id="td-menu-registry-2"></a>
## 6. Ngữ cảnh `ctx`

`ctx` được dựng mỗi lần mở và truyền cho builder `(ctx) => items`, `when(ctx)` và `onSelect(ctx)`:

```text
ctx = {
  ...opts.ctx,                      // dữ liệu bạn truyền qua open()/bind()
  ...data-td-menu-* của anchor,     // camelCase, luôn là CHUỖI
  anchor,                           // phần tử anchor
  name,                             // tên menu đã đăng ký ('' nếu là danh sách thường)
}
onSelect nhận thêm: item (object item gốc của bạn), checked (boolean)
```

- `data-td-menu-post-id="7"` → `ctx.postId === '7'` (chuỗi; tự `Number()` nếu cần). `data-td-menu` (không hậu tố)
  là tên menu, không vào `ctx`.
- Thứ tự ghi đè: `data-td-menu-*` thắng `opts.ctx` khi trùng khoá.
- Các khoá dành riêng bị bỏ qua nếu bạn truyền: `__proto__`, `constructor`, `prototype`, `anchor`, `name`, `item`,
  `checked`.
