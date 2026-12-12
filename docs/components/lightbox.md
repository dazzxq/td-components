[Tài liệu](../README.md) › [Components](README.md) › Lightbox

# Lightbox — `TdLightbox`

`TdLightbox` là trình xem ảnh/video toàn màn hình: gallery có vùng bấm trước/sau hai bên (chuột), đĩa 48px hai bên (cảm
ứng từ 480px) hoặc thanh điều hướng đáy "‹ 3 / 12 ›" (điện thoại < 480px), bộ đếm, chú thích, zoom (pinch, double-tap, click), vuốt để chuyển/đóng, fullscreen, nút tải xuống, panel
thông tin (hai cột trên desktop, bottom sheet trên mobile), dải ảnh nhỏ (filmstrip, tuỳ chọn), tải sẵn ảnh kề, màn báo
lỗi ảnh và các hook để mỗi site tự cắm video player, lịch sử trình duyệt, nút toolbar riêng. Dùng cho ảnh trong bài viết,
album, thư viện media. **Không** dùng để hiện form hay hộp thoại xác nhận (dùng [`TdModal`](modal.md)).

| | |
|---|---|
| Import | `import { TdLightbox } from '@dazzxq/td-components/lightbox'` |
| Loại | API JS tĩnh (static class), không có tag |
| Form-associated | không |
| Từ phiên bản | 0.6.0 (`item.srcset` / `sizes`: 0.145.0; handle `setPanel` / `addToolbarButton`, `itemEl` / `groupEl`, `attrPrefix` / `filter`: 0.15.0; vùng bấm hai bên, `filmstrip`, `thumb`, tải sẵn, màn lỗi, hiệu ứng trượt: 0.24.0; `fit: 'fill'`, `sheet: 'stack'`, `item.width` / `height`, handle `setSheet` / `sheetOpen`: 0.114.0) |
| CSS | cần `td.css` (`src/styles/components/lightbox.css`) |
| Quyết định kiến trúc | [ADR 0009](../internal/decisions/0009-td-lightbox-hooks.md) |

Import không có side effect: không có global `window.*`, không tự quét trang. Overlay được tạo lần đầu mở và giữ lại
trong `<body>` cho các lần sau.

## Ví dụ nhanh

**Cách 1 — markup + `bind()`** (hợp với trang render server-side):

```html
<div class="gallery" data-td-lightbox-group>
  <a href="/uploads/1.jpg" data-td-lightbox-item><img src="/uploads/1-thumb.jpg" alt="Hoàng hôn"></a>
  <a href="/uploads/2.jpg" data-td-lightbox-item><img src="/uploads/2-thumb.jpg" alt="Bến cảng"></a>
  <figure data-td-lightbox-item>
    <img src="/uploads/3.jpg" alt="Phố cổ">
    <figcaption>Phố cổ lúc 6 giờ sáng</figcaption>
  </figure>
</div>
```

```js
import { TdLightbox } from '@dazzxq/td-components/lightbox';

TdLightbox.bind(document); // một lần: mọi gallery trên trang (kể cả thêm sau) đều mở được
```

**Cách 2 — gọi bằng code**:

```js
const lb = TdLightbox.open([
  { src: '/uploads/1.jpg', caption: 'Hoàng hôn', alt: 'Hoàng hôn trên biển' },
  '/uploads/2.jpg',                                   // chuỗi = { src }
  { type: 'video', src: '/uploads/clip.mp4', poster: '/uploads/clip.jpg' },
], { index: 1 });

if (lb) {
  lb.next();
  lb.close();
}
```

## Cách dùng

### 1. Định dạng item

```ts
{
  type?: 'image' | 'video',   // mặc định 'image' (giá trị khác cũng thành 'image')
  src: string,                // bắt buộc; phải qua isAllowedUrl
  poster?: string,            // ảnh chờ của video; phải qua isAllowedUrl
  thumb?: string,             // 0.24.0: ảnh nhỏ cho filmstrip; phải qua isAllowedUrl (không có → src / poster)
  caption?: string,           // chú thích (text)
  alt?: string,               // alt của <img> (text)
  provider?: string,          // mặc định 'html5'; tên tuỳ ý cho video hook ('youtube', 'vimeo'…)
  data?: any,                 // dữ liệu của bạn, trả lại trong ctx.item.data; nếu là Element → ctx.itemEl
  width?: number,             // 0.114.0: cỡ gốc của ảnh (px, số dương; chuỗi số như "1200" cũng nhận) — chỉ dùng cho
  height?: number,            //   fit: 'fill' để đặt khung đúng tỉ lệ trước khi ảnh tải xong
  srcset?: string,            // 0.145.0: nguồn responsive của ẢNH (cú pháp srcset của <img>); mọi URL trong đó qua isAllowedUrl
  sizes?: string,             // 0.145.0: `sizes` đi kèm srcset (không có srcset thì bị bỏ)
}
```

- Một chuỗi được hiểu là `{ src: chuỗi }`.
- Item có `src` không qua `isAllowedUrl` bị **loại** khỏi gallery; `poster` / `thumb` không hợp lệ thì chỉ bị bỏ
  trường đó (thumbnail rơi về `src` với ảnh, `poster` với video).
- Không còn item nào xem được → `open()` trả `null`, không mở gì.
- Item video có `src` hợp lệ → chạy video hook; hook từ chối → hiện `poster` như ảnh.
- `width` / `height` (0.114.0) không phải số dương hữu hạn (0, âm, `NaN`, `Infinity`, `"12px"`…) → bị bỏ, không lỗi.
- `srcset` / `sizes` (0.145.0, K5): chỉ nhận chuỗi (trim; không phải chuỗi / rỗng → bỏ, không lỗi) và chỉ cho item ảnh
  (video: ảnh `poster` dùng `src`/`poster` như cũ). Kit gắn chúng vào `<img>` của slide bằng `setAttribute`, **trước** `src`;
  `src` vẫn bắt buộc (fallback, nút tải xuống, khoá preload). Mỗi URL trong `srcset` đi qua cùng `isAllowedUrl` như
  `src`; **một** URL bị từ chối → cả `srcset` bị bỏ (item vẫn mở bằng `src`). `sizes` không có `srcset` thì không gắn.
  Item không có `srcset` → `<img>` không có attribute `srcset` / `sizes`, y như trước.
  Preload (`preload`) và lần tải chính dùng cùng `srcset` / `sizes` nên trình duyệt chọn cùng file với `<img>`
  (hãy dùng `sizes` theo viewport như `100vw`: ảnh tải ngoài DOM không có layout). Mỗi URL trong `srcset` cũng qua cổng
  cross-origin của preload (`'all'` / `allowCrossOrigin`).

