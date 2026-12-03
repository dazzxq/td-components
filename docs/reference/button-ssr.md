[Tài liệu](../README.md) › [Tra cứu](README.md) › Button: hợp đồng SSR button@1

# Button: hợp đồng SSR button@1

Hợp đồng hydrate tại chỗ của [`<td-button>`](../components/button.md). Attribute, property, event, token: [trang chuẩn](../components/button.md).

<a id="td-button-ssr-1"></a>
## Hợp đồng SSR `button@1` — hydrate tại chỗ (0.25.0)

Muốn **cả** nút có dáng ngay khi chưa có JS **và** đủ tính năng component (`loading`, `run()`, đổi attribute…) mà
không bị "nháy" chữ trần lúc module tải: dùng [chế độ element của adapter PHP](../guides/php-adapter.md#chế-độ-element-ssr--hydrate-tại-chỗ-0250)
(`'element' => true` hoặc `Td::configure(…, ['ssr_elements' => true])`). PHP in host đánh dấu + đúng control mà
`td-button` sẽ tự render:

```html
<td-button data-td-ssr="button@1" variant="primary" size="md" label="Lưu" type="submit" name="action" value="save">
  <button class="td-btn td-btn--primary td-btn--md" type="submit" name="action" value="save"><span class="td-btn__label">Lưu</span><span class="td-btn__spinner td-spinner td-spinner--sm" aria-hidden="true" hidden>…</span></button>
</td-button>
```

Khi module nạp, `td-button` **nhận** markup đó thay vì render lại:

- **Điều kiện nhận** (`canHydrate()`): host có `data-td-ssr="button@1"`; con trực tiếp duy nhất là `.td-btn`; cấu trúc
  bằng đúng cái `render()` sẽ sinh ra với attribute **hiện tại** của host (đọc sau khi đã áp property gán sớm, kể cả
  attribute đổi trước khi define): thẻ (`<a>` ⇔ host có `href`), class variant / size / `full-width`, `type`,
  `target` / `rel` / `download`, icon (tên registry + vị trí), text nhãn, spinner. Host có `color` / `text-color` →
  không nhận. Mọi node được giữ (control, nhãn, ô icon, spinner) chỉ được mang attribute trong **allowlist** đúng với
  những gì helper PHP / `render()` sinh ra — có `on*`, `style`, `formaction`, `form*`, `popovertarget`… → không nhận,
  render lại sạch (hydrate chỉ tin markup của helper kit).
- **Trạng thái áp tại chỗ** (không render lại): `loading`, `disabled`, `name` / `value`, `aria-label`,
  `aria-pressed` / `aria-expanded` / `aria-haspopup` / `aria-controls`, giá trị `href`, spinner `hidden`. Không phát
  sự kiện nào.
- **Giữ nguyên:** node `<button>` / `<a>` (ai đang giữ tham chiếu vẫn đúng), focus, kích thước (không xô layout).
- **Không khớp** → render như cũ, không lỗi. `data-td-ssr` bị gỡ sau lần kết nối đầu (nhận hay không).
- **Gỡ ra rồi gắn lại** (di chuyển node): từ 0.25.0 `td-button` **gắn lại listener tại chỗ**, không render lại (giữ
  node, không nhân đôi listener — kể cả khi attribute cấu trúc đổi trong lúc tách khỏi trang) — áp cho mọi
  `td-button`, kể cả tạo bằng JS. Trước khi gắn lại, markup được **kiểm lại** (`canRebind()`): bị sửa lúc tách
  (cấu trúc, hoặc attribute ngoài allowlist như `formaction`, `style`) → render lại.
- Link SSR có `tabindex` / `role` riêng (qua `attrs` của `td_link`): giữ khi hydrate, `loading` / `disabled` tạm ghi
  đè, tắt state thì **khôi phục** giá trị riêng đó.
- `<td-button>` tạo bằng JS hoặc viết tay **không** có dấu: không đổi gì (render như trước). Trước khi module nạp,
  host viết tay được `td.css` giữ chỗ chiều cao (`min-height` 2.5rem; `size="sm"` 2rem, `size="lg"` 3rem) để đỡ xô
  layout — nhưng chỉ SSR mới hết nháy hẳn.

`TdButton.SSR_SCHEMA` (= `1`) là phiên bản **cấu trúc markup**, không phải phiên bản gói; chỉ tăng khi giả định
hydrate đổi.
