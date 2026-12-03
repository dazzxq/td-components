[Tài liệu](../README.md) › [Hướng dẫn](README.md) › Button: disabled, form, nút bật/tắt và bề mặt dày đặc

# Button: disabled, form, nút bật/tắt và bề mặt dày đặc

Công thức disabled, form và ARIA cho [`<td-button>`](../components/button.md). Tra cứu attribute, property, method, event, hook, token: [trang chuẩn](../components/button.md).

<a id="td-button-forms-1"></a>
## Disabled

```html
<td-button disabled>Không bấm được</td-button>
```

```js
btn.setDisabled(true);  // = setAttribute('disabled', '')
```

`disabled` là disabled native của `<button>` (với link: xem [Nút dạng link](../components/button.md#nút-dạng-link-href)): không click,
không focus, ra khỏi thứ tự Tab. Giao diện: nền nhạt đặc,
chữ xám, viền nhạt, không bóng (xem [Tương phản](../components/button.md#tương-phản-và-các-đánh-đổi-có-chủ-đích)).

<a id="td-button-forms-2"></a>
## Dùng trong form

`td-button` không phải form-associated, nhưng nó render một `<button>` thật trong light DOM, nên `type` hoạt động với
`<form>` bao quanh như nút thường:

```html
<form id="profile" action="/profile" method="post">
  <td-input-field name="name" label="Họ tên" required></td-input-field>
  <td-button type="submit">Lưu</td-button>
  <td-button type="reset" variant="secondary">Nhập lại</td-button>
  <td-button variant="secondary">Không làm gì với form</td-button>
</form>
```

- `type` mặc định là `button` (bấm **không** submit form). Chỉ nhận `button` | `submit` | `reset`; giá trị khác rơi
  về `button`.
- `name` / `value` (0.18.0) được chuyển xuống `<button>` bên trong — đó là **submitter thật**, nên submit native và
  `new FormData(form, e.submitter)` có cặp `name=value` của **đúng nút được bấm**. Đổi / gỡ attribute cập nhật tại chỗ
  (gỡ `name` → không gửi gì). Property `el.name` / `el.value` đọc/ghi attribute. Không có `name` thì nút không gửi dữ
  liệu gì. `form` **không** được chuyển xuống (nút luôn thuộc `<form>` bao quanh).

```html
<form method="post" action="/don-hang/12">
  <td-button type="submit" name="action" value="approve" variant="success">Duyệt</td-button>
  <td-button type="submit" name="action" value="reject" variant="danger">Từ chối</td-button>
</form>
<!-- bấm "Từ chối" → POST action=reject -->
```

- Nút `disabled` với `type="submit"` không submit.

<a id="td-button-forms-3"></a>
## Nút bật/tắt, nút mở menu (ARIA trạng thái, 0.19.0)

`aria-pressed`, `aria-expanded`, `aria-controls`, `aria-haspopup` đặt trên `<td-button>` được **chuyển xuống**
`<button>` / `<a>` bên trong (phần tử có role mà trình đọc màn hình đọc). Đổi attribute → cập nhật tại chỗ (không
render lại, không mất focus); gỡ attribute → gỡ ở dưới. Host vẫn giữ attribute của bạn.

```html
<!-- nút bật/tắt -->
<td-button variant="secondary" aria-pressed="false" id="bold">Đậm</td-button>
<!-- nút mở menu -->
<td-button variant="secondary" aria-haspopup="menu" aria-expanded="false" aria-controls="user-menu">Tài khoản</td-button>
```

```js
const b = document.getElementById('bold');
b.addEventListener('click', () => b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true')));
```

| Attribute | Giá trị được chuyển |
|---|---|
| `aria-pressed` | `true` \| `false` \| `mixed` |
| `aria-expanded` | `true` \| `false` |
| `aria-haspopup` | `true` \| `false` \| `menu` \| `listbox` \| `tree` \| `grid` \| `dialog` |
| `aria-controls` | nguyên văn (danh sách id cách nhau bởi dấu cách); rỗng / toàn khoảng trắng → không chuyển |

Giá trị ngoài danh sách (ví dụ `aria-pressed="yes"`) **không** được chuyển xuống và có `console.warn` một lần. Chỉ
đúng 4 attribute này (và `aria-label`) được chuyển; các `aria-*` khác nằm lại trên host.

<a id="td-button-forms-4"></a>
## Nút trong bảng, vùng dày đặc hoặc trên bề mặt nổi

Từ 0.20.0 nút không bao giờ có `backdrop-filter`, nên đặt trong `.td-table`, trong `data-td-density="dense"` hay bên trong
modal / menu đều giống nhau, không cần xử lý riêng (`data-td-density` vẫn đặt được, không còn tác dụng với nút):

```html
<div data-td-density="dense">
  <td-button size="sm" variant="secondary">Sửa</td-button>
  <td-button size="sm" variant="danger">Xoá</td-button>
</div>
```
