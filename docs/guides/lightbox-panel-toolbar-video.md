[Tài liệu](../README.md) › [Hướng dẫn](README.md) › Lightbox: panel thông tin, nút toolbar, video

# Lightbox: panel thông tin, nút toolbar riêng, video

Công thức cắm panel, nút toolbar và video player vào [`TdLightbox`](../components/lightbox.md). Tra cứu hook, handle, event: [trang `lightbox`](../components/lightbox.md).

<a id="lightbox-guide-panel-toolbar-video"></a>
## 5. Panel thông tin

```js
// Chú thích vào panel (ảnh không có caption → không có panel)
TdLightbox.open(items, { panel: true });

// Panel tuỳ biến: trả về một Element (hoặc null để ẩn panel ở slide này)
TdLightbox.open(items, {
  panel: (ctx) => {
    const box = document.createElement('div');
    const title = document.createElement('h3');
    title.textContent = ctx.item.caption || 'Không có chú thích';
    const meta = document.createElement('p');
    meta.textContent = `Ảnh ${ctx.index + 1} / ${ctx.count}`;
    box.append(title, meta);
    return box;
  },
});
```

- Renderer chạy lại mỗi khi đổi slide. Chỉ nhận `Element`; **chuỗi bị bỏ qua** (không có đường chèn HTML). Throw hoặc
  trả `null` → không có panel ở slide đó.
- `panel: true` dựng `<p class="td-lightbox__panel-caption">` từ `caption` (text).
- Bố cục: màn hình **≥ 1024px** → hai cột (ảnh | panel rộng `--td-lb-panel-w`), zoom bị cắt theo cột ảnh; **< 1024px** →
  **bottom sheet** đóng sẵn, chỉ lộ tay nắm (nút `.td-lightbox__grab`, `aria-expanded`, tên = `labels.info`). Chạm tay
  nắm rồi kéo lên (> 32px), hoặc vuốt lên trên ảnh (> 60px) để mở; kéo xuống từ tay nắm (> 32px) khi panel đang ở đầu
  để đóng (vuốt trong nội dung panel chỉ cuộn). Sheet luôn đóng khi mở lightbox và khi panel chuyển sang "không có". Sheet nằm **trên** thanh ‹ đếm › của
  điện thoại (0.53.2): mở ra thì che thanh đó; đóng lại thì chỉ tay nắm ló dưới thanh, thanh vẫn bấm được.
- Khi có panel: dải caption dưới ảnh bị ẩn (tránh lặp), nút **Quay lại** (góc trên trái, `labels.back`) hiện ra và
  đóng lightbox. Panel cuộn về đầu mỗi slide.

Đổi panel khi đang mở (tương đương `setViewerMode` + `setSidePanel` của dwp):

```js
const lb = TdLightbox.open(items);
lb.setPanel((ctx) => buildExifPanel(ctx.item.data)); // bật
lb.refreshPanel();                                   // dữ liệu đổi → render lại
lb.setPanel(false);                                  // tắt (sheet đóng)
```

Mở / gập sheet bằng code (0.114.0): `lb.setSheet(true | false)` và `lb.sheetOpen` (getter). Không có panel → `setSheet`
không làm gì, `sheetOpen` là `false`. Đặt được cả ở ≥ 1024px (trạng thái được giữ, chỉ thấy khác khi thu hẹp < 1024px).

### Panel nằm dưới ảnh trên điện thoại — `sheet: 'stack'` (0.114.0)

Mặc định (`sheet: 'overlay'`) sheet mở ra **đè lên** ảnh. Với `sheet: 'stack'`, dưới 1024px và khi slide có panel:

- Ảnh ở trên **co lại**, panel ở dưới **nằm trong dòng chảy** (không bao giờ che ảnh) và tự cuộn.
- Gập: panel chỉ cao bằng tay nắm (`--td-lb-sheet-peek`), ảnh lấy phần còn lại. Mở: panel cao bằng nội dung, tối đa
  `100dvh − --td-lb-stack-image-min` (mặc định `40dvh` → ảnh luôn còn ít nhất 40% chiều cao màn hình).
- Mở / gập như overlay: tay nắm, vuốt, vuốt lên trên ảnh, hoặc `handle.setSheet()`. Mặc định khi mở lightbox: gập.
- ≥ 1024px: panel vẫn là cột phải, `sheet` không có tác dụng. Overlay có `data-sheet-mode="stack"` khi đang ở chế độ này.

### Mẫu: album toàn màn hình + nút "Thông tin ảnh" (0.114.0)

```js
TdLightbox.open(photos.map((p) => ({ src: p.url, caption: p.title, width: p.w, height: p.h, data: p })), {
  fit: 'fill',          // ảnh to nhất trong vùng còn lại, kể cả ảnh nhỏ
  sheet: 'stack',       // điện thoại: panel nằm dưới ảnh
  panel: (ctx) => buildInfoPanel(ctx.item.data),
  toolbar: [{
    id: 'info', label: 'Thông tin ảnh', icon: 'info', pinned: true, // pinned: giữ trên toolbar < 480px
    onClick: (ctx) => ctx.handle.setSheet(!ctx.handle.sheetOpen),
  }],
});
```

