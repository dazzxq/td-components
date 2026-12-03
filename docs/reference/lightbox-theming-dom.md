[Tài liệu](../README.md) › [Tra cứu](README.md) › Lightbox: tuỳ biến giao diện, DOM và class

# Lightbox: tuỳ biến giao diện, cấu trúc DOM và class

Token / class tuỳ biến và cấu trúc DOM ổn định của [`TdLightbox`](../components/lightbox.md). Tổng quan và API: [trang `lightbox`](../components/lightbox.md).

<a id="lightbox-theming-dom"></a>
## Tuỳ biến giao diện

Lightbox **luôn tối** (nền là ảnh, không theo theme sáng/tối của site) nên token của nó không có giá trị dark riêng. Từ
0.16.0 chúng khai báo trên `:root` (trước đó trên `.td-lightbox`, ghi đè ở `:root` không có tác dụng); riêng
`--td-lb-bar-h` là token dẫn xuất, tính trên `.td-lightbox` nên tự theo `--td-lb-btn` / `--td-lb-bar-pad`:

| Token | Mặc định | Tác dụng |
|---|---|---|
| `--td-lb-dur` | `0.24s` | Thời gian chuyển động chính |
| `--td-lb-dur-fast` | `0.15s` | Hover nút |
| `--td-lb-ease` | `var(--td-ease-out)` | Easing |
| `--td-lb-btn` | `40px` (cảm ứng: `--td-touch-min`) | Kích thước nút |
| `--td-lb-bar-pad` | `var(--td-glass-pad)` | Padding toolbar |
| `--td-lb-bar-h` | tính từ nút + padding | Chiều cao thanh (dùng để canh cụm trên trái) |
| `--td-lb-bar-top` / `--td-lb-bar-side` | `14px` (có safe-area) | Khoảng cách toolbar tới mép |
| `--td-lb-sheet-peek` | `2.25rem` | Phần lộ ra của bottom sheet khi đóng |
| `--td-lb-stack-image-min` | `40dvh` | 0.114.0, `sheet: 'stack'`: chiều cao tối thiểu còn lại cho ảnh khi sheet mở |
| `--td-lb-fit-w` / `--td-lb-fit-h` | (JS ghi qua CSSOM) | 0.114.0, `fit: 'fill'`: cỡ ảnh đã tính — không tự đặt |
| `--td-lb-panel-w` | `22rem` | Độ rộng panel (desktop) |
| `--td-lb-backdrop` | `rgb(8 8 9 / 94%)` | Nền |
| `--td-lb-panel-bg` | `var(--td-glass-clear-solid)` (`#141416`) | Nền panel / sheet (đặc) |
| `--td-lb-fg` | `#fff` | Màu chữ/icon |
| `--td-lb-pressed` | `#ffd60a` | Màu icon nút toolbar đang bật (`[aria-pressed="true"]` / `[data-on]`; 0.96.0) |
| `--td-lb-drag` | (JS ghi qua CSSOM) | Khoảng vuốt xuống hiện tại — không tự đặt |
| `--td-lb-nav-w` | `clamp(64px, 15%, 240px)` | Độ rộng dải bấm hai bên (% của cột ảnh; 0.24.0) |
| `--td-lb-nav-bottom` | `56px` | Khoảng chừa dưới dải bấm (chú thích); có filmstrip: `8px` |
| `--td-lb-disc` | `48px` | Đường kính đĩa mũi tên |
| `--td-lb-disc-bg` / `--td-lb-disc-bg-hover` | `var(--td-glass-clear-bg)` (88 %) / `rgb(44 44 48 / 92%)` | Nền đĩa / khi rê chuột |
| `--td-lb-disc-bg-pressed` | `rgb(64 64 70 / 94%)` | Nền đĩa khi nhấn (0.36.2) |
| `--td-lb-btn-pressed` | `rgb(255 255 255 / 24%)` | Nền nút thanh công cụ khi nhấn (hover là 14 %; 0.36.2) |
| `--td-lb-disc-border` | `rgb(255 255 255 / 40%)` | Viền đĩa (≥ 3:1 trên ảnh đen — contrast gate) |
| `--td-lb-thumb-size` | `56px` (cảm ứng: `44px`) | Cạnh thumbnail filmstrip |
| `--td-lb-thumb-gap` | `6px` | Khoảng cách thumbnail |
| `--td-lb-thumb-radius` | `6px` | Bo góc thumbnail |
| `--td-lb-thumb-ring` | `#fff` | Viền thumbnail đang xem |
| `--td-lb-filmstrip-pad` | `10px` | Padding dọc của dải |
| `--td-lb-filmstrip-h` | `thumb-size + 2 × pad` | Chiều cao hàng filmstrip (cộng safe-area đáy) |
| `--td-lb-filmstrip-bg` | `transparent` | Nền dải |
| `--td-lb-slide-dist` / `--td-lb-slide-dur` | `24px` / `160ms` | Hiệu ứng trượt khi chuyển ảnh |
| `--td-lb-spring` | `cubic-bezier(0.34, 1.56, 0.64, 1)` | Đường cong khi khung ảnh bật về sau vuốt ngang không đủ ngưỡng (0.36.2) |
| `--td-lb-swipe-x` | (JS ghi qua CSSOM) | 0.36.2, khoảng khung ảnh đi theo ngón khi vuốt ngang — không tự đặt |

