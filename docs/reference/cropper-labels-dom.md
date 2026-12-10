[Tài liệu](../README.md) › [Tra cứu](README.md) › Cropper: nhãn, tuỳ biến giao diện, DOM và class

# Cropper: nhãn, tuỳ biến giao diện, cấu trúc DOM và class

Bảng nhãn `TdCropper.labels`, token tuỳ biến và cấu trúc DOM / class ổn định của [`<td-cropper>`](../components/cropper.md). Tổng quan và API: [trang `cropper`](../components/cropper.md).

<a id="cropper-labels-dom"></a>
## Nhãn — `TdCropper.labels`

Đổi toàn trang bằng `Object.assign(TdCropper.labels, {...})`. Mọi nhãn gán bằng `textContent` / `setAttribute`. Nhãn
preset nằm ở `TdCropper.presets` (`label`), không ở đây.

| Key | Mặc định |
|---|---|
| `stage` · `stageNoAlt` | "Cắt ảnh: {alt}" · "Cắt ảnh" (tên vùng cắt) |
| `tools` · `ratios` | "Công cụ cắt ảnh" · "Tỉ lệ khung" |
| `zoomIn` · `zoomOut` · `focal` · `reset` | "Phóng to" · "Thu nhỏ" · "Điểm trọng tâm" · "Đặt lại" |
| `focalClear` (0.119.0) | "Dùng giữa ảnh": nút của `focal-optional`, thay nút bật / tắt điểm |
| `box` · `boxRole` · `handleRole` | "Vùng cắt" · "khung cắt" · "tay nắm" |
| `nw` · `ne` · `se` · `sw` | "Góc trên trái" · "Góc trên phải" · "Góc dưới phải" · "Góc dưới trái" |
| `focalPoint` | "Điểm trọng tâm" (tên của điểm) |
| `boxHelp` · `cornerHelp` · `focalHelp` | hướng dẫn phím (đọc qua `aria-describedby`) |
| `zoom` · `panHelp` | 0.73.0, chỉ `pan`: "Thu phóng ảnh" (tên thanh trượt) · hướng dẫn phím thay `boxHelp` ("Mũi tên: dịch ảnh dưới khung, Shift + mũi tên: bước lớn, + / −: phóng to / thu nhỏ ảnh.") |
| `valuePx` · `valuePct` | "Vùng cắt {w} × {h} px, cách trái {x} px, cách trên {y} px" · bản theo % khi không có `pixels` |
| `focalValue` · `focalOff` | "Điểm trọng tâm {x} %, {y} %" · "Đã bỏ điểm trọng tâm" |
| `ratio` · `ratioFree` | "Tỉ lệ {label}" · "Tỉ lệ tự do" |
| `loading` | "Đang tải ảnh…" |
| `errorSrc` · `errorLoad` · `errorSize` · `errorRatio` | "Địa chỉ ảnh không hợp lệ" · "Không tải được ảnh" · "Không xác định được kích thước ảnh" · "Ảnh xem trước không khớp tỉ lệ ảnh gốc" |
| `dialogTitle` · `dialogApply` · `dialogCancel` · `dialogClose` | "Cắt ảnh" · "Áp dụng" · "Huỷ" · "Đóng" (hộp thoại; option `title` / `confirmLabel` / `cancelLabel` thắng) |
| `focalPreviews` | 0.144.0: "Xem trước theo khung" (tên nhóm dải khung xem trước của hộp thoại `mode: 'focal'` + `focalPreviews`) |
| `focalTitle` | 0.113.0: "Chọn điểm trọng tâm" (tiêu đề hộp thoại `mode: 'focal'`; option `title` thắng) |

## Tuỳ biến giao diện

| Token | Mặc định | Tác dụng |
|---|---|---|
| `--td-crop-preview-h` | `88px` (64px trên điện thoại) | 0.144.0: chiều cao các khung xem trước (`.td-crop-dialog__previews`) của hộp thoại focal |
| `--td-cropper-h` | `min(60vh, 32rem)` | Chiều cao vùng cắt (inline; trong hộp thoại vùng cắt lấp phần còn lại) |
| `--td-cropper-bg` | `--td-color-surface-muted` | Nền letterbox quanh ảnh |
| `--td-cropper-dim` | `rgb(0 0 0 / 55%)` | Vùng mờ ngoài khung |
| `--td-cropper-line` | trắng | Viền trong 1px của khung |
| `--td-cropper-line-contrast` | đen 60 % | Viền ngoài 1px — khung thấy được trên cả ảnh trắng lẫn ảnh đen |
| `--td-cropper-focus` | trắng | Vòng focus bàn phím trên ảnh (khung / góc / điểm trọng tâm) — không dùng màu accent của kit vì đo được ~1.1:1 trên ảnh sáng đã làm mờ |
| `--td-cropper-focus-halo` | đen 75 % | Quầng tối dưới vòng focus của góc / điểm trọng tâm (vòng hai tông: luôn có một tông tương phản với ảnh) |
| `--td-cropper-grid` | trắng 60 % | Lưới 1/3 khi đang kéo |
| `--td-cropper-handle` | trắng | Nền tay nắm góc / cạnh (viền tối) |
| `--td-cropper-pan-inset` | `24px` | 0.73.0, chỉ `mode="pan"`: khoảng đệm tối thiểu từ mép vùng cắt tới khung cố định |