## 6. Nút toolbar riêng

```js
TdLightbox.open(items, {
  toolbar: [
    {
      id: 'cover',
      label: 'Đặt làm ảnh bìa',
      icon: 'star',                                 // tên trong registry icon
      pressed: (ctx) => ctx.item.data.id === album.coverId, // 0.96.0: kit đặt aria-pressed theo từng ảnh
      onClick: async (ctx) => {                     // trả promise → nút bận tới khi xong, rồi đọc lại `pressed`
        await api.setCover(ctx.item.data.id);
        album.coverId = ctx.item.data.id;
      },
      visible: (ctx) => ctx.item.type === 'image',  // false → ẩn ở slide này
    },
  ],
});
```

### Nút bật/tắt (0.96.0)

Có `pressed(ctx)` thì nút là **toggle do kit quản**: `aria-pressed="true"` (tô màu `--td-lb-pressed`) khi hàm trả **đúng**
`true`, `"false"` trong mọi trường hợp khác (kể cả throw — một `console.warn` mỗi id mỗi phiên). `pressed` được đọc lại khi
mở, mỗi lần đổi slide, khi `addToolbarButton`, khi gọi `lb.refreshToolbar()`, và sau khi `onClick` xong. `ctx` giống hệt
`ctx` của `onClick` / `visible`; nút đang ẩn (`visible` → `false`) thì `pressed` không được gọi.

- **Bận:** `onClick` trả promise (thenable) → nút bận (`aria-busy="true"` + `aria-disabled="true"`, mờ 0.5, con trỏ
  `progress`, click bị nuốt) tới khi promise xong (thành công hay lỗi), rồi đọc lại `pressed` cho **slide hiện tại**.
  Chuyển sang ảnh khác khi đang bận: `aria-pressed` cập nhật theo ảnh mới nhưng nút vẫn mờ tới khi lần lưu trước xong
  (không tự mở khoá). Promise reject → `console.warn` (không unhandled rejection). Hợp đồng bận giống
  [nút `.td-btn` bận](../components/button.md#nút-td-btn-thường-setbuttonbusy--runwithbutton-0960), khác ở chỗ không có spinner.
- `busy: false` → không bao giờ vào bận (promise vẫn được theo dõi để đọc lại `pressed`). `busy: true` trên nút không có
  `pressed` → bận như trên.
- `pressedIcon` → đổi icon khi đang bật. Kit **không** có sẵn icon "sao đặc": đăng ký icon của bạn bằng `registerIcons()`:

```js
import { registerIcons } from '@dazzxq/td-components/icons';

registerIcons({
  'star-filled': { paint: 'fill', nodes: [['path', { d: 'M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z' }]] },
});
// spec: { id: 'star', label: 'Đánh dấu sao', icon: 'star', pressedIcon: 'star-filled', pressed: …, onClick: … }
```

- Trạng thái đổi từ ngoài (panel, nút khác): gọi `lb.refreshToolbar()`.
- Khai báo `pressed` thì **bỏ** phần tự đặt `aria-pressed` / `data-on` trong `onClick` (kit ghi đè ở mỗi lần đọc lại).
  Spec cũ không có `pressed` / `busy` / `pressedIcon` chạy y như trước (promise trả về bị bỏ qua).
- Dưới 480px nút toggle trong menu "Thêm" là mục thường kèm gợi ý "Đang bật" / "Đang xử lý…" (nhãn `pressedOn` / `busy`);
  mục bận bị vô hiệu.

Thêm / bỏ nút khi đang mở:

```js
const remove = lb.addToolbarButton({ id: 'info', label: 'Thông tin', icon: 'info', onClick: () => togglePanel() });
remove();                       // hoặc: lb.removeToolbarButton('info')
```

Mở một `TdMenu` từ nút toolbar — menu nằm lớp trên lightbox nên dùng được ngay:

```js
import { TdMenu } from '@dazzxq/td-components/menu';

TdLightbox.open(items, {
  toolbar: [{
    id: 'more', label: 'Thêm', icon: 'more',
    onClick: (ctx, button) => TdMenu.open(button, [
      { label: 'Sao chép liên kết', onSelect: () => navigator.clipboard.writeText(ctx.item.src) },
      { label: 'Báo cáo ảnh', danger: true, onSelect: () => report(ctx.item.data) },
    ]),
  }],
});
```

## 7. Video

Mặc định: item `provider: 'html5'` → `<video class="td-lightbox__video-el" controls playsinline preload="metadata">`
native. Provider khác → hook mặc định từ chối → hiện `poster`. Muốn player khác (Plyr, YouTube…) thì truyền hook
`video` (xem [Hook video](../reference/lightbox-hooks.md#hook-video)).

Trên slide video: cử chỉ zoom/vuốt tắt; phím mũi tên / `Escape` khi focus đang trong player thuộc về player (không
chuyển slide, không đóng). Trên máy có chuột, nút trước / sau là hai đĩa nhỏ hai bên player, hoặc về toolbar khi cột
quá hẹp (xem [Điều hướng](../components/lightbox.md#8-điều-hướng-chuột-cảm-ứng-bàn-phím-0240)).