```css
/* site.css (ngoài @layer → thắng td.tokens). Ghi trên .td-lightbox như trước 0.16.0 vẫn chạy. */
:root {
  --td-lb-panel-w: 26rem;
  --td-lb-backdrop: rgb(0 0 0 / 97%);
}
```

Toolbar và bộ đếm là thanh tối (`td-glass-surface--clear`, 0.20.0: nền `--td-glass-clear-bg` 88 % + `blur(12px)` +
viền mảnh + một bóng mềm; không còn lớp tối cục bộ hay bóng riêng cho icon); panel / sheet là nền đặc. JS chỉ ghi
`transform` của ảnh (zoom) và `--td-lb-drag` qua CSSOM — hợp CSP strict. Chế độ điều hướng, filmstrip, hiệu ứng trượt
(0.24.0) đều là attribute (`data-nav`, `data-filmstrip`, `data-slide`), CSS đọc chúng. Từ 0.24.0 overlay tự đặt
`line-height: 1.5` (trước đó kế thừa từ trang) và `.td-lightbox__col` phủ cả overlay (bấm vào nền của nó = bấm nền).

Con trỏ trigger (0.15.0): `cursor: zoom-in` cho `[data-{p}-lightbox]` / `[data-{p}-lightbox-item]`, `cursor: pointer`
cho `[data-{p}-lightbox-type="video"]` (kể cả item trong group), ship sẵn cho hai prefix `td` và `dwp` (0.15.1 sửa
lỗi trigger video `td` vẫn hiện zoom-in). Prefix khác → site tự thêm CSS. Trong
overlay: ảnh `zoom-in` / `zoom-out` khi đang zoom (chuột), nền `zoom-out`.

## Cấu trúc DOM & class

