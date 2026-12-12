[Tài liệu](../README.md) › [Hướng dẫn](README.md) › WordPress: công thức plugin và REST

# WordPress (dwp): lightbox, wp.media, menu registry, hovercard REST

Công thức cho site WordPress: lightbox với markup dwp sẵn có, mở `wp.media` từ trong modal / drawer, menu registry cho plugin, hovercard qua REST. Đặt kit, đăng ký CSS / module, nonce CSP và escaping: [Tích hợp với WordPress (dwp) và PHP thuần (135)](wordpress-php.md).

<a id="wordpress-php-wp-recipes"></a>

## Lightbox với markup dwp sẵn có (`attrPrefix: 'dwp'`)

Nội dung dwp đã render `data-dwp-lightbox-*`. `TdLightbox.bind()` đọc được trực tiếp:

```js
import { TdLightbox } from '@dazzxq/td-components/lightbox';

const CDN = new Set([location.host, 'cdn.aetv.vn']);
TdLightbox.bind(document, {
  attrPrefix: 'dwp', // đọc data-dwp-lightbox, -item, -group, -src, -caption, -type, -poster, -provider
  isAllowedUrl: (url) => {
    try {
      const u = new URL(url, location.href);
      return u.protocol === 'https:' && CDN.has(u.host);
    } catch {
      return false;
    }
  },
  // Bỏ qua click mà module video của dwp tự xử lý (dwp đánh dấu nhóm bằng data-dwp-lightbox-video)
  filter: (el) => !el.closest('[data-dwp-lightbox-video]'),
  panel: true, // cột thông tin hiện caption
});
```

Lưu ý khi chuyển:

- td **không** đọc `data-dwp-lightbox-video` và `data-dwp-lightbox-extra` (hai cờ riêng của lightbox dwp). Loại video
  lấy từ `data-dwp-lightbox-type="video"`; phần "extra" chuyển sang hook `toolbar`/`panel`.
- **Đừng bật cùng lúc** `@dwp/lightbox` và `TdLightbox.bind({ attrPrefix: 'dwp' })` trên một trang: cả hai nghe cùng
  một click. td bỏ qua click đã bị `preventDefault()`, nhưng thứ tự listener quyết định ai mở — chuyển từng trang một.
