[Tài liệu](../README.md) › [Tra cứu](README.md) › Lightbox: hook và tuỳ chọn

# Lightbox: hook và tuỳ chọn

Danh mục hook và tuỳ chọn của [`TdLightbox`](../components/lightbox.md): `ctx`, nhãn, chính sách URL, download, video, history, spec nút toolbar, nhường bàn phím. Tổng quan, property, method, event: [trang `lightbox`](../components/lightbox.md).

<a id="lightbox-hooks"></a>
## Hook & tuỳ chọn

Mọi tuỳ chọn đều không bắt buộc.

| Tuỳ chọn | Kiểu | Mặc định | Mô tả |
|---|---|---|---|
| `index` | `number` | `0` | Slide mở đầu (làm tròn, kẹp) |
| `labels` | `object` | tiếng Việt | Xem [Nhãn](#nhãn-labels) |
| `isAllowedUrl` | `(url, item) => boolean` | `defaultIsAllowedUrl` | Chính sách URL cho `src`, `poster`, `thumb`, link tải |
| `download` | `(item, ctx) => string \| null` | ảnh cùng origin | URL của nút tải xuống |
| `downloads` | `(item, ctx) => Array<{ label, url, filename? }>` | — | Nhiều biến thể tải (0.17.0); có cả `download` → `downloads` thắng. Xem [Hook downloads](#hook-downloads-nhiều-biến-thể) |
| `video` | `(item, mount, { signal }) => player \| Promise<player> \| null` | `<video>` native | Cắm player |
| `history` | `false \| true \| adapter` | `false` | Nút Back của trình duyệt đóng lightbox |
| `panel` | `false \| true \| (ctx) => Element \| null` | `false` | Panel thông tin |
| `toolbar` | `Array<spec>` | `[]` | Nút toolbar riêng |
| `preload` | `false \| 'same-origin' \| 'all' \| { ahead?, behind?, allowCrossOrigin? }` | `'same-origin'` | Tải sẵn ảnh kề (0.24.0); `'all'` khi media ở CDN tin cậy; object (0.95.0): số ảnh mỗi phía (0..5, mặc định 1) + hook `allowCrossOrigin(url, item)` mở riêng cho CDN của bạn. Xem [mục 10](../components/lightbox.md#10-tải-sẵn-lỗi-ảnh-hiệu-ứng-trượt-0240) |
| `filmstrip` | `false \| true \| 'auto'` | `false` | Dải thumbnail dưới ảnh (0.24.0); `'auto'` = khi ≥ 8 ảnh. Xem [Filmstrip](../components/lightbox.md#9-filmstrip--dải-ảnh-nhỏ-0240-tuỳ-chọn) |
| `fit` | `'contain' \| 'fill'` | `'contain'` | 0.114.0: `'fill'` phóng ảnh (kể cả ảnh nhỏ) kín vùng ảnh còn lại, giữ tỉ lệ. Xem [mục 11](../components/lightbox.md#11-phóng-ảnh-kín-vùng-xem--fit-fill-01140) |
| `sheet` | `'overlay' \| 'stack'` | `'overlay'` | 0.114.0: < 1024px có panel — `'stack'` đặt panel dưới ảnh (không che ảnh). Xem [Panel thông tin](../guides/lightbox-panel-toolbar-video.md#5-panel-thông-tin) |
| `closeOnBackdrop` | `boolean` | `true` | Click nền (ngoài ảnh) để đóng. Khác `TdModal` (không đóng khi click nền): trình xem ảnh không có gì để mất |
| `isForeignLayerOpen` | `() => boolean` | xem dưới | Có lớp khác đang nằm trên lightbox không |
| `groupEl` | `Element` | `null` | Đưa vào `ctx.groupEl` / detail khi mở bằng `open()` |
| `attrPrefix` | `string` | `'td'` | Chỉ cho `bind()` |
| `filter` | `(el, event) => boolean` | — | Chỉ cho `bind()` |

### `ctx`

Các hook `panel`, `download`, `downloads`, `toolbar[].onClick` / `visible` nhận:

```text
ctx = { index, count, item, token, handle, itemEl, groupEl }
```

`handle` là handle của phiên, nên trong hook bạn có thể gọi `ctx.handle.setPanel(…)`, `ctx.handle.goTo(…)`.

### Nhãn (`labels`)

| Khoá | Mặc định | Dùng cho |
|---|---|---|
| `dialog` | `Trình xem ảnh` | `aria-label` của overlay |
| `prev` | `Ảnh trước` | Nút trước |
| `next` | `Ảnh sau` | Nút sau |
| `close` | `Đóng` | Nút đóng |
| `back` | `Quay lại` | Nút quay lại (chế độ panel) |
| `fullscreen` | `Toàn màn hình` | Nút fullscreen |
| `download` | `Tải xuống` | Nút tải |
| `info` | `Thông tin ảnh` | Tay nắm bottom sheet |
| `more` | `Thêm` | Nút menu tràn của toolbar khi < 480px (0.36.0) |
| `counter` | ``(i, n) => `${i} / ${n}` `` | Bộ đếm (hàm; `i` bắt đầu từ 1) |
| `loadError` | `Không tải được ảnh` | Chữ trong khối lỗi ảnh (0.24.0) |
| `retry` | `Thử lại` | Nút thử lại trong khối lỗi (0.24.0); nút "Ảnh sau" của khối lỗi dùng `next` |
| `thumb` | ``(n) => `Ảnh ${n}` `` | `aria-label` của thumbnail filmstrip (hàm; `n` bắt đầu từ 1; 0.24.0) |
| `pressedOn` | `Đang bật` | Gợi ý của nút bật/tắt đang bật trong menu "Thêm" (0.96.0) |
| `busy` | `Đang xử lý…` | Gợi ý của nút đang bận trong menu "Thêm" (0.96.0) |

Chỉ khoá có trong bảng được nhận; giá trị sai kiểu bị bỏ qua (giữ mặc định; `counter` / `thumb` phải là hàm). Nhãn
gán vào `aria-label` và `title` (nhãn của khối lỗi là chữ hiện trên nút), luôn bằng `textContent`.

```js
TdLightbox.open(items, { labels: { prev: 'Previous', next: 'Next', counter: (i, n) => `${i} of ${n}` } });
```

### Hook isAllowedUrl (chính sách URL)

`defaultIsAllowedUrl` (fail closed): `https:` luôn được; `http:` chỉ khi **trang** đang là `http:` (không hạ cấp từ
HTTPS); mọi scheme khác (`data:`, `blob:`, `file:`, `javascript:`…) bị từ chối. Hook throw → URL bị từ chối.

**URL chuẩn hoá (0.24.0):** trước khi gọi `isAllowedUrl`, kit resolve mỗi URL (`src`, `poster`, `thumb`, link tải) **một
lần** theo `document.baseURI` — giống hệt cách trình duyệt resolve, kể cả khi trang có `<base href>` — rồi đưa **URL tuyệt
đối** đó cho hook, và lưu / dùng đúng giá trị đó (`item.src`, `ctx.item`, detail của event, `href` link tải đều là URL
tuyệt đối). Nhờ vậy chính sách luôn thấy origin thật mà trình duyệt sẽ tải. `defaultIsAllowedUrl` cũng resolve theo
`document.baseURI`.

**Ảnh cross-origin qua HTTPS được phép theo mặc định.** Mỗi ảnh ngoài làm trình duyệt gửi request (IP, User-Agent,
Referer) tới host đó. Nếu nội dung do người dùng nhập (bài viết, bình luận), nên **thu hẹp** bằng allowlist:

```js
import { TdLightbox, defaultIsAllowedUrl } from '@dazzxq/td-components/lightbox';

const MEDIA_ORIGINS = new Set([location.origin, 'https://cdn.example.vn']);

TdLightbox.bind(document, {
  isAllowedUrl: (url) => defaultIsAllowedUrl(url) && MEDIA_ORIGINS.has(new URL(url, location.href).origin),
});
```

Ngược lại, hook này cũng có thể **nới lỏng** chính sách (ví dụ cho `blob:` của ảnh vừa chọn từ máy):

```js
isAllowedUrl: (url) => defaultIsAllowedUrl(url) || url.startsWith('blob:'),
```

Nới lỏng là trách nhiệm của site — đừng bao giờ cho qua `javascript:` hay `data:` từ dữ liệu người dùng.

### Hook download

- Mặc định: chỉ ảnh **cùng origin** mới có nút tải (`href` = `src`). Thuộc tính `download` của `<a>` bị trình duyệt
  bỏ qua với URL khác origin, nên kit không hiện nút có thể gây hiểu nhầm.
- Hook trả URL → nút hiện, `download="{tên file}"` lấy từ đường dẫn. Trả rỗng/`null`/throw → nút ẩn.
- URL trả về vẫn phải qua `isAllowedUrl`.

Ảnh nằm trên CDN khác origin → trỏ tới một proxy cùng origin (server tự kiểm allowlist host và trả
`Content-Disposition: attachment`):

```js
download: (item) => item.type === 'image'
  ? `/media/download?src=${encodeURIComponent(item.src)}`
  : null,
```

### Hook downloads (nhiều biến thể)

`downloads(item, ctx)` trả danh sách `{ label, url, filename? }` (ví dụ ảnh gốc / ảnh nhỏ / WebP). Mỗi lần đổi slide:

1. Gọi hook (ném lỗi hoặc trả không phải mảng → coi như rỗng).
2. **Lọc** từng `url` qua `isAllowedUrl(url, item)` của lightbox (item đang xem).
3. Rẽ nhánh theo số mục **còn lại**: `0` → ẩn nút tải; `1` → nút tải thường `<a download>`; `≥ 2` → nút tải mở một
   [`TdMenu`](../components/menu.md#mục-tải-xuống-download) gồm các `<a download>`.

- `filename` (tuỳ chọn) được lọc ký tự nguy hiểm (`/ \ : * ? " < > |`, ký tự điều khiển); thiếu → vẫn là link tải,
  trình duyệt đặt tên theo URL. `label` thiếu → dùng `filename` hoặc tên file trong URL.
- Menu dùng đúng chính sách của lightbox (`isAllowedUrl(url, item)` với item đang xem), nên scheme site đã cho phép như
  `blob:` vẫn tải được từ menu.
- Có cả `download` và `downloads` → `downloads` thắng (kể cả khi nó trả rỗng: không rơi về `download`).
- Menu tự đóng khi đổi ảnh hoặc đóng lightbox. Bàn phím: `Enter` / `Space` / `↓` / `↑` trên nút mở menu, mũi tên di
  chuyển, `Enter` chọn, `Escape` đóng menu (lightbox vẫn mở, focus về nút tải).

```js
TdLightbox.bind(document, {
  downloads: (item) => item.type === 'image' ? [
    { label: 'Ảnh gốc', url: `/media/download?src=${encodeURIComponent(item.src)}&size=orig`, filename: 'anh-goc.jpg' },
    { label: 'Ảnh 1200px', url: `/media/download?src=${encodeURIComponent(item.src)}&size=1200` },
  ] : [],
});
```

Chính sách phụ thuộc dữ liệu item (ví dụ ảnh riêng tư chỉ cho tải bản nhỏ):

```js
isAllowedUrl: (url, item) => defaultIsAllowedUrl(url) && !(item?.data?.private && url.includes('size=orig')),
```

### Hook video

- `item`: bản sao item; `mount`: phần tử `.td-lightbox__video` để gắn player; `signal`: `AbortSignal`, bị abort khi
  chuyển slide hoặc đóng.
- Trả về object có `destroy()` (đồng bộ hoặc qua Promise). Kit gọi `destroy()` khi rời slide/đóng; một `destroy` throw
  không chặn việc dọn dẹp.
- Trả `null` / object không có `destroy` / throw / Promise reject → xoá mount, hiện `poster` như ảnh (lỗi được
  `console.error`).
- Promise resolve **sau** khi slide đã đổi → kit tự `destroy()` player đó (không phát nhạc nền).

Ví dụ cắm Plyr (site tự cài `plyr` và nạp CSS của Plyr; kit không bundle Plyr):

```js
TdLightbox.bind(document, {
  video: async (item, mount, { signal }) => {
    const youtube = item.provider === 'youtube';
    if (!youtube && item.provider !== 'html5') return null;   // provider lạ → poster
    const { default: Plyr } = await import('plyr');
    if (signal.aborted) return null;

    let target;
    if (youtube) {
      // item.src là URL đầy đủ https://www.youtube.com/watch?v=… (để qua được isAllowedUrl)
      target = document.createElement('div');
      target.setAttribute('data-plyr-provider', 'youtube');
      target.setAttribute('data-plyr-embed-id', new URL(item.src).searchParams.get('v') || '');
    } else {
      target = document.createElement('video');
      target.setAttribute('playsinline', '');
      target.src = item.src;
      if (item.poster) target.poster = item.poster;
    }
    mount.appendChild(target);
    const player = new Plyr(target);
    return { destroy: () => player.destroy() };
  },
});
```

Kiểm tra player bạn chọn dưới CSP của site (Plyr/YouTube cần `frame-src` cho iframe và có thể cần thêm nguồn
`img-src`/`media-src`).

### Hook history

- `false` (mặc định): không đụng history.
- `true`: adapter có sẵn — `history.pushState({ ...history.state, tdLightbox: token }, '')` khi mở, `history.back()`
  khi đóng bằng ✕/Esc/nền/vuốt/API, lắng nghe `popstate`: người dùng bấm Back → lightbox đóng.
- Adapter tự viết: `{ push(token), back(), onPop(cb) }`.

| Hàm | Hợp đồng |
|---|---|
| `push(token)` | Gọi **một lần** khi lightbox mở lần đầu (không gọi lại khi thay gallery). Được trả Promise. Throw hoặc reject = "không push" (khi đóng sẽ không gọi `back()`) |
| `back()` | Gọi khi đóng bằng code **và** trước đó đã push thành công. Được trả Promise; thất bại thì kit hoàn lại bộ đếm để không nuốt lần Back thật tiếp theo |
| `onPop(cb)` | Đăng ký nghe "người dùng quay lại"; gọi `cb()` mỗi lần có pop. Trả về hàm huỷ đăng ký |

Kit tự phân biệt pop do chính `back()` của nó sinh ra với pop của người dùng. Nếu một thao tác history trước chưa xong
(đóng rồi mở lại rất nhanh), phiên mới chạy **không history** (✕/Esc vẫn đóng) để thứ tự history luôn đúng.

Phác thảo adapter cho site dùng Navigation API (như bộ điều hướng của dwp) — site tự điều chỉnh cho controller của mình:

```js
const navHistory = {
  push() {
    const r = navigation.navigate(location.href, {
      history: 'push',
      info: { dwp: true, intent: { owner: 'lightbox', payload: {} } }, // router dwp nhận ra push của lightbox
    });
    r.finished.catch(() => {});               // tránh unhandled rejection
    return r.committed;                       // reject → kit coi là "không push"
  },
  back() {
    const r = navigation.back();
    r.finished.catch(() => {});
    return r.committed;
  },
  onPop(cb) {
    const onNav = (e) => { if (e.navigationType === 'traverse') cb(); };
    navigation.addEventListener('navigate', onNav);
    return () => navigation.removeEventListener('navigate', onNav);
  },
};

TdLightbox.bind(document, { history: navHistory });
```

### Spec nút toolbar

| Trường | Kiểu | Mô tả |
|---|---|---|
| `id` | `string` | **Bắt buộc**, không rỗng. Trùng id trong cùng mảng `toolbar` → nút đầu thắng |
| `onClick` | `(ctx, button) => void` | **Bắt buộc**. `button` là chính nút vừa bấm (đổi trạng thái nút mà không phải dò DOM). Lỗi được `console.error` |
| `label` | `string` | Tên truy cập + `title` (mặc định = `id`) |
| `icon` | `string` | Tên icon trong registry (core hoặc `registerIcons()`) |
| `iconNode` | `SVGElement` | SVG tin cậy do bạn dựng (được clone), dùng khi `icon` không có / không tồn tại |
| `visible` | `(ctx) => boolean` | `false` hoặc throw → ẩn nút ở slide đó |
| `pinned` | `boolean` | 0.36.0: `true` → vẫn ở toolbar khi < 480px (nút `pinned` **đầu tiên đang hiện**; còn lại vào menu "Thêm"). Dành cho nút bật/tắt panel |
| `pressed` | `(ctx) => boolean` | 0.96.0: có hàm → nút toggle; kit đặt `aria-pressed="true"` khi trả **đúng** `true`, `"false"` ngược lại (kể cả throw). Đọc lại khi mở, đổi slide, `addToolbarButton`, `refreshToolbar()`, sau `onClick` |
| `pressedIcon` | `string` | 0.96.0: tên icon registry thay `icon` khi đang bật; tên không tồn tại → giữ `icon` |
| `busy` | `boolean` | 0.96.0: mặc định `true` nếu có `pressed`, ngược lại `false`. `onClick` trả thenable → nút bận (`aria-busy` + `aria-disabled`) tới khi settle |

Spec thiếu `id`/`onClick` bị bỏ qua. Không có icon → nút hiện chữ `label` (`[data-text]`). Không nhận chuỗi SVG/HTML.
Nút được chèn **trước** nút "Thêm" + nút đóng (nút đóng luôn cuối), mang `data-extra="{id}"` (và `data-overflow` khi
dưới 480px nó vào menu "Thêm"), và bị gỡ khi đóng lightbox hoặc khi
`open()` mới. Nút có `[data-on]` hoặc `[aria-pressed="true"]` được tô màu `--td-lb-pressed` (vàng). Nút có `pressed`
thì `aria-pressed` là trạng thái **kit quản** (đừng tự đặt); nút không có `pressed` vẫn tự đặt `data-on` / `aria-pressed`
được như trước. Xem [Nút bật/tắt](../guides/lightbox-panel-toolbar-video.md#nút-bậttắt-0960).

### Hook isForeignLayerOpen (nhường bàn phím)

Trả `true` → lightbox **không** xử lý phím (mũi tên, `F`, `Escape`, `Tab`) vì một lớp khác đang ở trên.

Mặc định: `true` khi có một lớp bàn phím của kit nằm **trên** lightbox (modal, menu, hovercard, loading…). Từ 0.21.1
modal nằm **dưới** (lightbox được mở từ trong modal) không còn chặn phím của lightbox. Site có overlay riêng (không
phải của kit) thì truyền hàm của mình. Lưu ý: hàm của bạn **thay thế** mặc định (hàm mặc định không được export), nên
hãy tự gộp các kiểm tra của kit (ví dụ dưới chặn khi có bất kỳ modal nào — đừng dùng nếu bạn mở lightbox từ modal):

```js
import { TdModalStackManager } from '@dazzxq/td-components/modal-stack';
import { TdMenu } from '@dazzxq/td-components/menu';

TdLightbox.bind(document, {
  isForeignLayerOpen: () =>
    TdModalStackManager.stack.length > 0
    || TdMenu.isOpen()
    || !!document.querySelector('.site-modal.is-open'),
});
```
