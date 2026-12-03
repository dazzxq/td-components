[Tài liệu](../README.md) › [Tra cứu](README.md) › Hợp đồng markup render phía server

# Hợp đồng markup render phía server (WordPress / PHP thuần)

Tra cứu các attribute server render sẵn (lightbox, menu, hovercard, tooltip, control form) để JS chỉ cần `bind` / `bindAll` một lần. Cách đặt kit và tích hợp theo từng nền: [Tích hợp với WordPress (dwp) và PHP thuần (135)](../guides/wordpress-php.md).

<a id="wordpress-php-markup"></a>

## Hợp đồng markup render phía server

Các attribute dưới đây là **API công khai** — server render sẵn, JS chỉ cần `bind`/`bindAll` một lần.

### Lightbox (`TdLightbox.bind(root, { attrPrefix })`, mặc định prefix `td`)

Bảng attribute `data-td-lightbox*` (kể cả `-width` / `-height`), thứ tự tìm `src` và `caption` ghi đầy đủ ở [lightbox.md › Markup + `bind()`](../components/lightbox.md#3-markup--bind). Server chỉ cần render sẵn các attribute đó; `attrPrefix: 'dwp'` đổi mọi tên thành `data-dwp-lightbox-*`.

```html
<div data-td-lightbox-group>
  <figure>
    <a href="https://cdn.example.com/p/1-full.jpg" data-td-lightbox-item>
      <img src="https://cdn.example.com/p/1-thumb.jpg" alt="Hồ Gươm lúc bình minh">
    </a>
    <figcaption>Hồ Gươm, 6:10 sáng</figcaption>
  </figure>
  <a href="#" data-td-lightbox-item data-td-lightbox-type="video"
     data-td-lightbox-src="https://cdn.example.com/v/2.mp4" data-td-lightbox-poster="https://cdn.example.com/v/2.jpg">
    <img src="https://cdn.example.com/v/2-thumb.jpg" alt="Video phố cổ">
  </a>
</div>
```

### Menu (`TdMenu.bindAll(root)`)

| Attribute | Ý nghĩa |
|---|---|
| `data-td-menu="tên"` | trigger mở menu đã `define`/`register` với tên đó |
| `data-td-menu-*` | thêm vào `ctx` (camelCase, chuỗi): `data-td-menu-post-id="7"` → `ctx.postId === '7'` |
| `disabled` / `aria-disabled="true"` | trigger không mở |

Tên `anchor`, `name`, `item`, `checked`, `__proto__`, `constructor`, `prototype` bị bỏ qua trong ctx.

### Hovercard (`TdHovercard.bindAll(root)`)

Bốn attribute của trigger (`data-td-hovercard`, `-template`, `-label`, `-cache`): [Hovercard › Attribute](../components/hovercard.md#attribute-trên-trigger). Dùng `-template` khi có thể (clone `<template>`, không parse chuỗi).

```php
<a href="/u/<?= (int) $user['id'] ?>" data-td-hovercard-template="hc-user-<?= (int) $user['id'] ?>"
   data-td-hovercard-label="<?= h('Hồ sơ ' . $user['name']) ?>"><?= h($user['name']) ?></a>
<template id="hc-user-<?= (int) $user['id'] ?>">
  <strong><?= h($user['name']) ?></strong>
  <p><?= h($user['bio']) ?></p>
</template>
```

### Tooltip (tự khởi tạo khi import `@dazzxq/td-components/tooltip`)

| Attribute | Ý nghĩa |
|---|---|
| `data-tooltip="text"` (alias `data-dwp-tooltip`) | nội dung (text) |
| `data-tooltip-position="top|bottom|left|right"` (alias `data-tooltip-pos`, `data-dwp-tooltip-pos`) | vị trí, mặc định `top` |
| `data-tooltip-color`, `data-tooltip-text-color` | chip màu đặc (qua `safeColor`) |

### Control form

Cách nhanh nhất là helper của [adapter PHP](../guides/php-adapter.md): `td_button`/`td_link`/`td_field`/`td_checkbox`/`td_toggle`
in control native đúng hợp đồng DOM (không cần JS), `td_dropdown` in `<td-dropdown>` bọc `<select>` (upgrade khi nạp
module). Khi cần hành vi JS thì viết custom element:

Mọi attribute trong trang component (`value`, `label`, `required`, `error-text`, `min`, `max`…) render được từ server.
Đặc biệt:

- `td-chip-input value` là **JSON**: `value="<?= h(json_encode($tags, JSON_UNESCAPED_UNICODE)) ?>"` (mảng chuỗi hoặc
  `{ value, label }`). JSON sai → bị bỏ qua + `console.warn`.
- `td-datetime-picker value` theo dạng hiển thị `dd/mm/yyyy - hh:mm`; từ DB dùng `setDBValue()` trong JS, hoặc format ở
  PHP: `date('d/m/Y - H:i', strtotime($row['taken_at']))`.
- Lỗi validate sau POST (không AJAX): render lại form với `error-text="<?= h($errors['x'] ?? '') ?>"` và `value` cũ.