- CSS con trỏ (zoom-in cho ảnh, pointer cho video) của td.css đã có cho cả prefix `td` và `dwp`.
- `filter()` chỉ là UX, không phải phân quyền (xem [Bảo mật](security.md#những-thứ-kit-tin-tưởng-trust-assumptions)).

Tooltip cũng nhận markup dwp nguyên trạng: `data-dwp-tooltip`, `data-tooltip-pos`, `data-dwp-tooltip-pos`.

## wp.media mở từ trong modal / drawer (0.96)

Mở trình chọn ảnh `wp.media` từ một nút trong `TdModal` / `td-drawer`: wp.media gắn khung của nó thẳng vào `<body>`, nên
trước 0.96.0 nó bị modal làm `inert` (hiện ra nhưng không bấm được). Khai báo nó là UI ngoài **một lần** khi khởi động
trang admin ([hợp đồng đầy đủ](../components/modal.md#11-mở-ui-ngoài-chồng-lên-modal-registerexternaloverlay-0960)):

```js
import { registerExternalOverlay } from '@dazzxq/td-components/external-overlay';

// wp.media gắn một <div> bọc (z-index: auto) ngay dưới <body>, bên trong có .media-modal + .media-modal-backdrop.
registerExternalOverlay((el) => el.querySelector(':scope > .media-modal') !== null);
```

- Khung bọc `z-index: auto` được xếp theo `z-index` cao nhất của con trực tiếp (`.media-modal` 160000) → nằm trên modal
  td (`--td-z-modal` 10400) → không `inert`, Tab / Escape thuộc về wp.media, bấm nền không đóng modal td.
- Đóng wp.media (nó chỉ ẩn khung, giữ DOM) → modal td lấy lại bàn phím; focus về dialog nếu wp.media không tự trả.
- Hai lớp nền tối chồng nhau (scrim td + nền wp.media) là cố ý.
- Cấu trúc DOM trên đo ở WordPress 7.1; dwp xác nhận lại trên bản WP đang chạy. Nếu khác, đăng ký đúng khung ngoài cùng
  nằm thẳng dưới `<body>` (không đăng ký selector rộng như `'div'`).

## Menu registry cho plugin

Mục đích: core định nghĩa menu, plugin **thêm** mục mà không sửa core.

```js
// dwp-core: assets/ui/post-menu.js (module của core)
import { TdMenu } from '@dazzxq/td-components/menu';

TdMenu.define('post-actions', (ctx) => [
  { label: 'Sao chép liên kết', icon: 'link', onSelect: () => navigator.clipboard.writeText(ctx.url) },
  { label: 'Báo cáo', onSelect: () => dwpReport(ctx.postId) },
]);
TdMenu.bindAll(document); // một lần, event delegation: nút render sau vẫn hoạt động
```

```js
// dwp-members: assets/ui/member-post-menu.js (module của plugin)
import { TdMenu } from '@dazzxq/td-components/menu';

TdMenu.register('post-actions', [
  { label: 'Lưu bài', onSelect: (ctx) => savePost(ctx.postId) },
  { label: 'Xoá bài', danger: true, when: (ctx) => ctx.canDelete === '1', onSelect: (ctx) => deletePost(ctx.postId) },
], { order: 500, group: 'member' });
```

```php
<?php // template thẻ bài viết
printf(
    '<button type="button" class="td-menu-btn" aria-label="%s" data-td-menu="post-actions" data-td-menu-post-id="%d" data-td-menu-url="%s" data-td-menu-can-delete="%s"><span class="td-menu-btn__icon" data-td-icon="more" aria-hidden="true"></span></button>',
    esc_attr__('Tùy chọn bài viết', 'dwp'),
    (int) $post->ID,
    esc_url(get_permalink($post)),
    current_user_can('delete_post', $post->ID) ? '1' : '0'
);
```

- `register()` gọi trước hay sau `define()` đều được. Mục `order` mặc định: mục gốc = chỉ số × 10, mục đăng ký = 1000;
  `group` khác nhau có đường phân cách.
- `ctx` = `data-td-menu-*` (camelCase, **luôn là chuỗi**) + `anchor` + `name`. `ctx.canDelete` ở trên chỉ để **ẩn** mục;
  endpoint xoá vẫn phải `current_user_can()` (người dùng sửa được attribute).
- Plugin phải import **cùng specifier** `@dazzxq/td-components/menu` (khai báo dependency khi đăng ký module) — registry
  là biến cấp module, hai URL khác nhau = hai registry.
- Icon `data-td-icon` trong markup PHP được component lấp khi mở menu nút `TdMenu.button()`; với nút tự render như trên,
  gọi `fillIconSlots(root)` từ `@dazzxq/td-components/icons` sau khi DOM sẵn sàng (xem [Icons](../components/icons.md)).

## Hovercard với REST của WordPress

`TdHovercard` fetch cùng origin **kèm cookie** nhưng **không gửi header `X-WP-Nonce`**. REST API của WordPress với
cookie mà thiếu nonce sẽ coi request là **chưa đăng nhập** (user 0). Nên:

- Fragment công khai (hồ sơ công khai): REST route bình thường là được.
- Fragment phụ thuộc người đang xem: dùng route riêng của dwp (`/dwp/…`) hoặc `admin-ajax.php` (xác thực bằng cookie),
  hoặc dùng hook `content()` tự `fetch` kèm `X-WP-Nonce` rồi trả chuỗi/Node.
- Endpoint trả `Cache-Control: no-store` nếu nội dung theo người dùng, và SPA gọi `TdHovercard.clearCache()` khi
  đổi phiên (xem [Bảo mật](security.md#tdhovercard-sanitize-cache-và-đổi-phiên)).