### 2. Mở bằng code và điều khiển qua handle

```js
const lb = TdLightbox.open(items, { index: 0 });
lb.index;    // vị trí hiện tại (-1 khi handle đã chết)
lb.count;    // số item (0 khi chết)
lb.token;    // id phiên (số tăng dần)
lb.isOpen;   // phiên này còn mở?
lb.goTo(3);  // kẹp vào [0, count-1]
```

Gọi `open()` khi đang mở sẽ **thay gallery** trong cùng overlay (không khoá scroll lại, không push history lại); handle
cũ trở thành "chết" — mọi method của nó là no-op.

### 3. Markup + `bind()`

`TdLightbox.bind(root = document, options)` lắng nghe `click` trên `root` (delegation). Có hai dạng markup:

**Gallery**: `[data-td-lightbox-group]` bao các `[data-td-lightbox-item]` (item có thể lồng sâu, chính group cũng có
thể là item). Item được tìm bằng `querySelectorAll` theo thứ tự tài liệu.

**Ảnh đơn**: `[data-td-lightbox]`, giá trị là URL ảnh, hoặc để trống / `true` / `1` để kit tự tìm nguồn.

```html
<!-- ảnh đơn, nguồn lấy từ <img> bên trong -->
<figure data-td-lightbox data-td-lightbox-caption="Ảnh đơn">
  <img src="/uploads/1.jpg" alt="Ảnh một">
</figure>

<!-- ảnh đơn, URL ảnh lớn nằm ngay trên attribute -->
<img src="/uploads/1-thumb.jpg" alt="Ảnh một" data-td-lightbox="/uploads/1.jpg">

<!-- video trong gallery -->
<div data-td-lightbox-item data-td-lightbox-type="video" data-td-lightbox-src="/uploads/clip.mp4"
     data-td-lightbox-poster="/uploads/clip.jpg" data-td-lightbox-caption="Video bốn"></div>
```

Cách kit đọc một item (`readItem`):

| Trường | Thứ tự lấy |
|---|---|
| `src` | `data-td-lightbox-src` → giá trị `data-td-lightbox` (nếu không phải rỗng/`true`/`1`) → `a[href]` bao ngoài hoặc bên trong, **chỉ khi** đường dẫn kết thúc bằng đuôi ảnh (`jpg`, `jpeg`, `png`, `webp`, `gif`, `avif`, `svg`) → `currentSrc` / `src` của `<img>` (chính phần tử hoặc `<img>` đầu tiên bên trong) |
| `type` | `data-td-lightbox-type="video"` → video, còn lại ảnh |
| `caption` | `data-td-lightbox-caption` → `<figcaption>` của `<figure>` gần nhất → `alt` của `<img>` |
| `alt` | `alt` của `<img>` |
| `poster` | `data-td-lightbox-poster` |
| `provider` | `data-td-lightbox-provider` (mặc định `html5`) |
| `width` / `height` | `data-td-lightbox-width` / `data-td-lightbox-height` (0.114.0; cùng tiền tố với `-src`) |
| `srcset` / `sizes` | `data-td-lightbox-srcset` / `data-td-lightbox-sizes` (0.145.0; cùng tiền tố với `-src`; chỉ ảnh) |
| `data` | chính phần tử item → thành `ctx.itemEl` |

Chỉ mục mở ra là **vị trí của phần tử được click trong số item hợp lệ** (item có URL bị từ chối không được tính, và
không bao giờ bị nhầm theo `src` trùng nhau). Click vào chính một item không hợp lệ → không mở, click đi tiếp bình
thường.

Click bị bỏ qua khi: đã `defaultPrevented`, không phải chuột trái, có giữ `Ctrl`/`Cmd`/`Shift`/`Alt` (để mở link ở tab
mới vẫn hoạt động), phần tử nằm ngoài `root`, hoặc `filter` trả `false`. Khi mở, kit gọi `preventDefault()` (link
`<a href>` bao ảnh không điều hướng).

Một `[data-td-lightbox-item]` **không** nằm trong group nào thì không làm gì cả — dùng `[data-td-lightbox]` cho ảnh đơn.

Các tuỳ chọn của `open()` truyền cho `bind()` được áp cho **mọi** gallery mà binding đó mở:

```js
const unbind = TdLightbox.bind(document.querySelector('#article'), {
  panel: true,               // chú thích vào panel bên
  history: true,             // nút Back đóng lightbox
  labels: { dialog: 'Ảnh trong bài' },
});
```

