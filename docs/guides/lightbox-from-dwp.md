[Tài liệu](../README.md) › [Hướng dẫn](README.md) › Lightbox: chuyển từ dwp lightbox

# Lightbox: chuyển từ dwp lightbox

Hướng dẫn chuyển từ lightbox của dwp sang [`TdLightbox`](../components/lightbox.md). Tra cứu API: [trang `lightbox`](../components/lightbox.md).

<a id="lightbox-from-dwp"></a>
## Chuyển từ dwp lightbox

td không có global hay hàm module-level: mọi thứ nằm trên **handle của phiên** hoặc **tuỳ chọn** truyền vào
`bind()`/`open()`, nên hai trang/hai module không dùng chung trạng thái ngầm. Phần riêng của dwp (gateway, proxy, Plyr,
Navigation API) ở lại dwp dưới dạng hook.

| dwp (`engine/dwp-core/assets/ui/lightbox.js`) | td-components |
|---|---|
| Tự bind `document` khi import; `window.DWP.lightbox` | Không tự chạy, không global: site gọi `TdLightbox.bind(document, { attrPrefix: 'dwp', … })` một lần |
| Markup `data-dwp-lightbox`, `-group`, `-item`, `-src`, `-type`, `-poster`, `-caption`, `-provider` | Giữ nguyên markup, `bind(root, { attrPrefix: 'dwp' })`. Con trỏ zoom-in/pointer đã có sẵn cho prefix `dwp` |
| `setViewerMode('panel' \| 'lightbox')` + `setSidePanel(render)` (global) | Tuỳ chọn `panel: (ctx) => Element \| null` khi mở (bố cục hai cột / sheet **tự bật** khi renderer trả Element); lúc đang mở: `handle.setPanel(render \| false)`, `handle.refreshPanel()`. Mode "dính" toàn trang = truyền `panel` qua `bind()` |
| `addToolbarButton({ id, svg, label, onClick, visible })` (global) | `toolbar: [spec]` khi mở, hoặc `handle.addToolbarButton(spec)` (trả `remove()`), `handle.removeToolbarButton(id)`. **Không nhận chuỗi `svg`**: dùng `icon` (tên registry; đăng ký icon riêng bằng `registerIcons()`) hoặc `iconNode` (SVGElement) |
| Ctx `{ index, count, groupEl, itemEl, item }` | Giống, cộng `token`, `handle` |
| `openItem(itemEl)` / `openVideoItem(itemEl)` (mở tại đúng item, có lọc gateway) | Site tự gom item và gọi `TdLightbox.open(items, { index, groupEl })`; đặt `data: el` cho từng item để có `itemEl`. Bộ lọc gateway → `isAllowedUrl` |
| History qua Navigation API (`navigation.navigate(…, { history: 'push' })`, `navigation.back()`) hoặc `pushState` | `history: true` (pushState/popstate) hoặc adapter `{ push, back, onPop }` — xem [phác thảo Navigation API](../reference/lightbox-hooks.md#hook-history) |
| Tải ảnh gốc qua proxy `window.DWP.mediaDownloadUrl` + `stripResize` | Hook `download(item, ctx) => url` (tự ghép URL proxy, bỏ tham số resize) |
| Gateway / `window.DWP.gatewayHosts` / `trustedMediaOrigin` | Hook `isAllowedUrl(url, item)` |
| Plyr qua `@dwp/plyr-kit`, gate 3 lớp (type video + `data-dwp-lightbox-video` trên group + nằm trong `[data-dwp-post-card]`) | Hook `video(item, mount, { signal })`; gate đặt trong hook: khi mở bằng `bind()`, `item.data` là phần tử item nên kiểm được `item.data.closest('[data-dwp-post-card]')` — gate không thoả thì trả `null` (rơi về poster) |
| `ownedByVideoModule(itemEl, group)` (nhường click cho `@dwp/video`) | `filter: (el) => !ownedByVideoModule(el, el.closest('[data-dwp-lightbox-group]'))` |
| Né `.dwp-menu` / `.dwp-modal` khi xử lý phím | `isForeignLayerOpen: () => …` |
| Icon chuỗi SVG qua `innerHTML` | Icon từ registry dựng bằng DOM API |
| Tải sẵn nhiều ảnh kề, ảnh nằm trên CDN khác origin | `preload: { ahead, behind, allowCrossOrigin }` (0.95.0) — xem [mục 10](../components/lightbox.md#10-tải-sẵn-lỗi-ảnh-hiệu-ứng-trượt-0240); `saveData` vẫn được tôn trọng |

Khác biệt td giữ lại (tốt hơn bản gốc): dải caption dưới ảnh ẩn khi có panel, `Escape` trong player không đóng viewer,
`alt` tách khỏi caption, nút fullscreen ẩn khi không hỗ trợ, index gallery theo phần tử (không theo `src`), chỉ khôi
phục đúng `inert` mà nó đặt.

Ví dụ khởi tạo cho dwp (phác thảo — các hàm `isGatewayUrl`, `stripResize`, `ownedByVideoModule`, `mountPlyr` là code của
dwp):

```js
import { TdLightbox, defaultIsAllowedUrl } from '@dazzxq/td-components/lightbox';

TdLightbox.bind(document, {
  attrPrefix: 'dwp',
  history: navHistory,                                          // adapter Navigation API ở trên
  filter: (el) => !ownedByVideoModule(el, el.closest('[data-dwp-lightbox-group]')),
  isAllowedUrl: (url) => defaultIsAllowedUrl(url) && isGatewayUrl(url),
  preload: { ahead: 2, behind: 1, allowCrossOrigin: (url) => isGatewayUrl(url) }, // 0.95.0: CDN ảnh khác origin
  download: (item) => {
    const base = window.DWP && window.DWP.mediaDownloadUrl;
    if (!base || item.type !== 'image') return null;
    return `${base}${base.includes('?') ? '&' : '?'}src=${encodeURIComponent(stripResize(item.src))}`;
  },
  video: (item, mount, { signal }) => {
    const el = item.data instanceof Element ? item.data : null;
    const group = el && el.closest('[data-dwp-lightbox-group]');
    const gateOk = group && group.hasAttribute('data-dwp-lightbox-video') && group.closest('[data-dwp-post-card]');
    return gateOk ? mountPlyr(item, mount, signal) : null;       // null → poster
  },
});
```