```html
<div class="td-lightbox" role="dialog" aria-modal="true" tabindex="-1" aria-label="Trình xem ảnh"
     data-state="open" data-nav="side|side-compact|toolbar|rail" [data-filmstrip]
     [data-panel] [data-zoomed] [data-dragging] [data-closing-down]
     [data-fit="fill"] [data-fit-active] [data-sheet-mode="stack"]>                <!-- 0.114.0 -->
  <div class="td-lightbox__backdrop"></div>
  <div class="td-lightbox__lead">
    <button class="td-lightbox__btn td-lightbox__back" hidden>…</button>        <!-- chỉ khi có panel -->
    <div class="td-lightbox__counter td-glass-surface td-glass-surface--clear"
         role="status" aria-live="polite" aria-atomic="true">2 / 5</div>     <!-- data-nav="rail": chuyển vào rail -->
  </div>
  <div class="td-lightbox__col">
    <div class="td-lightbox__stage" [data-slide="next|prev"]>
      <div class="td-lightbox__spinner" hidden></div>                          <!-- hiện nếu ảnh tải > 1 s -->
      <img class="td-lightbox__img" alt="" draggable="false" [data-loading] [data-zoom-anim]>
      <div class="td-lightbox__video" hidden><video class="td-lightbox__video-el">…</video></div>
      <div class="td-lightbox__error" role="alert" hidden>                       <!-- 0.24.0: ảnh lỗi -->
        <svg class="td-lightbox__icon">…</svg>
        <p class="td-lightbox__error-text">Không tải được ảnh</p>
        <div class="td-lightbox__error-actions">
          <button class="td-lightbox__error-btn" data-action="retry">Thử lại</button>
          <button class="td-lightbox__error-btn" data-action="error-next">Ảnh sau</button>
        </div>
      </div>
    </div>
    <div class="td-lightbox__nav">                                              <!-- 0.24.0: dải bấm / đĩa hai bên -->
      <button class="td-lightbox__btn" data-action="prev">…</button>           <!-- data-nav side | side-compact: ở đây -->
      <button class="td-lightbox__btn" data-action="next">…</button>
    </div>
    <div class="td-lightbox__rail td-glass-surface td-glass-surface--clear" hidden>  <!-- 0.36.0: data-nav="rail" (< 480px) -->
      <!-- cùng nút prev, CÙNG bộ đếm (rời khỏi lead), cùng nút next: ‹ 3 / 12 › -->
    </div>
    <!-- có filmstrip: .td-lightbox__caption chuyển vào đây (hàng riêng) -->
    <div class="td-lightbox__filmstrip" hidden>                                 <!-- 0.24.0, filmstrip: true | 'auto' -->
      <button class="td-lightbox__thumb" data-index="0" aria-label="Ảnh 1" aria-current="true">
        <img alt="" loading="lazy" decoding="async">
      </button>
      <button class="td-lightbox__thumb" data-index="1" aria-label="Ảnh 2" data-video>
        <span class="td-lightbox__thumb-ph"><span class="td-lightbox__thumb-play" aria-hidden="true"></span></span>
      </button>
    </div>
  </div>
  <div class="td-lightbox__caption" hidden>…</div>
  <aside class="td-lightbox__panel" hidden [data-sheet="open"]>
    <button class="td-lightbox__grab" aria-expanded="false"><span class="td-lightbox__grab-bar"></span></button>
    <div class="td-lightbox__panel-body">…</div>
  </aside>
  <div class="td-lightbox__toolbar td-glass-surface td-glass-surface--clear">
    <!-- data-nav="toolbar" (chuột + video cột hẹp): prev + next nằm ở đây, trước fullscreen -->
    <button class="td-lightbox__btn" data-action="fullscreen" data-overflow>…</button>  <!-- < 480: trong menu "Thêm" -->
    <a class="td-lightbox__btn" data-action="download" href="…" download="…">…</a>
    <button class="td-lightbox__btn" data-action="downloads" aria-haspopup="menu" aria-expanded="false" hidden>…</button>
    <!-- ≥ 2 biến thể từ hook downloads: nút này hiện (link tải ẩn), mở TdMenu -->

    <button class="td-lightbox__btn" data-extra="cover" [data-overflow]>…</button> <!-- nút toolbar riêng -->
    <button class="td-lightbox__btn td-lightbox__more" data-action="more" aria-haspopup="menu" aria-expanded="false"
            [hidden]>…</button>                                       <!-- 0.36.0: chỉ hiện < 480px, mở TdMenu -->
    <button class="td-lightbox__btn td-lightbox__close" data-action="close">…</button>
  </div>
</div>
```

Trạng thái luôn là attribute do JS đặt, không phải class: `data-state="open"`, `data-panel`, `data-zoomed`,
`data-dragging`, `data-swiping` (`drag` / `out` / `back` / `reset`: khung ảnh đang theo ngón, trượt đi, bật về, về 0 không hiệu ứng; 0.36.2), `data-closing-down`, `data-nav`, `data-filmstrip` trên overlay; `data-sheet="open"` trên panel;
`data-loading` trên ảnh; `data-slide` trên stage; `aria-current` trên thumbnail; `hidden` cho ẩn/hiện. Prev/next/bộ đếm
ẩn khi gallery chỉ có 1 item; nút fullscreen ẩn khi trình duyệt không hỗ trợ. **0.24.0:** prev / next là cùng hai phần
tử, được JS **di chuyển** giữa `.td-lightbox__nav`, toolbar và (0.36.0) `.td-lightbox__rail`; bộ đếm di chuyển giữa
`.td-lightbox__lead` và rail — CSS / test của site bám vào vị trí của chúng cần đọc `data-nav` (xem bảng ở trên).