Bề mặt theo [minimal surfaces](../internal/design/liquid-glass.md): không shadow trang trí, không blur; lưới 1/3 chỉ
hiện khi đang kéo (`data-dragging`). Gate tương phản đo viền khung / tay nắm / điểm ≥ 3:1 trên ảnh trắng, ảnh đen và
vùng mờ — đè token thì site tự kiểm. `prefers-contrast: more` / `forced-colors`: `Highlight` / `CanvasText`, không vùng
mờ bán trong suốt. Chỉ có một chuyển động: nút tỉ lệ (`.td-cropper__ratio`) đổi nền / màu chữ ngắn; `prefers-reduced-motion: reduce` tắt chuyển đó (và trạng thái nhấn bỏ thời lượng). Khung / tay nắm / điểm trọng tâm không có animation.

Giá trị vị trí / kích thước từng instance do JS đặt bằng CSSOM (`--_tdc-*` trên host, gỡ khi element rời trang) — **private**,
đừng đè.

## Cấu trúc DOM & class

Light DOM do element dựng (không có helper PHP):

```html
<td-cropper data-state="loading|ready|error" [data-error="src|load|size|ratio"] [data-locked] [data-dragging] [data-small-box]
            [data-mode="pan|focal"] [data-shape="circle"]>
  <div class="td-cropper__toolbar" role="group">
    <div class="td-cropper__ratios" role="radiogroup"><button class="td-cropper__ratio" role="radio">…</button>…</div>
    <div class="td-cropper__tools">
      <button class="td-btn … td-cropper__tool td-cropper__zoom-out">…</button>
      <td-slider class="td-cropper__zoom" size="sm" min="0" max="100"></td-slider> <!-- chỉ khi data-mode="pan" -->
      <button class="td-btn … td-cropper__tool td-cropper__zoom-in">…</button>
      <button class="td-btn … td-cropper__tool td-cropper__focal-toggle" aria-pressed="false" hidden>…</button>
      <button class="td-btn … td-cropper__tool td-cropper__focal-clear" hidden>…</button> <!-- nút "Dùng giữa ảnh" của focal-optional -->
      <button class="td-btn … td-cropper__tool td-cropper__reset">…</button>
    </div>
  </div>
  <div class="td-cropper__stage" role="group" aria-label="Cắt ảnh: {alt}">
    <div class="td-cropper__area">
      <img class="td-cropper__img" alt="" draggable="false" referrerpolicy="no-referrer" decoding="async">
      <div class="td-cropper__box" role="group" aria-roledescription="khung cắt" tabindex="0">
        <span class="td-cropper__grid" aria-hidden="true"></span>
        <span class="td-cropper__handle td-cropper__handle--corner" data-handle="nw|ne|se|sw" role="group" tabindex="0"></span>
        <span class="td-cropper__handle td-cropper__handle--edge" data-handle="n|e|s|w" aria-hidden="true"></span>
      </div>
      <span class="td-cropper__focal" role="group" tabindex="0" hidden></span>
    </div>
    <p class="td-cropper__message" hidden></p>
  </div>
  <span class="td-sr-only td-cropper__desc"></span> <!-- + __corner-desc, __focal-desc -->
  <span class="td-sr-only td-cropper__live" role="status" aria-live="polite" aria-atomic="true"></span>
</td-cropper>
```

- `data-locked`: đang khoá tỉ lệ (chỉ 4 góc). `data-small-box`: khung hiển thị < 88px — CSS ẩn tay nắm cạnh trên màn cảm
  ứng (không bao giờ có ở `pan`). `data-dragging`: hiện lưới 1/3.
- `data-mode="pan"` / `data-shape="circle"` (0.73.0): hằng do JS đặt sau khi attribute `mode` / `shape` khớp danh sách
  trắng; kiểu `box` và khung chữ nhật **không có** hai attribute này. CSS của `pan` chỉ bám vào chúng, không bám `[mode]`.
  `.td-cropper__zoom` chỉ tồn tại ở `pan`; tay nắm `display: none` (ra khỏi thứ tự Tab và cây trợ năng).
- `data-mode="focal"` (0.113.0): hằng do JS đặt, cùng cách. CSS ẩn (`display: none`) `.td-cropper__box` (kèm tay nắm, lưới,
  lớp mờ), `.td-cropper__ratios`, `.td-cropper__zoom-in` / `__zoom-out`, `.td-cropper__focal-toggle`; con trỏ `crosshair` trên
  vùng cắt khi sẵn sàng. Không bao giờ có `data-locked` / `data-shape` / `data-small-box`.
- Vùng mờ ngoài khung = `box-shadow` lan rộng của `.td-cropper__box` trong `.td-cropper__stage` `overflow: hidden`.