Markup trigger chuẩn cho server render là các ví dụ ở trên (bảng attribute đầy đủ:
[WordPress & PHP › Lightbox](../guides/wordpress-php.md#lightbox-tdlightboxbindroot--attrprefix--mặc-định-prefix-td)). Lightbox không
có helper PHP; fixture `test/contracts/lightbox.html` trong repo kit chỉ dùng cho test (không nằm trong gói npm).

### 4. Đọc markup của dwp — `attrPrefix` và `filter` (0.15.0)

```js
TdLightbox.bind(document, {
  attrPrefix: 'dwp',   // đọc data-dwp-lightbox, -item, -group, -src, -type, -poster, -caption, -provider
  filter: (el, event) => !isOwnedByVideoModule(el), // false → bỏ qua click này (không preventDefault)
});
```

- `attrPrefix` phải khớp `/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/` (vì nó đi vào CSS selector). Sai → `console.warn` và
  dùng `'td'`.
- `filter(el, event)`: `el` là item hoặc trigger đơn được click. Trả `false` → click để nguyên cho code khác xử lý.
  `filter` throw → coi như `false` + `console.warn` (fail closed: không mở).
- `attrPrefix` và `filter` chỉ dành cho `bind()`, không được chuyển xuống `open()`.

**Đã chuyển sang [Lightbox: panel thông tin, nút toolbar, video](../guides/lightbox-panel-toolbar-video.md):**

- <a id="5-panel-thông-tin"></a>→ Chuyển sang [5. Panel thông tin](../guides/lightbox-panel-toolbar-video.md#5-panel-thông-tin).
- <a id="panel-nằm-dưới-ảnh-trên-điện-thoại--sheet-stack-01140"></a>→ Chuyển sang [Panel nằm dưới ảnh trên điện thoại — sheet: 'stack' (0.114.0)](../guides/lightbox-panel-toolbar-video.md#panel-nằm-dưới-ảnh-trên-điện-thoại--sheet-stack-01140).
- <a id="mẫu-album-toàn-màn-hình--nút-thông-tin-ảnh-01140"></a>→ Chuyển sang [Mẫu: album toàn màn hình + nút "Thông tin ảnh" (0.114.0)](../guides/lightbox-panel-toolbar-video.md#mẫu-album-toàn-màn-hình--nút-thông-tin-ảnh-01140).
- <a id="6-nút-toolbar-riêng"></a>→ Chuyển sang [6. Nút toolbar riêng](../guides/lightbox-panel-toolbar-video.md#6-nút-toolbar-riêng).
- <a id="nút-bậttắt-0960"></a>→ Chuyển sang [Nút bật/tắt (0.96.0)](../guides/lightbox-panel-toolbar-video.md#nút-bậttắt-0960).
- <a id="7-video"></a>→ Chuyển sang [7. Video](../guides/lightbox-panel-toolbar-video.md#7-video).

### 8. Điều hướng: chuột, cảm ứng, bàn phím (0.24.0)

Trước 0.24.0 nút trước / sau chỉ nằm trên toolbar góc phải. Từ 0.24.0, **trên máy có chuột** (`(hover: hover) and
(pointer: fine)`) **chính hai nút đó** được chuyển ra hai bên cột ảnh (kiểu Facebook / Google Photos), không tạo nút
trùng — vẫn một điểm Tab cho mỗi hành động, nhãn giữ "Ảnh trước" / "Ảnh sau":

- Mỗi bên là một **dải bấm** rộng `clamp(64px, 15%, 240px)` của cột ảnh, cao từ dưới toolbar tới cách đáy 56px (chừa
  chú thích). Bấm chỗ nào trong dải cũng chuyển ảnh (quay vòng); giữa dải có **đĩa tối 48px** với mũi tên trắng, luôn
  hiện khi gallery > 1 ảnh. Con trỏ trong dải là `pointer`; giữa ảnh vẫn `zoom-in` / `zoom-out`.
- Bấm **giữa ảnh** vẫn phóng to 2× tại điểm bấm (bấm lại để thu); bấm ngoài ảnh và ngoài dải vẫn đóng. Nhấn chuột trong
  dải rồi kéo quá 8px → không chuyển.
- **Đang phóng to:** dải thu lại chỉ còn đĩa 48px ở giữa mép (phần còn lại của ảnh vẫn rê để xem / bấm để thu); bấm
  đĩa → chuyển ảnh và bỏ zoom.
- **Video:** không có dải lớn; chỉ hai đĩa 48px giữa mép, không đè player. Cột quá hẹp (khoảng trống mỗi bên < 64px) →
  hai nút về lại toolbar cho slide đó. Kit tự tính lại khi player dựng xong (kể cả hook bất đồng bộ) hoặc đổi kích thước.
- **Cảm ứng / bút:** dải **không bao giờ** kích hoạt bằng chạm (tránh bấm nhầm khi vuốt) — vuốt ngang để chuyển, vuốt
  xuống để đóng, kể cả khi bắt đầu vuốt trong dải. Thiết bị cảm ứng (không chuột): từ 0.36.0 hai nút là **đĩa 48px**
  hai bên ảnh (chạm là chuyển) từ 480px, và nằm trên **thanh đáy** dưới 480px — không còn trên toolbar.
- **Bàn phím:** `←` / `→` như cũ; Tab tới đúng một nút trước và một nút sau; focus ring vẽ quanh đĩa.
- **RTL** (`dir="rtl"`): "trước" ở mép phải (inline-start), mũi tên lật; `←` = ảnh sau.
- Bộ đếm là vùng `role="status" aria-live="polite"` → trình đọc màn hình đọc "2 / 5" khi chuyển, focus không đổi.

Overlay mang `data-nav="side" | "side-compact" | "toolbar" | "rail"` (chế độ hiện tại) để site đọc khi cần:

| `data-nav` | Khi nào | Nút trước / sau | Bộ đếm |
|---|---|---|---|
| `side` | chuột, ảnh | dải bấm hai bên cột ảnh (`.td-lightbox__nav`) | trong `.td-lightbox__lead` |
| `side-compact` | cảm ứng ≥ 480px, màn thấp (≤ 500px), video có đủ chỗ | đĩa 48px hai bên (`.td-lightbox__nav`) | trong lead |
| `toolbar` | chuột + video cột quá hẹp | trong toolbar, trước fullscreen | trong lead |
| `rail` | màn < 480px (0.36.0), ≥ 2 item | thanh đáy `.td-lightbox__rail` | **chuyển vào rail** giữa ‹ và › |

Nút và bộ đếm luôn là **cùng phần tử** được JS di chuyển (không nhân bản): bộ đếm vẫn là một vùng `role="status"` duy
nhất, focus đang ở nút trước / sau được giữ khi nút đổi chỗ. Một item → không rail, không bộ đếm.

**Bấm ra ngoài menu trong lightbox chỉ đóng menu (0.36.0):** khi menu tải về (nhiều biến thể) hoặc menu "Thêm" đang
mở, một cú **bấm chuột** ra ngoài chỉ đóng menu và trả focus về nút mở menu — ảnh không phóng to, không pan, lightbox
không đóng; cú bấm sau hoạt động như thường. Bấm vào một nút mở popup khác thì popup đó mở luôn trong cùng cú bấm. Chạm
(cảm ứng / bút) giữ hành vi cũ: menu đóng và thao tác vẫn đi tiếp. Menu `TdMenu` ngoài lightbox không đổi (bấm ngoài: đóng
và cú bấm vẫn đi tiếp).

**Điều hướng trên điện thoại (0.36.0, sửa 2026-10-05):** dưới 480px nút trước / sau **và** bộ đếm chuyển xuống một
**thanh đáy** cố định "‹ 3 / 12 ›" (cùng nút, cùng vùng thông báo — không bản sao), nút ≥ 44px, nằm trên vùng an toàn
đáy và **phía trên** filmstrip / tay nắm panel; chạm là chuyển ảnh, không bao giờ ẩn hay tự ẩn. Một ảnh → không có thanh.
Màn cảm ứng từ 480px và màn nằm ngang thấp (≤ 500px): hai đĩa 48px hai bên ảnh. Vuốt ngang vẫn chuyển ảnh (RTL: vuốt
sang phải = ảnh sau); cử chỉ bắt đầu sát mép trái / phải (24px) để trình duyệt xử lý (vuốt lùi trang). Panel dạng sheet chỉ
kéo lên / xuống từ **tay nắm**; vuốt trong nội dung panel chỉ cuộn.

**Màn hẹp < 480px (0.36.0):** toolbar 6–7 nút (≈ 300px) từng đè lên cụm Quay lại + bộ đếm ở góc trái. Dưới 480px
(`@media (max-width: 479.98px)`, chuột lẫn cảm ứng) toolbar chỉ giữ **tải xuống**, **một** nút riêng có `pinned: true`
(ví dụ bật/tắt panel), nút **"Thêm"** và **đóng**:

- Nút trước / sau rời toolbar xuống thanh đáy (xem trên) — không bao giờ nằm trong "Thêm".
- Fullscreen và các nút riêng còn lại vào menu **"Thêm"** (`TdMenu`, APG menu button: `Enter` / `Space` / `↓` mở,
  focus vào mục đầu, chọn mục = bấm chính nút đó → `onClick(ctx, button)` nhận nút gốc như trên desktop). "Thêm" chỉ
  hiện khi có ít nhất một mục; nhãn `labels.more`.
- Chỉ CSS quyết định theo bề rộng (đổi cỡ khi đang mở cũng đúng); ≥ 480px toolbar như cũ, không có "Thêm".
- Nút riêng tự mở popup neo vào `button` (ví dụ `TdMenu.open(button, …)`) nên đặt `pinned: true` — trong menu "Thêm"
  nút gốc đang ẩn nên popup không neo được.

### 9. Filmstrip — dải ảnh nhỏ (0.24.0, tuỳ chọn)

```js
TdLightbox.open(items, { filmstrip: true });     // luôn hiện (gallery ≥ 2 ảnh)
TdLightbox.open(items, { filmstrip: 'auto' });   // chỉ khi ≥ 8 ảnh
TdLightbox.bind(document, { filmstrip: 'auto' }); // bind() truyền tiếp như mọi option
```

- Mặc định `false` (bố cục cũ không đổi). Gallery 1 ảnh → không hiện.
- Khi bật, cột ảnh thành các hàng: ảnh (hàng trên, ảnh / video co trong hàng này) → chú thích (hàng riêng, tối đa 3 dòng,
  không đè ảnh) → dải thumbnail. Chế độ panel: dải chỉ nằm trong cột ảnh.
- Mỗi thumbnail là `<button aria-label="Ảnh {n}">` chứa `<img alt="" loading="lazy">` từ `item.thumb` → `src` (ảnh) /
  `poster` (video, kèm dấu play). Video không có `thumb` / `poster` hợp lệ → ô tối có dấu play (không `<img>`). Thumbnail
  đang xem có `aria-current="true"` (viền trắng), tự cuộn vào giữa dải. Bấm thumbnail → chuyển tới ảnh đó.
- Dải cuộn ngang bằng vuốt (cảm ứng) / bánh xe-trackpad; thao tác trong dải không bao giờ chuyển ảnh hay đóng lightbox.
- Màn hình thấp (≤ 500px — điện thoại xoay ngang, 0.34.0): dải **ẩn và hàng của nó thu về 0** (ảnh nhận phần chiều cao
  đó); thanh công cụ gọn hơn (khoảng cách / padding / lề trên nhỏ lại), nút vẫn giữ `--td-lb-btn` (44px khi cảm ứng).

### 10. Tải sẵn, lỗi ảnh, hiệu ứng trượt (0.24.0)

- **Tải sẵn ảnh kề:** ảnh đang xem tải xong → kit tải ngầm ảnh trước và ảnh sau (chỉ ảnh, bỏ video; có quay vòng), cùng
  URL nên lần chuyển sau lấy từ cache. Ảnh **đã tải xong** không bao giờ bị xin lại trong phiên; request **đang bay**
  (chưa tải xong) bị huỷ khi bạn chuyển ảnh mà nó đã ra khỏi cửa sổ tải sẵn (lướt nhanh không còn kéo theo ảnh cũ,
  0.95.0) — quay lại gần nó thì có thể được xin lại. Mọi request huỷ khi đóng / thay gallery. Chuyển tới ảnh đang được
  tải sẵn → kit dùng luôn request đó (không tải trùng). Bỏ qua khi người dùng bật tiết kiệm dữ liệu
  (`navigator.connection.saveData`), với mọi dạng option. Option `preload`:
  - `'same-origin'` (**mặc định**): chỉ tải sẵn ảnh **cùng origin** với trang — không gửi request tới host ngoài cho ảnh
    người dùng chưa xem (tránh rò IP / theo dõi qua ảnh do người khác nhập).
  - `'all'`: tải sẵn cả ảnh khác origin — dùng khi media nằm trên **CDN tin cậy** của site
    (`TdLightbox.bind(document, { preload: 'all' })`).
  - `false`: tắt hẳn.
  - Object `{ ahead, behind, allowCrossOrigin }` (0.95.0): tải sẵn nhiều ảnh hơn và/hoặc chỉ mở cho CDN của bạn.

    ```js
    TdLightbox.bind(document, {
      preload: {
        ahead: 2,   // số ảnh phía sau (chiều "Ảnh sau"), số nguyên 0..5, mặc định 1
        behind: 1,  // số ảnh phía trước, 0..5, mặc định 1
        allowCrossOrigin: (url, item) => new URL(url).origin === 'https://img.example.com',
      },
    });
    ```

    - `ahead` / `behind`: số → làm tròn xuống → kẹp vào `0..5` (trần 5 để cấu hình nhầm không kéo cả album); thiếu /
      không phải số → `1`. Cả hai `0` = không tải sẵn. Thứ tự request: gần nhất trước, xen kẽ `+1, −1, +2, −2, …`;
      đếm theo **vị trí** (video chiếm chỗ, không bị bù).
    - `allowCrossOrigin`: hàm `(url, item) => boolean`, **chỉ** được gọi cho ảnh khác origin (ảnh cùng origin luôn được
      tải sẵn). `url` là URL tuyệt đối đã qua `isAllowedUrl` — đúng URL sẽ được tải; `item` là bản sao item đã chuẩn
      hoá. Trả truthy → tải; falsy hoặc ném lỗi → không tải. `true` = như `'all'`; thiếu / giá trị khác = chỉ cùng origin.

  Request tải sẵn không gửi `Referer` (`referrerPolicy = 'no-referrer'`), không đặt `crossOrigin`. Nếu một ảnh đang
  được tải sẵn bị lỗi đúng lúc bạn chuyển tới nó, kit thử lại **một lần** bằng request thường (có `Referer`, cho CDN
  chống hotlink); lỗi tiếp → khối "Không tải được ảnh".
- **Ảnh lỗi:** thay vì khung trống, hiện khối `role="alert"`: "Không tải được ảnh" + nút **Thử lại** (tải lại cùng URL)
  và **Ảnh sau** (khi gallery > 1 ảnh). Thử lại nhận focus nếu focus đang ở trong lightbox mà không ở nút nào khác.
  Nhãn: `labels.loadError`, `labels.retry`, `labels.next`.
- **Trượt khi chuyển:** ảnh mới trượt nhẹ 24px + hiện dần 160ms theo hướng đi (nút, phím, vuốt, thumbnail,
  `goTo()` — thumbnail / `goTo` đi đường ngắn nhất có quay vòng), chỉ bắt đầu khi ảnh mới đã sẵn sàng. Chuyển nhanh
  liên tục → chỉ ảnh cuối trượt. `prefers-reduced-motion` → không trượt.

### 11. Phóng ảnh kín vùng xem — `fit: 'fill'` (0.114.0)

Mặc định (`fit: 'contain'`) ảnh chỉ thu nhỏ cho vừa, **không bao giờ phóng to**: ảnh 600 × 400 trên màn 1440px vẫn
600 × 400. Với `fit: 'fill'`, mỗi ảnh (kể cả ảnh nhỏ hơn vùng xem) được phóng tới **lớn nhất** trong vùng ảnh còn lại
(đã trừ hàng toolbar, filmstrip, thanh ‹ đếm ›, cột panel / tay nắm sheet), giữ tỉ lệ:

```js
TdLightbox.open(items, { fit: 'fill' });
TdLightbox.bind(document, { fit: 'fill' }); // bind() chuyển option cho open()
```

- Chỉ `'fill'` (không phân biệt hoa thường) mới bật; giá trị khác = `'contain'`.
- Chỉ áp cho **ảnh**. Slide video, iframe provider và slide lỗi giữ bố cục như `contain`.
- Hộp `<img>` đúng bằng ảnh: bấm vào ảnh thì zoom (không đóng), bấm phần nền hai bên / trên dưới ảnh thì đóng (như
  `closeOnBackdrop`); zoom / kéo tính theo cỡ đã phóng. Đổi cỡ cửa sổ, mở / gập sheet → ảnh tự fit lại.
- `item.width` / `item.height` (hoặc `data-*-lightbox-width/height`) cho kit đặt khung đúng tỉ lệ **trước** khi ảnh
  tải xong (spinner nằm giữa khung đúng cỡ). Tải xong thì cỡ thật của ảnh thắng.
- **Ảnh độ phân giải thấp sẽ mờ** khi bị phóng. Muốn tránh thì truyền ảnh đủ lớn (ví dụ bản ≥ 2048px cho album).
- Overlay có `data-fit="fill"` (ý định của phiên) và `data-fit-active` (đang hiện ảnh); cỡ ảnh được JS ghi qua CSSOM
  vào `--td-lb-fit-w` / `--td-lb-fit-h` trên `<img>` (không có `style=""` trong markup — hợp CSP strict).

### 12. Lắng nghe sự kiện

```js
document.addEventListener('td-lightbox-change', (e) => {
  const { index, count, item, itemEl, groupEl, token } = e.detail;
  itemEl?.classList.add('is-viewed');
});
```

## Property & method

### Static

| Chữ ký | Trả về | Mô tả |
|---|---|---|
| `TdLightbox.open(items, options?)` | handle \| `null` | Mở (hoặc thay gallery nếu đang mở). `items`: mảng item/chuỗi, hoặc một item đơn. `null` khi không có DOM hoặc không còn item hợp lệ |
| `TdLightbox.close()` | `void` | Đóng (idempotent) |
| `TdLightbox.bind(root = document, options?)` | `() => void` | Click delegation; trả hàm gỡ listener |
| `TdLightbox.isOpen` | `boolean` | **Getter** (không phải hàm): có lightbox đang mở không |

Named export phụ: `defaultIsAllowedUrl(url)` — chính sách URL mặc định, dùng để ghép với allowlist của bạn.

### Handle

| Thành viên | Mô tả |
|---|---|
| `token` | Id của phiên |
| `isOpen` (getter) | Phiên này còn mở (phiên mới hơn thay thế → `false`) |
| `index` (getter) | Vị trí hiện tại; `-1` khi chết |
| `count` (getter) | Số item; `0` khi chết |
| `next()` / `prev()` | Slide sau / trước (vòng quanh; gallery 1 ảnh → không làm gì) |
| `goTo(i)` | Tới vị trí `i` (làm tròn xuống, kẹp vào khoảng hợp lệ); hướng trượt = đường ngắn nhất có quay vòng |
| `close()` | Đóng |
| `setPanel(panel)` | Đổi panel lúc đang mở: `false` \| `true` \| `(ctx) => Element \| null`. Bật lại → sheet bắt đầu đóng |
| `refreshPanel()` | Chạy lại renderer panel hiện tại |
| `setSheet(open)` | 0.114.0: mở (`true`) / gập (`false`) sheet thông tin (< 1024px; cả `overlay` lẫn `stack`). Không có panel → không làm gì |
| `sheetOpen` (getter) | 0.114.0: sheet đang mở? `false` khi không có panel hoặc handle đã chết |
| `refreshToolbar()` | Tính lại `visible` + `pressed` của nút toolbar riêng cho slide hiện tại (0.96.0). Không phát sự kiện |
| `addToolbarButton(spec)` | Thêm nút (cùng `id` → **thay** nút cũ). Trả `remove()`; `remove` cũ không gỡ được nút thay thế |
| `removeToolbarButton(id)` | Gỡ nút theo id |

Handle của phiên đã đóng/bị thay: mọi method là no-op, `addToolbarButton` trả hàm rỗng.

## Event

Phát trên `document` (`CustomEvent`, `bubbles: false`, không huỷ được).

| Event | detail | Khi nào |
|---|---|---|
| `td-lightbox-open` | `{ index, count, token, item, itemEl, groupEl }` | Sau mỗi lần `open()` (kể cả thay gallery khi đang mở) |
| `td-lightbox-change` | như trên | Mỗi lần hiện một slide — **kể cả slide đầu khi mở**, và phát **trước** `td-lightbox-open` |
| `td-lightbox-close` | như trên (slide cuối cùng) | Khi đóng |

`item` là bản đã chuẩn hoá (URL đã lọc). `itemEl` = `item.data` nếu là `Element` (bind() gán sẵn), ngược lại `null`.
`groupEl` = `[data-*-lightbox-group]` mà bind() tìm thấy, hoặc `options.groupEl` của `open()` nếu là `Element`, ngược
lại `null`.

**Đã chuyển sang [Lightbox: hook và tuỳ chọn](../reference/lightbox-hooks.md):**

- <a id="hook--tuỳ-chọn"></a>→ Chuyển sang [Hook & tuỳ chọn](../reference/lightbox-hooks.md#hook--tuỳ-chọn).
- <a id="ctx"></a>→ Chuyển sang [ctx](../reference/lightbox-hooks.md#ctx).
- <a id="nhãn-labels"></a>→ Chuyển sang [Nhãn (labels)](../reference/lightbox-hooks.md#nhãn-labels).
- <a id="hook-isallowedurl-chính-sách-url"></a>→ Chuyển sang [Hook isAllowedUrl (chính sách URL)](../reference/lightbox-hooks.md#hook-isallowedurl-chính-sách-url).
- <a id="hook-download"></a>→ Chuyển sang [Hook download](../reference/lightbox-hooks.md#hook-download).
- <a id="hook-downloads-nhiều-biến-thể"></a>→ Chuyển sang [Hook downloads (nhiều biến thể)](../reference/lightbox-hooks.md#hook-downloads-nhiều-biến-thể).
- <a id="hook-video"></a>→ Chuyển sang [Hook video](../reference/lightbox-hooks.md#hook-video).
- <a id="hook-history"></a>→ Chuyển sang [Hook history](../reference/lightbox-hooks.md#hook-history).
- <a id="spec-nút-toolbar"></a>→ Chuyển sang [Spec nút toolbar](../reference/lightbox-hooks.md#spec-nút-toolbar).
- <a id="hook-isforeignlayeropen-nhường-bàn-phím"></a>→ Chuyển sang [Hook isForeignLayerOpen (nhường bàn phím)](../reference/lightbox-hooks.md#hook-isforeignlayeropen-nhường-bàn-phím).

**Đã chuyển sang [Lightbox: tuỳ biến giao diện, DOM và class](../reference/lightbox-theming-dom.md):**

- <a id="tuỳ-biến-giao-diện"></a>→ Chuyển sang [Tuỳ biến giao diện](../reference/lightbox-theming-dom.md#tuỳ-biến-giao-diện).
- <a id="cấu-trúc-dom--class"></a>→ Chuyển sang [Cấu trúc DOM & class](../reference/lightbox-theming-dom.md#cấu-trúc-dom--class).

## Bàn phím & trợ năng

| Phím | Hành vi |
|---|---|
| `Escape` | Đóng (trừ khi focus đang trong player video) |
| `←` / `→` | Slide trước / sau (bỏ qua khi có phím bổ trợ hoặc focus trong player); RTL: `←` = sau |
| `F` | Bật/tắt fullscreen (khi được hỗ trợ) |
| `Tab` / `Shift+Tab` | **Luôn bị giữ trong lightbox** (cộng các toast đang hiện) |

- Overlay là `role="dialog"` `aria-modal="true"`; mọi thứ phía sau thành `inert`, scroll trang bị khoá (bộ khoá dùng
  chung, đếm tham chiếu với modal). Kit chỉ khôi phục đúng phần `inert` nó đã đặt.
- Focus: lưu phần tử đang focus khi mở, chuyển focus vào overlay, trả về khi đóng (không cướp focus nếu một lớp khác
  như modal đang giữ nó).
- Đóng lightbox cũng thoát fullscreen.
- Bộ đếm là live region lịch sự (đọc "2 / 5" khi chuyển). Khối lỗi ảnh là `role="alert"`; thumbnail là nút thường có
  `aria-label`, ảnh bên trong `alt=""`.
- `prefers-reduced-motion`: tắt mọi transition (kể cả trượt khi chuyển ảnh); vuốt xuống vẫn đóng, chỉ không trượt.
  `prefers-contrast: more`: dải caption gần đặc. `forced-colors`: panel dùng `Canvas`, viền `CanvasText`; đĩa mũi tên
  `ButtonFace` / viền `ButtonText`; thumbnail đang xem viền `Highlight`.
- Nút bật/tắt (0.96.0): `aria-pressed` đọc trạng thái; khi bận `aria-busy="true"` + `aria-disabled="true"` (vẫn focus được,
  Enter / Space bị nuốt). Không live region riêng — thông báo kết quả (toast) là việc của site. `forced-colors`: nút đang bật
  có viền `Highlight` (màu bị hệ thống thay).

### Cử chỉ (Pointer Events)

| Cử chỉ | Kết quả |
|---|---|
| Pinch hai ngón | Zoom 1× – 4×; thả dưới ~1.05× → về 1× |
| Double-tap / click chuột lên ảnh | Zoom 2× tại điểm bấm, lần nữa để về 1× |
| Click chuột trong dải hai bên (0.24.0) | Ảnh trước / sau (không zoom); kéo > 8px rồi thả → không chuyển |
| Chạm / bút trong dải hai bên | Không kích hoạt dải — đi vào vuốt / pinch / double-tap như trên ảnh |
| Kéo (touch/pen) khi đang zoom | Pan (kẹp trong khung) |
| Rê chuột khi đang zoom | Pan theo vị trí chuột |
| Vuốt ngang (zoom = 1) | Slide trước / sau: thả qua **1/4** bề rộng vùng ảnh hoặc vuốt nhanh (bảng ở mục Cảm ứng) |
| Vuốt xuống > 90px | Đóng (ảnh trượt theo tay trong lúc kéo) |
| Vuốt lên > 60px (có panel, sheet đang đóng) | Mở bottom sheet |

Chuột không vuốt (chỉ touch/pen). Cử chỉ tắt trên slide video. Swipe của bottom sheet dùng Touch Events (panel cuộn
được sẽ làm Pointer Events bị `pointercancel`). 0.24.0: cử chỉ gắn trên cả `.td-lightbox__col` (stage + dải hai bên),
nên vuốt bắt đầu ở nền ngoài ảnh cũng chuyển / đóng; thao tác trong filmstrip và khối lỗi không thuộc cử chỉ.

## Bảo mật

Những giả định tin cậy mà site phải biết:

- **`caption`, `alt`, nhãn**: luôn là text. Truyền dữ liệu người dùng thẳng vào được.
- **`panel(ctx)` trả DOM tin cậy**: kit chèn nguyên Element bạn trả. Nếu dựng nó từ dữ liệu người dùng, dùng
  `textContent` (như ví dụ), không dùng `innerHTML` với chuỗi chưa lọc.
- **`toolbar[].iconNode` là SVG tin cậy** (được clone nguyên trạng) — chỉ SVG do code của bạn dựng.
- **`isAllowedUrl` có thể làm yếu chính sách**: hook của bạn thay hoàn toàn mặc định. Ghép với `defaultIsAllowedUrl`
  khi chỉ muốn thu hẹp.
- **`filter` không phải cơ chế phân quyền**: nó chỉ quyết định click nào mở lightbox trên trình duyệt. Ảnh riêng tư
  phải được bảo vệ ở server.
- **Media cross-origin HTTPS được phép mặc định** → rò IP/Referer tới host ngoài; dùng allowlist origin khi nội dung
  do người dùng nhập.
- **Tải sẵn chỉ cùng origin mặc định**: không request tới host ngoài cho ảnh người dùng chưa xem. `allowCrossOrigin`
  (0.95.0) chỉ **thu hẹp** so với `'all'`: nó chạy **sau** `isAllowedUrl` (không tải sẵn được thứ mà chính sách hiển thị
  đã loại), lỗi trong hook = không tải, kit không log URL (URL ký có thể lọt console). Request tải sẵn không gửi
  `Referer`.
- Link tải (cả từng biến thể của `downloads` và mục trong menu tải) cũng qua `isAllowedUrl`; tên file `filename` được
  lọc ký tự đường dẫn / điều khiển; `attrPrefix` được whitelist trước khi vào selector.

Xem [Hướng dẫn bảo mật](../guides/security.md).

<a id="overlay-inset"></a>
**Thanh cố định đầu trang (0.152.0):** Lớp lightbox bắt đầu dưới thanh đó; chiều cao tối đa của ảnh / video / sheet trừ cùng giá trị nên không tràn đáy. Site có thanh dính ở đầu `<body>` (ví dụ dải cảnh báo) đặt `:root { --td-overlay-inset-block-start: var(--chieu-cao-thanh); }`; mặc định `0px` không đổi gì. Chi tiết: [Token › Lớp phủ dưới thanh đầu trang](../reference/tokens.md#overlay-inset-block-start).

## Cảm ứng

Thứ tự ưu tiên cử chỉ: **pinch** (hai ngón, zoom) > **pan** (đang zoom > 1) > **khoá trục** ở 8 px đầu tiên > vuốt
**ngang** (chuyển ảnh) / **xuống** (đóng) / **lên** (mở sheet thông tin) > **chạm** / **chạm đúp** (zoom).

| Cử chỉ (zoom = 1, ngón / bút) | Kết quả |
|---|---|
| Kéo ngang | Khung ảnh **đi theo ngón** (0.36.2). Thả qua **1/4** bề rộng vùng ảnh, hoặc vuốt nhanh (> 0.3 px/ms, qua 10 px, cùng chiều) → sang ảnh (RTL: vuốt phải = ảnh kế); không thì **bật về** |
| Kéo ngang, chỉ 1 ảnh | Dây chun (đi theo ít hơn ngón, có trần), không chuyển |
| Bắt đầu trong 24 px mép trái / phải | Của trình duyệt (cử chỉ back), lightbox không theo |
| Kéo xuống > 90 px | Đóng (ảnh theo ngón, như cũ) |
| Kéo lên > 60 px (có panel) | Mở sheet thông tin |
| Reduced motion | Không theo ngón, không trượt / bật; thả qua ngưỡng → đổi ảnh ngay |

Trong lúc ảnh đang trượt ra / bật về (~0.2 s), cử chỉ mới chờ; nút, phím và `next()` / `prev()` vẫn chạy và thắng (không
chuyển hai lần). Nút thanh đáy / đĩa có hình nhấn; hover chỉ trên con trỏ mịn.

Chuẩn chung: [Cảm ứng](../guides/touch.md).

## Lưu ý & lỗi thường gặp

- **Mở từ trong modal (0.21.1):** lightbox nằm trên modal (trước đây nằm dưới và bị inert), phím mũi tên / Escape
  / Tab chạy bình thường; đóng → focus về nút đã mở nó trong modal. Modal mở từ lightbox nằm trên lightbox.
  `isForeignLayerOpen` mặc định chỉ coi là "lớp lạ" các lớp nằm **trên** lightbox (không còn chặn chỉ vì có modal
  đang mở bên dưới).
- **Popup trong lightbox (0.21.1):** dropdown / menu mở từ panel hay toolbar đóng ngay khi lightbox đóng.
- **Menu tải về / "Thêm" tải khi dùng lần đầu (0.147.0):** `td-lightbox.js` không còn import tĩnh `td-menu.js`; module
  menu được `import()` khi người dùng mở một trong hai menu lần đầu (lần mở đầu chờ module tải về, các lần sau tức thì).
  ARIA của nút và cách mở (bấm, `Enter` / `Space`, `↓` / `↑`) không đổi; không đổi API. Lỗi mạng khi tải chỉ ghi một
  `console.warn`, lightbox vẫn chạy.
- **`open()` trả `null`**: mọi `src` bị `isAllowedUrl` từ chối — hay gặp nhất là ảnh `http://` trên trang `https://`,
  hoặc `blob:` / `data:` chưa được cho phép.
- **Không thấy nút tải**: ảnh khác origin (mặc định chỉ ảnh cùng origin). Dùng hook `download` trỏ tới proxy.
- **`TdLightbox.isOpen()` báo lỗi "not a function"**: `isOpen` là getter — viết `TdLightbox.isOpen`.
- **Gallery mở sai ảnh**: index tính theo **item hợp lệ**; kiểm tra item nào bị loại do URL.
- **Click vào item không có group không mở**: dùng `[data-td-lightbox]` cho ảnh đơn.
- **Phím mũi tên chuyển ảnh khi overlay riêng của site đang mở**: truyền `isForeignLayerOpen`.
- **`td-lightbox-change` phát hai lần lúc mở?** Không — nó phát một lần cho slide đầu, **trước** `td-lightbox-open`.
- Dưới CSP strict, markup gallery của site không được dùng `style="…"` (bị chặn) — bố cục thumbnail bằng class.
- **Nút trước / sau "biến mất" khỏi toolbar (0.24.0):** đúng thiết kế — chuột: hai bên ảnh; cảm ứng ≥ 480px / màn thấp:
  đĩa 48px hai bên; điện thoại < 480px: thanh đáy (0.36.0). Chỉ chuột + video cột quá hẹp mới đưa chúng về toolbar. Code
  cần biết vị trí hiện tại đọc `data-nav` trên overlay.
- **Nút bật/tắt mờ mãi (0.96.0):** promise `onClick` không bao giờ xong → nút bận tới khi đóng lightbox. Luôn
  resolve / reject (đặt timeout cho request).
- **`aria-pressed` tự đặt bị ghi đè (0.96.0):** nút có `pressed` thì kit quản `aria-pressed`; bỏ phần tự đặt trong `onClick`.
- **Thumbnail filmstrip là ảnh gốc to:** truyền `thumb` (bản nhỏ) cho mỗi item; nó qua cùng `isAllowedUrl` như `src`.

**Đã chuyển sang [Lightbox: chuyển từ dwp lightbox](../guides/lightbox-from-dwp.md):**

- <a id="chuyển-từ-dwp-lightbox"></a>→ Chuyển sang [Chuyển từ dwp lightbox](../guides/lightbox-from-dwp.md#chuyển-từ-dwp-lightbox).

**Class chỉ dùng làm hook JS (0.150.0):** `td-lightbox__close`. JS gắn các class này; chúng cố ý không có rule trong `td.css` (phần tử được style bằng class khác, là giá trị mặc định, hoặc không cần style) nên không có trong `td-classes.json`. Xem [Tên class › Hook JS](../guides/class-names.md#class-names-js-hooks).

## Xem thêm

- [Hook & tuỳ chọn theo component](../customization/hooks.md) · [Mở rộng: đăng ký icon](../customization/extending.md)
- [Icons](icons.md) · [Menu](menu.md) · [Modal](modal.md) · [Toast](toast.md)
- [Bảo mật](../guides/security.md) · [CSP](../guides/csp.md) · [Trợ năng](../guides/accessibility.md)
- [Tích hợp WordPress / PHP](../guides/wordpress-php.md) (render markup gallery server-side)
- Nội bộ: [ADR 0009](../internal/decisions/0009-td-lightbox-hooks.md)
